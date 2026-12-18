"use client";

import { useRouter } from "next/navigation";
import { cloneElement, useEffect, useId, useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactElement, type ReactNode, type RefObject } from "react";
import { spPrefix } from "@/lib/service-path";
import type { Offer } from "@/lib/service-pages";
import { isCalendar, offerFacts, offerNote, price, spText, type T, type TextKey } from "@/lib/service-text";
import { adCheckoutStarted, adConversion, adStep, consentFields } from "./consent";
import { useFlow } from "./flow";
import { Icon } from "./icons";
import type { Total } from "./price";
import { clearStore, type Form } from "./store";
import { newKey, track, visitFields } from "./track";

export type Sale = "pay" | "free" | "quote" | "request";
export type When = { day: string; from: string; to: string | null } | null;
export type Errors = Partial<Record<string, string>>;
type Answer = { ok: boolean; error?: string; fields?: string[]; token?: string | null; status?: string; url?: string; test?: boolean; conversion?: { kind: string; id: string } | null };
const PHONE = /^[+0-9 ()/.-]{6,40}$/;
const FAILED: Record<string, TextKey> = { price_changed: "ePrice", payments_unavailable: "ePayments", rate_limited: "eLimit" };
const FIELD: Record<string, TextKey> = { name: "eName", email: "eEmail", phone: "ePhone", address: "eAddress", legal: "eLegal" };

export function problemsOf(v: Form, need: { onSite: boolean; phone: boolean; legal: boolean }, t: T): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = t("eName");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = t("eEmail");
  if ((need.phone || v.phone.trim()) && !PHONE.test(v.phone.trim())) e.phone = t("ePhone");
  if (need.onSite && v.address.trim().length < 5) e.address = t("eAddress");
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
const keyFor = (what: string) => (sent?.what === what ? sent.key : (sent = { what, key: newKey() }).key);

function useSend({ offer, sale, form: v, setErrors, onSite, canPhone, total, extras, onSlotTaken }: Shared, callback: boolean, showField: (name: string) => void) {
  const { page, choice, preview, scope } = useFlow();
  const locale = page.locale;
  const t = useMemo(() => spText(locale), [locale]);
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "done" | "test">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);
  const calendar = isCalendar(offer);
  const quote = sale === "quote";

  async function run() {
    // A second tap before the first answer never sends anything.
    if (busy.current) return;
    busy.current = true;
    setState("sending");
    setMessage(null);
    const stop = (m: string | null) => { busy.current = false; setMessage(m); setState("idle"); };
    const start = calendar ? choice.start : null;
    const referral = new URLSearchParams(location.search);
    const from = [referral.get("from"), referral.get("package")].filter((x) => x && /^[a-z0-9-]{2,60}$/.test(x)).join(" / ");
    const note = [sale === "free" && from ? `${t("about2")}: ${from}` : "", v.note.trim()].filter(Boolean).join("\n");
    const ids = extras.map((x) => x.id);
    const expectedGross = total && !quote ? total.gross : undefined;
    const customer = { name: v.name, email: v.email, phone: v.phone, company: v.business ? v.company : "", address: onSite ? v.address : "", note, customerType: v.business ? "BUSINESS" : "CONSUMER" };
    const base = {
      locale, preview: preview || undefined, package: offer.alias, legal: v.legal, website_url: v.trap, ...visitFields(), ...consentFields(), customer,
      // Anything changed is a new request; the same content sent again is not.
      idempotencyKey: keyFor(JSON.stringify([callback, offer.alias, start, ids, expectedGross, customer, quote ? scope : null, v.phoneCall])),
    };
    try {
      const r = callback
        ? await send(`callback/${page.slug}`, base)
        : calendar
          ? await send(`book/${page.slug}`, { ...base, start, extras: ids, expectedGross, location: offer.location ?? undefined, meetingType: canPhone ? (v.phoneCall ? "PHONE" : "MEET") : undefined })
          : await send(`order/${page.slug}`, { ...base, extras: ids, expectedGross, scope: quote && Object.keys(scope).length ? scope : undefined });
      if (!r.ok) {
        sent = null;
        if (r.error === "slot_taken") return onSlotTaken("timeGone");
        // The message speaks about the new price, so the page has to show it. What was typed and chosen stays.
        if (r.error === "price_changed") router.refresh();
        const bad = (r.fields ?? []).map((x) => x.replace("customer.", "")).filter((x) => x in FIELD);
        if (bad.length) {
          setErrors(Object.fromEntries(bad.map((x) => [x, t(FIELD[x])])));
          stop(null);
          return showField(bad[0]);
        }
        return stop(t(FAILED[r.error ?? ""] ?? "eFailed"));
      }
      adStep(callback ? "consultation_requested" : "booking_request_submitted", { package: offer.alias, location: offer.location });
      clearStore(page.slug);
      if (callback) return setState("done");
      if (r.test || !r.token) return setState("test");
      const personal = `${spPrefix(locale)}/${calendar ? "termin" : "auftrag"}/${r.token}`;
      if (sale === "pay" && (r.status === "HELD" || r.status === "PENDING_PAYMENT")) {
        const pay = await send(`${calendar ? "booking" : "order-change"}/${r.token}`, { action: "pay", locale });
        if (pay.ok && pay.url) {
          track("checkout_started", { packageAlias: offer.alias });
          adCheckoutStarted(total?.dueNow ?? null, offer.pricing?.currency ?? "EUR");
          return location.assign(pay.url);
        }
      }
      // Stored by the Hub at this point; the personal page behind it carries no measurement.
      adConversion(r.conversion);
      // Free, on request, or saved while the payment page did not open: the personal page takes over.
      location.assign(personal);
    } catch {
      // No answer: the key stays, so trying again cannot store the same request twice.
      stop(t("eFailed"));
    }
  }
  return { run, state, message, t, locale, page };
}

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
  useEffect(() => {
    // Sent back from the review because of a field: start there.
    const first = Object.keys(errors)[0];
    if (first) focusField(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found = problemsOf(v, { onSite: onSite && !callback, phone: phoneNeeded, legal: free && !callback }, t);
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
  const input = (name: "name" | "email" | "phone" | "company" | "address", props: InputHTMLAttributes<HTMLInputElement>) => <input name={name} value={v[name]} onChange={(e) => { started(); set({ [name]: e.target.value }); }} {...props} />;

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
        {onSite && !callback && <div className="bk-wide"><Field label={t("address")} error={errors.address}>{input("address", { autoComplete: "street-address" })}</Field></div>}
        <div className="bk-wide"><Field label={t(free ? "topic" : "note")} optional={t("optional")}><textarea name="note" rows={3} maxLength={1000} value={v.note} onChange={(e) => set({ note: e.target.value })} /></Field></div>
      </div>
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
  const { run, state, message, t, locale, page } = useSend(s, false, (name) => (name === "legal" ? legalBox() : toDetails()));
  const pays = sale === "pay";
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
  const label = quote ? t("sendQuote") : pays && total ? t("payNow", { price: price(total.dueNow, offer.pricing!.currency, locale) }) : t(calendar ? "sendRequest" : "callbackSend");
  const row = (title: string, body: ReactNode, change?: () => void) => (
    <div className="bk-row" key={title}><dt>{title}</dt><dd>{body}</dd>{change && <dd><button type="button" className="sp-link" onClick={change}>{t("change")}<span className="sr">: {title}</span></button></dd>}</div>
  );
  return (
    <form className="bk-form" onSubmit={submit} noValidate>
      <h1 className="sp-h2" tabIndex={-1} ref={heading}>{t(pays ? "reviewTitlePay" : "reviewTitle")}</h1>
      <dl className="bk-rows">
        {row(t("stepPackage"), <><b>{offer.name}</b><br />{offerFacts(offer, locale).join(" · ") || offer.summary}{s.extras.map((e) => <span key={e.id}><br />+ {e.name}</span>)}</>, canChoose ? () => go("choose") : undefined)}
        {when && row(t("stepTime"), <><b>{when.day}</b><br /><bdi dir="ltr">{when.from}{when.to ? ` – ${when.to}` : ""}</bdi> {t("berlinTime")}</>, () => go("time"))}
        {onSite && row(t("address"), v.address, toDetails)}
        {quote && page.scope.filter((x) => scope[x.id]?.length).map((x) => row(x.label, scope[x.id].map((y) => x.options.find((o) => o.value === y)?.label).join(join), () => go("choose")))}
        {row(t("contactData"), <>{v.name}{v.business && v.company ? `${join}${v.company}` : ""}<br /><bdi dir="ltr">{v.email}</bdi>{v.phone && <><br /><bdi dir="ltr">{v.phone}</bdi></>}</>, toDetails)}
        {v.note.trim() && row(t("note"), <span className="bk-said">{v.note}</span>, toDetails)}
        {total && !quote && offer.pricing && (
          <div className="bk-row bk-row-total">
            <dt>{t(pays ? "today" : offer.priceMode === "FIXED" ? "total" : "from")}</dt>
            <dd><b><bdi dir="ltr">{price(pays ? total.dueNow : total.gross, offer.pricing.currency, locale)}</bdi></b><br /><small><bdi dir="ltr">{price(total.net, offer.pricing.currency, locale)}</bdi> {t("net")}</small></dd>
          </div>
        )}
      </dl>
      {sale === "request" && (
        <section className="bk-after">
          <h2 className="sp-h3">{t("after")}</h2>
          <ol>{calendar ? <><li>{t("after1")}</li><li>{t("after2")}</li></> : <li>{t("orderHint")}</li>}<li>{t("after3")}</li></ol>
        </section>
      )}
      {note && <p className="sp-notice">{note}</p>}
      <Legal s={s} t={t} />
      {message && <p className="sp-error" role="alert">{message}</p>}
      <div className="bk-end">
        <button className="sp-cta" disabled={state === "sending"}>{pays && <Icon name="lock" size={20} />}<span>{state === "sending" ? t("sending") : label}</span></button>
        <small className="bk-hint">{t(pays ? "stripe" : quote ? "quoteHint" : calendar ? "requestHint" : "orderHint")}</small>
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

function Radios({ legend, name, value, onChange, options }: { legend: string; name: string; value: string; onChange: (v: string) => void; options: [string, string, ("video" | "phone")?][] }) {
  return (
    <fieldset className="sp-switch sp-switch-form">
      <legend>{legend}</legend>
      {options.map(([v, label, icon]) => <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{icon && <Icon name={icon} size={19} />}{label}</span></label>)}
    </fieldset>
  );
}
