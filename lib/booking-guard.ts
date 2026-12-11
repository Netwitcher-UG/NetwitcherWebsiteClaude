/**
 * Light, in-process protection for the booking proxy routes (same approach as
 * the contact form): per-IP rate limit and a same-origin check. The Hub applies
 * its own limits as well; this only keeps obvious abuse off the Hub.
 */
const buckets = new Map<string, number[]>();

export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const times = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  const limited = times.length >= max;
  if (!limited) times.push(now);
  buckets.set(key, times);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  return limited;
}

/** Browsers send Origin on POST; a cross-site form or script is refused. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export const tooMany = () => Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
export const forbidden = () => Response.json({ ok: false, error: "forbidden" }, { status: 403 });
