# KOLOT – קולות · kolotband.co.il

The KOLOT band website, rebuilt in code (Next.js) from the WordPress/Elementor site — same pages, URLs, content, fonts, colors and angled-shape design — plus animations, a cookie-consent system, an accessibility menu and legal pages.

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (all pages are static)
```

Deploy: import the repo in **Vercel** (framework preset: Next.js). No environment variables are needed.

## What's where

| Path | What it is |
| --- | --- |
| `content/pages/*.json` | **All page content** (texts, images, videos, packages, prices). Edit these to change the site. |
| `content/testimonials.json` | Customer reviews (4 shown, "load more" shows the rest). |
| `lib/site.ts` | Contact details, menu, **Zooglot form links**, legal placeholders. |
| `lib/legal.tsx` | Accessibility statement, privacy policy, cookie policy, terms (HE + EN). |
| `components/sections/*` | One component per section type (hero, banners, intro, gallery, videos, packages…). |
| `components/SiteHeader.tsx` | Logo, desktop trapezoid menu, mobile GSAP overlay, language switch. |
| `components/SiteFooter.tsx` | "צרו קשר" + Zooglot form, social/contact bar, legal links. |
| `components/consent.tsx` | Cookie banner. Google Tag Manager (`GTM-W5DWRFJ6`) loads **only after consent**. |
| `components/AccessibilityWidget.tsx` | Accessibility menu (text size, contrast, grayscale, links, readable font, stop animations…). |
| `app/globals.css` | Design tokens and all styles. |
| `public/media`, `public/icons` | Images and SVG icons taken from the original site. |
| `app/fonts/` | Self-hosted fonts: **barlev** (headings), **Assistant** (body), Karantina, ADAM.CG PRO. |

## URLs (1:1 with WordPress)

`/`, `/להקה-לחתונה/`, `/להקה-לחתונה-copy/` (bar/bat mitzva), `/reception/`, `/corporate/`, `/djs/`, `/packages/`, `/ppackages/`, `/energy-packages/`, `/en/`, `/en/wedding-band/`, `/en/barbatmitzva/`, `/en/reception-2/`, `/en/corporate-2/`, `/en/djs2/`, `/en/packages-en/`, `/en/ppackages-en/`.

New: `/accessibility-statement/`, `/privacy-policy/`, `/cookie-policy/`, `/terms/` (+ `/en/…`), `/sitemap.xml`, `/robots.txt`.

Hebrew URLs are served through rewrites in `next.config.ts` (Next.js can't prerender non-ASCII folder names), so the public addresses are unchanged. Old WP URLs (`/hello-world/`, `/testimonial/*`) redirect.

## KOLOT Worldwide (events abroad)

`/en/international/` and `/fr/international/`. English and French only: `/international/` redirects to the English page, and the Hebrew menu links there.

* Texts and events: `lib/worldwide.ts`. Page: `components/worldwide/`.
* Photos and clips: the Drive folder "קולות תוכן סושיאל / Worldwide – אתר" decides what shows (order = number in the file name, caption = file name, options in square brackets; instructions inside the folder). A link to a @kolotband post or reel (.webloc / .url / .txt) counts as a file: it is downloaded through the Instagram API (needs `INSTAGRAM_TOKEN` in `.env.local`). `npm run worldwide` (add `-- --dry` to preview) writes `public/media/worldwide/` and `content/worldwide-media.json`. French captions: `content/worldwide-captions-fr.json`.
* The hero loop (`hero-*.mp4`) and `og.jpg` are made by hand. `/media` is cached as immutable, so a changed file needs a new name.
* French exists only here. The header, form, cookie notice and accessibility menu take `UiLang` (`he | en | fr`). French leads reach monday/Zooglot as English, marked in the page label.

## Contact form (WhatsApp + email via Zooglot)

The form is built into the site (`components/LeadForm.tsx`, fields/texts in `lib/lead.ts`): 4 short steps, Hebrew/English, saved as a draft in the browser until sent. The phone is the last step, so the lead is sent the moment the visitor gives it.

On submit, `app/api/lead/route.ts` (server) sends the lead to **Zooglot** – `POST /api/webhooks/website-lead` (branch `feature/website-lead` of Zooglot-backend). Zooglot saves/updates the lead in the CRM, sends the visitor a WhatsApp confirmation from the band's linked number (if they kept the checkbox on), and emails the visitor + the band through Resend.

In parallel the lead is also created on **monday.com** (board "מעקב זוגות", group "Active Leads") when `MONDAY_API_TOKEN` is set. The board's "item created → שלב = לקוח חדש ידני" automation is undone 8 seconds later, so website leads show "לקוח משאלון" / "לקוח משאלון אנגלית".

Fallbacks, so a lead is never lost: Zooglot's public form endpoint (lead saved, no automatic WhatsApp/email) → Resend email to the band (if `RESEND_API_KEY` is set on Vercel) → a pre-filled WhatsApp link shown to the visitor.

Vercel environment variables:

| Name | Value |
| --- | --- |
| `ZOOGLOT_WEBHOOK_SECRET` | the **same value** as `WEBHOOK_SECRET` in the Zooglot backend (Railway) – required for WhatsApp/emails |
| `ZOOGLOT_API_URL` | optional, default `https://zooglot-backend.up.railway.app` |
| `RESEND_API_KEY`, `RESEND_FROM` | optional – only for the last-resort email |
| `MONDAY_API_TOKEN` | optional – also creates the lead on monday, board "מעקב זוגות" → group "Active Leads" (`lib/monday.ts` maps the fields to the board's columns) |

Zooglot (Railway): optional `WEBSITE_LEAD_NOTIFY_EMAIL` (default kolotmusic@gmail.com). Emails are sent from Zooglot's existing `RESEND_FROM`, so its domain must be verified in Resend.

## Form funnel (where visitors drop off)

Both forms (the homepage / `/contact` section in `components/home/Funnel.tsx` and the footer form in `components/LeadForm.tsx`) report each step through `lib/funnel.ts`:
`form_open`, `form_step` (step number, forward moves only), `form_error` (step + field), `whatsapp_click` (where), `lead_sent`, `lead_failed`, each with `form` (`homepage`, `contact_page`, `footer`, `worldwide`) and `lang`.

When `form_open` is sent: on the homepage, when the form opens (the button or a `#contact` link). On `/contact` and in the footer form, which are visible from the start, once per page load, on the visitor's first interaction (focusing a field, typing or picking an option), so just landing on the page is not counted.

Outside the forms (no `form`, except for the links in a form section):

* `page_view`: every page load, for everyone – the base for "how many of the visitors opened the form". Page loads, not people. `where` is `landing` when that load came from a tagged link, or straight from Instagram / Facebook.
* `whatsapp_click`, `email_click`, `phone_click`, with `where`: `intro`, `form`, `done`, `fail`, `contacts` (links inside a form section), `float` (the round WhatsApp button) or `footer`.
* `video_play`, with `where`: `hero` (the full-screen showreel), `showreel` (the player under "See us live") or `clip` (any other video).

Every event also has `src`, the same source the lead gets (`lib/source.ts`): `ig`, `fb`… from a link tag (`kolotband.co.il/contact/?src=ig`) or from the referrer, remembered for 30 days, otherwise `website`. So "arrived from Instagram" is `page_view` with `src` = `ig` and `where` = `landing`, and "of them, started the form" is `form_open` with `src` = `ig`.

Visits by known bots are not counted.

They go to `app/api/funnel/route.ts`, which takes no field values, no cookie and no visitor id, so every visitor is counted, with or without cookie consent. Each event is a `[funnel]` line in the Vercel logs and, when `GA4_API_SECRET` is set on Vercel, is forwarded to GA4 (`G-403XPXSDKK`, or `GA4_MEASUREMENT_ID`) as `funnel_<event>`. Create the secret in GA4 → Admin → Data streams → the web stream → Measurement Protocol API secrets. Read the numbers in GA4 → Explore → Free form: rows `Event name` and `step`, value `Event count`, filter `Event name` begins with `funnel_`. A Funnel exploration doesn't work here: it counts users, and all these events come from one pseudo-user. To see `step`, `field`, `form`, `where`, `page` and `src` there, add them once as event-scoped custom dimensions (GA4 → Admin → Custom definitions).

The same events are pushed to the dataLayer as `funnel_<event>` for GTM, which only loads after cookie consent.

## Before going live – fill in

In `lib/site.ts` → `LEGAL`: legal business name, business ID (ח.פ / ע.מ), address, accessibility coordinator name, and the court district in `lib/legal.tsx` (terms). They are highlighted in yellow on the legal pages until replaced.

## Notes

* **barlev** and **ADAM.CG PRO** are commercial fonts copied from the current site — make sure your license covers web use on the new site.
* The page layout mirrors the original exactly, including the English pages (which used an RTL layout on WordPress); English text blocks are marked `lang="en"`/`dir="ltr"` so punctuation renders correctly.
* Animations respect the visitor's "reduce motion" setting and the "stop animations" option in the accessibility menu.
