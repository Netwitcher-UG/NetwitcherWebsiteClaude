"use client";

import { useRouter } from "next/navigation";
import { cloneElement, useEffect, useId, useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import { spPrefix } from "@/lib/service-path";
import { whatsappHref } from "@/lib/site";
import type { Offer } from "@/lib/service-pages";
import { billingOf, billingToSend, billingZipOk, failureOf, unpaidFallback, type Failure, type Sale } from "@/lib/booking-rules";
import { asksScope, isCalendar, momentOf, offerFacts, offerNote, payWindowOf, price, revisionsLine, spText, type T, type TextKey, monthlyTerms } from "@/lib/service-text";
import { adCheckoutStarted, adConversion, adStep, consentFields } from "./consent";
import { useFlow } from "./flow";
import { Icon } from "./icons";
import type { Total } from "./price";
import { clearStore, type Form } from "./store";
import { newKey, track, visitFields } from "./track";

export { billingOf, type Sale };
export type When = { day: string; /** Day, month and year in numbers. */ date: string; from: string; to: string | null } | null;
export type Errors = Partial<Record<string, string>>;
type Answer = { ok: boolean; error?: string; fields?: string[]; token?: string | null; status?: string; url?: string; test?: boolean; /** The Hub says: nothing wrong with the input, the same can be sent again. */ retryable?: boolean; conversion?: { kind: string; id: string } | null };
const PHONE = /^[+0-9 ()/.-]{6,40}$/;
const FIELD: Record<string, TextKey> = { name: "eName", email: "eEmail", phone: "ePhone", address: "eAddress", legal: "eLegal", street: "eStreet", houseNo: "eHouseNo", zip: "eZip", city: "eCity", bStreet: "eStreet", bHouseNo: "eHouseNo", bZip: "eZip", bCity: "eCity", bCountry: "eCountry" };
/** The Hub names fields its own way; the form has one name per input. */
const FIELD_NAME: Record<string, string> = { "shoot.street": "street", "shoot.houseNumber": "houseNo", "shoot.zip": "zip", "shoot.city": "city", "billing.street": "bStreet", "billing.houseNumber": "bHouseNo", "billing.zip": "bZip", "billing.city": "bCity", "billing.country": "bCountry" };

export function problemsOf(v: Form, need: { onSite: boolean; phone: boolean; legal: boolean; /** The address is asked field by field. */ area?: boolean; /** The billing address is asked. */ bill?: boolean }, t: T): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = t("eName");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = t("eEmail");
  if ((need.phone || v.phone.trim()) && !PHONE.test(v.phone.trim())) e.phone = t("ePhone");
  if (need.onSite && need.area) {
    if (v.street.trim().length < 2) e.street = t("eStreet");
    if (!v.houseNo.trim()) e.houseNo = t("eHouseNo");
    if (!/^\d{5}$/.test(v.zip.trim())) e.zip = t("eZip");
    if (v.city.trim().length < 2) e.city = t("eCity");
  } else if (need.onSite && v.address.trim().length < 5) e.address = t("eAddress");
  if (need.bill) {
    if (v.bStreet.trim().length < 2) e.bStreet = t("eStreet");
    if (!v.bHouseNo.trim()) e.bHouseNo = t("eHouseNo");
    if (!billingZipOk(v.bZip, v.bCountry)) e.bZip = t("eZip");
    if (v.bCity.trim().length < 2) e.bCity = t("eCity");
    // Typed by the customer. An empty country is never read as Germany.
    if (v.bCountry.trim().length < 2) e.bCountry = t("eCountry");
  }
  if (need.legal && !v.legal) e.legal = t("eLegal");
  return e;
}

async function send(path: string, body: unknown): Promise<Answer> {
  const r = await fetch(`/api/sp/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json()) as Answer;
}

type Shared = {
  offer: Offer; sale: Sale; form: Form; setForm: (p: Partial<Form>) => void; errors: Errors; setErrors: (e: Errors) => void; heading: RefObject<HTMLHeadingElement | null>;
  onSite: boolean; canPhone: boolean; total: Total | null; extras: { id: string; name: string }[]; onSlotTaken: (why: "timeGone" | "placeMoved") => void;
};

/** One key per thing somebody sends. Pressing twice, or again after a lost answer, is the same request for the Hub. */
let sent: { what: string; key: string } | null = null;
/**
 * "Send without payment" is a decision about one booking: this package, this time, this address.
 * Only the customer's tap on that button sets it; no error and no failed payment does. It holds for
 * every further attempt of that booking, also when the provider works again, so a retry can never
 * turn into a payment the customer did not ask for.
 */
let unpaidFor: string | null = null;
/** The request whose arrival was already reported, so a retry of the payment page reports nothing twice. */
let reported: string | null = null;
const keyFor = (what: string) => (sent?.what === what ? sent.key : (sent = { what, key: newKey() }).key);

function useSend({ offer, sale, form: v, setErrors, onSite, canPhone, total, extras, onSlotTaken }: Shared, callback: boolean, showField: (name: string) => void) {
  const { page, choice, preview, scope } = useFlow();
  const locale = page.locale;
  const t = useMemo(() => spText(locale), [locale]);
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "opening" | "done" | "test">("idle");
  const [message, setMessage] = useState<string | null>(null);
  /** Why it did not go through and what the customer can do about it. `personal`: the booking is stored and has a page of its own. */
  const [problem, setProblem] = useState<(Failure & { personal?: string }) | null>(null);
  const [, redraw] = useState(0);
  const busy = useRef(false);
  const area = onSite && offer.area === "BERLIN";
  const calendar = isCalendar(offer);
  const quote = sale === "quote";
  // Only the answers this order asked for; one from another path stays here.
  const answers = Object.fromEntries(page.scope.filter((s) => asksScope(s, offer, quote) && scope[s.id]?.length).map((s) => [s.id, scope[s.id]]));
  const bill = callback ? null : billingOf(sale, offer, onSite, v);
  const booking = JSON.stringify([offer.alias, calendar ? choice.start : null, area ? [v.street.trim(), v.houseNo.trim(), v.zip.trim(), v.city.trim()] : null]);
  const unpaidChosen = !callback && unpaidFor === booking;

  async function run(choseUnpaid = false) {
    // A second tap before the first answer never sends anything.
    if (busy.current) return;
    busy.current = true;
    if (choseUnpaid) unpaidFor = booking;
    const unpaid = !callback && unpaidFor === booking;
    setState("sending");
    setMessage(null);
    setProblem(null);
    const stop = (m: string | null) => { busy.current = false; setMessage(m); setState("idle"); };
    const start = calendar ? choice.start : null;
    const referral = new URLSearchParams(location.search);
    const from = [referral.get("from"), referral.get("package")].filter((x) => x && /^[a-z0-9-]{2,60}$/.test(x)).join(" / ");
    const note = [sale === "free" && from ? `${t("about2")}: ${from}` : "", v.note.trim()].filter(Boolean).join("\n");
    const ids = extras.map((x) => x.id);
    const expectedGross = total && !quote ? total.gross : undefined;
    const shoot = area ? { street: v.street.trim(), houseNumber: v.houseNo.trim(), zip: v.zip.trim(), city: v.city.trim() } : null;
    const company = v.business ? v.company.trim() : "";
    // A request without payment is no direct payment: no billing address goes with it.
    const billing = unpaid ? null : billingToSend(bill, v, shoot, company);
    // The offer price as the page knows it: until when a payment that is already running can be completed.
    const completeBy = offer.sale ? (payWindowOf(offer.promotion).completeBy ?? offer.promotion?.endsAt ?? offer.sale.endsAt) : null;
    const fail = (r: Answer, stored?: string) => {
      const f = failureOf(r.error, { retryable: r.retryable, stored: Boolean(stored), completeBy, now: Date.now() });
      setProblem({ ...f, personal: stored });
      if (f.refresh) router.refresh();
      return stop(t(f.text, f.text === "ePayStartClosedUntil" && completeBy ? momentOf(completeBy) : undefined));
    };
    const customer = { name: v.name, email: v.email, phone: v.phone, company: v.business ? v.company : "", address: shoot ? addressLine(v) : onSite ? v.address : "", ...(shoot ? { shoot } : {}), ...(billing ? { billing } : {}), ...unpaidFallback(sale, unpaid), note, customerType: v.business ? "BUSINESS" : "CONSUMER" };
    const base = {
      locale, preview: preview || undefined, package: offer.alias, legal: v.legal, website_url: v.trap, ...visitFields(), ...consentFields(), customer,
      // Anything changed is a new request; the same content sent again is not.
      idempotencyKey: keyFor(JSON.stringify([callback, offer.alias, start, ids, expectedGross, customer, answers, v.phoneCall])),
    };
    try {
      const r = callback
        ? await send(`callback/${page.slug}`, base)
        : calendar
          ? await send(`book/${page.slug}`, { ...base, start, extras: ids, expectedGross, location: offer.location ?? undefined, meetingType: canPhone ? (v.phoneCall ? "PHONE" : "MEET") : undefined })
          : await send(`order/${page.slug}`, { ...base, extras: ids, expectedGross, scope: Object.keys(answers).length ? answers : undefined });
      if (!r.ok) {
        sent = null;
        if (r.error === "slot_taken") return onSlotTaken("timeGone");
        const bad = (r.fields ?? []).map((x) => x.replace("customer.", "")).map((x) => FIELD_NAME[x] ?? x).filter((x) => x in FIELD);
        if (bad.length) {
          setErrors(Object.fromEntries(bad.map((x) => [x, t(FIELD[x])])));
          stop(null);
          return showField(bad[0]);
        }
        // What was typed and chosen stays. Where the message speaks about something new (a price), the page is loaded again.
        return fail(r);
      }
      if (reported !== base.idempotencyKey) {
        reported = base.idempotencyKey;
        adStep(callback ? "consultation_requested" : "booking_request_submitted", { package: offer.alias, location: offer.location });
      }
      if (callback || r.test || !r.token) {
        unpaidFor = null;
        clearStore(page.slug);
        return setState(callback ? "done" : "test");
      }
      const personal = `${spPrefix(locale)}/${calendar ? "termin" : "auftrag"}/${r.token}`;
      if (sale === "pay" && !unpaid && (r.status === "HELD" || r.status === "PENDING_PAYMENT")) {
        const pay = await send(`${calendar ? "booking" : "order-change"}/${r.token}`, { action: "pay", locale });
        if (pay.ok && pay.url) {
          track("checkout_started", { packageAlias: offer.alias });
          adCheckoutStarted(total?.dueNow ?? null, offer.pricing?.currency ?? "EUR");
          clearStore(page.slug);
          setState("opening");
          return location.assign(pay.url);
        }
        // The time is held and nothing was paid. The customer stays here with everything entered and decides:
        // try the payment again (the same key finds the same booking) or open the booking's own page.
        // This page never turns the held booking into a request.
        return fail(pay, personal);
      }
      // Stored by the Hub at this point; the personal page behind it carries no measurement.
      adConversion(r.conversion);
      unpaidFor = null;
      clearStore(page.slug);
      // Free, a request, or a request without payment the customer chose: the personal page shows what the Hub stored.
      location.assign(personal);
    } catch {
      // No answer: the key stays, so trying again cannot store the same request twice.
      stop(t("eFailed"));
    } finally {
      // The button says what the next tap does.
      redraw((n) => n + 1);
    }
  }
  return { run, state, message, problem, unpaidChosen, t, locale, page };
}

/** "Musterstraße 12, 10115 Berlin" from the four fields. */
export const addressLine = (v: Pick<Form, "street" | "houseNo" | "zip" | "city">) => `${v.street.trim()} ${v.houseNo.trim()}, ${v.zip.trim()} ${v.city.trim()}`;

const Result = ({ t, done }: { t: T; done: boolean }) => (
  <div className="sp-result" role="status"><span className="sp-tick"><Icon name="check" size={30} /></span><h1 className="sp-h2">{t(done ? "callbackDone" : "testDone")}</h1></div>
);

/** Who is coming. Only what the team needs to answer; everything optional says so. Free calls and call-backs are sent from here. */
export function Details({ kind, onNext, ...s }: Shared & { kind: "details" | "callback"; onNext: () => void }) {
  const { sale, form: v, setForm: set, errors, setErrors, heading, onSite, canPhone, offer } = s;
  const callback = kind === "callback";
  const free = sale === "free";
  const direct = callback || free;
  const form = useRef<HTMLFormElement>(null);
  const begun = useRef(false);
  const focusField = (name: string) => (form.current?.elements.namedItem(name) as HTMLElement | null)?.focus();
  const { run, state, message, t } = useSend(s, callback, focusField);
  const phoneNeeded = callback || (canPhone && v.phoneCall);
  const bill = callback ? null : billingOf(sale, offer, onSite, v);
  useEffect(() => {
    // Sent back from the review because of a field: start there.
    const first = Object.keys(errors)[0];
    if (first) focusField(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found = problemsOf(v, { onSite: onSite && !callback, phone: phoneNeeded, legal: free && !callback, area: offer.area === "BERLIN", bill: bill?.ask }, t);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      track("form_error", { detail: first, packageAlias: offer.alias });
      return focusField(first);
    }
    if (!callback) track("details_completed", { packageAlias: offer.alias, location: offer.location, once: true });
    if (direct) return void run();
    onNext();
  };
  const started = () => {
    if (begun.current || callback) return;
    begun.current = true;
    track("details_started", { packageAlias: offer.alias, location: offer.location, once: true });
  };
  if (state === "done" || state === "test") return <Result t={t} done={state === "done"} />;
  const input = (name: "name" | "email" | "phone" | "company" | "address" | "street" | "houseNo" | "zip" | "city" | "bStreet" | "bHouseNo" | "bZip" | "bCity" | "bCountry", props: InputHTMLAttributes<HTMLInputElement>) => <input name={name} value={v[name]} onChange={(e) => { started(); set({ [name]: e.target.value }); }} {...props} />;

  return (
    <form ref={form} className="bk-form" onSubmit={submit} noValidate>
      <h1 className="sp-h2" tabIndex={-1} ref={heading}>{t(callback ? "callbackTitle" : "stepDetails")}</h1>
      {canPhone && !callback && <Radios legend={t("meetingHow")} name="meeting" value={v.phoneCall ? "PHONE" : "MEET"} onChange={(x) => set({ phoneCall: x === "PHONE" })} options={[["PHONE", t("byPhone"), "phone"], ["MEET", t("meet"), "video"]]} />}
      {!direct && <Radios legend={t("buyer")} name="buyer" value={v.business ? "b" : "c"} onChange={(x) => set({ business: x === "b" })} options={[["b", t("business")], ["c", t("consumer")]]} />}
      <div className="bk-fields">
        <Field label={t("name")} error={errors.name}>{input("name", { autoComplete: "name", enterKeyHint: "next" })}</Field>
        <Field label={t("email")} hint={callback ? undefined : t("emailHint")} error={errors.email}>{input("email", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false, dir: "ltr", enterKeyHint: "next" })}</Field>
        <Field label={t("phone")} optional={phoneNeeded ? undefined : t("optional")} error={errors.phone}>{input("phone", { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", enterKeyHint: "next" })}</Field>
        {!direct && v.business && <Field label={t("company")} optional={t("optional")}>{input("company", { autoComplete: "organization", enterKeyHint: "next" })}</Field>}
        {onSite && !callback && offer.area !== "BERLIN" && <div className="bk-wide"><Field label={t("address")} error={errors.address}>{input("address", { autoComplete: "street-address" })}</Field></div>}
        {onSite && !callback && offer.area === "BERLIN" && (
          <fieldset className="bk-wide bk-address">
            <legend>{t("address")} <small>{t("berlinOnly")}</small></legend>
            <p className="bk-hint">{t("berlinHint")}</p>
            <div className="bk-address-grid">
              <Field label={t("street")} error={errors.street}>{input("street", { autoComplete: "address-line1", enterKeyHint: "next" })}</Field>
              <Field label={t("houseNo")} error={errors.houseNo}>{input("houseNo", { autoComplete: "address-line2", enterKeyHint: "next", dir: "ltr" })}</Field>
              <Field label={t("zip")} error={errors.zip}>{input("zip", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 5, dir: "ltr", enterKeyHint: "next" })}</Field>
              <Field label={t("city")} error={errors.city}>{input("city", { autoComplete: "address-level2", enterKeyHint: "next" })}</Field>
            </div>
          </fieldset>
        )}
        {bill && (
          <fieldset className="bk-wide bk-address">
            <legend>{t("billing")}</legend>
            {onSite && offer.area === "BERLIN" && <div className="sp-legal bk-same"><label><input type="checkbox" name="billSame" checked={v.billSame} onChange={(e) => set({ billSame: e.target.checked })} /><span>{t("billSame")}</span></label></div>}
            {bill.ask && (
              <>
                <p className="bk-hint">{t("billHint")}</p>
                <div className="bk-address-grid">
                  <Field label={t("street")} error={errors.bStreet}>{input("bStreet", { autoComplete: "billing address-line1", enterKeyHint: "next" })}</Field>
                  <Field label={t("houseNo")} error={errors.bHouseNo}>{input("bHouseNo", { autoComplete: "billing address-line2", enterKeyHint: "next", dir: "ltr" })}</Field>
                  <Field label={t("zip")} error={errors.bZip}>{input("bZip", { autoComplete: "billing postal-code", maxLength: 12, dir: "ltr", enterKeyHint: "next" })}</Field>
                  <Field label={t("city")} error={errors.bCity}>{input("bCity", { autoComplete: "billing address-level2", enterKeyHint: "next" })}</Field>
                  <div className="bk-wide"><Field label={t("country")} error={errors.bCountry}>{input("bCountry", { autoComplete: "billing country-name", enterKeyHint: "next" })}</Field></div>
                </div>
              </>
            )}
          </fieldset>
        )}
      </div>
      <details className="bk-more" open={Boolean(v.note.trim()) || undefined}>
        <summary>{t("moreDetails")}<small>{t("optional")}</small><Icon name="plus" size={18} /></summary>
        <Field label={t(free ? "topic" : "note")} optional={t("optional")}><textarea name="note" rows={3} maxLength={1000} value={v.note} onChange={(e) => set({ note: e.target.value })} /></Field>
      </details>
      <div className="sp-trap" aria-hidden="true"><label>Website<input name="website_url" tabIndex={-1} autoComplete="off" value={v.trap} onChange={(e) => set({ trap: e.target.value })} /></label></div>
      {free && !callback && <Legal s={s} t={t} />}
      {message && <p className="sp-error" role="alert">{message}</p>}
      <div className="bk-end">
        <button className="sp-cta" disabled={state === "sending"}><span>{state === "sending" ? t("sending") : t(callback ? "callbackSend" : free ? "bookFree" : "toReview")}</span>{!direct && <Icon name="chevron" size={20} className="sp-fwd" />}</button>
        {free && !callback && <small className="bk-hint">{t("freeHint")}</small>}
      </div>
    </form>
  );
}

/** Everything once more, changeable, with the price and what happens next. Only this button sends something. */
export function Review({ when, calendar, canChoose, ...s }: Shared & { when: When; calendar: boolean; canChoose: boolean }) {
  const { offer, sale, form: v, setErrors, heading, onSite, total } = s;
  const { go, scope } = useFlow();
  const legalBox = () => document.getElementById("sp-legal")?.focus();
  const toDetails = () => go("details");
  const { run, state, message, problem, unpaidChosen, t, locale, page } = useSend(s, false, (name) => (name === "legal" ? legalBox() : toDetails()));
  // Chosen "without payment": from here on nothing on this page speaks of paying.
  const pays = sale === "pay" && !unpaidChosen;
  const bill = billingOf(sale, offer, onSite, v);
  const quote = sale === "quote";
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!v.legal) {
      setErrors({ legal: t("eLegal") });
      track("form_error", { detail: "legal", packageAlias: offer.alias });
      return legalBox();
    }
    void run();
  };
  if (state === "test" || state === "done") return <Result t={t} done={false} />;
  const join = locale === "ar" ? "، " : ", ";
  const note = quote ? null : offerNote(offer, locale);
  // Where an order becomes binding the button says so in the words the law expects; the amount stands right above it.
  const label = quote ? t("sendQuote") : pays && total ? t("payBind") : t(calendar ? "sendRequest" : "callbackSend");
  const revisions = revisionsLine(offer, locale);
  const waiting = state === "sending" || state === "opening";
  const row = (title: string, body: ReactNode, change?: () => void) => (
    <div className="bk-row" key={title}><dt>{title}</dt><dd>{body}</dd>{change && <dd><button type="button" className="sp-link" onClick={change}>{t("change")}<span className="sr">: {title}</span></button></dd>}</div>
  );
  return (
    <form className="bk-form" onSubmit={submit} noValidate>
      <h1 className="sp-h2" tabIndex={-1} ref={heading}>{t(pays ? "reviewTitlePay" : "reviewTitle")}</h1>
      <dl className="bk-rows">
        {row(t("stepPackage"), <><b>{offer.name}</b><br />{offerFacts(offer, locale).join(" · ") || offer.summary}{s.extras.map((e) => <span key={e.id}><br />+ {e.name}</span>)}</>, canChoose ? () => go("choose") : undefined)}
        {when && row(t("stepTime"), <><b>{when.day}</b> <small><bdi dir="ltr">{when.date}</bdi></small><br /><bdi dir="ltr">{when.from}{when.to ? ` – ${when.to}` : ""}</bdi> {t("berlinTime")}</>, () => go("time"))}
        {onSite && row(t("address"), offer.area === "BERLIN" ? <>{addressLine(v)}<br /><small>{t("berlinOnly")}</small></> : v.address, toDetails)}
        {bill && row(t("billing"), bill.same ? t("billSameShort") : <>{v.business && v.company.trim() ? <>{v.company.trim()}<br /></> : null}{addressLine({ street: v.bStreet, houseNo: v.bHouseNo, zip: v.bZip, city: v.bCity })}<br />{v.bCountry.trim()}</>, toDetails)}
        {page.scope.filter((x) => asksScope(x, offer, quote) && scope[x.id]?.length).map((x) => row(x.label, <>{scope[x.id].map((y) => x.options.find((o) => o.value === y)?.label).join(join)}{!quote && x.options.some((o) => o.offer && scope[x.id].includes(o.value)) && <><br /><small>{t("notInTotal")}</small></>}</>, () => go("choose")))}
        {row(t("contactData"), <>{v.name}{v.business && v.company ? `${join}${v.company}` : ""}<br /><bdi dir="ltr">{v.email}</bdi>{v.phone && <><br /><bdi dir="ltr">{v.phone}</bdi></>}</>, toDetails)}
        {v.note.trim() && row(t("note"), <span className="bk-said">{v.note}</span>, toDetails)}
        {total && !quote && offer.pricing && (
          <div className="bk-row bk-row-total">
            <dt>{t(pays ? "payTotal" : offer.priceMode === "FIXED" ? "total" : "from")}</dt>
            <dd><b><bdi dir="ltr">{price(pays ? total.dueNow : total.gross, offer.pricing.currency, locale)}</bdi></b><br /><small><bdi dir="ltr">{price(total.net, offer.pricing.currency, locale)}</bdi> {t("net")} + <bdi dir="ltr">{price(total.tax, offer.pricing.currency, locale)}</bdi> {t("vatLine", { rate: Number(offer.pricing.taxRatePercent) })}</small></dd>
          </div>
        )}
      </dl>
      {sale === "request" && (
        <section className="bk-after">
          <h2 className="sp-h3">{t("after")}</h2>
          <ol>{calendar ? <><li>{t("after1")}</li><li>{t("after2")}</li></> : <>{page.callAfterOrder && <li>{t("callNext")}</li>}<li>{t("orderHint")}</li></>}<li>{t("after3")}</li></ol>
        </section>
      )}
      {revisions && <p className="bk-incl"><Icon name="check" size={18} />{revisions}</p>}
      {note && <p className="sp-notice">{note}</p>}
      {pays && !note && <p className="sp-notice">{t(calendar ? "payAfter" : page.callAfterOrder ? "payAfterCall" : "payAfterOrder")}</p>}
      {pays && offer.monthly && offer.pricing && total && <p className="sp-notice">{monthlyTerms(offer, price(total.gross, offer.pricing.currency, locale), locale)}</p>}
      <Legal s={s} t={t} />
      {message && (
        <div className="sp-error" role="alert">
          <p>{message}</p>
          {problem && (
            <p className="bk-fix">
              {problem.retry && <button type="button" className="sp-link" disabled={waiting} onClick={() => void run()}>{t("retry")}</button>}
              {problem.fix && <button type="button" className="sp-link" onClick={toDetails}>{t("change")}: {t(problem.fix === "billing" ? "billing" : "address")}</button>}
              {/* The customer's own decision, offered and never taken for them. */}
              {problem.unpaid && sale === "pay" && !unpaidChosen && <button type="button" className="sp-link" disabled={waiting} onClick={() => void run(true)}>{t("sendUnpaid")}</button>}
              {problem.personal && <a className="sp-link" href={problem.personal}>{t("toMyBooking")}</a>}
              {problem.retry && <a className="sp-link" href={whatsappHref()} target="_blank" rel="noopener noreferrer">{t("whatsapp")}</a>}
            </p>
          )}
        </div>
      )}
      <div className="bk-end">
        <button className="sp-cta" disabled={waiting}>{pays && <Icon name="lock" size={20} />}<span>{state === "opening" ? t("opening") : state === "sending" ? t("sending") : label}</span></button>
        <small className="bk-hint">{pays ? (calendar ? `${t("stripe")} · ${t("holdNote")}` : t("stripe")) : t(quote ? "quoteHint" : calendar ? "requestHint" : "orderHint")}</small>
      </div>
    </form>
  );
}

function Legal({ s, t }: { s: Shared; t: T }) {
  const { page } = useFlow();
  const base = page.locale === "ar" ? "/ar" : "";
  const bad = s.errors.legal;
  return (
    <div className="sp-legal">
      <label>
        <input id="sp-legal" name="legal" type="checkbox" checked={s.form.legal} onChange={(e) => s.setForm({ legal: e.target.checked })} aria-invalid={Boolean(bad)} aria-describedby={bad ? "sp-e-legal" : undefined} />
        <span>{t("legal")} <a href={`${base}/agb`} target="_blank">{t("terms")}</a> {t("legalAnd")} <a href={`${base}/datenschutz`} target="_blank">{t("privacyDoc")}</a> {t("legalEnd")}</span>
      </label>
      {bad && <p className="sp-error" id="sp-e-legal" role="alert">{bad}</p>}
    </div>
  );
}

/** Label above, one column, the error right under its field. */
export function Field({ label, optional, hint, error, children }: { label: string; optional?: string; hint?: string; error?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  return (
    <div className="sp-field" data-optional={optional ? true : undefined}>
      <label htmlFor={id}>{label}{optional && <small>{optional}</small>}</label>
      {cloneElement(children, { id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-e` : hint ? `${id}-h` : undefined })}
      {hint && !error && <small id={`${id}-h`}>{hint}</small>}
      {error && <p className="sp-error" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  );
}

export function Radios({ legend, name, value, onChange, options }: { legend: string; name: string; value: string; onChange: (v: string) => void; options: [string, string, ("video" | "phone")?][] }) {
  return (
    <fieldset className="sp-switch sp-switch-form">
      <legend>{legend}</legend>
      {options.map(([v, label, icon]) => <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{icon && <Icon name={icon} size={19} />}{label}</span></label>)}
    </fieldset>
  );
}
