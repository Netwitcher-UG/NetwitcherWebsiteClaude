import type { Offer } from "./service-pages";
import type { TextKey } from "./service-text";

/**
 * The booking's rules that need no screen: who is asked for a billing address,
 * what an answer of the Hub means for the customer, which amounts a personal
 * page may show. Type imports only, so the browser and the tests share one copy.
 */

export type Sale = "pay" | "free" | "quote" | "request";

/**
 * Billing data is asked only where money is taken right away: never for a free call, a quote or a request.
 * `same` is the customer's own tick "the invoice goes to the shoot address", and counts only where a
 * complete shoot address exists (an offer at the customer's place inside the area). `ask`: the fields are on screen.
 */
export function billingOf(sale: Sale, offer: Pick<Offer, "payNow" | "area">, onSite: boolean, v: { billSame: boolean }): { same: boolean; ask: boolean } | null {
  if (sale !== "pay" || !offer.payNow) return null;
  const same = onSite && offer.area === "BERLIN" && v.billSame;
  return { same, ask: !same };
}

export type ShootAddress = { street: string; houseNumber: string; zip: string; city: string };
export type BillingFields = { bStreet: string; bHouseNo: string; bZip: string; bCity: string; bCountry: string };
export type BillingToSend = { company?: string; sameAsShoot: true } | ({ company?: string; country: string } & ShootAddress);

/**
 * What is sent as billing address. The country is the one the customer typed and nothing else;
 * "same as the shoot address" sends the tick alone, the Hub copies the address it checked.
 */
export function billingToSend(bill: { same: boolean; ask: boolean } | null, v: BillingFields, shoot: ShootAddress | null, company: string): BillingToSend | null {
  if (!bill) return null;
  const who = company.trim() ? { company: company.trim() } : {};
  if (bill.same && shoot) return { ...who, sameAsShoot: true };
  return { ...who, street: v.bStreet.trim(), houseNumber: v.bHouseNo.trim(), zip: v.bZip.trim(), city: v.bCity.trim(), country: v.bCountry.trim() };
}

const GERMANY = /^(de|deu|deutschland|germany|ألمانيا|المانيا)$/i;
/** A German postcode has five digits; elsewhere the Hub takes two to twelve characters. */
export const billingZipOk = (zip: string, country: string) => (GERMANY.test(country.trim()) ? /^\d{5}$/.test(zip.trim()) : /^[A-Za-z0-9 -]{2,12}$/.test(zip.trim()));

/** "request" is sent when the customer pressed a request button: the one of a package shown as a request, or "send a request without payment" for this very booking. */
export const unpaidFallback = (sale: Sale, chosen: boolean): { addressFallback: "request" } | Record<string, never> => (sale === "request" || (sale === "pay" && chosen) ? { addressFallback: "request" } : {});

export type Failure = {
  text: TextKey;
  /** Nothing is wrong with what was entered: the same thing can be sent again. */
  retry: boolean;
  /** Where the customer can put it right. */
  fix: "address" | "billing" | null;
  /** The customer may choose to send a request without payment instead. Offered, never done for them. */
  unpaid: boolean;
  /** The page shows something that is no longer true and has to be loaded again. */
  refresh: boolean;
};
type Known = Partial<Failure> & { text: TextKey };

const FAILURES: Record<string, Known> = {
  calendar_unavailable: { text: "eCalendar", retry: true, unpaid: true },
  payments_unavailable: { text: "ePayments", retry: true, unpaid: true },
  address_unavailable: { text: "eAddressDown", retry: true, unpaid: true },
  address_unverified: { text: "eUnverified", fix: "address", unpaid: true },
  address_required: { text: "eAddress", fix: "address" },
  outside_area: { text: "eOutside", fix: "address" },
  billing_required: { text: "eBilling", fix: "billing" },
  billing_invalid: { text: "eBilling", fix: "billing" },
  price_changed: { text: "ePrice", refresh: true },
  offer_ended: { text: "eOfferEnded", refresh: true },
  pay_start_closed: { text: "ePayStartClosed", refresh: true },
  hold_expired: { text: "eHold" },
  rate_limited: { text: "eLimit" },
  request_only: { text: "eRequestOnly" },
  slot_taken: { text: "timeGone" },
  too_late: { text: "tooLate" },
  file_rejected: { text: "fileBad" },
};

/**
 * What an error of the Hub means for the customer. A code this page does not know gets the safe sentence
 * "that did not work, your details are still here, try again" and a retry: never a guess, never a silent
 * change of what was asked for.
 *
 * `stored`: the booking exists and only the payment page did not open; a request without payment is not
 * offered then (that booking is held for a payment). `completeBy`/`now`: while a payment that is already
 * running can still be completed, "no new payment can be started" is said with that moment.
 */
export function failureOf(error: string | null | undefined, o: { retryable?: boolean; stored?: boolean; completeBy?: string | null; now?: number } = {}): Failure {
  const known = FAILURES[error ?? ""];
  const f: Failure = { retry: !known, fix: null, unpaid: false, refresh: false, ...(known ?? { text: "eFailed" }) };
  if (o.retryable) f.retry = true;
  if (o.stored) {
    f.unpaid = false;
    if (error === "payments_unavailable" || !known) f.text = "ePayOpen";
  }
  if (error === "offer_ended" || error === "pay_start_closed") {
    const until = Date.parse(o.completeBy ?? "");
    if (Number.isFinite(until) && o.now !== undefined && o.now < until) f.text = "ePayStartClosedUntil";
  }
  return f;
}

export type Amount = { amount: string; currency: string };
export type Money = { collected: Amount | null; refunded: Amount | null; net: Amount; due: Amount | null };

const REFUND_STATES = ["REFUNDED", "PARTIALLY_REFUNDED", "REFUND_REQUESTED"];

/**
 * The money of a booking as the personal page may show it. Every figure is the Hub's; nothing is
 * subtracted here, so money that went back can never turn into money that is owed.
 *
 * Read from `payment: { collected, refunded, net, due, dueKnown?, currency }` (each amount a string or
 * `{ amount, currency }`). An older Hub sends `{ paid, currency, remaining? }`: `paid` is then what was
 * kept, and `remaining` counts only while no refund exists.
 */
export function moneyOf(payment: unknown, paymentStatus?: string | null): Money | null {
  if (!payment || typeof payment !== "object") return null;
  const p = payment as Record<string, unknown>;
  const fallback = typeof p.currency === "string" && p.currency ? p.currency : "EUR";
  const read = (v: unknown): Amount | null => {
    const amount = typeof v === "string" ? v : v && typeof v === "object" ? (v as { amount?: unknown }).amount : null;
    if (typeof amount !== "string" || !Number.isFinite(Number(amount))) return null;
    const currency = v && typeof v === "object" && typeof (v as { currency?: unknown }).currency === "string" ? (v as { currency: string }).currency : fallback;
    return { amount, currency };
  };
  const positive = (a: Amount | null) => (a && Number(a.amount) > 0 ? a : null);
  const collected = positive(read(p.collected));
  const refunded = positive(read(p.refunded));
  const net = read(p.net) ?? read(p.paid);
  if (!net || (!collected && !refunded && Number(net.amount) <= 0)) return null;
  const refund = Boolean(refunded) || REFUND_STATES.includes(paymentStatus ?? "");
  // The approved figure first. The older one only where no refund can have distorted it.
  const due = "due" in p ? (p.dueKnown === false ? null : positive(read(p.due))) : refund ? null : positive(read(p.remaining));
  return { collected, refunded, net, due };
}
