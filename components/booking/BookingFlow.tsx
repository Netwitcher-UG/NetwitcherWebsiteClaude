"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TrustPanel } from "@/components/booking/TrustPanel";
import { attributionFromParams, type Attribution } from "@/lib/attribution";
import { track } from "@/lib/track";
import type { HubPackage, HubService } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { bookingText, formatMoney, pick } from "@/lib/booking-i18n";

/**
 * One booking flow for every bookable service: package → time → details →
 * review & payment. Everything stays in this component's state, so going back
 * never loses input. Prices shown here are the Hub's published figures for
 * display; the amount actually charged is computed by the Hub from the
 * package it snapshots at reservation.
 */

type Slot = { start: string; end: string };
type Availability = { mode: "INSTANT" | "REQUEST"; timezone: string; slots: Slot[] };
type Details = { customerType: "BUSINESS" | "CONSUMER"; firstName: string; lastName: string; email: string; phone: string; company: string; address: string; note: string; acceptTerms: boolean; website_url: string };
type Outcome = { kind: "REQUESTED" | "CONFIRMED"; reference: string };

const WINDOW_DAYS = 14;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STORAGE_KEY = "nw-booking";

function ymd(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function BookingFlow({
  locale,
  service,
  initialPackage,
  links,
}: {
  locale: Locale;
  service: HubService;
  initialPackage: string | null;
  links: { terms: string; privacy: string; consultation: string; contact: string };
}) {
  const t = bookingText(locale);
  const intlLocale = locale === "ar" ? "ar-u-nu-latn" : "de-DE";
  const hasPackages = service.packages.length > 0;
  const steps = hasPackages ? ["package", "time", "details", "review"] as const : ["time", "details", "review"] as const;
  type Step = (typeof steps)[number];

  const [step, setStep] = useState<Step>(() => (hasPackages && !service.packages.some((p) => p.key === initialPackage) ? "package" : "time"));
  const [pkgKey, setPkgKey] = useState<string | null>(() => (service.packages.find((p) => p.key === initialPackage) ?? (service.packages.length === 1 ? service.packages[0] : null))?.key ?? null);
  const pkg: HubPackage | null = service.packages.find((p) => p.key === pkgKey) ?? null;
  // A link (ad, landing page) asked for a package that is no longer offered: say so instead of silently switching.
  const missingPackage = Boolean(initialPackage) && hasPackages && !service.packages.some((p) => p.key === initialPackage);

  const [offset, setOffset] = useState(0);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [slotsState, setSlotsState] = useState<"idle" | "loading" | "error">("idle");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [day, setDay] = useState<string | null>(null);

  const [details, setDetails] = useState<Details>({ customerType: "BUSINESS", firstName: "", lastName: "", email: "", phone: "", company: "", address: "", note: "", acceptTerms: false, website_url: "" });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Campaign parameters from this page's URL, sent once with the reservation. Not stored on the device.
  const attribution = useRef<Attribution | null>(null);
  useEffect(() => {
    attribution.current = attributionFromParams(new URLSearchParams(window.location.search));
    track("booking_started", { service: service.slug, ...(attribution.current?.landingPage ? { landingPage: attribution.current.landingPage } : {}) });
  }, [service.slug]);

  const timeZone = availability?.timezone ?? "Europe/Berlin";
  const needsAddress = service.booking.locationType === "CUSTOMER_SITE";
  const dueNow = pkg ? Number(pkg.pricing.dueNow) : 0;
  const requestMode = availability?.mode === "REQUEST";
  const willPay = dueNow > 0 && !requestMode;
  const instantFree = dueNow === 0 && !requestMode && service.salesMode === "FREE_CONSULTATION";

  const goTo = (next: Step, chosenPackage: string | null = pkgKey) => {
    if (next === "time" && chosenPackage) track("package_selected", { service: service.slug, package: chosenPackage });
    if (next === "details" && slot) track("time_selected", { service: service.slug });
    setError(null);
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const loadSlots = useCallback(async () => {
    setSlotsState("loading");
    const from = new Date(Date.now() + offset * WINDOW_DAYS * 86400000);
    const to = new Date(from.getTime() + (WINDOW_DAYS - 1) * 86400000);
    const q = new URLSearchParams({ service: service.slug, from: ymd(from, "Europe/Berlin"), to: ymd(to, "Europe/Berlin"), ...(pkgKey ? { package: pkgKey } : {}) });
    try {
      const res = await fetch(`/api/booking/availability?${q}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error();
      setAvailability({ mode: data.mode, timezone: data.timezone, slots: data.slots });
      setSlotsState("idle");
    } catch {
      setAvailability(null);
      setSlotsState("error");
    }
  }, [offset, pkgKey, service.slug]);

  useEffect(() => {
    if (step === "time") void loadSlots();
  }, [step, loadSlots]);

  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of availability?.slots ?? []) {
      const key = ymd(new Date(s.start), timeZone);
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.entries()];
  }, [availability, timeZone]);

  useEffect(() => {
    if (days.length && (!day || !days.some(([d]) => d === day))) setDay(days[0][0]);
  }, [days, day]);

  const fmtDay = (key: string, style: "short" | "long") =>
    new Intl.DateTimeFormat(intlLocale, style === "short" ? { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" } : { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
  const fmtTime = (iso: string) => new Intl.DateTimeFormat(intlLocale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));
  const fmtSlot = (s: Slot) => `${fmtDay(ymd(new Date(s.start), timeZone), "long")}, ${fmtTime(s.start)}–${fmtTime(s.end)}`;

  const fieldErrors = useMemo(() => {
    const e: Partial<Record<keyof Details, string>> = {};
    if (!details.firstName.trim()) e.firstName = t.required;
    if (!details.lastName.trim()) e.lastName = t.required;
    if (!EMAIL.test(details.email.trim())) e.email = details.email.trim() ? t.invalidEmail : t.required;
    if (details.customerType === "BUSINESS" && !details.company.trim()) e.company = t.required;
    if (needsAddress && !details.address.trim()) e.address = t.required;
    if (!details.acceptTerms) e.acceptTerms = t.acceptTermsError;
    return e;
  }, [details, needsAddress, t]);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => setDetails((d) => ({ ...d, [key]: value }));

  const errorFor = (status: number, code: string | undefined) => {
    if (status === 429) return t.tooMany;
    if (code === "payments_unavailable" || status === 503) return t.paymentsUnavailable;
    return t.genericError;
  };

  async function startCheckout(reference: string) {
    const email = details.email.trim().toLowerCase();
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ reference, email, locale, service: service.slug, package: pkgKey }));
    } catch {
      /* private mode: the cancel page then offers a fresh booking instead */
    }
    track("checkout_started", { service: service.slug });
    const res = await fetch("/api/booking/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference, email, locale }) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok && typeof data.url === "string" && data.url.startsWith("https://")) {
      window.location.assign(data.url);
      return;
    }
    setBusy(false);
    setError(errorFor(res.status, data.error));
  }

  async function submit() {
    setTouched(true);
    if (Object.keys(fieldErrors).length || !slot) return;
    setBusy(true);
    setError(null);
    if (held) return startCheckout(held);
    const res = await fetch("/api/booking/reserve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        service: service.slug,
        package: pkgKey ?? undefined,
        start: slot.start,
        language: locale,
        acceptTerms: details.acceptTerms,
        website_url: details.website_url,
        attribution: attribution.current ?? undefined,
        customer: {
          customerType: details.customerType,
          firstName: details.firstName,
          lastName: details.lastName,
          email: details.email,
          phone: details.phone,
          company: details.customerType === "BUSINESS" ? details.company : "",
          address: needsAddress ? details.address : "",
          note: details.note,
        },
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok || !data.ok) {
      setBusy(false);
      if (res?.status === 409) {
        setSlot(null);
        goTo("time");
        setError(t.slotTaken);
        return;
      }
      setError(errorFor(res?.status ?? 503, data.error));
      return;
    }
    if (data.status === "HELD") {
      setHeld(data.reference);
      return startCheckout(data.reference);
    }
    setBusy(false);
    setOutcome({ kind: data.status === "CONFIRMED" ? "CONFIRMED" : "REQUESTED", reference: data.reference });
  }

  const stepIndex = steps.indexOf(step as never);
  const canContinue = step === "package" ? Boolean(pkg) : step === "time" ? Boolean(slot) : step === "details" ? Object.keys(fieldErrors).length === 0 : true;
  const onNext = () => {
    if (step === "details") {
      setTouched(true);
      if (!canContinue) return;
    }
    if (canContinue && stepIndex < steps.length - 1) goTo(steps[stepIndex + 1]);
  };

  if (outcome) {
    return (
      <div className="mx-auto max-w-xl rounded border border-line bg-white p-8 text-center" role="status">
        <h2 ref={headingRef} tabIndex={-1} className="font-heading text-2xl font-extrabold">
          {outcome.kind === "CONFIRMED" ? t.confirmedTitle : t.requestedTitle}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-ink-3">{outcome.kind === "CONFIRMED" ? t.confirmedBody : t.requestedBody}</p>
        <p className="mt-6 text-xs text-ink-3">
          {t.reference}: <span className="font-heading font-bold text-ink" dir="ltr">{outcome.reference}</span>
        </p>
      </div>
    );
  }

  const input = "w-full rounded border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-violet focus:ring-2 focus:ring-violet/20 aria-[invalid=true]:border-pink";
  const label = "mb-1.5 block text-xs font-bold text-ink-2";
  const err = (k: keyof Details) => (touched && fieldErrors[k] ? <p id={`err-${k}`} className="mt-1 text-xs text-pink">{fieldErrors[k]}</p> : null);
  const field = (k: "firstName" | "lastName" | "email" | "phone" | "company", text: string, type = "text", autoComplete?: string) => (
    <div>
      <label htmlFor={`bk-${k}`} className={label}>{text}</label>
      <input
        id={`bk-${k}`}
        type={type}
        autoComplete={autoComplete}
        dir={k === "email" || k === "phone" ? "ltr" : undefined}
        className={input}
        value={details[k]}
        onChange={(e) => set(k, e.target.value)}
        aria-invalid={touched && Boolean(fieldErrors[k])}
        aria-describedby={touched && fieldErrors[k] ? `err-${k}` : undefined}
      />
      {err(k)}
    </div>
  );

  const summary = (
    <dl className="space-y-3 text-sm">
      <div>
        <dt className="text-xs text-ink-3">{t.service}</dt>
        <dd className="font-heading font-bold">{pick(service.name, locale)}</dd>
      </div>
      {pkg && (
        <div>
          <dt className="text-xs text-ink-3">{t.package}</dt>
          <dd className="font-bold">{pick(pkg.name, locale)}</dd>
          {pkg.deliverables.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 text-xs text-ink-3">
              {pkg.deliverables.map((d, i) => <li key={i}>· {pick(d, locale)}</li>)}
            </ul>
          )}
        </div>
      )}
      <div>
        <dt className="text-xs text-ink-3">{t.date}</dt>
        <dd>{slot ? fmtSlot(slot) : "–"}</dd>
        <dd className="text-xs text-ink-3">{t.location[service.booking.locationType] ?? ""}</dd>
      </div>
      {pkg && (
        <div className="border-t border-line pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-xs text-ink-3">{t.total}</dt>
            <dd className="font-heading text-lg font-extrabold tabular-nums">{Number(pkg.pricing.gross) > 0 ? formatMoney(pkg.pricing.gross, pkg.pricing.currency, locale) : t.free}</dd>
          </div>
          {Number(pkg.pricing.gross) > 0 && <p className="text-end text-xs text-ink-3">{t.gross}</p>}
          {willPay && pkg.pricing.dueNow !== pkg.pricing.gross && (
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-3">{t.dueNow}</dt>
              <dd className="font-bold tabular-nums">{formatMoney(pkg.pricing.dueNow, pkg.pricing.currency, locale)}</dd>
            </div>
          )}
        </div>
      )}
    </dl>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        {/* Progress */}
        <ol className="mb-8 flex gap-2" aria-label={t.stepOf(stepIndex + 1, steps.length)}>
          {steps.map((s, i) => (
            <li key={s} className="flex-1">
              <div className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-violet" : "bg-paper-3"}`} />
              <span className={`mt-2 hidden text-xs sm:block ${i === stepIndex ? "font-bold text-ink" : "text-ink-3"}`} aria-current={i === stepIndex ? "step" : undefined}>
                {t.steps[hasPackages ? i : i + 1]}
              </span>
            </li>
          ))}
        </ol>
        <p className="mb-2 text-xs text-ink-3 sm:hidden">{t.stepOf(stepIndex + 1, steps.length)}</p>

        {/* Mobile summary */}
        <details className="mb-6 rounded border border-line bg-white p-4 lg:hidden">
          <summary className="cursor-pointer text-sm font-bold">
            {t.summary}
            {pkg && Number(pkg.pricing.gross) > 0 ? ` · ${formatMoney(pkg.pricing.gross, pkg.pricing.currency, locale)}` : ""}
          </summary>
          <div className="mt-4">{summary}</div>
        </details>

        {error && (
          <p role="alert" className="mb-6 rounded border border-pink/40 bg-pink/10 px-4 py-3 text-sm text-ink">{error}</p>
        )}

        {step === "package" && (
          <section aria-labelledby="bk-h">
            <h2 id="bk-h" ref={headingRef} tabIndex={-1} className="mb-6 font-heading text-xl font-extrabold outline-none">{t.choosePackage}</h2>
            {missingPackage && <p role="status" className="-mt-3 mb-6 rounded border border-line bg-paper-2 p-4 text-sm text-ink-3">{t.packageUnavailable}</p>}
            <div className="grid gap-4 md:grid-cols-2">
              {service.packages.map((p) => {
                const selected = p.key === pkgKey;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => { setPkgKey(p.key); setSlot(null); goTo("time", p.key); }}
                    aria-pressed={selected}
                    className={`relative rounded border-2 bg-white p-6 text-start transition ${selected ? "border-violet shadow-lg shadow-violet/10" : "border-line hover:border-ink/30"}`}
                  >
                    {p.highlighted && <span className="absolute -top-3 start-5 rounded-full bg-sun px-3 py-0.5 text-xs font-bold">{t.recommended}</span>}
                    <span className="block font-heading text-lg font-bold">{pick(p.name, locale)}</span>
                    <span className="mt-1 block font-heading text-2xl font-extrabold tabular-nums">
                      {Number(p.pricing.gross) > 0 ? formatMoney(p.pricing.gross, p.pricing.currency, locale) : t.free}
                    </span>
                    {Number(p.pricing.gross) > 0 && <span className="block text-xs text-ink-3">{t.gross}</span>}
                    {pick(p.description, locale) && <span className="mt-3 block text-sm text-ink-3">{pick(p.description, locale)}</span>}
                    <ul className="mt-4 space-y-1.5 text-sm">
                      {p.deliverables.map((d, i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-violet">✓</span>{pick(d, locale)}</li>)}
                      {p.durationMinutes && <li className="flex gap-2 text-ink-3"><span aria-hidden="true">·</span>{t.duration(p.durationMinutes)}</li>}
                      {p.revisions !== null && p.revisions > 0 && <li className="flex gap-2 text-ink-3"><span aria-hidden="true">·</span>{t.revisions(p.revisions)}</li>}
                      {p.deliveryDays !== null && p.deliveryDays > 0 && <li className="flex gap-2 text-ink-3"><span aria-hidden="true">·</span>{t.deliveryDays(p.deliveryDays)}</li>}
                    </ul>
                    {p.paymentMode !== "FULL" && p.paymentMode !== "FREE" && Number(p.pricing.dueNow) > 0 && (
                      <span className="mt-4 block text-xs text-ink-3">{t.dueNowDeposit(formatMoney(p.pricing.dueNow, p.pricing.currency, locale))}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === "time" && (
          <section aria-labelledby="bk-h">
            <h2 id="bk-h" ref={headingRef} tabIndex={-1} className="mb-2 font-heading text-xl font-extrabold outline-none">{t.chooseTime}</h2>
            <p className="mb-6 text-xs text-ink-3">{t.timezoneNote}</p>
            {requestMode && <p className="mb-4 rounded bg-paper-2 px-4 py-3 text-sm">{t.requestMode}</p>}
            {slotsState === "loading" && <p className="py-10 text-center text-sm text-ink-3" aria-live="polite">{t.loadingSlots}</p>}
            {slotsState === "error" && (
              <div className="py-10 text-center">
                <p className="text-sm text-ink-3">{t.slotsError}</p>
                <button type="button" onClick={() => void loadSlots()} className="mt-3 text-sm font-bold text-violet underline">{t.retry}</button>
              </div>
            )}
            {slotsState === "idle" && availability && days.length === 0 && <p className="py-10 text-center text-sm text-ink-3">{t.noSlots}</p>}
            {slotsState === "idle" && days.length > 0 && (
              <>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="listbox" aria-label={t.date}>
                  {days.map(([d]) => (
                    <button
                      key={d}
                      type="button"
                      role="option"
                      aria-selected={d === day}
                      onClick={() => setDay(d)}
                      className={`shrink-0 rounded border px-4 py-3 text-sm transition ${d === day ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30"}`}
                    >
                      {fmtDay(d, "short")}
                    </button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label={day ? fmtDay(day, "long") : t.date}>
                  {(days.find(([d]) => d === day)?.[1] ?? []).map((s) => {
                    const selected = slot?.start === s.start;
                    return (
                      <button
                        key={s.start}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => { setSlot(s); setError(null); }}
                        className={`rounded border px-3 py-3 text-sm font-bold tabular-nums transition ${selected ? "border-violet bg-violet text-white" : "border-line bg-white hover:border-violet"}`}
                        dir="ltr"
                      >
                        {fmtTime(s.start)}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <div className="mt-6 flex justify-between text-sm">
              <button type="button" disabled={offset === 0} onClick={() => setOffset((o) => o - 1)} className="font-bold text-ink-2 disabled:opacity-30"><span aria-hidden="true" className="inline-block rtl:-scale-x-100">←</span> {t.earlier}</button>
              <button type="button" disabled={offset >= 6} onClick={() => setOffset((o) => o + 1)} className="font-bold text-ink-2 disabled:opacity-30">{t.later} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span></button>
            </div>
          </section>
        )}

        {step === "details" && (
          <section aria-labelledby="bk-h">
            <h2 id="bk-h" ref={headingRef} tabIndex={-1} className="mb-6 font-heading text-xl font-extrabold outline-none">{t.yourDetails}</h2>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); onNext(); }} noValidate>
              <fieldset className="sm:col-span-2">
                <legend className={label}>{t.bookingAs}</legend>
                <div className="flex gap-2">
                  {(["BUSINESS", "CONSUMER"] as const).map((v) => (
                    <label key={v} className={`flex-1 cursor-pointer rounded border px-4 py-3 text-center text-sm font-bold transition has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white ${"border-line bg-white"}`}>
                      <input type="radio" name="customerType" value={v} checked={details.customerType === v} onChange={() => set("customerType", v)} className="sr-only" />
                      {v === "BUSINESS" ? t.business : t.consumer}
                    </label>
                  ))}
                </div>
              </fieldset>
              {field("firstName", t.firstName, "text", "given-name")}
              {field("lastName", t.lastName, "text", "family-name")}
              {field("email", t.email, "email", "email")}
              {field("phone", t.phone, "tel", "tel")}
              {details.customerType === "BUSINESS" && <div className="sm:col-span-2">{field("company", t.company, "text", "organization")}</div>}
              {needsAddress && (
                <div className="sm:col-span-2">
                  <label htmlFor="bk-address" className={label}>{t.address}</label>
                  <input id="bk-address" className={input} autoComplete="street-address" value={details.address} onChange={(e) => set("address", e.target.value)} aria-invalid={touched && Boolean(fieldErrors.address)} aria-describedby={touched && fieldErrors.address ? "err-address" : undefined} />
                  {err("address")}
                </div>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="bk-note" className={label}>{t.note}</label>
                <textarea id="bk-note" rows={3} maxLength={1000} className={input} value={details.note} onChange={(e) => set("note", e.target.value)} />
              </div>
              {/* Honeypot: invisible to people, tempting to bots. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="bk-website">Website</label>
                <input id="bk-website" tabIndex={-1} autoComplete="off" value={details.website_url} onChange={(e) => set("website_url", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input type="checkbox" checked={details.acceptTerms} onChange={(e) => set("acceptTerms", e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet" aria-invalid={touched && Boolean(fieldErrors.acceptTerms)} aria-describedby={touched && fieldErrors.acceptTerms ? "err-acceptTerms" : undefined} />
                  <span>
                    {t.acceptTerms}{" "}
                    (<a href={links.terms} target="_blank" className="underline">{t.terms}</a>, <a href={links.privacy} target="_blank" className="underline">{t.privacy}</a>)
                  </span>
                </label>
                {err("acceptTerms")}
              </div>
              <button type="submit" className="hidden" />
            </form>
          </section>
        )}

        {step === "review" && (
          <section aria-labelledby="bk-h">
            <h2 id="bk-h" ref={headingRef} tabIndex={-1} className="mb-6 font-heading text-xl font-extrabold outline-none">{t.review}</h2>
            <div className="rounded border border-line bg-white p-6">
              {summary}
              <dl className="mt-4 border-t border-line pt-4 text-sm">
                <dt className="text-xs text-ink-3">{t.yourDetails}</dt>
                <dd>{details.firstName} {details.lastName}{details.customerType === "BUSINESS" && details.company ? ` · ${details.company}` : ""}</dd>
                <dd dir="ltr" className="text-start">{details.email}</dd>
                {needsAddress && <dd>{details.address}</dd>}
              </dl>
            </div>
            {willPay && <p className="mt-4 text-xs text-ink-3">{t.payNote}</p>}
            <button
              type="button"
              onClick={() => void submit()}
              disabled={busy}
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-ink px-7 py-4 font-heading text-sm font-bold tracking-wide text-white transition hover:bg-deep-2 disabled:opacity-60 sm:w-auto"
            >
              {busy ? t.working : willPay ? `${t.payButton} · ${formatMoney(pkg!.pricing.dueNow, pkg!.pricing.currency, locale)}` : instantFree ? t.bookFreeButton : t.requestButton}
            </button>
          </section>
        )}

        {/* Navigation */}
        <div className="mt-10 flex items-center justify-between gap-4">
          {stepIndex > 0 && !busy ? (
            <button type="button" onClick={() => goTo(steps[stepIndex - 1])} className="text-sm font-bold text-ink-2 hover:text-ink">
              <span aria-hidden="true" className="inline-block rtl:-scale-x-100">←</span> {t.back}
            </button>
          ) : <span />}
          {step !== "review" && (
            <button
              type="button"
              onClick={onNext}
              disabled={step !== "details" && !canContinue}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 font-heading text-sm font-bold text-white transition hover:bg-deep-2 disabled:opacity-40"
            >
              {t.next} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
            </button>
          )}
        </div>
        <div className="mt-10 border-t border-line pt-8 lg:hidden"><TrustPanel locale={locale} compact /></div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-28 rounded border border-line bg-white p-6">
          <h2 className="mb-4 font-heading text-sm font-bold uppercase tracking-[0.15em] text-ink-3">{t.summary}</h2>
          {summary}
        </div>
        <div className="mt-6"><TrustPanel locale={locale} /></div>
      </aside>
    </div>
  );
}
