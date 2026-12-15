import type { NextRequest } from "next/server";
import { sanitizeAttribution } from "@/lib/attribution";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";
import { visitorIp } from "@/lib/hub";
import { SLUG, spHub, spPrefix, type SpLocale } from "@/lib/service-pages";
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

/** Only with the visitor's yes, and only the ad platforms' own ids. Read from cookies here, never from the page. */
function adConsent(request: NextRequest, body: Record<string, unknown>) {
  const c = body.consent as { agreedAt?: unknown } | null | undefined;
  if (!c || typeof c.agreedAt !== "string" || Number.isNaN(Date.parse(c.agreedAt))) return null;
  const cookie = (name: string, rule: RegExp) => { const v = request.cookies.get(name)?.value; return v && rule.test(v) ? v : undefined; };
  const clicks = (body.attribution as { clickIds?: { ttclid?: unknown } } | null)?.clickIds;
  const ttclid = typeof clicks?.ttclid === "string" && /^[\w.-]{1,500}$/.test(clicks.ttclid) ? clicks.ttclid : undefined;
  return { agreedAt: new Date(c.agreedAt).toISOString(), fbp: cookie("_fbp", /^fb\.[\w.-]{1,120}$/), fbc: cookie("_fbc", /^fb\.[\w.-]{1,300}$/), ttp: cookie("_ttp", /^[\w.-]{1,120}$/), ttclid, userAgent: request.headers.get("user-agent")?.slice(0, 400) };
}

function customer(v: unknown) {
  const c = (v ?? {}) as Record<string, unknown>;
  return { name: str(c.name, 160) ?? "", email: str(c.email, 200) ?? "", phone: str(c.phone, 40), company: str(c.company, 160), website: str(c.website, 200), address: str(c.address, 300), note: str(c.note, 1000), customerType: c.customerType === "CONSUMER" ? "CONSUMER" : "BUSINESS" };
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
  if ((kind === "booking" || kind === "order") && TOKEN.test(id ?? "")) return relay(await spHub(`${kind}s/${id}`, { ip, query: new URLSearchParams({ locale: localeOf(p.get("locale")), ...range }) }));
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
    const { journeyId, slug, event, industry, linkPackage, packageAlias, detail, version, device, utm, experiment } = b;
    return relay(await spHub("journeys", { method: "POST", ip, ua, json: { journeyId, slug, event, locale, industry, linkPackage, packageAlias, detail, version, device, utm, experiment, preview } }));
  }
  // The field nobody sees must stay empty.
  if (str(b.website_url, 200)) return bad();
  const common = { locale, preview, attribution: sanitizeAttribution(b.attribution) ?? undefined, journeyId: str(b.journeyId, 64), adConsent: adConsent(request, b) };
  const extras = Array.isArray(b.extras) ? b.extras.filter((x) => typeof x === "string").slice(0, 12) : [];
  const expectedGross = str(b.expectedGross, 16);

  if ((kind === "book" || kind === "order" || kind === "callback") && SLUG.test(id ?? "")) {
    if (rateLimited(`sp-${kind}:${ip}`, 10, 600_000)) return tooMany();
    if (b.legal !== true && kind !== "callback") return bad(["legal"]);
    if (kind === "book") return relay(await spHub(`service-pages/${id}/book`, { method: "POST", ip, ua, json: { ...common, package: b.package, start: b.start, extras, customer: customer(b.customer), meetingType: b.meetingType === "PHONE" || b.meetingType === "MEET" ? b.meetingType : undefined, expectedGross } }));
    if (kind === "order") return relay(await spHub(`service-pages/${id}/order`, { method: "POST", ip, ua, json: { ...common, package: b.package, extras, customer: customer(b.customer), idempotencyKey: b.idempotencyKey, scope: b.scope, expectedGross } }));
    return relay(await spHub(`service-pages/${id}/callback`, { method: "POST", ip, ua, json: { ...common, package: b.package, customer: customer(b.customer) } }));
  }
  if ((kind === "booking" || kind === "order-change") && TOKEN.test(id ?? "")) {
    if (rateLimited(`sp-change:${ip}`, 40, 600_000)) return tooMany();
    const page = `${origin()}${spPrefix(locale)}/${kind === "booking" ? "termin" : "auftrag"}/${id}`;
    const pay = { action: "pay", successUrl: `${page}?paid=1`, cancelUrl: page };
    if (b.action === "pay") return relay(await spHub(`${kind === "booking" ? "bookings" : "orders"}/${id}`, { method: "POST", ip, json: pay }));
    if (kind === "booking") return b.action === "cancel" || b.action === "reschedule" ? relay(await spHub(`bookings/${id}`, { method: "POST", ip, json: { action: b.action, start: b.start } })) : bad();
    const change = b.action === "intake" ? { action: "intake", answers: b.answers, complete: b.complete === true } : b.action === "quote" ? { action: "quote", accept: b.accept === true, expectedGross } : b.action === "shoot" ? { action: "shoot", start: b.start } : null;
    return change ? relay(await spHub(`orders/${id}`, { method: "POST", ip, json: change })) : bad();
  }
  return missing();
}
