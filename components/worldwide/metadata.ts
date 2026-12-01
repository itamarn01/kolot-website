import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { WW_COPY, WW_MEDIA, WW_ROUTES, type WwLang } from "@/lib/worldwide";

/** Metadata of the Worldwide page (English and French only). */
export function worldwideMetadata(lang: WwLang): Metadata {
  const c = WW_COPY[lang];
  const url = SITE_URL + WW_ROUTES[lang];
  return {
    title: c.metaTitle,
    description: c.metaDesc,
    alternates: { canonical: url, languages: { en: SITE_URL + WW_ROUTES.en, fr: SITE_URL + WW_ROUTES.fr, "x-default": SITE_URL + WW_ROUTES.en } },
    openGraph: {
      type: "website",
      url,
      title: c.metaTitle,
      description: c.metaDesc,
      siteName: "KOLOT",
      locale: lang === "fr" ? "fr_FR" : "en_US",
      images: [{ url: WW_MEDIA.og, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
