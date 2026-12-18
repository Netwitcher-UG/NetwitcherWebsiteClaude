"use client";

import type { Tracking } from "@/lib/service-pages";

/**
 * Ad measurement, only after a yes, and only for the providers that were named
 * when the visitor said yes. Until then no request, cookie or script of Meta,
 * TikTok or Google exists on the page. Meta is told through a single request
 * whose address we write ourselves, so nothing from the address bar, a form or
 * a personal link can travel along. Personal and preview pages never start any.
 */
const KEY = "nw-consent";
export type Provider = "meta" | "tiktok" | "ga4";
export const PROVIDERS: Provider[] = ["meta", "tiktok", "ga4"];
export type Choice = { ads: boolean; at: string; v?: number; providers?: Provider[] };
export const CONSENT_EVENT = "nw-consent-change";
export const CONSENT_OPEN = "nw-consent-open";

let memory: Choice | null = null;
export function readChoice(): Choice | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Choice | null;
    return v && typeof v.ads === "boolean" && typeof v.at === "string" ? v : memory;
  } catch {
    return memory;
  }
}

export const configured = (t: Tracking): Provider[] => PROVIDERS.filter((p) => Boolean(t[p]));
/** A yes from before the providers were written down does not say who it was for, so it covers nobody. */
export const agreed = (c: Choice | null): Provider[] => (c?.ads && Array.isArray(c.providers) ? PROVIDERS.filter((p) => c.providers!.includes(p)) : []);
/** Asked when there is no answer yet, or when a provider was added after a yes. A no stays a no. */
export const mustAsk = (c: Choice | null, t: Tracking): boolean => configured(t).length > 0 && (c === null || (c.ads && configured(t).some((p) => !agreed(c).includes(p))));
const allowed = (t: Tracking): Tracking => {
  const yes = agreed(readChoice());
  return { meta: yes.includes("meta") ? t.meta : null, tiktok: yes.includes("tiktok") ? t.tiktok : null, ga4: yes.includes("ga4") ? t.ga4 : null };
};

const COOKIES = ["_fbp", "_fbc", "_ttp", "_tt_enable_cookie", "_ga"];
export function saveChoice(ads: boolean, tracking: Tracking) {
  const before = readChoice();
  memory = { ads, at: new Date().toISOString(), v: 2, providers: ads ? configured(tracking) : [] };
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* blocked storage: the choice lasts until the page is closed */ }
  dispatchEvent(new Event(CONSENT_EVENT));
  if (before?.ads && !ads) {
    const names = new Set([...COOKIES, ...document.cookie.split("; ").map((c) => c.split("=")[0]).filter((n) => /^_ga_|^ttcsid/.test(n))]);
    const root = location.hostname.split(".").slice(-2).join(".");
    for (const n of names) for (const d of ["", `; domain=.${root}`, `; domain=${location.hostname}`]) document.cookie = `${n}=; Max-Age=0; path=/${d}`;
    // Scripts that already run cannot be taken back, so the page starts again without them.
    if (running) location.reload();
  }
}

/** Goes along with a booking or an inquiry; the Hub stores it and only then reports a conversion. */
export const consentFields = () => { const c = readChoice(); const providers = agreed(c); return providers.length ? { consent: { agreedAt: c!.at, providers } } : {}; };

type W = Window & { ttq?: { page: () => void; track: (e: string, p?: object, o?: object) => void }; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
let ids: Tracking | null = null;
let running = false;
let counted: string | null = null;

/** Personal booking and order pages, return pages of the payment, and previews. */
export const isPrivate = (path: string, search: string) => /\/(termin|auftrag)(\/|$)|\/buchen\/(danke|abgebrochen)/.test(path) || new URLSearchParams(search).has("preview");
/** TikTok's script reads the address bar itself, so it only starts where every parameter is a campaign parameter. */
const HARMLESS = /^(utm_[a-z]+|gclid|fbclid|ttclid|msclkid|lp|from|package|location|billing|service)$/;
const cleanUrl = (path: string) => `${location.origin}${path}`;
const script = (src: string) => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };
const setCookie = (name: string, value: string) => { document.cookie = `${name}=${value}; Max-Age=7776000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; };

function meta(event: string, o: { id?: string; value?: string | null; currency?: string | null; data?: Record<string, string> } = {}) {
  if (!ids?.meta) return;
  const q = new URLSearchParams({ id: ids.meta, ev: event, dl: cleanUrl(location.pathname), noscript: "1", ts: String(Date.now()) });
  if (o.id) q.set("eid", o.id);
  if (o.value) { q.set("cd[value]", o.value); q.set("cd[currency]", o.currency ?? "EUR"); }
  for (const [k, v] of Object.entries(o.data ?? {})) q.set(`cd[${k}]`, v);
  const fbp = /(?:^|; )_fbp=([^;]+)/.exec(document.cookie)?.[1];
  const fbc = /(?:^|; )_fbc=([^;]+)/.exec(document.cookie)?.[1];
  if (fbp) q.set("fbp", fbp);
  if (fbc) q.set("fbc", fbc);
  // keepalive: an answer is often followed by the next page at once.
  void fetch(`https://www.facebook.com/tr/?${q}`, { mode: "no-cors", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer" }).catch(() => {});
}

function start(tracking: Tracking): boolean {
  const yes = allowed(tracking);
  if (!configured(yes).length) return false;
  ids = { meta: ids?.meta ?? yes.meta, tiktok: ids?.tiktok ?? null, ga4: ids?.ga4 ?? null };
  const w = window as W;
  const params = new URLSearchParams(location.search);
  if (yes.meta) {
    if (!document.cookie.includes("_fbp=")) setCookie("_fbp", `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`);
    const click = params.get("fbclid");
    if (click && /^[\w-]{10,250}$/.test(click) && !document.cookie.includes(click)) setCookie("_fbc", `fb.1.${Date.now()}.${click}`);
  }
  if (yes.ga4 && !ids.ga4) {
    ids.ga4 = yes.ga4;
    w.dataLayer = w.dataLayer ?? [];
    w.gtag = function gtag(...args: unknown[]) { void args; w.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
    w.gtag("js", new Date());
    w.gtag("consent", "default", { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "denied" });
    w.gtag("config", yes.ga4, { page_location: cleanUrl(location.pathname), page_referrer: "", send_page_view: false });
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(yes.ga4)}`);
  }
  if (yes.tiktok && !ids.tiktok && [...params.keys()].every((k) => HARMLESS.test(k))) {
    ids.tiktok = yes.tiktok;
    const q: unknown[][] & Record<string, unknown> = [] as never;
    const calls = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
    for (const c of calls) q[c] = (...a: unknown[]) => q.push([c, ...a]);
    q._i = { [yes.tiktok]: [] }; q._t = { [yes.tiktok]: Date.now() }; q._o = { [yes.tiktok]: {} };
    Object.assign(w, { TiktokAnalyticsObject: "ttq", ttq: q });
    script(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(yes.tiktok)}&lib=ttq`);
  }
  running = true;
  return true;
}

/** One page view per navigation: not for a second mount, not for an anchor, again when the visitor comes back later. */
export function pageView(tracking: Tracking, path: string) {
  if (isPrivate(path, location.search)) {
    // Reached inside the running page: start again, so no script stays on a personal address.
    if (running) location.reload();
    return;
  }
  if (counted === path || !start(tracking)) return;
  counted = path;
  const w = window as W;
  meta("PageView");
  w.gtag?.("event", "page_view", { page_location: cleanUrl(path), page_title: "", page_referrer: "" });
  if ([...new URLSearchParams(location.search).keys()].every((k) => HARMLESS.test(k))) w.ttq?.page();
  for (const [step, o] of waiting.splice(0)) adStep(step, o);
  if (shown && shown.path === path) { const { step, o } = shown; shown = null; adStep(step, o); }
}
/** The browser brought the page back from its own memory: that is a new visit to it. */
export const pageRestored = () => { counted = null; };

/** Steps, each under its own name. Only the offer's key and the place go along: never an address, a time or a name. */
let last = { mark: "", at: 0 };
/** A link can open the booking a moment before the page view is counted. Only kept for a visitor who has already agreed. */
const waiting: [AdStep, { package?: string | null; location?: string | null }][] = [];
/** The page's own "it was seen": told together with the page view, also when the yes comes later. */
let shown: { path: string; step: AdStep; o: { package?: string | null; location?: string | null } } | null = null;
/** Told to all three platforms under their own name; everything else goes to Analytics only. */
const ADS = {
  landing_page_view: { meta: "ViewContent", tiktok: "ViewContent", ga4: "landing_page_view" },
  service_view: { meta: "ViewContent", tiktok: "ViewContent", ga4: "view_item" },
  package_selected: { meta: "package_selected", tiktok: "package_selected", ga4: "package_selected" },
  booking_started: { meta: "booking_started", tiktok: "booking_started", ga4: "booking_started" },
  time_selected: { meta: "time_selected", tiktok: "time_selected", ga4: "time_selected" },
  whatsapp_clicked: { meta: "whatsapp_clicked", tiktok: "whatsapp_clicked", ga4: "whatsapp_clicked" },
} as const;
const ANALYTICS_ONLY = ["portfolio_video_play", "portfolio_video_complete", "package_view", "location_selected", "calendar_viewed", "date_selected", "customer_details_started", "customer_details_completed", "booking_request_submitted", "consultation_requested"] as const;
export type AdStep = keyof typeof ADS | (typeof ANALYTICS_ONLY)[number];
export function adStep(step: AdStep, o: { package?: string | null; location?: string | null } = {}) {
  if ((step === "service_view" || step === "landing_page_view") && (!running || counted !== location.pathname)) {
    shown = { path: location.pathname, step, o };
    return;
  }
  if (!running) {
    if (agreed(readChoice()).length && !isPrivate(location.pathname, location.search) && waiting.length < 8) waiting.push([step, { ...o }]);
    return;
  }
  // One tap on WhatsApp can be announced by the link and by the selector; the same package twice is one choice.
  const mark = step === "whatsapp_clicked" ? step : `${step}|${o.package ?? ""}|${o.location ?? ""}`;
  if (last.mark === mark && (step === "package_selected" || Date.now() - last.at < 1500)) return;
  last = { mark, at: Date.now() };
  const data: Record<string, string> = {};
  if (o.package && /^[A-Za-z0-9_-]{1,80}$/.test(o.package)) data.package = o.package;
  if (o.location && /^[A-Z_]{4,20}$/.test(o.location)) data.location = o.location;
  const w = window as W;
  const names = step in ADS ? ADS[step as keyof typeof ADS] : null;
  w.gtag?.("event", names?.ga4 ?? step, data);
  if (!names) return;
  meta(names.meta, { data });
  w.ttq?.track(names.tiktok, data);
}

export function adCheckoutStarted(value: string | null, currency: string) {
  if (!running) return;
  const w = window as W;
  meta("InitiateCheckout", { value, currency });
  w.ttq?.track("InitiateCheckout", value ? { value: Number(value), currency } : {});
  w.gtag?.("event", "begin_checkout", value ? { value: Number(value), currency } : {});
}

/**
 * Only for facts the Hub has already stored, with the Hub's own id, so a platform
 * counts browser and server once. Payments are not sent from a browser at all.
 * When the Hub reports to Analytics itself, this stays out of it: Analytics
 * merges nothing but purchases.
 */
export function adConversion(c: { kind: string; id: string } | null | undefined, tracking?: Tracking) {
  if (!running || !c || (c.kind !== "lead" && c.kind !== "schedule") || !/^[a-z]+-[0-9a-f]{32}$/.test(c.id)) return;
  try {
    const key = `nw-c-${c.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { /* counted once by its id anyway */ }
  const w = window as W;
  meta(c.kind === "schedule" ? "Schedule" : "Lead", { id: c.id });
  w.ttq?.track(c.kind === "schedule" ? "Contact" : "SubmitForm", {}, { event_id: c.id });
  if (!(tracking ?? ids)?.ga4Server) w.gtag?.("event", c.kind === "schedule" ? "booking_confirmed" : "generate_lead", { event_id: c.id });
}
