"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { EVENTS, WW_COPY, type Slide, type WwEvent, type WwLang } from "@/lib/worldwide";
import { InquireButton } from "../home/Interactive";

/**
 * The tour list: every event is a row that opens like an accordion (one at a time) into its story
 * beside a carousel of photos and clips. Photos and clips are black and white until hovered or played.
 */

const M = "/media/worldwide";
const OPEN_MS = 700; // matches the CSS transition
const reduced = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-no-motion"));

/* ------------------------------------------------------------ one slide */

/** "Jewish wedding, Florence": added to every photo's description so it says where it was taken. */
function placeOf(ev: WwEvent, lang: WwLang) {
  const kind = lang === "fr" ? ev.kind.fr.charAt(0).toLowerCase() + ev.kind.fr.slice(1) : ev.kind.en;
  return `${kind}, ${ev.city[lang]}`;
}

function SlideView({ s, lang, live, onLive, open, place }: { s: Slide; lang: WwLang; live: boolean; onLive: (on: boolean) => void; open: boolean; place: string }) {
  const c = WW_COPY[lang];
  const ref = useRef<HTMLVideoElement>(null);
  const seen = useRef(false);

  // clips loop silently while they are on screen
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        seen.current = e.isIntersecting;
        if (e.isIntersecting && !reduced()) v.play().catch(() => {});
        if (!e.isIntersecting) v.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !live;
    if (live) v.play().catch(() => onLive(false));
    else if (reduced() || !seen.current) v.pause();
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (!live) v.currentTime = 0;
    onLive(!live);
  };

  return (
    <figure className={`ww-slide${live ? " is-live" : ""}`} style={{ aspectRatio: `${s.w} / ${s.h}` }}>
      {s.clip ? (
        <video ref={ref} src={`${M}/${s.id}.mp4`} poster={`${M}/${s.id}.webp`} muted loop playsInline preload="none" aria-label={`${s.cap[lang]} – ${place}`} />
      ) : (
        <img src={`${M}/${s.id}.webp`} alt={`${s.cap[lang]} – ${place}`} width={s.w} height={s.h} draggable={false} decoding="async" />
      )}
      {s.sound && (
        <button type="button" className="ww-play" aria-pressed={live} aria-label={`${live ? c.stopSound : c.playSound}: ${s.cap[lang]}`} onClick={toggle} tabIndex={open ? 0 : -1}>
          <svg viewBox="0 0 56 56" aria-hidden>
            {live ? <path d="M21 19h5v18h-5zM30 19h5v18h-5z" /> : <path d="M23 18l16 10-16 10z" />}
          </svg>
        </button>
      )}
      {s.ig && !s.clip && (
        // a reel whose video Instagram doesn't give us: its cover, opening Instagram
        <a className="ww-cover" href={s.ig} target="_blank" rel="noopener noreferrer" draggable={false} tabIndex={open ? 0 : -1} aria-label={`${c.onInstagram}: ${s.cap[lang]}`} />
      )}
      {s.ig && (
        <a className="ww-ig" href={s.ig} target="_blank" rel="noopener noreferrer" draggable={false} tabIndex={open ? 0 : -1} aria-label={`${c.onInstagram}: ${s.cap[lang]}`}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle className="ww-ig__dot" cx="17.4" cy="6.6" r="1.1" />
          </svg>
          <span>{c.onInstagram}</span>
        </a>
      )}
    </figure>
  );
}

/* ------------------------------------------------------------ carousel */

function Carousel({ ev, lang, open, live, setLive }: { ev: WwEvent; lang: WwLang; open: boolean; live: string | null; setLive: (id: string | null) => void }) {
  const c = WW_COPY[lang];
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const n = ev.slides.length;

  const offsets = () => {
    const t = track.current;
    if (!t) return [];
    const first = (t.firstElementChild as HTMLElement).offsetLeft;
    return Array.from(t.children).map((el) => (el as HTMLElement).offsetLeft - first);
  };

  const sync = useCallback(() => {
    const t = track.current;
    if (!t) return;
    if (t.scrollLeft >= t.scrollWidth - t.clientWidth - 4 && t.scrollLeft > 4) return setI(n - 1);
    let best = 0;
    let d = Infinity;
    offsets().forEach((x, k) => {
      const dx = Math.abs(x - t.scrollLeft);
      if (dx < d) [d, best] = [dx, k];
    });
    setI(best);
  }, [n]);

  // the slide an arrow is heading to: quick clicks count from there, and slides that can't reach the edge still get their turn
  const want = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  const onScroll = () => {
    if (want.current === null) return sync();
    clearTimeout(settle.current);
    settle.current = setTimeout(() => (want.current = null), 180);
  };
  const go = (d: 1 | -1) => {
    const t = track.current;
    if (!t) return;
    const to = ((want.current ?? i) + d + n) % n;
    want.current = to;
    setI(to);
    t.scrollTo({ left: Math.min(offsets()[to] ?? 0, t.scrollWidth - t.clientWidth), behavior: reduced() ? "auto" : "smooth" });
    clearTimeout(settle.current);
    settle.current = setTimeout(() => (want.current = null), 900);
  };

  // mouse drag (touch screens scroll natively)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || (e.target as Element).closest("button, .ww-ig")) return;
    want.current = null;
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) > 4) {
      g.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.classList.add("is-drag");
    }
    if (g.moved) e.currentTarget.scrollLeft = g.left - dx;
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.currentTarget;
    const g = drag.current;
    drag.current = null;
    if (!g?.moved) return;
    const dir = t.scrollLeft - g.left;
    const xs = offsets();
    // settle on the next slide in the direction of the drag
    const to = dir > 0 ? xs.find((v) => v >= t.scrollLeft - 60) : [...xs].reverse().find((v) => v <= t.scrollLeft + 60);
    t.scrollTo({ left: Math.min(to ?? 0, t.scrollWidth - t.clientWidth), behavior: reduced() ? "auto" : "smooth" });
    setTimeout(() => t.classList.remove("is-drag"), 450);
  };

  return (
    <div className="ww-car" role="group" aria-roledescription="carousel" aria-label={c.gallery(ev.city[lang])}>
      <div ref={track} className="ww-track" onScroll={onScroll} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} tabIndex={open ? 0 : -1}>
        {ev.slides.map((s) => (
          <SlideView key={s.id} s={s} lang={lang} open={open} place={placeOf(ev, lang)} live={live === s.id} onLive={(on) => setLive(on ? s.id : null)} />
        ))}
      </div>
      <div className="ww-ctl">
        <p className="ww-ctl__cap" aria-live="polite">
          {ev.slides[i].cap[lang]}
        </p>
        <p className="ww-ctl__n">
          {i + 1} / {n}
        </p>
        <button type="button" className="ww-arrow" aria-label={c.prev} onClick={() => go(-1)}>
          <svg viewBox="0 0 48 48" aria-hidden>
            <path d="M27 16l-8 8 8 8" />
          </svg>
        </button>
        <button type="button" className="ww-arrow" aria-label={c.next} onClick={() => go(1)}>
          <svg viewBox="0 0 48 48" aria-hidden>
            <path d="M21 16l8 8-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ accordion */

export default function Events({ lang }: { lang: WwLang }) {
  const c = WW_COPY[lang];
  const [open, setOpen] = useState<string | null>(EVENTS[0].key);
  const [armed, setArmed] = useState<string[]>([EVENTS[0].key]); // media loads the first time an event opens
  const [live, setLive] = useState<string | null>(null); // the clip playing with sound
  const root = useRef<HTMLDivElement>(null);
  const glide = useRef(0);

  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  /**
   * Opening a row closes the one above it, which would drag the page up. While both animate,
   * the clicked row is steered to just under the header. Any wheel or touch from the visitor wins.
   */
  const steer = (key: string) => {
    const row = root.current?.querySelector<HTMLElement>(`[data-ev="${key}"]`);
    if (!row) return;
    cancelAnimationFrame(glide.current);
    const from = row.getBoundingClientRect().top;
    const header = window.matchMedia("(max-width: 1023px)").matches ? 72 : 84;
    const t0 = performance.now();
    const still = reduced();
    let stop = false;
    const cancel = () => {
      stop = true;
      off();
    };
    const off = () => {
      removeEventListener("wheel", cancel);
      removeEventListener("touchstart", cancel);
      removeEventListener("keydown", cancel);
    };
    addEventListener("wheel", cancel, { passive: true });
    addEventListener("touchstart", cancel, { passive: true });
    addEventListener("keydown", cancel);
    const tick = (now: number) => {
      if (stop) return;
      const p = still ? 1 : Math.min(1, (now - t0) / OPEN_MS);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const want = from + (header - from) * e;
      window.scrollBy({ top: row.getBoundingClientRect().top - want, behavior: "instant" as ScrollBehavior });
      // a few frames more than the transition, so the end position is exact
      if (now - t0 < (still ? 80 : OPEN_MS + 80)) glide.current = requestAnimationFrame(tick);
      else off();
    };
    glide.current = requestAnimationFrame(tick);
  };

  const toggle = (key: string) => {
    setLive(null);
    if (open === key) {
      // closing: bring the row back into view if its top has scrolled away
      const row = root.current?.querySelector<HTMLElement>(`[data-ev="${key}"]`);
      setOpen(null);
      if (row && row.getBoundingClientRect().top < 60) steer(key);
      return;
    }
    setArmed((a) => (a.includes(key) ? a : [...a, key]));
    setOpen(key);
    steer(key);
  };

  return (
    <div className="ww-list" ref={root}>
      {EVENTS.map((ev, k) => {
        const on = open === ev.key;
        const nextEv = EVENTS[k + 1];
        return (
          <div key={ev.key} className={`ww-item${on ? " is-open" : ""}`} data-ev={ev.key}>
            <h3 className="ww-item__h">
              <button type="button" className="ww-row" id={`ww-${ev.key}-b`} aria-expanded={on} aria-controls={`ww-${ev.key}`} onClick={() => toggle(ev.key)}>
                <span className="ww-city">{ev.city[lang]}</span>{" "}
                {ev.slides[0] && <img className="ww-row__peek" src={`${M}/${ev.slides[0].id}.webp`} alt="" loading="lazy" aria-hidden />}
                <span className="ww-row__country">
                  {ev.kind[lang]}
                  {ev.country[lang] !== ev.city[lang] && <> · {ev.country[lang]}</>}
                </span>
                <svg className="ww-toggle" viewBox="0 0 40 40" aria-hidden>
                  <circle cx="20" cy="20" r="19.25" />
                  <path d="M13 20h14" />
                  <path className="ww-toggle__v" d="M20 13v14" />
                </svg>
              </button>
            </h3>
            <div className="ww-panel" id={`ww-${ev.key}`} role="region" aria-labelledby={`ww-${ev.key}-b`} inert={!on}>
              <div className="ww-panel__clip">
                <div className="ww-panel__in">
                  <div className="ww-story">
                    <p className="kh-label kh-accent">{ev.couple}</p>
                    <p className="ww-story__lead">{ev.lead[lang]}</p>
                    {ev.text[lang].map((p) => (
                      <p key={p} className="ww-story__p">
                        {p}
                      </p>
                    ))}
                    <dl className="ww-credits">
                      {ev.credits.map((x) => (
                        <div key={x.label.en}>
                          <dt>{x.label[lang]}</dt>
                          <dd>{x.value[lang]}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  {armed.includes(ev.key) && ev.slides.length > 0 ? <Carousel ev={ev} lang={lang} open={on} live={live} setLive={setLive} /> : <div className="ww-car" />}
                  <div className="ww-foot">
                    <button type="button" className="kh-link" onClick={() => toggle(ev.key)}>
                      {c.close} <span aria-hidden>×</span>
                    </button>
                    {nextEv && (
                      <button type="button" className="kh-link" onClick={() => toggle(nextEv.key)}>
                        {c.nextEvent}
                        {lang === "fr" ? "\u00a0: " : ": "}
                        {nextEv.city[lang]} <span aria-hidden>↓</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div className="ww-item">
        <InquireButton className="ww-row">
          <span className="ww-city">{c.yourCity}</span>
          <span className="ww-row__country">{c.nextStop}</span>
          <svg className="ww-toggle" viewBox="0 0 40 40" aria-hidden>
            <circle cx="20" cy="20" r="19.25" />
            <path d="M17 13l7 7-7 7" />
          </svg>
        </InquireButton>
      </div>
    </div>
  );
}
