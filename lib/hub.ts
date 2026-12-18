import { cachedHub } from "./hub-cache";
import { currentOffer, placed, stillOpen, type CampaignData } from "@/lib/service-pages";

/**
 * Witcher Hub — server-side client for the website.
 *
 * The Hub token never reaches the browser: pages read the catalogue on the
 * server, and the booking widget talks to this site's own /api/booking/*
 * routes, which forward to the Hub with the token and the visitor's IP (the
 * Hub rate-limits per visitor). Prices are never sent from here: the Hub
 * snapshots the published package when a slot is reserved and computes the
 * amount to charge itself.
 */

export type HubText = Partial<Record<"de" | "ar" | "en", string>>;

export type HubPricing = { net: string; tax: string; gross: string; taxRatePercent: string; dueNow: string; currency: string };

export type HubPackage = {
  key: string;
  name: HubText;
  description: HubText;
  deliverables: HubText[];
  durationMinutes: number | null;
  deliverableCount: number | null;
  revisions: number | null;
  deliveryDays: number | null;
  paymentMode: "FULL" | "DEPOSIT_PERCENT" | "DEPOSIT_FIXED" | "FREE";
  highlighted: boolean;
  /** What the package costs now. */
  pricing: HubPricing;
  /** A running limited offer: when it ends and the price that applies otherwise. */
  sale: { endsAt: string; regular: HubPricing } | null;
};

export type HubService = {
  slug: string;
  category: string;
  name: HubText;
  description: HubText;
  salesMode: string | null;
  packages: HubPackage[];
  booking: { bookable: boolean; locationType: "STUDIO" | "CUSTOMER_SITE" | "ONLINE" | string };
};

function hubConfig(): { base: string; token: string } | null {
  const base = process.env.HUB_API_URL;
  const token = process.env.HUB_WEBSITE_TOKEN;
  if (!base || !token) return null;
  return { base: base.replace(/\/$/, ""), token };
}

export const hubConfigured = () => hubConfig() !== null;

const isText = (v: unknown): v is HubText => !!v && typeof v === "object" && !Array.isArray(v);
const MONEY = /^\d+\.\d{2}$/;
const isPricing = (v: unknown): v is HubPricing => {
  const p = v as Partial<HubPricing> | null;
  return !!p && [p.net, p.gross, p.dueNow, p.tax].every((x) => typeof x === "string" && MONEY.test(x)) && typeof p.currency === "string";
};

/**
 * The catalogue is cached for a few minutes, so an offer can end while a cached copy
 * still carries it. From its end on, the regular price counts here as well
 * (the Hub charges the regular price from the same instant).
 */
function currentPrice(p: Partial<HubPackage>, now: number): Pick<HubPackage, "pricing" | "sale"> | null {
  if (!isPricing(p.pricing)) return null;
  const ends = typeof p.sale?.endsAt === "string" ? Date.parse(p.sale.endsAt) : NaN;
  if (!p.sale || Number.isNaN(ends) || !isPricing(p.sale.regular)) return { pricing: p.pricing, sale: null };
  return now < ends ? { pricing: p.pricing, sale: { endsAt: p.sale.endsAt, regular: p.sale.regular } } : { pricing: p.sale.regular, sale: null };
}

function parsePackage(raw: unknown): HubPackage | null {
  const p = raw as Partial<HubPackage> | null;
  if (!p || typeof p.key !== "string" || !isText(p.name)) return null;
  const price = currentPrice(p, Date.now());
  if (!price) return null;
  return {
    key: p.key,
    name: p.name,
    description: isText(p.description) ? p.description : {},
    deliverables: Array.isArray(p.deliverables) ? p.deliverables.filter(isText) : [],
    durationMinutes: typeof p.durationMinutes === "number" ? p.durationMinutes : null,
    deliverableCount: typeof p.deliverableCount === "number" ? p.deliverableCount : null,
    revisions: typeof p.revisions === "number" ? p.revisions : null,
    deliveryDays: typeof p.deliveryDays === "number" ? p.deliveryDays : null,
    paymentMode: (p.paymentMode ?? "FULL") as HubPackage["paymentMode"],
    highlighted: Boolean(p.highlighted),
    ...price,
  };
}

/** Accepts only well-formed services; malformed entries are dropped, never guessed. */
export function parseHubServices(raw: unknown): HubService[] {
  const list = (raw as { services?: unknown } | null)?.services;
  if (!Array.isArray(list)) return [];
  const out: HubService[] = [];
  for (const s of list as Partial<HubService>[]) {
    if (!s || typeof s.slug !== "string" || !isText(s.name)) continue;
    out.push({
      slug: s.slug,
      category: String(s.category ?? ""),
      name: s.name,
      description: isText(s.description) ? s.description : {},
      salesMode: typeof s.salesMode === "string" ? s.salesMode : null,
      packages: (Array.isArray(s.packages) ? s.packages : []).map(parsePackage).filter((p): p is HubPackage => p !== null),
      booking: { bookable: Boolean(s.booking?.bookable), locationType: String(s.booking?.locationType ?? "STUDIO") },
    });
  }
  return out;
}

/**
 * Published services and packages. `fresh` skips the cache — the booking page
 * uses it so a customer never sees an outdated price before reserving. Content
 * pages use the 5-minute cache and simply hide packages when the Hub is down.
 */
async function fetchCatalog(fresh: boolean): Promise<unknown | null> {
  const cfg = hubConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.base}/api/public/website/catalog`, {
      headers: { authorization: `Bearer ${cfg.token}` },
      ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 300, tags: ["hub-catalog"] } }),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function getHubServices(options: { fresh?: boolean } = {}): Promise<HubService[] | null> {
  const raw = await fetchCatalog(Boolean(options.fresh));
  return raw ? parseHubServices(raw) : null;
}

export type HubLandingRef = { slug: string; language: string; noindex: boolean; publishedAt: string | null };

/** Published website landing pages, for the sitemap. */
export async function getHubLandingRefs(): Promise<HubLandingRef[]> {
  const list = ((await fetchCatalog(false)) as { landingPages?: unknown } | null)?.landingPages;
  if (!Array.isArray(list)) return [];
  return list.filter((l): l is HubLandingRef => !!l && typeof l.slug === "string" && /^[a-z0-9-]{1,120}$/.test(l.slug) && typeof l.language === "string").map((l) => ({ slug: l.slug, language: l.language, noindex: Boolean(l.noindex), publishedAt: typeof l.publishedAt === "string" ? l.publishedAt : null }));
}

/** A landing page block as the Hub publishes it. Unknown types are skipped by the renderer. */
export type HubBlock = { id: string; type: string; props: Record<string, unknown> };
export type HubLandingPage = {
  slug: string;
  language: string;
  title: string;
  channel: string | null;
  service: string | null;
  version: number;
  preview: boolean;
  published: boolean;
  seo: { title: string; description: string; ogImage: string; noindex: boolean };
  blocks: HubBlock[];
  /** Set when the campaign advertises a published service; null for campaigns that still use the older catalogue. */
  campaign: CampaignData | null;
};

function campaignOf(raw: unknown): CampaignData | null {
  const c = raw as Partial<CampaignData> | null;
  if (!c || typeof c.service !== "string" || !/^[a-z0-9-]{2,60}$/.test(c.service) || !Array.isArray(c.offers)) return null;
  const now = Date.now();
  const offers = c.offers.map((o) => placed(currentOffer(o, now), null)).filter((o) => stillOpen(o, now));
  const locations = (c.locations ?? []).filter((l) => offers.some((o) => o.location === l));
  return {
    service: c.service, serviceName: c.serviceName ?? "", version: c.version ?? null, locations, location: c.location && locations.includes(c.location) ? c.location : (locations[0] ?? null), offers,
    sameBudget: (c.sameBudget ?? []).filter((b) => offers.some((o) => o.alias === b.studio) && offers.some((o) => o.alias === b.onSite)), mode: c.mode ?? "request", ended: c.ended ?? null, available: offers.length > 0,
  };
}

/**
 * One landing page. Published pages are cached for a minute, so a publish or
 * rollback in the Hub shows up without a redeploy; previews are never cached.
 */
export async function getHubLandingPage(slug: string, preview?: string | null): Promise<HubLandingPage | null> {
  const cfg = hubConfig();
  if (!cfg || !/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const token = preview && /^[A-Za-z0-9_-]{10,80}$/.test(preview) ? preview : null;
  try {
    const url = `${cfg.base}/api/public/website/landing-pages/${slug}`;
    let answer: unknown;
    if (token) {
      const res = await fetch(`${url}?preview=${encodeURIComponent(token)}`, { headers: { authorization: `Bearer ${cfg.token}` }, cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (!res.ok) return null;
      answer = await res.json();
    } else {
      const r = await cachedHub(url, cfg.token, { revalidate: 60, tags: [`hub-landing-${slug}`], timeout: 4000 });
      if (!r.found) return null;
      answer = r.data;
    }
    const p = (answer as { page?: Partial<HubLandingPage> }).page;
    if (!p || typeof p.slug !== "string" || !Array.isArray(p.blocks)) return null;
    const seo = (p.seo ?? {}) as Partial<HubLandingPage["seo"]>;
    return {
      slug: p.slug,
      language: p.language === "ar" ? "ar" : p.language === "en" ? "en" : "de",
      title: String(p.title ?? ""),
      channel: typeof p.channel === "string" ? p.channel : null,
      service: typeof p.service === "string" ? p.service : null,
      version: Number(p.version ?? 0),
      preview: Boolean(p.preview),
      published: Boolean(p.published),
      seo: { title: String(seo.title ?? ""), description: String(seo.description ?? ""), ogImage: String(seo.ogImage ?? ""), noindex: Boolean(seo.noindex) },
      campaign: campaignOf((p as { campaign?: unknown }).campaign),
      blocks: p.blocks.filter((b): b is HubBlock => !!b && typeof b === "object" && typeof (b as HubBlock).type === "string" && typeof (b as HubBlock).id === "string" && !!(b as HubBlock).props),
    };
  } catch {
    return null;
  }
}

export async function getHubService(slug: string, options: { fresh?: boolean } = {}): Promise<HubService | null> {
  const services = await getHubServices(options);
  return services?.find((s) => s.slug === slug) ?? null;
}

export function visitorIp(request: Request): string {
  return (request.headers.get("x-forwarded-for")?.split(",")[0] ?? request.headers.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
}

/** Forwards one booking call to the Hub. Never cached; the Hub's answer is passed through as-is. */
export async function hubBookingCall(path: "availability" | "reservations" | "checkout" | "landing-visits" | "landing-events" | "landing-forms" | "inquiries", init: { method: "GET" | "POST"; query?: URLSearchParams; body?: unknown; ip: string; userAgent?: string | null }): Promise<Response> {
  const cfg = hubConfig();
  if (!cfg) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  try {
    const url = `${cfg.base}/api/public/website/${path}${init.query ? `?${init.query}` : ""}`;
    const res = await fetch(url, {
      method: init.method,
      cache: "no-store",
      headers: { authorization: `Bearer ${cfg.token}`, "x-client-ip": init.ip, ...(init.userAgent ? { "x-client-ua": init.userAgent.slice(0, 300) } : {}), ...(init.body ? { "content-type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(path === "checkout" ? 20000 : 12000),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "unavailable" }));
    return Response.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  }
}
