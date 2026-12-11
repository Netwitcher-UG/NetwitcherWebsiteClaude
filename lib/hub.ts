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
  pricing: HubPricing;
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

function parsePackage(raw: unknown): HubPackage | null {
  const p = raw as Partial<HubPackage> | null;
  if (!p || typeof p.key !== "string" || !isText(p.name) || !p.pricing) return null;
  const pr = p.pricing;
  if (![pr.net, pr.gross, pr.dueNow, pr.tax].every((v) => typeof v === "string" && MONEY.test(v)) || typeof pr.currency !== "string") return null;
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
    pricing: pr as HubPricing,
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
export async function getHubServices(options: { fresh?: boolean } = {}): Promise<HubService[] | null> {
  const cfg = hubConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.base}/api/public/website/catalog`, {
      headers: { authorization: `Bearer ${cfg.token}` },
      ...(options.fresh ? { cache: "no-store" as const } : { next: { revalidate: 300, tags: ["hub-catalog"] } }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return parseHubServices(await res.json());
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
export async function hubBookingCall(path: "availability" | "reservations" | "checkout", init: { method: "GET" | "POST"; query?: URLSearchParams; body?: unknown; ip: string }): Promise<Response> {
  const cfg = hubConfig();
  if (!cfg) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  try {
    const url = `${cfg.base}/api/public/website/${path}${init.query ? `?${init.query}` : ""}`;
    const res = await fetch(url, {
      method: init.method,
      cache: "no-store",
      headers: { authorization: `Bearer ${cfg.token}`, "x-client-ip": init.ip, ...(init.body ? { "content-type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(path === "checkout" ? 20000 : 12000),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "unavailable" }));
    return Response.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
  }
}
