"use client";

import type { ReactNode } from "react";
import type { UiLang } from "@/lib/types";
import { track, type FunnelParams } from "@/lib/funnel";

/** A WhatsApp / email / phone link outside the forms: a client component only so that the click can be counted. */
export default function ContactLink({ href, lang, where, className, label, children }: { href: string; lang: UiLang; where: FunnelParams["where"]; className?: string; label?: string; children: ReactNode }) {
  const event = href.startsWith("mailto:") ? "email_click" : href.startsWith("tel:") ? "phone_click" : "whatsapp_click";
  return (
    <a className={className} href={href} {...(event === "whatsapp_click" ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={label} onClick={() => track(event, { lang, where })}>
      {children}
    </a>
  );
}
