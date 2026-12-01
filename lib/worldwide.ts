import mediaJson from "@/content/worldwide-media.json";
import type { Lang } from "./types";

/**
 * KOLOT Worldwide: the page for couples and planners who take the band abroad.
 * English and French only (no Hebrew version). Copy and layout come from the Figma file
 * ("Worldwide · Desktop · EN / FR").
 */
export type WwLang = "en" | "fr";
export const WW_ROUTES: Record<WwLang, string> = { en: "/en/international/", fr: "/fr/international/" };

const M = "/media/worldwide";
export const WW_MEDIA = {
  heroDesktop: `${M}/hero-desktop.mp4`,
  heroMobile: `${M}/hero-mobile.mp4`,
  posterDesktop: `${M}/hero-desktop.webp`,
  posterMobile: `${M}/hero-mobile.webp`,
  og: `${M}/og.jpg`,
};

type T2 = Record<WwLang, string>;

/** `id` = file name in /media/worldwide. A clip has an .mp4 (poster = the .webp); `sound` adds the play button. */
export type Slide = { id: string; w: number; h: number; clip?: boolean; sound?: boolean; /** the post on Instagram */ ig?: string; cap: T2 };

/** Photos and clips per event, made from the Drive folder by `npm run worldwide` (scripts/worldwide-media.py). */
const media = mediaJson as Record<"florence" | "new-york" | "california" | "france", Slide[]>;

export type WwEvent = {
  key: string;
  city: T2;
  country: T2;
  /** first names only */
  couple: string;
  lead: T2;
  text: Record<WwLang, string[]>;
  credits: { label: T2; value: T2 }[];
  slides: Slide[];
};

const same = (s: string): T2 => ({ en: s, fr: s });
const WITH = { en: "With", fr: "Avec" };
const VENUE = { en: "Venue", fr: "Lieu" };
const PRODUCTION = same("Production");

export const EVENTS: WwEvent[] = [
  {
    key: "florence",
    city: same("Florence"),
    country: { en: "Italy", fr: "Italie" },
    couple: "Robert & Ellie",
    lead: {
      en: "Robert and Ellie came from Los Angeles to get married in Florence, among the palaces and views of old Italy.",
      fr: "Robert et Ellie sont venus de Los Angeles se marier à Florence, entre palais anciens et paysages de l’Italie historique.",
    },
    text: {
      en: [
        "We were with them all weekend: Shabbat at a beautiful hotel on the banks of the Arno, then a spectacular gala at Palazzo Borghese.",
        "The chuppah was in the Great Synagogue of Florence. Its cornerstone came from Jerusalem, its doors opened in 1882, and it survived the mines the Nazis left behind. That day it was filled with white flowers and live music.",
        "And then a dream of a party at Villa Corsini, a Medici villa in the Chianti hills, where we kept the dance floor on fire until the small hours.",
      ],
      fr: [
        "Nous avons passé tout le week-end avec eux : Chabbat dans un superbe hôtel au bord de l’Arno, puis un gala spectaculaire au Palazzo Borghese.",
        "La houppa a eu lieu à la Grande Synagogue de Florence. Sa première pierre est venue de Jérusalem, elle a ouvert ses portes en 1882 et elle a survécu aux mines laissées par les nazis. Ce jour-là, elle était remplie de fleurs blanches et de musique.",
        "Et pour finir, une fête de rêve à la Villa Corsini, villa des Médicis sur les collines du Chianti, où nous avons mis le feu à la piste jusqu’au bout de la nuit.",
      ],
    },
    credits: [
      { label: WITH, value: same("Symphonia - Ely Katz") },
      { label: PRODUCTION, value: { en: "Ruth Minkovich, elite kosher events", fr: "Ruth Minkovich, événements casher d’exception" } },
      { label: { en: "Sound", fr: "Son" }, value: same("JD Events") },
    ],
    slides: media["florence"],
  },
  {
    key: "new-york",
    city: same("New York"),
    country: { en: "USA", fr: "États-Unis" },
    couple: "Brooke & Isaac",
    lead: {
      en: "Brooke and Isaac, a wonderful couple from New York, got married at the Waldorf Astoria, right in the center of the world.",
      fr: "Brooke et Isaac, un couple adorable de New York, se sont mariés au Waldorf Astoria, en plein centre du monde.",
    },
    text: {
      en: [
        "First a warm family Shabbat in Riverdale. Then a dream wedding in one of the most famous ballrooms in the city, produced to perfection by the global team at EKS.",
        "We brought the Israeli experience and the Israeli groove to the Waldorf Astoria.",
      ],
      fr: [
        "D’abord un Chabbat chaleureux et familial à Riverdale. Puis un mariage de rêve dans l’une des salles les plus célèbres de la ville, orchestré à la perfection par l’équipe internationale d’EKS.",
        "Nous avons apporté l’énergie et le groove israéliens au Waldorf Astoria.",
      ],
    },
    credits: [
      { label: VENUE, value: same("Waldorf Astoria New York") },
      { label: PRODUCTION, value: same("EKS") },
    ],
    slides: media["new-york"],
  },
  {
    key: "california",
    city: { en: "California", fr: "Californie" },
    country: { en: "USA", fr: "États-Unis" },
    couple: "Danielle & Matthew",
    lead: {
      en: "Danielle and Matthew from New York wanted the ultimate KOLOT experience: a dream destination wedding at Carmel Valley Ranch.",
      fr: "Danielle et Matthew, de New York, voulaient l’expérience KOLOT ultime : un mariage de rêve à Carmel Valley Ranch.",
    },
    text: {
      en: [
        "A meaningful chuppah with songs of the Land of Israel in fresh new arrangements. Then a wild party out on the golf lawns.",
        "We played the full repertoire: Jewish, Israeli classics and modern hits, and Top 40. The crowd simply refused to leave the dance floor until the small hours. An amazing production by the international Laurel & Rose team.",
      ],
      fr: [
        "Une houppa pleine de sens, avec des chants d’Eretz Israël dans des arrangements inédits. Puis une fête folle sur les pelouses du golf.",
        "Nous avons joué tout le répertoire : musique juive, classiques et tubes israéliens, Top 40. Personne n’a voulu quitter la piste avant le bout de la nuit. Une superbe production de l’équipe internationale de Laurel & Rose.",
      ],
    },
    credits: [
      { label: WITH, value: same("Symphonia - Ely Katz") },
      { label: VENUE, value: same("Carmel Valley Ranch") },
      { label: PRODUCTION, value: same("Laurel & Rose") },
    ],
    slides: media["california"],
  },
  {
    key: "france",
    city: same("France"),
    country: same("France"),
    couple: "Marc & Frederique",
    lead: {
      en: "Marc and Frederique, a stunning couple from New York, chose Château de Voisins in Saint-Hilarion for a spectacular destination wedding.",
      fr: "Marc et Frederique, un magnifique couple new-yorkais, ont choisi le Château de Voisins, à Saint-Hilarion, pour un mariage spectaculaire.",
    },
    text: {
      en: [
        "It began in the woods at the foot of the château, with a royal brass procession leading the way to the chuppah. The legendary Yossi Azulay sang the entrance songs, accompanied by strings.",
        "Then a wild party with KOLOT, Yossi Azulay and Shloimy Gertner, deep into the night.",
      ],
      fr: [
        "Tout a commencé dans le bois, au pied du château, avec une procession royale de cuivres jusqu’à la houppa. Le légendaire Yossi Azulay a chanté les entrées, accompagné par des cordes.",
        "Puis une fête folle avec KOLOT, Yossi Azulay et Shloimy Gertner, jusqu’au bout de la nuit.",
      ],
    },
    credits: [
      { label: VENUE, value: same("Château de Voisins") },
      { label: { en: "Vocals", fr: "Chant" }, value: same("Shloimy Gertner, Yossi Azulay") },
      { label: PRODUCTION, value: same("Guendalina Litta") },
    ],
    slides: media["france"],
  },
];

/** Dani & Matt, California (r011 in reviews.json), quoted word for word and never translated. */
export const WW_REVIEW = {
  quote: ["…you really just elevated", "our weekend beyond", "our wildest dreams."],
  more: "You really brought so much ruach, joy, spirit, Zionism, just love to our weekend.",
  who: { en: "Dani & Matt · California", fr: "Dani & Matt · Californie" },
  reel: "https://www.instagram.com/reel/Db3lzbftatf/",
};

export type WwCopy = {
  metaTitle: string;
  metaDesc: string;
  eyebrow: string;
  /** two headline lines, each in two halves (phones break between them); the word KOLOT is drawn as the logo */
  h1: [[string, string], [string, string]];
  sub: string;
  plan: string;
  watch: string;
  tourEyebrow: string;
  tourTitle: string;
  yourCity: string;
  nextStop: string;
  close: string;
  nextEvent: string;
  prev: string;
  next: string;
  playSound: string;
  stopSound: string;
  onInstagram: string;
  gallery: (city: string) => string;
  soundEyebrow: string;
  soundTitle: [string, string];
  soundText: string;
  plannersEyebrow: string;
  plannersText: string;
  lineEyebrow: string;
  lineTitle: string;
  lineText: string;
  musicians: string;
  bands: { n: number; players: string[] }[];
  addTitle: string;
  adds: string[];
  reviewEyebrow: string;
  reviewCta: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaText: string;
  ctaButton: string;
};

export const WW_COPY: Record<WwLang, WwCopy> = {
  en: {
    metaTitle: "KOLOT Worldwide | Live band for destination weddings and events",
    metaDesc:
      "The full KOLOT experience, anywhere in the world. Live band, singers, horns and DJ for weddings and events abroad: Florence, New York, California, France and your city.",
    eyebrow: "KOLOT WORLDWIDE",
    h1: [["The full KOLOT", "experience."], ["Anywhere", "in the world."]],
    sub: "Live band, singers, horns and DJ. For weddings and events anywhere in the world.",
    plan: "Plan your event",
    watch: "Watch the moments",
    tourEyebrow: "KOLOT ON TOUR",
    tourTitle: "Thank you for having us.",
    yourCity: "Your city?",
    nextStop: "Next stop",
    close: "Close",
    nextEvent: "Next",
    prev: "Previous",
    next: "Next",
    playSound: "Play with sound",
    stopSound: "Stop the sound",
    onInstagram: "Watch on Instagram",
    gallery: (c) => `Photos and videos from ${c}`,
    soundEyebrow: "SOUND, ANYWHERE",
    soundTitle: ["We travel light.", "We sound huge."],
    soundText: "We work directly with your local sound team and manage every detail, so all you hear is what matters: a perfect night.",
    plannersEyebrow: "Trusted by the leading planners & producers",
    plannersText: "Producing an event? We speak your language: run-of-show, technical crews and full coordination up to the first note.",
    lineEyebrow: "THE LINE-UP",
    lineTitle: "A line-up built around you.",
    lineText: "Live music at every stage: reception, ceremony, dinner and dancing.",
    musicians: "musicians",
    bands: [
      { n: 5, players: ["Singer", "Drums", "Bass", "Keyboard", "Sax"] },
      { n: 6, players: ["Singer", "Drums", "Bass", "Keyboard", "Sax", "+ Guitars"] },
      { n: 7, players: ["Singer", "Drums", "Bass", "Keyboard", "Sax", "Guitars", "+ Second singer"] },
    ],
    addTitle: "And you can add",
    adds: ["Local brass & percussion", "String quartet", "After party with the KOLOT DJ"],
    reviewEyebrow: "From California, with love",
    reviewCta: "Watch the reel",
    ctaEyebrow: "LET'S TALK",
    ctaTitle: "Where to?",
    ctaText: "Couple or production, tell us where and when and we'll come back with a tailored proposal.",
    ctaButton: "Check availability",
  },
  fr: {
    metaTitle: "KOLOT Worldwide | Groupe live pour mariages et événements à l’étranger",
    metaDesc:
      "Toute l’expérience KOLOT, partout dans le monde. Groupe live, chanteurs, cuivres et DJ pour vos mariages et événements : Florence, New York, Californie, France et chez vous.",
    eyebrow: "KOLOT WORLDWIDE",
    h1: [["Toute l’expérience", "KOLOT."], ["Partout", "dans le monde."]],
    sub: "Groupe live, chanteurs, cuivres et DJ. Pour vos mariages et événements, partout dans le monde.",
    plan: "Votre projet",
    watch: "Voir les moments",
    tourEyebrow: "KOLOT ON TOUR",
    tourTitle: "Merci pour l’invitation.",
    yourCity: "Chez vous ?",
    nextStop: "Prochaine étape",
    close: "Fermer",
    nextEvent: "Suivant",
    prev: "Précédent",
    next: "Suivant",
    playSound: "Lire avec le son",
    stopSound: "Couper le son",
    onInstagram: "Voir sur Instagram",
    gallery: (c) => `Photos et vidéos : ${c}`,
    soundEyebrow: "Le son, partout",
    soundTitle: ["On voyage léger.", "On sonne grand."],
    soundText:
      "Nous travaillons directement avec vos équipes son sur place et gérons chaque détail, pour que vous n’entendiez que l’essentiel : une soirée parfaite.",
    plannersEyebrow: "La confiance des plus grands organisateurs",
    plannersText:
      "Vous produisez un événement ? Nous parlons votre langue : déroulé, équipes techniques et coordination complète jusqu’à la première note.",
    lineEyebrow: "La formation",
    lineTitle: "Une formation sur mesure.",
    lineText: "De la musique live à chaque étape : accueil, cérémonie, dîner et danse.",
    musicians: "musiciens",
    bands: [
      { n: 5, players: ["Chanteur", "Batterie", "Basse", "Clavier", "Saxophone"] },
      { n: 6, players: ["Chanteur", "Batterie", "Basse", "Clavier", "Saxophone", "+ Guitares"] },
      { n: 7, players: ["Chanteur", "Batterie", "Basse", "Clavier", "Saxophone", "Guitares", "+ Deuxième chanteur"] },
    ],
    addTitle: "Et vous pouvez ajouter",
    adds: ["Cuivres et percussions locaux", "Quatuor à cordes", "After party avec le DJ de KOLOT"],
    reviewEyebrow: "De Californie, avec amour",
    reviewCta: "Voir le reel",
    ctaEyebrow: "Parlons-en",
    ctaTitle: "On va où ?",
    ctaText: "Couple ou production, dites-nous où et quand : nous revenons vers vous avec une proposition sur mesure.",
    ctaButton: "Disponibilités",
  },
};

/** Banner on the older pages that leads here. Hebrew visitors go to the English page too. */
export const WW_TEASER: Record<Lang, { title: string; text: string; cta: string }> = {
  en: { title: "Destination weddings & luxury events", text: "Florence · New York · California · France", cta: "Discover" },
  he: { title: "חתונות יעד ואירועי יוקרה", text: "פירנצה · ניו יורק · קליפורניה · צרפת", cta: "לגלות עוד" },
};
