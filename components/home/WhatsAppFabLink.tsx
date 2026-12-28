"use client";

import type { ReactNode } from "react";
import type { UiLang } from "@/lib/types";
import { track } from "@/lib/funnel";
import { WHATSAPP } from "./copy";

/** The link of the floating WhatsApp button: a client component only so that the click can be counted. */
export default function WhatsAppFabLink({ lang, label, children }: { lang: UiLang; label: string; children: ReactNode }) {
  return (
    <a className="kh-wa" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label={label} onClick={() => track("whatsapp_click", { lang, where: "float" })}>
      {children}
    </a>
  );
}
