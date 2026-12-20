import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { adConsent } from "@/lib/ad-consent";
import { sanitizeAttribution } from "@/lib/attribution";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{2,80}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * Reserves a slot. Only the fields below are forwarded; whatever else the
 * browser sends (a price, a discount, a status) is dropped here and would be
 * ignored by the Hub anyway. The honeypot field "website_url" must stay empty.
 */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return forbidden();
  const ip = visitorIp(request);
  if (rateLimited(`reserve:${ip}`, 8, 10 * 60_000)) return tooMany();
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  if (str(b.website_url, 200)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  const c = (b.customer ?? {}) as Record<string, unknown>;
  const service = str(b.service, 80);
  const pkg = str(b.package, 60);
  const start = str(b.start, 40);
  // The total the visitor saw. The Hub only compares it with its own price.
  const expectedGross = /^\d{1,10}\.\d{2}$/.test(str(b.expectedGross, 14)) ? str(b.expectedGross, 14) : null;
  const customer = {
    firstName: str(c.firstName, 80),
    lastName: str(c.lastName, 80),
    email: str(c.email, 200).toLowerCase(),
    phone: str(c.phone, 40) || undefined,
    company: str(c.company, 160) || undefined,
    address: str(c.address, 300) || undefined,
    note: str(c.note, 1000) || undefined,
    customerType: c.customerType === "CONSUMER" ? "CONSUMER" : "BUSINESS",
    // The visitor pressed "send request": the Hub keeps it a request, whatever recovers meanwhile.
    ...(b.request === true ? { addressFallback: "request" as const } : {}),
  };
  const fields: string[] = [];
  if (!SLUG.test(service)) fields.push("service");
  if (pkg && !SLUG.test(pkg)) fields.push("package");
  if (Number.isNaN(Date.parse(start))) fields.push("start");
  if (!customer.firstName) fields.push("customer.firstName");
  if (!customer.lastName) fields.push("customer.lastName");
  if (!EMAIL.test(customer.email)) fields.push("customer.email");
  if (b.acceptTerms !== true) fields.push("acceptTerms");
  if (fields.length) return Response.json({ ok: false, error: "invalid", fields }, { status: 400 });
  // Campaign labels only; re-validated here and again in the Hub. Never affects price or availability.
  const attribution = sanitizeAttribution(b.attribution);
  const language = b.language === "ar" ? "ar" : b.language === "en" ? "en" : "de";
  const res = await hubBookingCall("reservations", { method: "POST", ip, body: { service, ...(pkg ? { package: pkg } : {}), start: new Date(start).toISOString(), ...(expectedGross ? { expectedGross } : {}), language, customer, adConsent: adConsent(request, b) ?? undefined, ...(attribution ? { attribution } : {}) } });
  // The visitor saw an outdated price: drop the cached catalogue so the page shows the current one.
  if (res.status === 409 && ((await res.clone().json()) as { error?: string }).error === "price_changed") revalidateTag("hub-catalog");
  return res;
}
