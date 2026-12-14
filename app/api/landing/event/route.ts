import { NextRequest } from "next/server";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { forbidden, rateLimited, sameOrigin, tooMany } from "@/lib/booking-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENTS = new Set(["video_played", "portfolio_viewed", "booking_cta_clicked", "package_selected", "availability_viewed", "date_selected", "time_selected", "checkout_started", "no_availability", "booking_failed", "payment_failed", "whatsapp_clicked"]);

/** One funnel step of a landing page, forwarded to the Hub. Only the event name, page and package key pass through. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return forbidden();
  const ip = visitorIp(request);
  if (rateLimited(`lp-event:${ip}`, 60, 60_000)) return tooMany();
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = typeof b?.slug === "string" ? b.slug : "";
  const viewId = typeof b?.viewId === "string" ? b.viewId : "";
  const event = typeof b?.event === "string" ? b.event : "";
  const packageKey = typeof b?.packageKey === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(b.packageKey) ? b.packageKey : null;
  if (!/^[a-z0-9-]{1,120}$/.test(slug) || !/^[A-Za-z0-9_-]{8,64}$/.test(viewId) || !EVENTS.has(event)) return Response.json({ ok: false }, { status: 400 });
  const res = await hubBookingCall("landing-events", { method: "POST", ip, body: { slug, viewId, event, packageKey } });
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 202 });
}
