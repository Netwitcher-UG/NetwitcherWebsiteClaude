import type { NextRequest } from "next/server";

/** Only with the visitor's yes, and only the ad platforms' own ids. Read from cookies here, never from the page. */
export function adConsent(request: NextRequest, body: Record<string, unknown>) {
  const c = body.consent as { agreedAt?: unknown; providers?: unknown } | null | undefined;
  if (!c || typeof c.agreedAt !== "string" || Number.isNaN(Date.parse(c.agreedAt))) return null;
  // Without the list of named providers a yes covers nobody.
  const providers = Array.isArray(c.providers) ? (["meta", "tiktok", "ga4"] as const).filter((p) => (c.providers as unknown[]).includes(p)) : [];
  if (!providers.length) return null;
  const cookie = (name: string, rule: RegExp) => { const v = request.cookies.get(name)?.value; return v && rule.test(v) ? v : undefined; };
  const clicks = (body.attribution as { clickIds?: { ttclid?: unknown } } | null)?.clickIds;
  const ttclid = typeof clicks?.ttclid === "string" && /^[\w.-]{1,500}$/.test(clicks.ttclid) ? clicks.ttclid : undefined;
  return { agreedAt: new Date(c.agreedAt).toISOString(), fbp: cookie("_fbp", /^fb\.[\w.-]{1,120}$/), fbc: cookie("_fbc", /^fb\.[\w.-]{1,300}$/), ttp: cookie("_ttp", /^[\w.-]{1,120}$/), ttclid, providers, gaClientId: providers.includes("ga4") ? /^GA\d\.\d\.(\d{1,20}\.\d{1,20})$/.exec(request.cookies.get("_ga")?.value ?? "")?.[1] : undefined, userAgent: request.headers.get("user-agent")?.slice(0, 400) };
}
