import { CONTACT, GOOGLE_PLACE_ID, SITE_URL } from "./site";

/**
 * KOLOT for search engines and AI assistants: one node, on every page (RootShell).
 * Other structured data (e.g. the Worldwide FAQ) points to it by its @id.
 */
export const BAND_ID = `${SITE_URL}/#band`;

export const BAND_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  "@id": BAND_ID,
  name: "KOLOT",
  alternateName: ["קולות", "להקת קולות", "KOLOT Band"],
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/media/kolot-logo-03.svg`,
  image: `${SITE_URL}/media/worldwide/og.jpg`,
  description:
    "KOLOT (קולות) is an Israeli live band and DJ for weddings, Jewish weddings, bar and bat mitzvahs and corporate events. Based in Israel and performing worldwide, with 1,500+ weddings and events since 2009.",
  foundingDate: "2009",
  foundingLocation: { "@type": "Place", name: "Israel" },
  areaServed: ["Israel", "Worldwide"],
  genre: ["Wedding band", "Jewish wedding music", "Israeli music", "Mizrahi", "Hasidic music", "Hora", "Party music"],
  telephone: "+972555081080",
  email: CONTACT.email,
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "booking",
    telephone: "+972555081080",
    email: CONTACT.email,
    url: "https://wa.me/972555081080",
    availableLanguage: ["Hebrew", "English", "French"],
  },
  sameAs: [
    CONTACT.facebook,
    CONTACT.instagram,
    CONTACT.youtube,
    `https://www.google.com/maps/search/?api=1&query=KOLOT&query_place_id=${GOOGLE_PLACE_ID}`,
  ],
};
