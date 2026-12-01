import { InquireButton } from "../home/Interactive";
import Motion from "../home/Motion";
import { SiteFooter, SiteHeader, type LangLink } from "../home/Shell";
import { WW_COPY, WW_REVIEW, WW_ROUTES, type WwLang } from "@/lib/worldwide";
import Events from "./Events";
import HeroLoop from "./HeroLoop";
import "../home/home.css";
import "./worldwide.css";

/** Languages of this page. English also links back to the Hebrew site, which has no version of the page. */
const LANGS: Record<WwLang, LangLink[]> = {
  en: [
    { href: WW_ROUTES.fr, hrefLang: "fr", short: "FR", label: "Français" },
    { href: "/", hrefLang: "he", short: "עב", label: "עברית" },
  ],
  fr: [{ href: WW_ROUTES.en, hrefLang: "en", short: "EN", label: "English" }],
};

/** Headline text with the word KOLOT replaced by the logo. */
function withLogo(text: string) {
  const [before, after] = text.split("KOLOT");
  if (after === undefined) return text;
  return (
    <>
      {before}
      <span className="ww-h1__brand">
        <img className="ww-h1__logo" src="/media/home/logo-header.svg" alt="KOLOT" width={96} height={76} />
        {after}
      </span>
    </>
  );
}

export default function WorldwidePage({ lang }: { lang: WwLang }) {
  const c = WW_COPY[lang];
  return (
    <div className="kh ww" dir="ltr" lang={lang}>
      <SiteHeader lang={lang} langs={LANGS[lang]} />

      <main id="main">
        {/* ---------------------------------------------------------- hero */}
        <section className="kh-hero ww-hero">
          <HeroLoop />
          <div className="kh-hero__overlay" aria-hidden />
          <div className="kh-hero__content">
            <p className="kh-label kh-accent ww-hero__eyebrow">{c.eyebrow}</p>
            <h1 className={`ww-h1 ww-h1--${lang}`}>
              {c.h1.map((line, i) => (
                <span key={i} className={i ? "ww-h1__line kh-accent" : "ww-h1__line"}>
                  <span>{withLogo(line[0])}</span> <span>{withLogo(line[1])}</span>
                </span>
              ))}
            </h1>
            <p className="kh-hero__sub">{c.sub}</p>
            <div className="kh-hero__ctas">
              <InquireButton>{c.plan}</InquireButton>
              <a className="kh-btn kh-btn--outline" href="#moments">
                {c.watch}
              </a>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- tour */}
        <section className="kh-sec ww-tour" id="moments">
          <div className="kh-wrap">
            <p className="kh-label kh-accent">{c.tourEyebrow}</p>
            <h2 className="kh-display-l kh-title">{c.tourTitle}</h2>
          </div>
          <Events lang={lang} />
        </section>

        {/* --------------------------------------------------------- sound */}
        <section className="kh-sec ww-sound" id="sound">
          <div className="kh-wrap">
            <p className="kh-label">{c.soundEyebrow}</p>
            <h2 className={`kh-display-l ww-sound__h ww-sound__h--${lang}`}>
              <span className="kh-line">{c.soundTitle[0]}</span>
              <span className="kh-line">{c.soundTitle[1]}</span>
            </h2>
            <div className="ww-sound__cols">
              <p className="kh-body-l">{c.soundText}</p>
              <div>
                <p className="kh-label">{c.plannersEyebrow}</p>
                <p className="kh-body-l">{c.plannersText}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------- line-up */}
        <section className="kh-sec ww-line" id="lineup">
          <div className="kh-wrap">
            <p className="kh-label kh-accent">{c.lineEyebrow}</p>
            <h2 className="kh-display-l kh-title">{c.lineTitle}</h2>
            <p className="kh-body ww-soft">{c.lineText}</p>
            <div className="ww-bands">
              {c.bands.map((b) => (
                <div key={b.n} className="ww-band" data-reveal="up">
                  <p className="ww-band__n">
                    <strong>{b.n}</strong> <span>{c.musicians}</span>
                  </p>
                  <ul>
                    {b.players.map((p) => (
                      <li key={p} className={p.startsWith("+") ? "kh-accent" : undefined}>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="ww-add__t">{c.addTitle}</p>
            <ul className="ww-add">
              {c.adds.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* -------------------------------------------------------- review */}
        <section className="kh-sec ww-review" id="review">
          <figure className="kh-wrap">
            <p className="kh-label kh-accent">{c.reviewEyebrow}</p>
            <blockquote lang="en">
              <p className="ww-review__q">
                {WW_REVIEW.quote.map((l, i, all) => (
                  <span key={l}>
                    {i === 0 && "“"}
                    {l}
                    {i === all.length - 1 && "”"}{" "}
                  </span>
                ))}
              </p>
              <p className="kh-body-l ww-soft">“{WW_REVIEW.more}”</p>
            </blockquote>
            <figcaption className="kh-accent">{WW_REVIEW.who[lang]}</figcaption>
            <a className="kh-btn kh-btn--outline" href={WW_REVIEW.reel} target="_blank" rel="noopener noreferrer">
              {c.reviewCta}
            </a>
          </figure>
        </section>
      </main>

      <SiteFooter lang={lang} cta={{ eyebrow: c.ctaEyebrow, title: c.ctaTitle, text: c.ctaText, button: c.ctaButton, whatsapp: true }} />
      <Motion />
    </div>
  );
}
