"use client";

import { useEffect, useRef } from "react";
import { WW_MEDIA } from "@/lib/worldwide";

/** Silent black-and-white loop behind the headline. Plays only while on screen; stays a still for reduced motion. */
export default function HeroLoop({ alt }: { alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <picture>
        <source media="(max-width: 767px)" srcSet={WW_MEDIA.posterMobile} />
        <img className="ww-hero__still" src={WW_MEDIA.posterDesktop} alt={alt} fetchPriority="high" />
      </picture>
      <video ref={ref} className="kh-hero__video" muted loop playsInline autoPlay preload="metadata" aria-hidden>
        <source src={WW_MEDIA.heroMobile} type="video/mp4" media="(max-width: 767px)" />
        <source src={WW_MEDIA.heroDesktop} type="video/mp4" />
      </video>
    </>
  );
}
