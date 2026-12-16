/**
 * Turns what the partners send (forwarded text, a screenshot, a voice note) into a review draft.
 * Gemini (GEMINI_API_KEY, optional GEMINI_MODEL) reads text, screenshots and voice notes directly
 * and returns the client's words complete and exactly as they are (a forwarded text is kept as sent, letter for letter).
 */

import type { Box } from "./crop-bubbles";

/** bubbles: for a screenshot, where the client's message bubbles are (so the bot can cut them out as the image). */
export type Extracted = { quote: string; lang: "he" | "en"; signature: string | null; isReview: boolean; bubbles?: Box[] };

const SYSTEM = `You prepare customer reviews for the website of KOLOT, an Israeli wedding band (owners: Netanel and Yaniv).
You receive a thank-you message the band got from a couple or their family: forwarded text, a screenshot of a WhatsApp or Instagram chat, or the transcript of a voice note.

Return the client's own words, complete and exactly as written. Nothing of what the client wrote is ever removed or changed:
- Never translate, rephrase, shorten, correct spelling or punctuation, or "improve" anything.
- Keep everything in the client's messages from the first word to the last: greetings ("Hey!", "היי נתנאל"), sign-offs and names, emojis and line breaks included.
- In screenshots, take only the messages the client wrote. Skip the band's own replies (the account owner's bubbles: green on WhatsApp, purple/blue on Instagram), reactions, timestamps, menus and system text.
- Several consecutive client messages that belong together: join them with line breaks, in order. A whole message about something else (payments, logistics, asking for videos) is left out as a whole; never cut words out of a message.
- For a voice note, transcribe the speaker word for word, in the language spoken.

signature: the names the client signed with or introduced themselves as (e.g. "יגיל וטל", "Dani Lefkowitz"), else null.
lang: "he" if the quote is mostly Hebrew, else "en".
isReview: false if there is no praise/thanks from a client in the input.
bubbles: for a screenshot only, one box per client message bubble the quote comes from, in order: [ymin, xmin, ymax, xmax] normalized to 0-1000, around the whole bubble (its time included). An empty list for text and voice notes.`;

const SCHEMA = {
  type: "object",
  properties: {
    quote: { type: "string" },
    lang: { type: "string", enum: ["he", "en"] },
    signature: { type: ["string", "null"] },
    isReview: { type: "boolean" },
    bubbles: { type: "array", items: { type: "array", items: { type: "integer" }, minItems: 4, maxItems: 4 } },
  },
  required: ["quote", "lang", "signature", "isReview"],
} as const;

type Input =
  | { text: string }
  | { image: Buffer; mediaType: "image/jpeg" | "image/png" | "image/webp" }
  | { audio: Buffer; mediaType: string };

/**
 * A forwarded text exactly as sent. Only WhatsApp's copy header goes ("[18:42, 16/12/2026] Shaina: "):
 * it's not part of what they wrote.
 */
export function asSent(text: string): string {
  return text
    .replace(/^\[\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?,\s*\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\]\s*[^:\n]{1,40}:\s?/gm, "")
    .trim();
}

/** Hebrew-letter share decides the language when Gemini isn't available. */
export function guessLang(s: string): "he" | "en" {
  const he = (s.match(/[\u0590-\u05FF]/g) ?? []).length;
  const en = (s.match(/[A-Za-z]/g) ?? []).length;
  return he >= en ? "he" : "en";
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Every model was overloaded or rate-limited. The message is what the bot shows. */
export class GeminiBusy extends Error {
  constructor() {
    super("Gemini עמוס כרגע (עומס זמני אצל גוגל). נסו לשלוח שוב בעוד דקה–שתיים.");
  }
}

const BUSY = new Set([429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Called before each retry so the bot can show it's still working. */
export type OnRetry = (attempt: number, total: number) => Promise<unknown> | void;

/**
 * Overload ("503 high demand") is common and short-lived: retry the main model, then try lighter ones.
 * Under load Gemini can also just hang, so every call has a time limit and all tries share one deadline
 * that ends well before Vercel stops the function (maxDuration 120s): the bot always gets to answer.
 * GEMINI_MODEL sets the main model; GEMINI_FALLBACK_MODELS (comma-separated) the backups.
 */
async function callGemini(key: string, body: string, budgetMs: number, onRetry?: OnRetry): Promise<Response> {
  const deadline = Date.now() + budgetMs;
  // a healthy answer takes a few seconds; text gets several short tries, media fewer long ones
  const perCall = budgetMs <= 45_000 ? 15_000 : 40_000;
  const main = process.env.GEMINI_MODEL || "gemini-3.6-flash";
  const backups = (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-flash-latest,gemini-flash-lite-latest")
    .split(",")
    .map((m) => m.trim())
    .filter((m) => m && m !== main);
  const tries: { model: string; wait: number }[] = [
    { model: main, wait: 0 },
    { model: main, wait: 2000 },
    ...backups.map((model) => ({ model, wait: 1000 })),
    { model: main, wait: 3000 },
  ];
  let last = "";
  for (const [i, t] of tries.entries()) {
    if (i > 0) await onRetry?.(i + 1, tries.length);
    if (t.wait) await sleep(t.wait);
    const left = deadline - Date.now();
    if (left < 5000) break;
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${t.model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(Math.min(left, perCall)),
      });
    } catch (e) {
      // timed out or the connection dropped: same as busy
      last = `${t.model} ${(e as Error).name}`;
      console.warn(`[gemini] try ${i + 1}: ${last}`);
      continue;
    }
    if (res.ok) return res;
    last = `${t.model} ${res.status} ${(await res.text()).slice(0, 300)}`;
    console.warn(`[gemini] try ${i + 1}: ${last}`);
    const isBackup = t.model !== main;
    // a backup that doesn't exist for this key (404/400) is skipped; any other error on the main model is real
    if (!BUSY.has(res.status) && !(isBackup && (res.status === 404 || res.status === 400))) {
      throw new Error(`Gemini failed: ${last}`);
    }
  }
  console.error(`[gemini] gave up: ${last}`);
  throw new GeminiBusy();
}

/** Text has a plain fallback, so it waits less; screenshots and voice notes get most of the function's time. */
const BUDGET = { text: 45_000, media: 95_000 };

export async function extractReview(input: Input, onRetry?: OnRetry): Promise<Extracted> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (!("text" in input)) throw new Error("Reading screenshots and voice notes needs GEMINI_API_KEY.");
    return { quote: asSent(input.text), lang: guessLang(input.text), signature: null, isReview: true };
  }
  const parts: Part[] =
    "text" in input
      ? [{ text: `Forwarded message:\n<message>\n${input.text}\n</message>` }]
      : [
          { inlineData: { mimeType: input.mediaType, data: ("image" in input ? input.image : input.audio).toString("base64") } },
          { text: "image" in input ? "Screenshot of the client's message." : "Voice note from the client." },
        ];

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: "user", parts }],
    generationConfig: { responseMimeType: "application/json", responseJsonSchema: SCHEMA, temperature: 0 },
  });
  let res: Response;
  try {
    res = await callGemini(key, body, "text" in input ? BUDGET.text : BUDGET.media, onRetry);
  } catch (e) {
    // Gemini overloaded: a forwarded text still becomes a draft as-is (fix the name by replying to it).
    if (e instanceof GeminiBusy && "text" in input) {
      return { quote: asSent(input.text), lang: guessLang(input.text), signature: null, isReview: true };
    }
    throw e;
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  const cand = data.candidates?.[0];
  const text = cand?.content?.parts?.map((p) => p.text ?? "").join("");
  if (!text) throw new Error(`Gemini returned no text (${data.promptFeedback?.blockReason ?? cand?.finishReason ?? "unknown"}).`);
  const ex = JSON.parse(text) as Extracted;
  // a forwarded text is the couple's message itself: it goes on the site exactly as sent, Gemini only reads names / language
  return "text" in input ? { ...ex, quote: asSent(input.text) } : ex;
}
