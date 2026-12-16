import { NextRequest } from "next/server";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { adConsent } from "@/lib/ad-consent";
import { sanitizeAttribution } from "@/lib/attribution";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIELDS = ["name", "company", "email", "phone", "website", "message", "service", "budget"] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Form block on a landing page → lead in the Hub CRM. Honeypot "website_url", rate limit, consent required. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return forbidden();
  const ip = visitorIp(request);
  if (rateLimited(`lpform:${ip}`, 5, 10 * 60_000)) return tooMany();
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  if (typeof b.website_url === "string" && b.website_url.trim()) return Response.json({ ok: true });
  const slug = typeof b.slug === "string" ? b.slug : "";
  const raw = (b.data ?? {}) as Record<string, unknown>;
  const data: Record<string, string> = {};
  for (const k of FIELDS) if (typeof raw[k] === "string" && raw[k]) data[k] = (raw[k] as string).trim().slice(0, k === "message" ? 2000 : 300);
  const fields: string[] = [];
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) fields.push("slug");
  if (data.email && !EMAIL.test(data.email)) fields.push("email");
  if (!data.email && !data.phone) fields.push("email");
  if (b.consentGiven !== true || typeof b.consentText !== "string" || !b.consentText.trim()) fields.push("consent");
  if (fields.length) return Response.json({ ok: false, error: "invalid", fields }, { status: 400 });
  return hubBookingCall("landing-forms", {
    method: "POST",
    ip,
    body: { slug, formKey: typeof b.formKey === "string" ? b.formKey.slice(0, 40) : "form", data, adConsent: adConsent(request, b) ?? undefined, consentGiven: true, consentText: (b.consentText as string).slice(0, 600), newsletterOptIn: b.newsletterOptIn === true, language: b.language === "ar" ? "ar" : "de", attribution: sanitizeAttribution(b.attribution) },
  });
}
