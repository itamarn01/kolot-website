"use client";

import { useEffect, useRef, useState } from "react";

export type StepsCopy = {
  go: string;
  copyOnly: string;
  copied: string;
  failed: string;
  steps: [string, string, string];
  yours: string;
  edit: string;
  done: string;
  reset: string;
};

/** Copies inside the click itself (Safari only allows it there); the old execCommand route covers older phones and in-app browsers. */
function copyText(text: string): Promise<boolean> {
  const legacy = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      /* ignore */
    }
    ta.remove();
    return ok;
  };
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, legacy);
  return Promise.resolve(legacy());
}

/**
 * The one big button: copies the couple's own words and opens Google's review form in a new tab,
 * so this page (and its steps) is still there when they come back.
 * Their message sits below it and can be edited first: whatever is in the box is what gets copied.
 */
export default function GoogleReviewSteps({
  text: original,
  lang,
  who,
  href,
  t,
}: {
  text: string;
  lang: string;
  who?: string;
  href: string;
  t: StepsCopy;
}) {
  const [text, setText] = useState(original);
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const action = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const copy = () => void copyText(text).then((ok) => setState(ok ? "copied" : "failed"));

  // the box grows with the text, so the whole message stays in view while editing
  const fit = () => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  useEffect(() => {
    if (!editing) return;
    fit();
    const el = box.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length); // cursor at the end, ready to add a line
  }, [editing]);

  const change = (v: string) => {
    setText(v);
    setState("idle"); // what was copied before is no longer what's in the box
    fit();
  };
  // done editing: back up to the button, which now copies the new text
  const done = () => {
    setEditing(false);
    action.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const rtl = lang === "he";

  return (
    <>
      <div className="kh-ask__action" data-state={state} ref={action}>
        <a className="kh-btn kh-btn--primary kh-ask__go" href={href} target="_blank" rel="noopener" onClick={copy}>
          <span aria-hidden>★</span>
          {t.go}
        </a>
        <p className="kh-ask__status" role="status">
          {state === "copied" ? t.copied : state === "failed" ? t.failed : ""}
        </p>
        <ol className="kh-ask__steps">
          {t.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <button type="button" className="kh-ask__copy" onClick={copy}>
          {t.copyOnly}
        </button>
      </div>

      <figure className="kh-ask__quote" data-editing={editing || undefined}>
        <div className="kh-ask__quote-head">
          <p className="kh-label kh-muted">{t.yours}</p>
          {!editing && (
            <button type="button" className="kh-ask__edit" onClick={() => setEditing(true)}>
              <span aria-hidden>✎</span> {t.edit}
            </button>
          )}
        </div>
        {editing ? (
          <textarea
            ref={box}
            className="kh-ask__box"
            lang={lang}
            dir={rtl ? "rtl" : "ltr"}
            value={text}
            onChange={(e) => change(e.target.value)}
            aria-label={t.yours}
          />
        ) : (
          <blockquote lang={lang} dir={rtl ? "rtl" : "ltr"}>
            {text}
          </blockquote>
        )}
        {editing && (
          <div className="kh-ask__edit-bar">
            <button type="button" className="kh-btn kh-btn--outline kh-ask__done" onClick={done}>
              {t.done}
            </button>
            {text !== original && (
              <button type="button" className="kh-ask__copy" onClick={() => change(original)}>
                {t.reset}
              </button>
            )}
          </div>
        )}
        {who && (
          <figcaption lang={lang} dir={rtl ? "rtl" : "ltr"}>
            {who}
          </figcaption>
        )}
      </figure>
    </>
  );
}
