import { WW_ROUTES, WW_TEASER } from "@/lib/worldwide";
import type { Lang } from "@/lib/types";
import "./teaser.css";

/** Banner on the older pages, leading to the Worldwide page (English for Hebrew visitors too). */
export default function WorldwideTeaser({ lang }: { lang: Lang }) {
  const t = WW_TEASER[lang];
  return (
    <a className="ww-teaser" href={WW_ROUTES.en} dir={lang === "en" ? "ltr" : "rtl"} data-reveal="up">
      <span className="ww-teaser__bg" style={{ backgroundImage: 'url("/media/gallery/kolot-401.jpg")' }} aria-hidden />
      <span className="ww-teaser__inner">
        <span className="ww-teaser__eyebrow">KOLOT WORLDWIDE</span>
        <span className="ww-teaser__title">{t.title}</span>
        <span className="ww-teaser__text">{t.text}</span>
        <span className="ww-teaser__cta">
          {t.cta} <i aria-hidden>→</i>
        </span>
      </span>
    </a>
  );
}
