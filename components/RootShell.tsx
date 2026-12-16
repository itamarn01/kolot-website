import type { ReactNode } from "react";
import { fontVars } from "@/app/fonts";
import { ConsentProvider } from "./consent";
import AccessibilityWidget from "./AccessibilityWidget";
import RevealObserver from "./Reveal";
import SourceTracker from "./SourceTracker";
import LangHint from "./LangHint";
import { UI } from "@/lib/site";
import { BAND_SCHEMA } from "@/lib/schema";
import type { UiLang } from "@/lib/types";

const HTML_LANG: Record<UiLang, string> = { he: "he-IL", en: "en-US", fr: "fr-FR" };

/** Shared <html>/<body> for the Hebrew, English and French root layouts. */
export default function RootShell({ lang, children }: { lang: UiLang; children: ReactNode }) {
  return (
    // The original site renders both languages with an RTL page structure; English text blocks set dir="ltr" themselves.
    <html lang={HTML_LANG[lang]} dir="rtl" className={fontVars}>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body>. */}
      <body id="top" suppressHydrationWarning>
        <a className="skip-link" href="#main">
          {lang === "fr" ? "Aller au contenu principal" : UI[lang].skip}
        </a>
        <ConsentProvider lang={lang}>
          {children}
          <AccessibilityWidget lang={lang} />
        </ConsentProvider>
        <RevealObserver />
        <SourceTracker />
        <LangHint lang={lang} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(BAND_SCHEMA).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
