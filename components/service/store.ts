"use client";

/**
 * What somebody has entered so far, for a reload, the browser's Back button or a
 * change of language. Only in this tab (sessionStorage), only until the request
 * is sent, and never sent anywhere from here.
 */
export type Kept = { alias: string | null; start: string | null; extras: string[]; scope: Record<string, string[]> };
export type Form = { name: string; email: string; phone: string; company: string; address: string; street: string; houseNo: string; zip: string; city: string; /** The invoice goes to the shoot address: the customer's own tick, never set for them. Only asked where there is one. */ billSame: boolean; bStreet: string; bHouseNo: string; bZip: string; bCity: string; /** As typed. Never filled in for the customer. */ bCountry: string; note: string; business: boolean; legal: boolean; phoneCall: boolean; trap: string };
export const EMPTY: Form = { name: "", email: "", phone: "", company: "", address: "", street: "", houseNo: "", zip: "", city: "", billSame: false, bStreet: "", bHouseNo: "", bZip: "", bCity: "", bCountry: "", note: "", business: true, legal: false, phoneCall: true, trap: "" };

const read = (key: string): unknown => { try { return JSON.parse(sessionStorage.getItem(key) ?? "null"); } catch { return null; } };
const write = (key: string, v: unknown) => { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* blocked storage: it stays in memory */ } };
const FORM = "nw-form";

export function readStore(slug: string): Kept | null {
  const v = read(`nw-book-${slug}`) as Partial<Kept> | null;
  if (!v || typeof v !== "object") return null;
  const strings = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === "string") : []);
  const start = typeof v.start === "string" && Date.parse(v.start) > Date.now() ? v.start : null;
  return { alias: typeof v.alias === "string" ? v.alias : null, start, extras: strings(v.extras), scope: v.scope && typeof v.scope === "object" ? Object.fromEntries(Object.entries(v.scope).map(([k, x]) => [k, strings(x)])) : {} };
}
export const writeStore = (slug: string, v: Kept) => write(`nw-book-${slug}`, v);

let memory: Form | null = null;
export function readForm(): Form {
  if (memory) return memory;
  const v = read(FORM) as Partial<Form> | null;
  const out = { ...EMPTY };
  // The agreement and the hidden field are never carried over from storage.
  if (v && typeof v === "object") for (const k of ["name", "email", "phone", "company", "address", "street", "houseNo", "zip", "city", "bStreet", "bHouseNo", "bZip", "bCity", "bCountry", "note"] as const) if (typeof v[k] === "string") out[k] = v[k]!;
  if (v && typeof v.business === "boolean") out.business = v.business;
  if (v && typeof v.phoneCall === "boolean") out.phoneCall = v.phoneCall;
  if (v && typeof v.billSame === "boolean") out.billSame = v.billSame;
  return (memory = out);
}
export function writeForm(v: Form) {
  memory = v;
  write(FORM, { ...v, legal: undefined, trap: undefined });
}
/** Sent: nothing of it stays behind on a shared device. */
export function clearStore(slug: string) {
  memory = null;
  try { sessionStorage.removeItem(FORM); sessionStorage.removeItem(`nw-book-${slug}`); } catch { /* nothing was stored */ }
}
