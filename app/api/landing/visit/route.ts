import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { sanitizeAttribution } from "@/lib/attribution";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Counts one landing page view in the Hub. No cookie or device storage: the
 * visit id is random per view, so the Hub counts views, not people. The
 * browser skips this call when Global Privacy Control or Do Not Track is set.
 */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return forbidden();
  const ip = visitorIp(request);
  if (rateLimited(`visit:${ip}`, 30, 60_000)) return tooMany();
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = typeof b?.slug === "string" ? b.slug : "";
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return Response.json({ ok: false }, { status: 400 });
  const path = typeof b?.path === "string" ? b.path.slice(0, 500) : `/lp/${slug}`;
  // Only the referring site, never its full URL (which can carry personal data).
  let referrer: string | null = null;
  try { referrer = typeof b?.referrer === "string" && b.referrer ? new URL(b.referrer).origin : null; } catch { referrer = null; }
  const res = await hubBookingCall("landing-visits", { method: "POST", ip, userAgent: request.headers.get("user-agent"), body: { slug, visitId: randomUUID(), path, referrer, attribution: sanitizeAttribution(b?.attribution) } });
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 202 });
}
