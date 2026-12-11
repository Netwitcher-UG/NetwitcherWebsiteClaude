import { NextRequest } from "next/server";
import { hubBookingCall, visitorIp } from "@/lib/hub";
import { rateLimited, tooMany } from "@/lib/booking-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{2,80}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Free appointment times from the Hub. Never cached: availability must be fresh. */
export async function GET(request: NextRequest) {
  const ip = visitorIp(request);
  if (rateLimited(`avail:${ip}`, 60, 60_000)) return tooMany();
  const p = request.nextUrl.searchParams;
  const service = p.get("service") ?? "";
  const pkg = p.get("package");
  const from = p.get("from") ?? "";
  const to = p.get("to") ?? "";
  if (!SLUG.test(service) || (pkg && !SLUG.test(pkg)) || !DAY.test(from) || !DAY.test(to)) return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  const query = new URLSearchParams({ service, from, to, ...(pkg ? { package: pkg } : {}) });
  return hubBookingCall("availability", { method: "GET", query, ip });
}
