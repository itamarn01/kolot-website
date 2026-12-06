import { InquireButton } from "../home/Interactive";
import Motion from "../home/Motion";
import { SiteFooter, SiteHeader, type LangLink } from "../home/Shell";
import { CONTACT, SITE_URL } from "@/lib/site";
import { WW_COPY, WW_MEDIA, WW_REVIEW, WW_ROUTES, type WwLang } from "@/lib/worldwide";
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

/** The band, this page and its FAQ, for search engines and AI assistants. The FAQ is the one shown on the page. */
function jsonLd(lang: WwLang) {
  const c = WW_COPY[lang];
  const page = SITE_URL + WW_ROUTES[lang];
  const band = `${SITE_URL}/#band`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MusicGroup",
        "@id": band,
        name: "KOLOT",
        alternateName: "קולות",
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/media/kolot-logo-03.svg`,
        image: SITE_URL + WW_MEDIA.og,
        description: c.schemaDesc,
        genre: ["Jewish wedding music", "Israeli music", "Mizrahi", "Hasidic music", "Hora", "Party music"],
        foundingLocation: { "@type": "Place", name: "Israel" },
        areaServed: ["Israel", "Worldwide"],
        telephone: "+972555081080",
        email: CONTACT.email,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "booking",
          telephone: "+972555081080",
          email: CONTACT.email,
          url: "https://wa.me/972555081080",
          availableLanguage: ["English", "Hebrew", "French"],
        },
        sameAs: [CONTACT.instagram, CONTACT.youtube, CONTACT.facebook],
      },
      {
        "@type": "WebPage",
        "@id": `${page}#webpage`,
        url: page,
        name: c.metaTitle,
        description: c.metaDesc,
        inLanguage: lang,
        about: { "@id": band },
      },
      {
        "@type": "FAQPage",
        "@id": `${page}#faq`,
        inLanguage: lang,
        mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}

export default function WorldwidePage({ lang }: { lang: WwLang }) {
  const c = WW_COPY[lang];
  return (
    <div className="kh ww" dir="ltr" lang={lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)).replace(/</g, "\\u003c") }} />
      <SiteHeader lang={lang} langs={LANGS[lang]} />

      <main id="main">
        {/* ---------------------------------------------------------- hero */}
        <section className="kh-hero ww-hero">
          <HeroLoop alt={c.heroAlt} />
          <div className="kh-hero__overlay" aria-hidden />
          <div className="kh-hero__content">
            <p className="kh-label kh-accent ww-hero__eyebrow">{c.eyebrow}</p>
            <h1 className={`ww-h1 ww-h1--${lang}`}>
              {c.h1.map((line, i) => (
                <span key={i} className={i ? "ww-h1__line kh-accent" : "ww-h1__line"}>
                  <span>{withLogo(line[0])}</span> <span>{withLogo(line[1])}</span>{" "}
                </span>
              ))}
            </h1>
            <p className="kh-hero__sub">{c.sub}</p>
            <p className="kh-label kh-accent ww-hero__stat">{c.stat}</p>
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
            <p className="kh-display-l kh-title">{c.tourTitle}</p>
            <h2 className="kh-display-m ww-h2">{c.tourH2}</h2>
          </div>
          <Events lang={lang} />
        </section>

        {/* ---------------------------------------------------- repertoire */}
        <section className="kh-sec ww-rep" id="repertoire">
          <div className="kh-wrap">
            <p className="kh-label kh-accent">{c.repEyebrow}</p>
            <p className="kh-display-l kh-title">{c.repTitle}</p>
            <h2 className="kh-display-m ww-h2">{c.repH2}</h2>
            <p className="kh-body-l ww-soft ww-rep__text">{c.repText}</p>
            <ul className="ww-add">
              {c.repItems.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* --------------------------------------------------------- sound */}
        <section className="kh-sec ww-sound" id="sound">
          <div className="kh-wrap">
            <p className="kh-label">{c.soundEyebrow}</p>
            <p className={`kh-display-l ww-sound__h ww-sound__h--${lang}`}>
              <span className="kh-line">{c.soundTitle[0]}</span>
              <span className="kh-line">{c.soundTitle[1]}</span>
            </p>
            <h2 className="kh-display-m ww-h2 ww-sound__h2">{c.soundH2}</h2>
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
            <p className="kh-display-l kh-title">{c.lineTitle}</p>
            <h2 className="kh-display-m ww-h2">{c.lineH2}</h2>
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
            <p className="kh-body ww-soft ww-price">{c.price}</p>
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

        {/* ----------------------------------------------------------- faq */}
        <section className="kh-sec ww-faq" id="faq">
          <div className="kh-wrap">
            <p className="kh-label kh-accent">{c.faqEyebrow}</p>
            <p className="kh-display-l kh-title">{c.faqTitle}</p>
            <h2 className="kh-display-m ww-h2">{c.faqH2}</h2>
            <div className="ww-faq__list">
              {c.faq.map((f) => (
                <details key={f.q} className="ww-faq__item">
                  <summary>
                    <h3 className="ww-faq__q">{f.q}</h3>
                    <svg className="ww-toggle" viewBox="0 0 40 40" aria-hidden>
                      <circle cx="20" cy="20" r="19.25" />
                      <path d="M13 20h14" />
                      <path className="ww-toggle__v" d="M20 13v14" />
                    </svg>
                  </summary>
                  <p className="kh-body-l ww-soft ww-faq__a">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter lang={lang} cta={{ eyebrow: c.ctaEyebrow, title: c.ctaTitle, h2: c.ctaH2, text: c.ctaText, button: c.ctaButton, whatsapp: true, contacts: true }} />
      <Motion />
    </div>
  );
}
