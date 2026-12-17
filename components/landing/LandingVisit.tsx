"use client";

import { useEffect } from "react";
import { attributionFromParams } from "@/lib/attribution";
import { adStep } from "@/components/service/consent";
import { track } from "@/lib/track";

/** One view count per page load, without cookies or storage; skipped with Global Privacy Control or Do Not Track. */
export function LandingVisit({ slug }: { slug: string }) {
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    const attribution = attributionFromParams(new URLSearchParams(window.location.search));
    track("landing_viewed", { landingPage: slug });
    // Told directly: the measurement may mount after this, and an event sent into an empty page is lost.
    adStep("landing_page_view");
    if (nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    void fetch("/api/landing/visit", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true, body: JSON.stringify({ slug, path: window.location.pathname, referrer: document.referrer || null, attribution }) }).catch(() => undefined);
  }, [slug]);
  return null;
}
