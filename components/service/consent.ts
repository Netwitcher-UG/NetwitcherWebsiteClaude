"use client";

import type { Tracking } from "@/lib/service-pages";

/**
 * Ad measurement, only after a yes. Until then no request, cookie or script of
 * Meta, TikTok or Google exists on the page. Meta is told through a single image
 * request whose address we write ourselves, so neither the industry of a link nor
 * a personal booking link can travel along.
 */
const KEY = "nw-consent";
export type Choice = { ads: boolean; at: string };
export const CONSENT_EVENT = "nw-consent-change";
export const CONSENT_OPEN = "nw-consent-open";

export function readChoice(): Choice | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Choice | null;
    return v && typeof v.ads === "boolean" && typeof v.at === "string" ? v : null;
  } catch {
    return null;
  }
}

const COOKIES = ["_fbp", "_fbc", "_ttp", "_tt_enable_cookie", "_ga"];
export function saveChoice(ads: boolean) {
  const before = readChoice();
  try { localStorage.setItem(KEY, JSON.stringify({ ads, at: new Date().toISOString() })); } catch { /* private mode: the choice lasts for this page */ }
  memory = { ads, at: new Date().toISOString() };
  dispatchEvent(new Event(CONSENT_EVENT));
  if (before?.ads && !ads) {
    const names = new Set([...COOKIES, ...document.cookie.split("; ").map((c) => c.split("=")[0]).filter((n) => /^_ga_|^ttcsid/.test(n))]);
    const root = location.hostname.split(".").slice(-2).join(".");
    for (const n of names) for (const d of ["", `; domain=.${root}`, `; domain=${location.hostname}`]) document.cookie = `${n}=; Max-Age=0; path=/${d}`;
    // Scripts that already run cannot be taken back, so the page starts again without them.
    location.reload();
  }
}
let memory: Choice | null = null;
const choice = () => readChoice() ?? memory;

/** Goes along with a booking or order; the Hub stores it and only then reports a conversion. */
export const consentFields = () => { const c = choice(); return c?.ads ? { consent: { agreedAt: c.at } } : {}; };

type W = Window & { ttq?: { page: () => void; track: (e: string, p?: object, o?: object) => void }; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void };
let ids: Tracking | null = null;
let started = false;

/** The public address without anything personal or sensitive: only language and service. */
const cleanUrl = (path = location.pathname) => `${location.origin}${path.replace(/\/(termin|auftrag)\/.*$/, "/$1")}`;
const script = (src: string) => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };
const setCookie = (name: string, value: string) => { document.cookie = `${name}=${value}; Max-Age=7776000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; };

function meta(event: string, o: { id?: string; value?: string | null; currency?: string | null; url?: string } = {}) {
  if (!ids?.meta) return;
  const q = new URLSearchParams({ id: ids.meta, ev: event, dl: o.url ?? cleanUrl(), noscript: "1", ts: String(Date.now()) });
  if (o.id) q.set("eid", o.id);
  if (o.value) { q.set("cd[value]", o.value); q.set("cd[currency]", o.currency ?? "EUR"); }
  const fbp = /(?:^|; )_fbp=([^;]+)/.exec(document.cookie)?.[1];
  const fbc = /(?:^|; )_fbc=([^;]+)/.exec(document.cookie)?.[1];
  if (fbp) q.set("fbp", fbp);
  if (fbc) q.set("fbc", fbc);
  const img = new Image();
  img.referrerPolicy = "no-referrer";
  img.src = `https://www.facebook.com/tr/?${q}`;
}

export function startAds(tracking: Tracking) {
  if (started || !choice()?.ads || !(tracking.meta || tracking.tiktok || tracking.ga4)) return;
  started = true;
  ids = tracking;
  const w = window as W;
  const personal = /\/(termin|auftrag)\//.test(location.pathname);
  const params = new URLSearchParams(location.search);
  if (tracking.meta) {
    if (!document.cookie.includes("_fbp=")) setCookie("_fbp", `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`);
    const click = params.get("fbclid");
    if (click && /^[\w-]{10,250}$/.test(click)) setCookie("_fbc", `fb.1.${Date.now()}.${click}`);
    if (!personal) meta("PageView");
  }
  if (tracking.ga4) {
    w.dataLayer = w.dataLayer ?? [];
    w.gtag = function gtag(...args: unknown[]) { void args; w.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
    w.gtag("js", new Date());
    w.gtag("consent", "default", { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "denied" });
    w.gtag("config", tracking.ga4, { page_location: cleanUrl(), page_referrer: "", send_page_view: !personal });
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tracking.ga4)}`);
  }
  // TikTok's script reads the address bar itself. Where that says more than the service, it stays away; the Hub reports instead.
  if (tracking.tiktok && !personal && !params.has("industry") && !params.has("preview")) {
    const q: unknown[][] & Record<string, unknown> = [] as never;
    const calls = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"];
    for (const c of calls) q[c] = (...a: unknown[]) => q.push([c, ...a]);
    q._i = { [tracking.tiktok]: [] }; q._t = { [tracking.tiktok]: Date.now() }; q._o = { [tracking.tiktok]: {} };
    Object.assign(w, { TiktokAnalyticsObject: "ttq", ttq: q });
    script(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(tracking.tiktok)}&lib=ttq`);
    w.ttq!.page();
  }
}

export function adCheckoutStarted(value: string | null, currency: string) {
  if (!started) return;
  const w = window as W;
  meta("InitiateCheckout", { value, currency });
  w.ttq?.track("InitiateCheckout", value ? { value: Number(value), currency } : {});
  w.gtag?.("event", "begin_checkout", value ? { value: Number(value), currency } : {});
}

/** Same id as the Hub's own report, so a platform counts the purchase once. A renewal never gets here. */
export function adConversion(c: { kind: string; id: string; value: string | null; currency: string | null }) {
  if (!started) return;
  try {
    const key = `nw-c-${c.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { /* counted once by its id anyway */ }
  const w = window as W;
  meta(c.kind === "purchase" ? "Purchase" : c.kind === "schedule" ? "Schedule" : "Lead", { id: c.id, value: c.value, currency: c.currency });
  w.gtag?.("event", c.kind === "purchase" ? "purchase" : "generate_lead", { transaction_id: c.id, ...(c.value ? { value: Number(c.value), currency: c.currency ?? "EUR" } : {}) });
}
