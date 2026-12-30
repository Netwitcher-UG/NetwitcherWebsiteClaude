import { cachedHub } from "./hub-cache";
import { spPath, spPrefix, stillOpen } from "./service-path";
import { cache } from "react";

/**
 * Service pages (netwitcher.de/<service>, /ar/…, /en/…) come from Witcher Hub:
 * texts, offers, prices and media. This file is the only place that talks to the
 * Hub for them. The token stays on the server; prices are display only, the Hub
 * computes every amount again when somebody books or buys.
 */
export type SpLocale = "ar" | "de" | "en";
export type Flow = "BOOK_AND_PAY" | "BUY_THEN_INTAKE" | "SUBSCRIBE" | "SCOPE_AND_QUOTE" | "FREE_CONSULTATION";
export type Pricing = { net: string; tax: string; gross: string; taxRatePercent: string; dueNow: string; currency: string };
export type Offer = {
  alias: string; key: string; group: string | null; flow: Flow; name: string; summary: string; deliverables: string[]; exclusions: string[]; count: number | null; durationMinutes: number | null;
  priceMode: "FIXED" | "FROM" | "QUOTE"; monthly: boolean; paymentMode: string; pricing: Pricing | null; sale: { endsAt: string; regular: Pricing } | null; savingPercent: number | null;
  credits: Record<string, number> | null; revisions: number | null; deliveryDays: number | null; minTermMonths: number | null; cancelNoticeDays: number | null; /** True: exactly minTermMonths payments, then it ends by itself. Missing from an older Hub. */ endsAfterTerm?: boolean; needsReview: boolean; highlighted: boolean;
  /** Where this offer takes place. The Hub checks it again when somebody books. */
  location: Place | null; /** On-site offers limited to an area; the Hub checks the address. Missing from an older Hub. */ area?: "BERLIN" | null; scope: string | null; bookable: boolean; payNow: boolean; campaign: { label: string; endsAt: string | null } | null;
  /** The running promotion, written in the Hub. Missing while a Hub without promotion fields answers. */
  promotion?: Promotion | null;
};
/** Why a price is lower for now, until when, and what has to happen by then. Every word and date comes from the Hub. */
export type Promotion = {
  title: string | null; text: string | null; badge: string | null; terms: string | null;
  /** Last moment a request counts for this price. */ endsAt: string | null;
  /** Last moment the team's confirmation counts. Null: the request alone keeps the price. */ confirmBy: string | null;
  countdown: boolean;
};
export type Place = "STUDIO" | "CUSTOMER_SITE" | "ONLINE";
export type SameBudget = { net: string; studio: string; onSite: string };
export type EndedOffer = { label: string; endedAt: string | null } | null;
/** What a campaign page inherits from the service it advertises. */
export type CampaignData = {
  service: string; serviceName: string; version: number | null; location: Place | null; locations: Place[]; offers: Offer[]; sameBudget: SameBudget[];
  mode: "pay" | "request" | "free"; ended: EndedOffer; available: boolean;
};
export type GalleryItem = { id: string; kind: "video" | "image"; src: string; poster: string | null; alt: string; caption: string };
/** A question before sending. `groups`: asked for offers of these groups; without them only before a quote. `offer`: the package whose price stands next to the answer. All three are missing from an older Hub. */
export type Scope = { id: string; label: string; multiple: boolean; groups?: string[]; options: { value: string; label: string; text?: string; offer?: string | null }[] };
export type Extra = { id: string; name: string; minutes: number; pricing: Pricing | null };
export type Experiment = { key: string; variants: { key: string; headline: string | null; highlight: string | null; subhead: string | null; agendaFirst: boolean }[] };
export type SectionKey = "work" | "demo" | "offers" | "included" | "roles" | "steps" | "fit" | "reviews" | "host" | "faq" | "closing";
export type ServicePageData = {
  slug: string; family: "A" | "B" | "C" | "D" | "E"; flow: Flow; locale: SpLocale; locales: SpLocale[]; industry: string; industries: string[]; version: number | null; preview: boolean;
  name: string; kicker: string; headline: string; highlight: string; subhead: string; cta: string; note: string; groups: { key: string; label: string; cta: string }[];
  /** `frames` per device since the picture editor; an older Hub sends `focus` alone. */
  hero: { image: string; video: string | null; alt: string; chip: string; focus: string | null; frames?: unknown } | null; galleryTitle: string; gallery: GalleryItem[];
  demo: string; demoTitle: string; demoNote: string; sections: SectionKey[]; included: string[]; excluded: string[]; steps: { title: string; text: string }[]; fit: string[]; faqs: { id: string; q: string; a: string }[];
  reviews: { id?: string; name: string; text: string; source?: string }[]; extras: Extra[]; scope: Scope[]; /** Who does what. Missing from an older Hub. */ roles?: { title: string; text: string; ours: string[]; yours: string[] } | null; /** The order page offers a time for the free call. */ callAfterOrder?: boolean; /** Who takes that call: photo and offer of the consultation page. */ host?: { slug: string; alias: string; minutes: number | null; image: string; alt: string } | null; allowFiles: boolean; closingTitle: string; closingText: string; seoTitle: string; seoDescription: string; shareImage: string | null;
  offers: Offer[]; booking: { bookable: boolean; locationType: "STUDIO" | "CUSTOMER_SITE" | "ONLINE"; allowPhone: boolean; defaultDurationMinutes: number; selfServiceHours: number | null } | null; experiments: Experiment[];
  locations: Place[]; sameBudget: SameBudget[]; endedOffer: EndedOffer;
};
export type ServiceRef = { slug: string; locales: SpLocale[]; updatedAt: string | null; name: Partial<Record<SpLocale, string>> };
export type Tracking = { meta: string | null; tiktok: string | null; ga4: string | null; ga4Server?: boolean };

export { spPath, spPrefix, stillOpen };
export const SP_LIST_TAG = "service-pages";
export const spTag = (slug: string) => `service-page:${slug}`;
export const SLUG = /^[a-z0-9-]{2,60}$/;


const config = () => {
  const base = process.env.HUB_API_URL?.replace(/\/$/, "");
  const token = process.env.HUB_WEBSITE_TOKEN;
  return base && token ? { base, token } : null;
};

/** One server-side call to the Hub's website API. `null` when the Hub is not configured or not reachable. */
export async function spHub(path: string, init: { method?: string; query?: URLSearchParams; json?: unknown; raw?: BodyInit; headers?: Record<string, string>; ip?: string; ua?: string; next?: { revalidate: number; tags: string[] }; timeout?: number } = {}): Promise<Response | null> {
  const c = config();
  if (!c) return null;
  const q = init.query?.toString();
  try {
    return await fetch(`${c.base}/api/public/website/${path}${q ? `?${q}` : ""}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${c.token}`, ...(init.json !== undefined ? { "Content-Type": "application/json" } : {}), ...(init.ip ? { "x-client-ip": init.ip } : {}), ...(init.ua ? { "x-client-ua": init.ua.slice(0, 400) } : {}), ...init.headers },
      body: init.json !== undefined ? JSON.stringify(init.json) : init.raw,
      ...(init.next ? { next: init.next } : { cache: "no-store" as const }),
      signal: AbortSignal.timeout(init.timeout ?? 12000),
    });
  } catch (error) {
    console.error("[service-pages] hub request failed", path.split("/")[0], error instanceof Error ? error.name : "error");
    return null;
  }
}

export const getServiceList = cache(async (): Promise<{ pages: ServiceRef[]; tracking: Tracking } | null> => {
  const r = await spHub("service-pages", { next: { revalidate: 300, tags: [SP_LIST_TAG] } });
  if (!r?.ok) return null;
  const d = (await r.json()) as { pages?: ServiceRef[]; tracking?: Tracking };
  return { pages: d.pages ?? [], tracking: d.tracking ?? { meta: null, tiktok: null, ga4: null } };
});

export class HubUnavailable extends Error {}

/** Origin of the Hub's editor, for the draft preview in its frame. `HUB_EDITOR_ORIGIN` only when the API lives elsewhere. */
export function hubEditorOrigin(): string | null {
  try {
    return new URL(process.env.HUB_EDITOR_ORIGIN || process.env.HUB_API_URL || "").origin;
  } catch {
    return null;
  }
}

/** An offer can end while a cached copy still carries it: from then on the regular price counts here as well. */
export const currentOffer = (o: Offer, now: number): Offer => (o.sale && Date.parse(o.sale.endsAt) <= now ? { ...o, pricing: o.sale.regular, sale: null, savingPercent: null, promotion: null } : o);
/** A Hub that does not send places per offer yet means the one place of the service. */
export const placed = (o: Offer, booking: { locationType: Place; bookable: boolean } | null): Offer => ({ ...o, location: o.location ?? booking?.locationType ?? null, scope: o.scope ?? null, bookable: o.bookable ?? Boolean(booking?.bookable), payNow: o.payNow ?? false, campaign: o.campaign ?? null });

export const getServicePage = cache(async (slug: string, locale: SpLocale, industry: string, preview: string, offer = ""): Promise<ServicePageData | null> => {
  if (!SLUG.test(slug)) return null;
  const query = new URLSearchParams({ locale, ...(industry ? { industry } : {}), ...(preview ? { preview } : {}), ...(offer ? { offer } : {}) });
  let d: { page?: ServicePageData };
  if (preview) {
    const r = await spHub(`service-pages/${slug}`, { query });
    if (r?.status === 404) return null;
    if (!r?.ok) throw new HubUnavailable();
    d = (await r.json()) as typeof d;
  } else {
    const c = config();
    if (!c) throw new HubUnavailable();
    const r = await cachedHub(`${c.base}/api/public/website/service-pages/${slug}?${query}`, c.token, { revalidate: 300, tags: [spTag(slug)], timeout: 12000 }).catch(() => { throw new HubUnavailable(); });
    if (!r.found) return null;
    d = r.data as typeof d;
  }
  if (!d.page) return null;
  const page = d.page;
  const now = Date.now();
  return { ...page, locations: page.locations ?? [], sameBudget: page.sameBudget ?? [], endedOffer: page.endedOffer ?? null, offers: page.offers.map((o) => placed(currentOffer(o, now), page.booking)).filter((o) => stillOpen(o, now)) };
});
