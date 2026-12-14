"use client";

import { useEffect } from "react";

const FORWARDED = new Set([
  "video_played",
  "portfolio_viewed",
  "booking_cta_clicked",
  "package_selected",
  "availability_viewed",
  "date_selected",
  "time_selected",
  "checkout_started",
  "no_availability",
  "booking_failed",
  "payment_failed",
  "whatsapp_clicked",
]);

/**
 * Forwards funnel steps of this landing page to the Hub: event name and, for
 * package steps, the package key. No cookies, no device storage, no personal
 * data; the view id lives only in memory for this page view. Each step is sent
 * once per view. Nothing is sent with Global Privacy Control or Do Not Track,
 * and never from previews.
 */
export function FunnelReporter({ slug }: { slug: string }) {
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    const viewId = crypto.randomUUID().replace(/-/g, "");
    const sent = new Set<string>();
    const onTrack = (e: Event) => {
      const detail = (e as CustomEvent<Record<string, string>>).detail ?? {};
      const event = detail.event;
      if (!event || !FORWARDED.has(event) || sent.has(event)) return;
      sent.add(event);
      const packageKey = typeof detail.package === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(detail.package) ? detail.package : null;
      void fetch("/api/landing/event", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true, body: JSON.stringify({ slug, viewId, event, packageKey }) }).catch(() => undefined);
    };
    window.addEventListener("netwitcher:track", onTrack);
    return () => window.removeEventListener("netwitcher:track", onTrack);
  }, [slug]);
  return null;
}
