import "server-only";
import { unstable_cache } from "next/cache";

/**
 * A cached read from the Hub that also remembers "not there (any more)". Next's
 * fetch cache only stores successful answers and goes on serving the last one, so
 * a page taken offline in the Hub would have stayed online here. Trouble on the
 * Hub's side still throws: the last good copy stays, and without one the caller decides.
 */
export function cachedHub(url: string, token: string, o: { revalidate: number; tags: string[]; timeout: number }): Promise<{ found: boolean; data: unknown }> {
  return unstable_cache(
    async () => {
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(o.timeout) });
      if (r.status === 404 || r.status === 410) return { found: false, data: null };
      if (!r.ok) throw new Error(`hub answered ${r.status}`);
      return { found: true, data: (await r.json()) as unknown };
    },
    ["hub", url],
    { revalidate: o.revalidate, tags: o.tags },
  )();
}
