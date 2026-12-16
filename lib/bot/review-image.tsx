import { ImageResponse } from "next/og";
import { FONTS, SIZE_920, WIDTHS } from "./review-image-assets";

/**
 * The couple's review as a WhatsApp message on an iPhone, cut out on a transparent PNG: what you'd get
 * from a screenshot of their message, for social media. The bot sends it after publishing (and from /list).
 *
 * Every size here was measured on a real WhatsApp screenshot (iPhone Pro Max, Hebrew interface, shown
 * 920 px wide), and the image is drawn at the phone's own resolution (1320 wide): an incoming white bubble
 * with its tail at the bottom right, the time at the bottom left. The text is never changed: it is drawn
 * exactly as stored, only broken into lines the way WhatsApp breaks it.
 *
 * The renderer (Satori, behind next/og) puts Hebrew words in order but draws each word's letters left to
 * right, so lines are broken here with the fonts' real widths and each line goes in already in visual
 * order (a small bidi pass).
 */

const K = 1320 / 920; // screenshot px → phone px
const px = (v: number) => Math.round(v * K * 100) / 100;

// measured on the screenshot (px at 920 wide)
const S = SIZE_920; // text size (Inter, tuned to SF's cap height and widths)
const LINE = 50.33; // line pitch
const FIRST_BASELINE = 52.5; // bubble top → first baseline
const PAD_X = 26.5; // text inset, both sides
const MAX_TEXT = 632; // WhatsApp's widest line in this bubble
const RADIUS = 35;
const TIME_SIZE = 27.5;
const TIME_X = 31.5; // bubble left → time
const TIME_BELOW_TEXT = 48; // last baseline → time baseline, when the time has its own line
const TIME_TO_BOTTOM = 17; // time baseline → bubble bottom
const INLINE_BOTTOM = 32; // last baseline → bubble bottom, when the time fits beside the last line
const TIME_GAP = 14; // time ↔ text, when beside it
const TAIL = 13; // how far the tail sticks out on the right
const EMOJI = 1.34; // emoji size, em (larger than letters, as on iPhone)
const EMOJI_ADV = 1.37; // emoji advance, em

const INK = "#0a0a0a";
const TIME_INK = "#666666";
const BUBBLE = "#ffffff";

// Inter's vertical metrics (hhea), to find the baseline inside a line box
const ASC = 1984 / 2048;
const DESC = 494 / 2048;
const baselineIn = (lineH: number, size: number) => (lineH - (ASC + DESC) * size) / 2 + ASC * size;

/* ---------------------------------------------------------------- text */

const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemes = (s: string) => Array.from(seg.segment(s), (x) => x.segment);
const isEmoji = (g: string) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g);

function width(s: string, size = S): number {
  let em = 0;
  for (const g of graphemes(s)) em += isEmoji(g) ? EMOJI_ADV : [...g].reduce((w, c) => w + (WIDTHS[c] ?? (/\p{M}/u.test(c) ? 0 : 0.6)), 0);
  return em * size;
}

const HEB = /[֐-׿יִ-ﭏ]/;
const LAT = /[A-Za-z0-9À-ɏ]/;
const LAT_RUN = /[A-Za-z0-9À-ɏ]+(?:[.,:/'’-][A-Za-z0-9À-ɏ]+)*/g;
const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };

/** Letters reversed, brackets mirrored: how a right-to-left run looks drawn left to right. */
const flip = (s: string) =>
  graphemes(s)
    .reverse()
    .map((g) => MIRROR[g] ?? g)
    .join("");

/** A right-to-left word drawn left to right: Latin / number runs inside it ("ה-DJ", "ב-18:00") keep their order. */
function rtlWord(w: string): string {
  const parts: { text: string; lat: boolean }[] = [];
  let at = 0;
  for (const m of w.matchAll(LAT_RUN)) {
    if (m.index! > at) parts.push({ text: w.slice(at, m.index), lat: false });
    parts.push({ text: m[0], lat: true });
    at = m.index! + m[0].length;
  }
  if (at < w.length) parts.push({ text: w.slice(at), lat: false });
  return parts
    .reverse()
    .map((p) => (p.lat ? p.text : flip(p.text)))
    .join("");
}

type Dir = "L" | "R";

/** One line, logical order → the order to draw it in, left to right. */
function visualLine(words: string[], base: Dir): string {
  const strong = words.map((w) => (HEB.test(w) ? "R" : LAT.test(w) ? "L" : null));
  // emoji and punctuation go with their neighbours when both agree, otherwise with the paragraph
  const dirs: Dir[] = strong.map((d, i) => {
    if (d) return d;
    const prev = strong.slice(0, i).reverse().find(Boolean) ?? base;
    const next = strong.slice(i + 1).find(Boolean) ?? base;
    return prev === next ? prev : base;
  });
  const runs: { dir: Dir; words: string[] }[] = [];
  words.forEach((w, i) => {
    const last = runs[runs.length - 1];
    if (last?.dir === dirs[i]) last.words.push(w);
    else runs.push({ dir: dirs[i], words: [w] });
  });
  const drawn = runs.map((r) => {
    if (r.dir === "R") return r.words.map(rtlWord).reverse().join(" ");
    const text = r.words.join(" ");
    if (base === "L") return text;
    // a Latin phrase inside a Hebrew line: punctuation around it belongs to the Hebrew side ("(KOLOT)", "KOLOT!")
    const m = text.match(/^([^A-Za-z0-9À-ɏ]*)([\s\S]*?[A-Za-z0-9À-ɏ])([^A-Za-z0-9À-ɏ]*)$/);
    return m ? flip(m[3]) + m[2] + flip(m[1]) : text;
  });
  return (base === "R" ? drawn.reverse() : drawn).join(" ");
}

/** Breaks a paragraph where WhatsApp would: whole words, lines up to MAX_TEXT (a longer word is cut). */
function wrap(paragraph: string): string[][] {
  const space = width(" ");
  const lines: string[][] = [];
  let line: string[] = [];
  let w = 0;
  for (let word of paragraph.split(/ +/).filter(Boolean)) {
    while (width(word) > MAX_TEXT) {
      let cut = "";
      for (const g of graphemes(word)) {
        if (width(cut + g) > MAX_TEXT) break;
        cut += g;
      }
      if (line.length) lines.push(line);
      lines.push([cut]);
      line = [];
      w = 0;
      word = word.slice(cut.length);
    }
    const ww = width(word);
    if (line.length && w + space + ww > MAX_TEXT) {
      lines.push(line);
      line = [];
      w = 0;
    }
    w += (line.length ? space : 0) + ww;
    line.push(word);
  }
  if (line.length) lines.push(line);
  return lines;
}

/* ---------------------------------------------------------------- emoji */

/** Emoji code as the emoji CDNs name files (FE0F dropped unless it's a ZWJ sequence). */
function emojiCode(g: string): string {
  const s = g.includes("‍") ? g : g.replace(/️/g, "");
  return [...s].map((c) => c.codePointAt(0)!.toString(16)).join("-");
}

const emojiCache = new Map<string, string | null>();
/** Noto Color Emoji (open licence), as a data URI; null if it can't be fetched (then the emoji is left out of the image only). */
async function emojiSrc(g: string): Promise<string | null> {
  const code = emojiCode(g);
  if (emojiCache.has(code)) return emojiCache.get(code)!;
  const urls = [
    `https://cdn.jsdelivr.net/gh/svgmoji/svgmoji/packages/svgmoji__noto/svg/${code.toUpperCase()}.svg`,
    `https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@main/svg/emoji_u${code.replace(/-/g, "_")}.svg`,
    `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${code}.svg`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const src = `data:image/svg+xml;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
      emojiCache.set(code, src);
      return src;
    } catch {
      /* next source */
    }
  }
  emojiCache.set(code, null);
  return null;
}

/* ---------------------------------------------------------------- bubble */

/** The bubble with WhatsApp's tail at the bottom right (measured), in 920-px units. */
function bubblePath(w: number, h: number): string {
  const r = RADIUS;
  return [
    `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r}`,
    `V ${h - 30}`,
    `Q ${w + 0.5} ${h - 7} ${w + TAIL} ${h - 0.5}`, // the tail flares out to its tip
    `Q ${w - 2} ${h - 0.5} ${w - 16} ${h - 7}`, // back in, to the notch
    `Q ${w - 30} ${h} ${w - 52} ${h}`, // and down to the bottom edge
    `H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`,
  ].join(" ");
}

/** WhatsApp's time on the message: 24-hour, no leading zero ("6:42", "20:10"). */
function messageTime(at: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const h = Number(p.find((x) => x.type === "hour")!.value);
  return `${h}:${p.find((x) => x.type === "minute")!.value}`;
}

export async function reviewImage(quote: string, lang: "he" | "en", at = new Date()): Promise<Buffer> {
  const base: Dir = lang === "he" ? "R" : "L";
  const rtl = base === "R";

  // lines, as WhatsApp lays them out (a blank line in the message stays a blank line)
  const lines: { text: string; w: number }[] = [];
  for (const p of quote.split("\n")) {
    if (!p.trim()) {
      lines.push({ text: "", w: 0 });
      continue;
    }
    for (const words of wrap(p)) lines.push({ text: visualLine(words, base), w: width(words.join(" ")) });
  }
  while (lines.length && !lines[0].text) lines.shift();
  while (lines.length && !lines[lines.length - 1].text) lines.pop();

  const time = messageTime(at);
  const timeW = width(time, TIME_SIZE);
  const last = lines[lines.length - 1];
  const maxLine = Math.max(...lines.map((l) => l.w));
  // in the Hebrew interface the time sits bottom left: beside a right-aligned Hebrew last line if there's room
  const inline = rtl && TIME_X + timeW + TIME_GAP + last.w + PAD_X <= MAX_TEXT + 2 * PAD_X;
  const lastBaseline = FIRST_BASELINE + (lines.length - 1) * LINE;
  const timeBaseline = inline ? lastBaseline + INLINE_BOTTOM - TIME_TO_BOTTOM : lastBaseline + TIME_BELOW_TEXT;
  const bw = Math.ceil(Math.max(maxLine + 2 * PAD_X, TIME_X + timeW + PAD_X, inline ? TIME_X + timeW + TIME_GAP + last.w + PAD_X : 0));
  const bh = Math.ceil(timeBaseline + TIME_TO_BOTTOM);
  const W = Math.ceil(px(bw + TAIL + 1));
  const H = Math.ceil(px(bh + 1));

  // emoji images, fetched once each
  const emojis = new Map<string, string | null>();
  for (const l of lines) for (const g of graphemes(l.text)) if (isEmoji(g) && !emojis.has(g)) emojis.set(g, null);
  await Promise.all([...emojis.keys()].map(async (g) => emojis.set(g, await emojiSrc(g))));

  const lineBox = px(LINE);
  const textBase = baselineIn(lineBox, px(S));
  const emojiSize = px(EMOJI * S);
  const lineEl = (text: string) => {
    // text runs and emoji images, left to right
    const parts: (string | { emoji: string })[] = [];
    for (const g of graphemes(text)) {
      if (isEmoji(g)) parts.push({ emoji: g });
      else if (typeof parts[parts.length - 1] === "string") parts[parts.length - 1] += g;
      else parts.push(g);
    }
    return parts.map((p, i) =>
      typeof p === "string" ? (
        <span key={i} style={{ whiteSpace: "pre" }}>
          {p}
        </span>
      ) : emojis.get(p.emoji) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={emojis.get(p.emoji)!}
          width={emojiSize}
          height={emojiSize}
          style={{ marginTop: textBase - 1.03 * px(S), marginLeft: px((EMOJI_ADV - EMOJI) * S) / 2, marginRight: px((EMOJI_ADV - EMOJI) * S) / 2 }}
        />
      ) : null,
    );
  };
  const timeBox = px(TIME_SIZE * 1.4);
  const timeBase = baselineIn(timeBox, px(TIME_SIZE));

  const img = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: W, height: H, fontFamily: "WaLatin, WaHebrew", color: INK }}>
        <svg width={W} height={H} viewBox={`0 0 ${W / K} ${H / K}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <path d={bubblePath(bw, bh)} fill={BUBBLE} />
        </svg>
        {lines.map((l, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px(PAD_X),
              top: px(FIRST_BASELINE + i * LINE) - textBase,
              width: px(bw - 2 * PAD_X) + 2,
              height: lineBox,
              display: "flex",
              alignItems: "flex-start",
              justifyContent: rtl ? "flex-end" : "flex-start",
              fontSize: px(S),
              lineHeight: `${lineBox}px`,
            }}
          >
            {lineEl(l.text)}
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: px(TIME_X),
            top: px(timeBaseline) - timeBase,
            height: timeBox,
            display: "flex",
            fontSize: px(TIME_SIZE),
            lineHeight: `${timeBox}px`,
            color: TIME_INK,
          }}
        >
          {time}
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "WaLatin", data: Buffer.from(FONTS.latin, "base64"), weight: 400, style: "normal" },
        { name: "WaHebrew", data: Buffer.from(FONTS.hebrew, "base64"), weight: 400, style: "normal" },
      ],
    },
  );
  return Buffer.from(await img.arrayBuffer());
}
