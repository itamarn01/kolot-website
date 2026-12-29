import { NextResponse, after } from "next/server";
import { normalizeSource } from "@/lib/source";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Anonymous form-funnel counter (see lib/funnel.ts).
 *
 * Takes only a fixed set of words and numbers – no field values, no cookie, no visitor id, and the IP is not kept –
 * so it counts every visitor without needing cookie consent.
 *
 * Each event is written as one "[funnel]" line to the Vercel logs, and, when these are set on Vercel,
 * forwarded to GA4 through the Measurement Protocol:
 *   GA4_API_SECRET           GA4 → Admin → Data streams → (the web stream) → Measurement Protocol API secrets
 *   GA4_MEASUREMENT_ID       optional, default G-403XPXSDKK (the property GTM already uses)
 * In GA4 the events arrive as funnel_form_open, funnel_form_step (step), funnel_form_error (step, field),
 * funnel_whatsapp_click / funnel_email_click / funnel_phone_click (where), funnel_video_play (where), funnel_page_view,
 * funnel_lead_sent, funnel_lead_failed – each with lang, page and src (ig, fb… or website), and with form when it belongs to one.
 * All of them come from one fixed pseudo-user, so they don't add fake visitors to the site's user counts:
 * read them as event counts (Explore → Free form, or Reports → Events). Not in a Funnel exploration: that counts
 * users, and here there is only one.
 */

const EVENTS = new Set(["form_open", "form_step", "form_error", "whatsapp_click", "email_click", "phone_click", "video_play", "page_view", "lead_sent", "lead_failed"]);
const FORMS = new Set(["homepage", "contact_page", "footer", "worldwide"]);
const LANGS = new Set(["he", "en", "fr"]);
const FIELDS = new Set(["name", "phone", "email"]);
const WHERE = new Set(["intro", "form", "done", "fail", "contacts", "float", "footer", "hero", "showreel", "clip", "landing"]);
const BOT = /bot|crawl|spider|headless|lighthouse|preview|facebookexternalhit/i;
const GA4_DEFAULT = "G-403XPXSDKK";

// best-effort per-instance limit: 60 events / minute / IP (the IP is only held in memory for this)
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 60;
}

const pick = (set: Set<string>, v: unknown) => (typeof v === "string" && set.has(v) ? v : undefined);

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return new NextResponse(null, { status: 204 });

  const event = pick(EVENTS, body.event);
  const form = pick(FORMS, body.form);
  const where = pick(WHERE, body.where);
  // form_* and lead_* always belong to a form; page views, contact links and videos may not
  if (!event || (!form && /^(form|lead)_/.test(event)) || BOT.test(req.headers.get("user-agent") || "")) return new NextResponse(null, { status: 204 });

  const params: Record<string, string | number> = { lang: pick(LANGS, body.lang) || "he" };
  if (form) params.form = form;
  const step = Number(body.step);
  if (Number.isInteger(step) && step >= 1 && step <= 10) params.step = step;
  const field = pick(FIELDS, body.field);
  if (field) params.field = field;
  if (where) params.where = where;
  params.src = normalizeSource(body.src) || "website";
  const page = String(body.page || "").replace(/[?#].*$/, "").slice(0, 100);
  if (page.startsWith("/")) params.page = page;

  console.log(`[funnel] ${JSON.stringify({ event, ...params })}`);

  const secret = process.env.GA4_API_SECRET;
  if (secret) {
    const id = process.env.GA4_MEASUREMENT_ID || GA4_DEFAULT;
    after(async () => {
      try {
        await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(id)}&api_secret=${encodeURIComponent(secret)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: "kolot-funnel.1",
            non_personalized_ads: true,
            events: [{ name: `funnel_${event}`, params }],
          }),
        });
      } catch (e) {
        console.error("[funnel] GA4 forward failed:", e instanceof Error ? e.message : e);
      }
    });
  }
  return new NextResponse(null, { status: 204 });
}
