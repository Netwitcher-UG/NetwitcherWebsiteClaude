import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { sanitizeAttribution } from "@/lib/attribution";
import { adConsent } from "@/lib/ad-consent";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";
import { visitorIp } from "@/lib/hub";
import { SLUG, spHub, spPrefix, spTag, type SpLocale } from "@/lib/service-pages";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The browser's only way to the Hub for service pages. Each path below is
 * spelled out, every body is rebuilt field by field, and return addresses for the
 * payment are written here. Whatever else a browser sends is dropped.
 */
const TOKEN = /^[A-Za-z0-9_.-]{20,400}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_FILE = 20 * 1024 * 1024;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const bad = (fields: string[] = []) => json({ ok: false, error: "invalid", fields }, 400);
const missing = () => json({ ok: false, error: "not_found" }, 404);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined) || undefined;
const localeOf = (v: unknown): SpLocale => (v === "ar" || v === "en" ? v : "de");
const origin = () => (process.env.WEBSITE_PUBLIC_URL ?? site.url).replace(/\/$/, "");

async function relay(r: Response | null): Promise<Response> {
  if (!r) return json({ ok: false, error: "failed" }, 502);
  return json(await r.json().catch(() => ({ ok: false, error: "failed" })), r.status);
}

/** The Hub refused because the offer is no longer what the page shows: the next look at the page must be the current one. */
async function relayOffer(slug: string, r: Response | null): Promise<Response> {
  if (r?.status === 409 && ((await r.clone().json().catch(() => null)) as { error?: string } | null)?.error === "price_changed") revalidateTag(spTag(slug));
  return relay(r);
}

function customer(v: unknown) {
  const c = (v ?? {}) as Record<string, unknown>;
  return { name: str(c.name, 160) ?? "", email: str(c.email, 200) ?? "", phone: str(c.phone, 40), company: str(c.company, 160), website: str(c.website, 200), address: str(c.address, 300), note: str(c.note, 1000), customerType: c.customerType === "CONSUMER" ? "CONSUMER" : "BUSINESS", ...shoot(c.shoot), ...billing(c.billing), ...(c.addressFallback === "request" ? { addressFallback: "request" } : {}) };
}

/** The shoot address field by field; the Hub decides whether it lies inside the offer's area. */
function shoot(v: unknown) {
  const a = (v ?? {}) as Record<string, unknown>;
  const street = str(a.street, 120), houseNumber = str(a.houseNumber, 20), zip = str(a.zip, 5), city = str(a.city, 80);
  return street && houseNumber && zip && /^\d{5}$/.test(zip) && city ? { shoot: { street, houseNumber, zip, city } } : {};
}

/**
 * Where the invoice goes, for offers paid right away. Passed on as the customer gave it: no country is
 * written here, and "same as the shoot address" is the tick alone. Whether an offer needs a billing
 * address at all, and whether it is complete and valid, is the Hub's decision.
 */
function billing(v: unknown) {
  if (!v || typeof v !== "object") return {};
  const a = v as Record<string, unknown>;
  const company = str(a.company, 160);
  if (a.sameAsShoot === true) return { billing: { ...(company ? { company } : {}), sameAsShoot: true } };
  return { billing: { ...(company ? { company } : {}), street: str(a.street, 160), houseNumber: str(a.houseNumber, 20), zip: str(a.zip, 12), city: str(a.city, 80), country: str(a.country, 60) } };
}
/** Billing data that was sent but cannot be used: the form shows these fields again instead of sending a booking without them. */
function billingGaps(v: unknown): string[] {
  const a = ((v ?? {}) as Record<string, unknown>).billing;
  if (!a || typeof a !== "object") return [];
  const f = a as Record<string, unknown>;
  if (f.sameAsShoot === true) return [];
  return [!str(f.street, 160) && "street", !str(f.houseNumber, 20) && "houseNumber", !str(f.zip, 12) && "zip", !str(f.city, 80) && "city", !str(f.country, 60) && "country"].filter((x): x is string => Boolean(x)).map((x) => `customer.billing.${x}`);
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  const [kind, id] = (await params).path;
  const ip = visitorIp(request);
  if (rateLimited(`sp-get:${ip}`, 120, 60_000)) return tooMany();
  const p = request.nextUrl.searchParams;
  const from = p.get("from");
  const to = p.get("to");
  if ((from && !DAY.test(from)) || (to && !DAY.test(to))) return bad();
  const range: Record<string, string> = from && to ? { from, to } : {};
  if (kind === "availability" && SLUG.test(id ?? "") && from && to) {
    const extras = (p.get("extras") ?? "").slice(0, 400);
    const preview = p.get("preview");
    return relay(await spHub(`service-pages/${id}/availability`, { ip, query: new URLSearchParams({ package: p.get("package") ?? "", from, to, extras, ...(preview ? { preview } : {}) }) }));
  }
  if ((kind === "booking" || kind === "order") && TOKEN.test(id ?? "")) return relay(await spHub(`${kind}s/${id}`, { ip, query: new URLSearchParams({ locale: localeOf(p.get("locale")), ...range, ...(kind === "order" && p.get("for") === "call" ? { for: "call" } : {}) }) }));
  return missing();
}

export async function POST(request: NextRequest, { params }: Ctx) {
  if (!sameOrigin(request)) return forbidden();
  const [kind, id] = (await params).path;
  const ip = visitorIp(request);
  const ua = request.headers.get("user-agent") ?? "";

  if (kind === "files" && TOKEN.test(id ?? "")) {
    if (rateLimited(`sp-file:${ip}`, 20, 600_000)) return tooMany();
    const size = Number(request.headers.get("content-length") ?? 0);
    if (!size || size > MAX_FILE) return json({ ok: false, error: "file_rejected" }, 413);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > MAX_FILE) return json({ ok: false, error: "file_rejected" }, 413);
    return relay(await spHub(`orders/${id}/files`, { method: "POST", ip, raw: bytes, timeout: 60_000, headers: { "Content-Type": request.headers.get("content-type") ?? "application/octet-stream", "x-file-name": (request.headers.get("x-file-name") ?? "datei").slice(0, 400) } }));
  }

  const text = await request.text();
  if (text.length > 60_000) return bad();
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(text) as Record<string, unknown>;
    if (!b || typeof b !== "object") return bad();
  } catch {
    return bad();
  }
  const locale = localeOf(b.locale);
  const preview = str(b.preview, 400);

  if (kind === "journey") {
    if (rateLimited(`sp-journey:${ip}`, 120, 60_000)) return tooMany();
    const { journeyId, slug, event, industry, linkPackage, packageAlias, detail, version, device, utm, experiment, location, landingPage } = b;
    return relay(await spHub("journeys", { method: "POST", ip, ua, json: { journeyId, slug, event, locale, industry, linkPackage, packageAlias, detail, version, device, utm, experiment, location, landingPage, preview } }));
  }
  // The field nobody sees must stay empty.
  if (str(b.website_url, 200)) return bad();
  const common = { locale, preview, attribution: sanitizeAttribution(b.attribution) ?? undefined, journeyId: str(b.journeyId, 64), adConsent: adConsent(request, b) };
  const extras = Array.isArray(b.extras) ? b.extras.filter((x) => typeof x === "string").slice(0, 12) : [];
  const expectedGross = str(b.expectedGross, 16);

  if ((kind === "book" || kind === "order" || kind === "callback") && SLUG.test(id ?? "")) {
    if (rateLimited(`sp-${kind}:${ip}`, 10, 600_000)) return tooMany();
    if (b.legal !== true && kind !== "callback") return bad(["legal"]);
    const gaps = kind === "callback" ? [] : billingGaps(b.customer);
    if (gaps.length) return bad(gaps);
    if (kind === "book") return relayOffer(id, await spHub(`service-pages/${id}/book`, { method: "POST", ip, ua, json: { ...common, package: b.package, start: b.start, extras, customer: customer(b.customer), idempotencyKey: str(b.idempotencyKey, 64), expectedLocation: b.location === "STUDIO" || b.location === "CUSTOMER_SITE" || b.location === "ONLINE" ? b.location : undefined, meetingType: b.meetingType === "PHONE" || b.meetingType === "MEET" ? b.meetingType : undefined, expectedGross } }));
    if (kind === "order") return relayOffer(id, await spHub(`service-pages/${id}/order`, { method: "POST", ip, ua, json: { ...common, package: b.package, extras, customer: customer(b.customer), idempotencyKey: b.idempotencyKey, scope: b.scope, expectedGross } }));
    return relay(await spHub(`service-pages/${id}/callback`, { method: "POST", ip, ua, json: { ...common, package: b.package, customer: customer(b.customer) } }));
  }
  if ((kind === "booking" || kind === "order-change") && TOKEN.test(id ?? "")) {
    if (rateLimited(`sp-change:${ip}`, 40, 600_000)) return tooMany();
    const page = `${origin()}${spPrefix(locale)}/${kind === "booking" ? "termin" : "auftrag"}/${id}`;
    const pay = { action: "pay", successUrl: `${page}?paid=1`, cancelUrl: page };
    if (b.action === "pay") return relay(await spHub(`${kind === "booking" ? "bookings" : "orders"}/${id}`, { method: "POST", ip, json: pay }));
    if (kind === "booking") return b.action === "cancel" || b.action === "reschedule" ? relay(await spHub(`bookings/${id}`, { method: "POST", ip, json: { action: b.action, start: b.start } })) : bad();
    const change = b.action === "intake" ? { action: "intake", answers: b.answers, complete: b.complete === true } : b.action === "quote" ? { action: "quote", accept: b.accept === true, expectedGross } : b.action === "shoot" ? { action: "shoot", start: b.start } : b.action === "call" ? { action: "call", start: b.start, meetingType: b.meetingType === "PHONE" ? "PHONE" : "MEET", phone: str(b.phone, 40) } : null;
    return change ? relay(await spHub(`orders/${id}`, { method: "POST", ip, json: change })) : bad();
  }
  return missing();
}
