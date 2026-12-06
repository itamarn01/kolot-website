import type { ReactNode } from "react";
import { fontVars } from "@/app/fonts";
import { ConsentProvider } from "./consent";
import AccessibilityWidget from "./AccessibilityWidget";
import RevealObserver from "./Reveal";
import SourceTracker from "./SourceTracker";
import LangHint from "./LangHint";
import { SITE_URL, UI } from "@/lib/site";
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
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "MusicGroup",
              "@id": `${SITE_URL}/#band`,
              name: "KOLOT",
              alternateName: "קולות",
              url: `${SITE_URL}/`,
              logo: `${SITE_URL}/media/kolot-logo-03.svg`,
              email: "kolotmusic@gmail.com",
              telephone: "+972555081080",
              genre: ["Wedding band", "Hasidic", "Israeli", "Pop"],
              sameAs: ["https://www.facebook.com/kolotband", "https://www.instagram.com/kolotband/", "https://www.youtube.com/user/kolotMusic"],
            }),
          }}
        />
      </body>
    </html>
  );
}
