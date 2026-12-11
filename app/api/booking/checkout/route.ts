import { NextRequest } from "next/server";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REFERENCE = /^B-\d{4}-\d{6}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Opens Stripe Checkout for a held booking. The return URLs are built here,
 * never taken from the browser; the amount is decided by the Hub.
 */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return forbidden();
  const ip = visitorIp(request);
  if (rateLimited(`checkout:${ip}`, 10, 10 * 60_000)) return tooMany();
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const reference = typeof b?.reference === "string" ? b.reference.trim() : "";
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
  if (!REFERENCE.test(reference) || !EMAIL.test(email)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  const base = (process.env.WEBSITE_PUBLIC_URL ?? site.url).replace(/\/$/, "");
  const prefix = b?.locale === "ar" ? "/ar" : "";
  const ref = encodeURIComponent(reference);
  return hubBookingCall("checkout", {
    method: "POST",
    ip,
    body: { reference, email, successUrl: `${base}${prefix}/buchen/danke?ref=${ref}`, cancelUrl: `${base}${prefix}/buchen/abgebrochen?ref=${ref}` },
  });
}
