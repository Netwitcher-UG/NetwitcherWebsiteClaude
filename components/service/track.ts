"use client";

import { attributionFromParams, type Attribution } from "@/lib/attribution";
import { adStep, type AdStep } from "./consent";
import type { SpLocale } from "@/lib/service-pages";

/**
 * Steps of one visit for the owner's results. The id lives only in this tab's
 * memory: no cookie, no storage, no name, nothing typed. Ad platforms are a
 * separate matter and need the visitor's yes (see consent.ts).
 */
export type VisitContext = { slug: string; locale: SpLocale; industry: string; linkPackage: string | null; version: number | null; preview: string; experiment: { key: string; variant: string } | null };
export type VisitEvent = "page_view" | "proof_play" | "proof_complete" | "offer_view" | "place_selected" | "package_selected" | "booking_started" | "availability_view" | "no_slots" | "date_selected" | "slot_selected" | "details_started" | "details_completed" | "form_error" | "checkout_started" | "whatsapp_click";

export type VisitPlace = "STUDIO" | "CUSTOMER_SITE" | "ONLINE" | null;
/** The same step in the words of the advertising and analytics plan. Sent only after a yes. */
const AD_NAME: Partial<Record<VisitEvent, AdStep>> = { page_view: "service_view", proof_play: "portfolio_video_play", proof_complete: "portfolio_video_complete", offer_view: "package_view", place_selected: "location_selected", package_selected: "package_selected", availability_view: "calendar_viewed", date_selected: "date_selected", slot_selected: "time_selected", details_started: "customer_details_started", details_completed: "customer_details_completed" };
let visit: { id: string; context: VisitContext; attribution: Attribution | null; once: Set<string> } | null = null;

const newId = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join(""));
export const newKey = newId;

export function startVisit(context: VisitContext) {
  if (visit?.context.slug === context.slug && visit.context.locale === context.locale) return;
  const params = new URLSearchParams(location.search);
  const attribution = attributionFromParams(params);
  const from = params.get("from");
  visit = { id: newId(), context, attribution: from && /^[a-z0-9-]{2,60}$/.test(from) ? { ...(attribution ?? { utmSource: null, utmMedium: null, utmCampaign: null, utmContent: null, utmTerm: null, clickIds: null }), landingPage: from } as Attribution : attribution, once: new Set() };
  track("page_view");
}

export const visitFields = () => ({ journeyId: visit?.id, attribution: visit?.attribution ?? undefined });

export function track(event: VisitEvent, o: { packageAlias?: string | null; detail?: string; once?: boolean; location?: VisitPlace } = {}) {
  if (o.once && visit) {
    if (visit.once.has(event)) return;
    visit.once.add(event);
  }
  const name = AD_NAME[event];
  if (name) adStep(name, { package: o.packageAlias, location: o.location });
  if (!visit) return;
  const a = visit.attribution;
  const c = visit.context;
  const w = innerWidth;
  void fetch("/api/sp/journey", {
    method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ journeyId: visit.id, slug: c.slug, event, locale: c.locale, industry: c.industry, linkPackage: c.linkPackage, packageAlias: o.packageAlias ?? null, detail: o.detail ?? null, location: o.location ?? null, landingPage: a?.landingPage ?? null, version: c.version, device: w < 768 ? "mobile" : w < 1100 ? "tablet" : "desktop", utm: a ? { source: a.utmSource, medium: a.utmMedium, campaign: a.utmCampaign, content: a.utmContent } : undefined, experiment: c.experiment, preview: c.preview || undefined }),
  }).then((r) => r.arrayBuffer()).catch(() => {});
}
