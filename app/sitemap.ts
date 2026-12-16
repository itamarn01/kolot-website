import type { MetadataRoute } from "next";
import { getAllPages } from "@/lib/content";
import { LEGAL_ROUTES } from "@/lib/legal";
import { WW_ROUTES } from "@/lib/worldwide";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = getAllPages()
    .filter((p) => !p.noindex)
    .map((p) => ({
      url: SITE_URL + encodeURI(p.route),
      changeFrequency: "monthly" as const,
      priority: p.route === "/" ? 1 : p.route === "/en/" ? 0.9 : 0.7,
    }));
  const legal = Object.values(LEGAL_ROUTES).flatMap((r) => [r.he, r.en]).map((u) => ({ url: SITE_URL + u, priority: 0.2 }));
  const intl = [WW_ROUTES.en, WW_ROUTES.fr].map((u) => ({ url: SITE_URL + u, changeFrequency: "monthly" as const, priority: 0.9 }));
  const more = ["/reviews/", "/en/reviews/", "/contact/", "/en/contact/"].map((u) => ({
    url: SITE_URL + u,
    changeFrequency: "monthly" as const,
    priority: u.includes("reviews") ? 0.6 : 0.5,
  }));
  return [...pages, ...intl, ...more, ...legal];
}
