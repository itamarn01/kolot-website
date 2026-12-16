import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Lang } from "@/lib/types";
import { REVIEWS, reviewWho, type Review } from "@/lib/reviews";
import { readFile } from "@/lib/bot/github";
import { GOOGLE_REVIEW_URL } from "@/lib/site";
import GoogleReviewSteps, { type StepsCopy } from "./GoogleReviewSteps";
import "./home.css";

/**
 * /r/<id> and /en/r/<id>: the page a couple gets on WhatsApp after their review is on the site.
 * One button copies their own words (edited here first if they like) and opens Google's review form; all that's left is stars, paste, post.
 * Google can't take pre-filled text or a review posted for someone else, so this is as short as it gets.
 */

const COPY: Record<Lang, StepsCopy & { title: string; eyebrow: string; text: string; more: string; note: string; site: string; home: string }> = {
  he: {
    eyebrow: "תודה מכל הלהקה",
    title: "ההודעה שלכם ריגשה אותנו",
    text: "נשמח מאוד אם תפרסמו אותה גם בגוגל. זה עוזר לזוגות אחרים למצוא אותנו, והכול כבר מוכן: 20 שניות וזהו.",
    more: "רוצים לשנות משהו? אפשר לערוך את ההודעה למטה לפני שמעתיקים.",
    go: "העתיקו ופרסמו בגוגל",
    copied: "✓ הטקסט הועתק. עכשיו בחלון של גוגל:",
    failed: "לא הצלחנו להעתיק אוטומטית. סמנו את הטקסט למטה והעתיקו, ואז פרסמו בגוגל.",
    steps: ["לוחצים על הכפתור: הטקסט שלכם מועתק וגוגל נפתח", "בוחרים 5 כוכבים ★", "לחיצה ארוכה בתיבת הטקסט ← הדבק ← פרסם"],
    copyOnly: "רק להעתיק את הטקסט",
    yours: "ההודעה שלכם (זה מה שיועתק)",
    edit: "לערוך",
    done: "סיימתי לערוך",
    reset: "לחזור לנוסח המקורי",
    note: "הכפתור מעתיק את ההודעה כפי שהיא כאן, כולל השינויים שלכם. צריך להיות מחוברים לחשבון גוגל.",
    site: "לאתר של קולות",
    home: "/",
  },
  en: {
    eyebrow: "Thank you from the whole band",
    title: "Your message moved us",
    text: "We'd love it if you posted it on Google too. It helps other couples find us, and it's all ready: 20 seconds and done.",
    more: "Want to change something? You can edit your message below before copying.",
    go: "Copy & post on Google",
    copied: "✓ Copied. Now, in the Google window:",
    failed: "We couldn't copy it automatically. Select the text below, copy it, then post on Google.",
    steps: ["Tap the button: your text is copied and Google opens", "Pick 5 stars ★", "Long-press the text box → Paste → Post"],
    copyOnly: "Just copy the text",
    yours: "Your message (this is what gets copied)",
    edit: "Edit",
    done: "Done editing",
    reset: "Back to the original",
    note: "The button copies your message as it is here, edits included. You need to be signed in to a Google account.",
    site: "KOLOT website",
    home: "/en/",
  },
};

/**
 * The bot sends the link the moment a review is published, while Vercel is still rebuilding (1–2 min).
 * So a review that isn't in this build yet is read straight from GitHub (content/reviews.json on main).
 */
async function findReview(id: string): Promise<Review | undefined> {
  const built = REVIEWS.find((x) => x.id === id);
  if (built || !/^[a-z0-9]{2,20}$/.test(id)) return built;
  try {
    return (JSON.parse((await readFile("content/reviews.json")).text) as Review[]).find((x) => x.id === id);
  } catch (e) {
    console.error("[review-ask] GitHub lookup failed", e);
    return undefined;
  }
}

export function askMetadata(lang: Lang): Metadata {
  const c = COPY[lang];
  const title = lang === "he" ? "פרסמו את ההמלצה שלכם בגוגל – KOLOT קולות" : "Post your review on Google – KOLOT";
  return {
    title,
    description: c.text,
    // personal pages: the quotes already live on /reviews, so keep these out of search
    robots: { index: false, follow: false },
    openGraph: { title, description: c.text, images: ["/media/iconkolot-300x300.jpg"] },
  };
}

export default async function ReviewAskPage({ lang, params }: { lang: Lang; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await findReview(id);
  if (!r) notFound();
  const c = COPY[lang];
  const he = lang === "he";
  return (
    <div className="kh kh-ask" dir={he ? "rtl" : "ltr"} lang={he ? "he" : "en"}>
      <header className="kh-ask__head">
        <a href={c.home} aria-label={c.site}>
          <img src="/media/home/logo-header.svg" alt="KOLOT" width={96} height={76} />
        </a>
      </header>

      <main id="main">
        <div className="kh-ask__intro">
          <p className="kh-label kh-accent">{c.eyebrow}</p>
          <h1 className="kh-display-l">{c.title}</h1>
          <p className="kh-body kh-muted">
            {c.text} {c.more}
          </p>
        </div>

        <GoogleReviewSteps
          text={r.quote}
          lang={r.lang}
          who={r.name ? reviewWho(r) : undefined}
          href={GOOGLE_REVIEW_URL}
          t={c}
        />

        <p className="kh-ask__note">{c.note}</p>
      </main>

      <footer className="kh-ask__foot">
        <a className="kh-muted" href={c.home}>
          {c.site}
        </a>
      </footer>
    </div>
  );
}
