"use client";

import { useRouter } from "next/navigation";
import { cloneElement, useId, useMemo, useRef, useState, type FormEvent, type ReactElement, type RefObject } from "react";
import { spPrefix, type Offer } from "@/lib/service-pages";
import { dayLong, isCalendar, price, spText, timeOf, type TextKey } from "@/lib/service-text";
import { TotalBox, type Total } from "./booking";
import { adCheckoutStarted, adConversion, consentFields } from "./consent";
import { useFlow } from "./flow";
import { Icon } from "./icons";
import { newKey, track, visitFields } from "./track";

type Form = { name: string; email: string; phone: string; company: string; address: string; note: string; business: boolean; legal: boolean; phoneCall: boolean; trap: string };
// Kept while the visitor moves between the steps; gone with the tab.
let draft: Form = { name: "", email: "", phone: "", company: "", address: "", note: "", business: true, legal: false, phoneCall: true, trap: "" };

type Answer = { ok: boolean; error?: string; fields?: string[]; token?: string | null; status?: string; url?: string; test?: boolean; conversion?: { kind: string; id: string } | null };
const PHONE = /^[+0-9 ()/.-]{6,40}$/;
const FAILED: Record<string, TextKey> = { price_changed: "ePrice", payments_unavailable: "ePayments", rate_limited: "eLimit" };
const FIELD: Record<string, TextKey> = { name: "eName", email: "eEmail", phone: "ePhone", address: "eAddress", legal: "eLegal" };

async function send(path: string, body: unknown): Promise<Answer> {
  const r = await fetch(`/api/sp/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json()) as Answer;
}

type Props = { kind: "details" | "callback"; offer: Offer; extras: { id: string; name: string }[]; total: Total | null; kindOfSale: "pay" | "free" | "quote" | "request"; heading: RefObject<HTMLHeadingElement | null>; onSlotTaken: (why: "timeGone" | "placeMoved") => void };

export function Details({ kind, offer, extras, total, kindOfSale, heading, onSlotTaken }: Props) {
  const { page, choice, preview, scope, back } = useFlow();
  const locale = page.locale;
  const t = useMemo(() => spText(locale), [locale]);
  const callback = kind === "callback";
  const [pays, free, quote] = [kindOfSale === "pay", kindOfSale === "free", kindOfSale === "quote"];
  const calendar = isCalendar(offer);
  const start = calendar ? choice.start : null;
  const onSite = !callback && calendar && offer.location === "CUSTOMER_SITE";
  const canPhone = !callback && free && Boolean(page.booking?.allowPhone);
  const [v, setV] = useState<Form>(draft);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "done" | "test">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const key = useRef("");
  const form = useRef<HTMLFormElement>(null);
  const phoneNeeded = callback || (canPhone && v.phoneCall);
  const legalBase = locale === "ar" ? "/ar" : "";

  const set = (patch: Partial<Form>) => {
    draft = { ...v, ...patch };
    setV(draft);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))));
  };
  const focusField = (name: string) => (form.current?.elements.namedItem(name) as HTMLElement | null)?.focus();

  const check = () => {
    const e: typeof errors = {};
    if (v.name.trim().length < 2) e.name = t("eName");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = t("eEmail");
    if ((phoneNeeded || v.phone.trim()) && !PHONE.test(v.phone.trim())) e.phone = t("ePhone");
    if (onSite && v.address.trim().length < 5) e.address = t("eAddress");
    if (!callback && !v.legal) e.legal = t("eLegal");
    return e;
  };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (state === "sending") return;
    const found = check();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      track("form_error", { detail: first, packageAlias: offer.alias });
      return focusField(first);
    }
    setState("sending");
    setMessage(null);
    key.current ||= newKey();
    const referral = new URLSearchParams(location.search);
    const from = [referral.get("from"), referral.get("package")].filter((x) => x && /^[a-z0-9-]{2,60}$/.test(x)).join(" / ");
    const note = [free && from ? `${t("about2")}: ${from}` : "", v.note.trim()].filter(Boolean).join("\n");
    const base = {
      locale, preview: preview || undefined, package: offer.alias, legal: v.legal, website_url: v.trap, ...visitFields(), ...consentFields(),
      customer: { name: v.name, email: v.email, phone: v.phone, company: v.business ? v.company : "", address: onSite ? v.address : "", note, customerType: v.business ? "BUSINESS" : "CONSUMER" },
    };
    const expectedGross = total && !quote ? total.gross : undefined;
    const ids = extras.map((x) => x.id);
    try {
      const r = callback
        ? await send(`callback/${page.slug}`, base)
        : calendar
          ? await send(`book/${page.slug}`, { ...base, start, extras: ids, expectedGross, location: offer.location ?? undefined, meetingType: canPhone ? (v.phoneCall ? "PHONE" : "MEET") : undefined })
          : await send(`order/${page.slug}`, { ...base, extras: ids, expectedGross, idempotencyKey: key.current, scope: quote && Object.keys(scope).length ? scope : undefined });
      if (!r.ok) {
        if (r.error === "slot_taken") return onSlotTaken("timeGone");
        // The message speaks about the new price, so the page has to show it. What was typed and chosen stays.
        if (r.error === "price_changed") { router.refresh(); key.current = ""; setMessage(t("ePrice")); return setState("idle"); }
        const bad = (r.fields ?? []).map((x) => x.replace("customer.", "")).filter((x) => x in FIELD);
        if (bad.length) {
          setErrors(Object.fromEntries(bad.map((x) => [x, t(FIELD[x])])));
          setState("idle");
          return focusField(bad[0]);
        }
        setMessage(t(FAILED[r.error ?? ""] ?? "eFailed"));
        return setState("idle");
      }
      if (callback) return setState("done");
      if (r.test || !r.token) return setState("test");
      const personal = `${spPrefix(locale)}/${calendar ? "termin" : "auftrag"}/${r.token}`;
      if (pays && (r.status === "HELD" || r.status === "PENDING_PAYMENT")) {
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
      setMessage(t("eFailed"));
      setState("idle");
    }
  }

  if (state === "done" || state === "test")
    return (
      <div className="sp-panel sp-result" role="status">
        <span className="sp-tick">
          <Icon name="check" size={30} />
        </span>
        <h1 className="sp-h2">{t(state === "done" ? "callbackDone" : "testDone")}</h1>
      </div>
    );

  const label = callback ? t("callbackSend") : quote ? t("sendQuote") : free ? t("bookFree") : pays && total ? t("payNow", { price: price(total.dueNow, offer.pricing!.currency, locale) }) : t(calendar ? "sendRequest" : "callbackSend");
  const input = (name: "name" | "email" | "phone" | "company" | "address", props: React.InputHTMLAttributes<HTMLInputElement>) => <input name={name} value={v[name]} onChange={(e) => set({ [name]: e.target.value })} {...props} />;

  return (
    <form ref={form} className="sp-details" onSubmit={submit} noValidate>
      <div className="sp-col">
        <h1 className="sp-h2" tabIndex={-1} ref={heading}>
          {t(callback ? "callbackTitle" : "tabDetails")}
        </h1>
        {canPhone && (
          <Radios
            legend={t("meetingHow")}
            name="meeting"
            value={v.phoneCall ? "PHONE" : "MEET"}
            onChange={(x) => set({ phoneCall: x === "PHONE" })}
            options={[
              ["PHONE", t("byPhone"), "phone"],
              ["MEET", t("meet"), "video"],
            ]}
          />
        )}
        <Field label={t("name")} error={errors.name}>
          {input("name", { autoComplete: "name" })}
        </Field>
        <Field label={t("email")} hint={callback ? undefined : t("emailHint")} error={errors.email}>
          {input("email", { type: "email", inputMode: "email", autoComplete: "email", dir: "ltr" })}
        </Field>
        <Field label={t("phone")} optional={phoneNeeded ? undefined : t("optional")} error={errors.phone}>
          {input("phone", { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr" })}
        </Field>
        {onSite && (
          <Field label={t("address")} error={errors.address}>
            {input("address", { autoComplete: "street-address" })}
          </Field>
        )}
        {!free && !callback && (
          <Radios
            legend={t("buyer")}
            name="buyer"
            value={v.business ? "b" : "c"}
            onChange={(x) => set({ business: x === "b" })}
            options={[
              ["b", t("business")],
              ["c", t("consumer")],
            ]}
          />
        )}
        {!free && !callback && v.business && (
          <Field label={t("company")} optional={t("optional")}>
            {input("company", { autoComplete: "organization" })}
          </Field>
        )}
        <Field label={t(free ? "topic" : "note")} optional={t("optional")}>
          <textarea name="note" rows={3} maxLength={1000} value={v.note} onChange={(e) => set({ note: e.target.value })} />
        </Field>
        <div className="sp-trap" aria-hidden="true">
          <label>
            Website
            <input name="website_url" tabIndex={-1} autoComplete="off" value={v.trap} onChange={(e) => set({ trap: e.target.value })} />
          </label>
        </div>
      </div>
      <div className="sp-col sp-col-side">
        {!callback && (
          <section className="sp-recap" aria-label={t("yourOrder")}>
            <div>
              <h2 className="sp-h3">{t("yourOrder")}</h2>
              <button type="button" className="sp-link" onClick={back}>
                {t("change")}
              </button>
            </div>
            <p>
              <b>{free ? offer.name : offer.summary || offer.name}</b>
            </p>
            {offer.location && offer.location !== "ONLINE" && <p>{t(`place${offer.location}`)}</p>}
            {start && (
              <p>
                {dayLong(start, locale)}
                {locale === "ar" ? "، " : ", "}
                <bdi dir="ltr">{timeOf(start)}</bdi> <small>({t("berlinTime")})</small>
              </p>
            )}
            {extras.map((e) => (
              <p key={e.id}>+ {e.name}</p>
            ))}
            {quote &&
              page.scope
                .filter((s) => scope[s.id]?.length)
                .map((s) => (
                  <p key={s.id}>
                    <small>{s.label}</small>
                    <br />
                    {scope[s.id].map((x) => s.options.find((o) => o.value === x)?.label).join(locale === "ar" ? "، " : ", ")}
                  </p>
                ))}
          </section>
        )}
        {!callback && !free && total && <TotalBox offer={offer} total={total} charged={pays} t={t} locale={locale} />}
        {!callback && (
          <div className="sp-legal">
            <label>
              <input name="legal" type="checkbox" checked={v.legal} onChange={(e) => set({ legal: e.target.checked })} aria-invalid={Boolean(errors.legal)} aria-describedby={errors.legal ? "sp-e-legal" : undefined} />
              <span>
                {t("legal")}{" "}
                <a href={`${legalBase}/agb`} target="_blank">
                  {t("terms")}
                </a>{" "}
                {t("legalAnd")}{" "}
                <a href={`${legalBase}/datenschutz`} target="_blank">
                  {t("privacy")}
                </a>{" "}
                {t("legalEnd")}
              </span>
            </label>
            {errors.legal && (
              <p className="sp-error" id="sp-e-legal" role="alert">
                {errors.legal}
              </p>
            )}
          </div>
        )}
        {message && (
          <p className="sp-error" role="alert">
            {message}
          </p>
        )}
        <button className="sp-cta" disabled={state === "sending"}>
          {pays && !callback && <Icon name="lock" size={22} />}
          <span>{state === "sending" ? t("sending") : label}</span>
        </button>
        {!callback && <p className="sp-fine">{t(pays ? "stripe" : free ? "freeHint" : quote ? "quoteHint" : calendar ? "requestHint" : "orderHint")}</p>}
      </div>
    </form>
  );
}

/** Label above, one column, the error right under its field. */
export function Field({ label, optional, hint, error, children }: { label: string; optional?: string; hint?: string; error?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  return (
    <div className="sp-field">
      <label htmlFor={id}>
        {label}
        {optional && <small>{optional}</small>}
      </label>
      {cloneElement(children, { id, "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-e` : hint ? `${id}-h` : undefined })}
      {hint && !error && <small id={`${id}-h`}>{hint}</small>}
      {error && (
        <p className="sp-error" id={`${id}-e`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Radios({ legend, name, value, onChange, options }: { legend: string; name: string; value: string; onChange: (v: string) => void; options: [string, string, ("video" | "phone")?][] }) {
  return (
    <fieldset className="sp-switch sp-switch-form">
      <legend>{legend}</legend>
      {options.map(([v, label, icon]) => (
        <label key={v}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
          <span>
            {icon && <Icon name={icon} size={19} />}
            {label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
