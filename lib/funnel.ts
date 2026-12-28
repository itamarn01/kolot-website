/**
 * Form funnel counting: where visitors open the form, which step they reach, where an error stops them,
 * when they leave to WhatsApp, and whether the lead was sent.
 *
 * Every event goes two ways:
 *  1. a beacon to /api/funnel/ – anonymous (no cookie, no id, no field values), so every visitor is counted,
 *     with or without cookie consent. The server forwards it to GA4 (see app/api/funnel/route.ts).
 *  2. the dataLayer, for GTM, which only exists after the visitor accepted statistics cookies.
 */

export type FunnelEvent = "form_open" | "form_step" | "form_error" | "whatsapp_click" | "lead_sent" | "lead_failed";

/** Which form: the homepage section, the /contact page, the footer form on inner pages, or the Worldwide pages. */
export type FunnelForm = "homepage" | "contact_page" | "footer" | "worldwide";

export type FunnelParams = {
  /** missing only for the floating WhatsApp button, which belongs to no form */
  form?: FunnelForm;
  lang: string;
  /** 1-based step number */
  step?: number;
  /** the field that blocked the step (form_error) */
  field?: "name" | "phone" | "email";
  /** where the WhatsApp link was (whatsapp_click) */
  where?: "intro" | "form" | "done" | "fail" | "float";
};

export function track(event: FunnelEvent, p: FunnelParams) {
  if (typeof window === "undefined") return;
  const payload = { event, ...p, page: decodeURI(window.location.pathname).slice(0, 200) };

  try {
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer?.push({ ...payload, event: `funnel_${event}` });
  } catch {}

  try {
    const body = JSON.stringify(payload);
    const sent = typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/funnel/", new Blob([body], { type: "application/json" }));
    if (!sent) {
      fetch("/api/funnel/", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {}
}
