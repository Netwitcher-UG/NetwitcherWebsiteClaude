/**
 * Campaign attribution from the landing URL (UTM values, ad click ids, the
 * landing page slug). It travels only in links and in the booking request
 * itself — nothing is written to cookies or storage on the visitor's device.
 * Usable on the server and in the browser.
 */
export type Attribution = {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  landingPage: string | null;
  clickIds: Partial<Record<"gclid" | "fbclid" | "ttclid" | "msclkid", string>> | null;
};

const UTM = { utm_source: "utmSource", utm_medium: "utmMedium", utm_campaign: "utmCampaign", utm_content: "utmContent", utm_term: "utmTerm" } as const;
const CLICK_IDS = ["gclid", "fbclid", "ttclid", "msclkid"] as const;
const LABEL = /^[\p{L}\p{N} ._\-+/:|()]{1,160}$/u;
const CLICK = /^[A-Za-z0-9._\-]{1,300}$/;
const SLUG = /^[a-z0-9-]{1,120}$/;

type Params = { get(name: string): string | null };

export function attributionFromParams(params: Params): Attribution | null {
  const a: Attribution = { utmSource: null, utmMedium: null, utmCampaign: null, utmContent: null, utmTerm: null, landingPage: null, clickIds: null };
  for (const [param, key] of Object.entries(UTM) as [keyof typeof UTM, (typeof UTM)[keyof typeof UTM]][]) {
    const v = params.get(param)?.trim();
    if (v && LABEL.test(v)) a[key] = v;
  }
  const lp = params.get("lp")?.trim();
  if (lp && SLUG.test(lp)) a.landingPage = lp;
  for (const id of CLICK_IDS) {
    const v = params.get(id)?.trim();
    if (v && CLICK.test(v)) a.clickIds = { ...(a.clickIds ?? {}), [id]: v };
  }
  return Object.values(a).some((v) => v !== null) ? a : null;
}

/** Plain record (from Next's searchParams) → Params. */
export function paramsOf(record: Record<string, string | string[] | undefined>): Params {
  return { get: (name) => { const v = record[name]; return typeof v === "string" ? v : Array.isArray(v) ? (v[0] ?? null) : null; } };
}

/** Query parameters that carry an attribution to the next page (e.g. /buchen). */
export function attributionQuery(a: Attribution | null): Record<string, string> {
  if (!a) return {};
  const q: Record<string, string> = {};
  for (const [param, key] of Object.entries(UTM) as [keyof typeof UTM, (typeof UTM)[keyof typeof UTM]][]) if (a[key]) q[param] = a[key]!;
  if (a.landingPage) q.lp = a.landingPage;
  for (const [id, v] of Object.entries(a.clickIds ?? {})) if (v) q[id] = v;
  return q;
}

/** Re-validates an attribution that arrived in a request body (never trusted as-is). */
export function sanitizeAttribution(value: unknown): Attribution | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const flat = new URLSearchParams();
  const put = (param: string, raw: unknown) => { if (typeof raw === "string") flat.set(param, raw); };
  put("utm_source", v.utmSource); put("utm_medium", v.utmMedium); put("utm_campaign", v.utmCampaign); put("utm_content", v.utmContent); put("utm_term", v.utmTerm); put("lp", v.landingPage);
  const ids = (v.clickIds ?? {}) as Record<string, unknown>;
  for (const id of CLICK_IDS) put(id, ids[id]);
  return attributionFromParams(flat);
}
