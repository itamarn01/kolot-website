"use client";

import { useEffect } from "react";
import { track } from "@/lib/funnel";
import { captureSource } from "@/lib/source";

/** Remembers where the visitor came from (?src=ig, utm_source, or the referring site) for the lead forms, and counts the page load. */
export default function SourceTracker() {
  useEffect(() => {
    captureSource();
    track("page_view", { lang: document.documentElement.lang || "he" });
  }, []);
  return null;
}
