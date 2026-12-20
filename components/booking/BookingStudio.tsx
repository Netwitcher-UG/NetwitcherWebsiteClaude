"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { attributionFromParams, type Attribution } from "@/lib/attribution";
import { consentFields } from "@/components/service/consent";
import { track } from "@/lib/track";
import type { HubPackage, HubService } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { bookingText, formatPrice as formatMoney, formatRate, pick } from "@/lib/booking-i18n";
import { PackagePrice } from "@/components/booking/PackagePrice";

/**
 * The booking experience of the approved campaign design: package, day and
 * time on ONE screen, then a short details + payment stage. Prices shown are
 * the Hub's published figures; the amount charged is computed by the Hub from
 * the package it snapshots at reservation, and a paid booking is confirmed only
 * by Stripe's verified webhook (never by the return URL).
 */

type Slot = { start: string; end: string };
type Availability = { mode: "INSTANT" | "REQUEST"; timezone: string; slots: Slot[] };
type Details = { business: boolean; firstName: string; lastName: string; email: string; phone: string; company: string; address: string; note: string; acceptTerms: boolean; website_url: string };
type Outcome = { kind: "REQUESTED" | "CONFIRMED"; reference: string };

const WINDOW_DAYS = 14;
const MAX_OFFSET = 6;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STORAGE_KEY = "nw-booking";
const DRAFT_KEY = "nw-booking-draft";

const UI = {
  de: {
    stageSelect: "Paket & Termin",
    stagePay: "Bezahlung",
    stageConfirm: "Bestätigung",
    choosePackage: "Wähle dein Paket",
    chooseTime: "Wähle deinen Termin",
    tz: "Berliner Zeit",
    total: "Gesamt",
    toPayment: "Weiter zur Bezahlung",
    toConfirm: "Weiter zur Bestätigung",
    secure: "Sichere Zahlung über Stripe",
    freeNote: "Kostenlos und unverbindlich",
    requestNote: "Du zahlst jetzt nichts. Wir bestätigen dir Termin und Preis.",
    payPage: "Lieber direkt online buchen? Zur Leistungsseite",
    pickFirst: "Wähle Paket, Tag und Uhrzeit",
    slotGone: "Deine gewählte Uhrzeit passt nicht zur Dauer des neuen Pakets. Bitte wähle eine neue Uhrzeit.",
    noDays: "In diesem Zeitraum ist kein Termin frei.",
    nextFree: "Nächster freier Termin",
    edit: "Ändern",
    details: "Deine Angaben",
    company: "Ich buche als Firma",
    noteToggle: "Nachricht hinzufügen (optional)",
    payNow: (amount: string) => `${amount} sicher bezahlen`,
    back: "Zurück",
    recommended: "Empfohlen",
    monthly: "/ Monat",
    deposit: (amount: string) => `Jetzt fällig: ${amount}`,
    close: "Schließen",
    backToPage: "Zurück zur Seite",
  },
  ar: {
    stageSelect: "الباقة والموعد",
    stagePay: "الدفع",
    stageConfirm: "التأكيد",
    choosePackage: "اختر الباقة",
    chooseTime: "اختر موعد التصوير",
    tz: "بتوقيت برلين",
    total: "المجموع",
    toPayment: "متابعة للدفع",
    toConfirm: "متابعة للتأكيد",
    secure: "دفع آمن عبر Stripe",
    freeNote: "مجاني ودون التزام",
    requestNote: "لا تدفع شيئًا الآن. نؤكد لك الموعد والسعر أولًا.",
    payPage: "تفضّل الحجز المباشر أونلاين؟ افتح صفحة الخدمة",
    pickFirst: "اختر الباقة واليوم والوقت",
    slotGone: "الوقت الذي اخترته لا يناسب مدة الباقة الجديدة. يرجى اختيار وقت آخر.",
    noDays: "لا توجد مواعيد متاحة في هذه الفترة.",
    nextFree: "أقرب موعد متاح",
    edit: "تعديل",
    details: "بياناتك",
    company: "أحجز باسم شركة",
    noteToggle: "أضف ملاحظة (اختياري)",
    payNow: (amount: string) => `ادفع ${amount} بأمان`,
    back: "رجوع",
    recommended: "نوصي بها",
    monthly: "/ شهرياً",
    deposit: (amount: string) => `المستحق الآن: ${amount}`,
    close: "إغلاق",
    backToPage: "العودة إلى الصفحة",
  },
} as const;

function ymd(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
const addDays = (key: string, n: number) => new Date(Date.parse(`${key}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

function Chevron({ dir, className = "" }: { dir: "start" | "end"; className?: string }) {
  // "end" points in reading direction (→ in German, ← in Arabic).
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-5 ${dir === "end" ? "rtl:-scale-x-100" : "-scale-x-100 rtl:scale-x-100"} ${className}`}>
      <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BookingStudio({
  locale,
  service,
  initialPackage,
  packageKeys = [],
  links,
  landingPage = null,
  onClose,
  framed = false,
  wanted = null,
  payPage = null,
}: {
  /** The service page of the same service, where a package can be paid online. */
  payPage?: string | null;
  locale: Locale;
  service: HubService;
  initialPackage: string | null;
  /** Packages the landing page offers (empty = all published packages of the service). */
  packageKeys?: string[];
  links: { terms: string; privacy: string };
  landingPage?: string | null;
  /** In-page booking: return to the landing page (selections stay). */
  onClose?: () => void;
  /** Rendered inside a card (desktop landing page) rather than full width. */
  framed?: boolean;
  /** Package picked elsewhere on the page; a new object selects it again. */
  wanted?: { key: string } | null;
}) {
  const router = useRouter();
  const ui = UI[locale];
  const t = bookingText(locale);
  const intlLocale = locale === "ar" ? "ar-u-nu-latn" : "de-DE";
  const packages = useMemo(() => (packageKeys.length ? packageKeys.map((k) => service.packages.find((p) => p.key === k)).filter((p): p is HubPackage => Boolean(p)) : service.packages), [packageKeys, service.packages]);
  const hasPackages = packages.length > 0;

  const [stage, setStage] = useState<"select" | "details">("select");
  const [pkgKey, setPkgKey] = useState<string | null>(() => (packages.find((p) => p.key === initialPackage) ?? packages.find((p) => p.highlighted) ?? packages[0])?.key ?? null);
  const pkg = packages.find((p) => p.key === pkgKey) ?? null;
  const missingPackage = Boolean(initialPackage) && hasPackages && !packages.some((p) => p.key === initialPackage);

  const [offset, setOffset] = useState(0);
  const autoAdvance = useRef(true);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [slotsState, setSlotsState] = useState<"loading" | "idle" | "error">("loading");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const wantedStart = useRef<string | null>(null);

  const [details, setDetails] = useState<Details>({ business: true, firstName: "", lastName: "", email: "", phone: "", company: "", address: "", note: "", acceptTerms: false, website_url: "" });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const attribution = useRef<Attribution | null>(null);

  useEffect(() => {
    attribution.current = attributionFromParams(new URLSearchParams(window.location.search));
    if (landingPage && attribution.current) attribution.current = { ...attribution.current, landingPage };
    else if (landingPage) attribution.current = { utmSource: null, utmMedium: null, utmCampaign: null, utmContent: null, utmTerm: null, clickIds: null, landingPage } as Attribution;
    // Restore this visitor's earlier choice (same tab, same service): package and wished time.
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as { service?: string; package?: string; start?: string } | null;
      if (draft?.service === service.slug) {
        if (draft.package && packages.some((p) => p.key === draft.package) && !initialPackage) setPkgKey(draft.package);
        if (draft.start) wantedStart.current = draft.start;
      }
    } catch {
      /* storage unavailable: start fresh */
    }
    track("booking_started", { service: service.slug, ...(landingPage ? { landingPage } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.slug]);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ service: service.slug, package: pkgKey, start: slot?.start ?? null }));
    } catch {
      /* ignore */
    }
  }, [service.slug, pkgKey, slot]);

  const timeZone = availability?.timezone ?? "Europe/Berlin";
  const needsAddress = service.booking.locationType === "CUSTOMER_SITE";
  const dueNow = pkg ? Number(pkg.pricing.dueNow) : 0;
  // This older page asks for no billing address, which the Hub needs before any payment: a priced package is sent
  // from here as a request, and the button says so. Direct payment lives on the service pages.
  const requestMode = availability?.mode === "REQUEST" || dueNow > 0;
  const willPay = dueNow > 0 && !requestMode;
  const free = !pkg || Number(pkg.pricing.gross) === 0;

  const windowStart = useMemo(() => addDays(ymd(new Date(), "Europe/Berlin"), offset * WINDOW_DAYS), [offset]);

  const loadSlots = useCallback(async () => {
    setSlotsState("loading");
    const q = new URLSearchParams({ service: service.slug, from: windowStart, to: addDays(windowStart, WINDOW_DAYS - 1), ...(pkgKey ? { package: pkgKey } : {}) });
    try {
      const res = await fetch(`/api/booking/availability?${q}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error();
      const next: Availability = { mode: data.mode, timezone: data.timezone, slots: data.slots };
      // Nothing free in this window on first look: move on to the next free date by itself.
      if (next.slots.length === 0 && autoAdvance.current && offset < MAX_OFFSET) {
        setOffset((o) => o + 1);
        return;
      }
      if (next.slots.length === 0) track("no_availability", { service: service.slug, ...(pkgKey ? { package: pkgKey } : {}) });
      autoAdvance.current = false;
      setAvailability(next);
      setSlotsState("idle");
      track("availability_viewed", { service: service.slug, ...(pkgKey ? { package: pkgKey } : {}) });
    } catch {
      setAvailability(null);
      setSlotsState("error");
    }
  }, [offset, pkgKey, service.slug, windowStart]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const slotsByDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of availability?.slots ?? []) {
      const key = ymd(new Date(s.start), timeZone);
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return map;
  }, [availability, timeZone]);
  const days = useMemo(() => Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(windowStart, i)), [windowStart]);

  // After slots load: keep the chosen time if the new package still allows it, otherwise say so (never swap it silently).
  useEffect(() => {
    if (!availability) return;
    const all = availability.slots;
    const inWindow = (iso: string) => days.includes(ymd(new Date(iso), timeZone));
    const wanted = slot?.start ?? wantedStart.current;
    wantedStart.current = null;
    if (wanted) {
      const still = all.find((s) => s.start === wanted);
      if (still) {
        setSlot(still);
        setDay(ymd(new Date(still.start), timeZone));
        return;
      }
      if (slot && inWindow(slot.start)) {
        setSlot(null);
        setNotice(ui.slotGone);
      }
    }
    if (!day || !slotsByDay.has(day)) setDay([...slotsByDay.keys()][0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability]);

  const fmtWeekday = (key: string) => new Intl.DateTimeFormat(intlLocale, { weekday: "long", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
  const fmtDayNum = (key: string) => String(Number(key.slice(8, 10)));
  const fmtMonth = (key: string) => new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
  const fmtTime = (iso: string) => new Intl.DateTimeFormat(intlLocale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso));
  const fmtLong = (s: Slot) => `${new Intl.DateTimeFormat(intlLocale, { weekday: "long", day: "numeric", month: "long", timeZone }).format(new Date(s.start))} · ${fmtTime(s.start)}`;
  const money = (p: HubPackage, amount = p.pricing.gross) => formatMoney(amount, p.pricing.currency, locale);
  const monthLabel = fmtMonth(day ?? days.find((d) => slotsByDay.has(d)) ?? days[0]);

  const choosePackage = (key: string) => {
    if (key === pkgKey) return;
    setPkgKey(key);
    setHeld(null); // a hold belongs to the package it was made for
    setNotice(null);
    setError(null);
    track("package_selected", { service: service.slug, package: key, ...(landingPage ? { landingPage } : {}) });
  };
  useEffect(() => {
    if (!wanted || !packages.some((p) => p.key === wanted.key)) return;
    setStage("select");
    choosePackage(wanted.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);
  const chooseDay = (d: string) => {
    setDay(d);
    setNotice(null);
    track("date_selected", { service: service.slug });
  };
  const chooseSlot = (s: Slot) => {
    if (s.start !== slot?.start) setHeld(null);
    setSlot(s);
    setNotice(null);
    setError(null);
    track("time_selected", { service: service.slug, ...(pkgKey ? { package: pkgKey } : {}) });
  };
  const shift = (dir: 1 | -1) => {
    autoAdvance.current = false;
    setOffset((o) => Math.min(MAX_OFFSET, Math.max(0, o + dir)));
  };

  const fieldErrors = useMemo(() => {
    const e: Partial<Record<keyof Details, string>> = {};
    if (!details.firstName.trim()) e.firstName = t.required;
    if (!details.lastName.trim()) e.lastName = t.required;
    if (!EMAIL.test(details.email.trim())) e.email = details.email.trim() ? t.invalidEmail : t.required;
    if (details.business && !details.company.trim()) e.company = t.required;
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

  const ready = Boolean(slot) && (!hasPackages || Boolean(pkg));
  const toDetails = () => {
    if (!ready) return;
    setStage("details");
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  async function startCheckout(reference: string) {
    const email = details.email.trim().toLowerCase();
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ reference, email, locale, service: service.slug, package: pkgKey }));
    } catch {
      /* private mode */
    }
    track("checkout_started", { service: service.slug, ...(pkgKey ? { package: pkgKey } : {}), ...(landingPage ? { landingPage } : {}) });
    const res = await fetch("/api/booking/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference, email, locale }) });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok && typeof data.url === "string" && data.url.startsWith("https://")) {
      window.location.assign(data.url);
      return;
    }
    setBusy(false);
    track("payment_failed", { service: service.slug, stage: "checkout" });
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
        request: requestMode,
        ...consentFields(),
        service: service.slug,
        package: pkgKey ?? undefined,
        start: slot.start,
        // Only compared by the Hub: if an offer ended in the meantime it refuses instead of charging another amount.
        ...(pkg ? { expectedGross: pkg.pricing.gross } : {}),
        language: locale,
        acceptTerms: details.acceptTerms,
        website_url: details.website_url,
        attribution: attribution.current ?? undefined,
        customer: {
          customerType: details.business ? "BUSINESS" : "CONSUMER",
          firstName: details.firstName,
          lastName: details.lastName,
          email: details.email,
          phone: details.phone,
          company: details.business ? details.company : "",
          address: needsAddress ? details.address : "",
          note: details.note,
        },
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok || !data.ok) {
      setBusy(false);
      track("booking_failed", { service: service.slug, status: String(res?.status ?? 0) });
      if (data.error === "price_changed") {
        setStage("select");
        setError(t.priceChanged);
        router.refresh();
        return;
      }
      if (res?.status === 409) {
        setSlot(null);
        setStage("select");
        setError(t.slotTaken);
        void loadSlots();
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
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setOutcome({ kind: data.status === "CONFIRMED" ? "CONFIRMED" : "REQUESTED", reference: data.reference });
  }

  // ---------- rendering ----------
  const card = "rounded-[var(--lp-radius-card,14px)] border bg-white";
  const ctaBtn = "flex h-[50px] w-full items-center justify-center gap-2 rounded-[var(--lp-radius-btn,14px)] bg-[var(--lp-cta,#FFD02A)] px-5 font-heading text-[1.15rem] font-bold text-[var(--lp-cta-text,#13102E)] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50";
  const input = "w-full rounded-[10px] border border-[var(--lp-line,#E3DDF2)] bg-white px-4 py-3 text-[15px] text-[var(--lp-ink,#13102E)] outline-none transition focus:border-[var(--lp-accent,#6D3FE3)] focus:ring-2 focus:ring-[var(--lp-accent,#6D3FE3)]/20 aria-[invalid=true]:border-pink";

  if (outcome) {
    return (
      <div className={`${card} border-[var(--lp-line,#E3DDF2)] p-7 text-center`} role="status" data-testid="booking-outcome">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[var(--lp-accent,#6D3FE3)] text-white">
          <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="font-heading text-2xl font-bold outline-none">{outcome.kind === "CONFIRMED" ? t.confirmedTitle : t.requestedTitle}</h2>
        {slot && <p className="mt-2 font-bold">{fmtLong(slot)}</p>}
        <p className="mt-4 text-sm leading-relaxed text-ink-3">{outcome.kind === "CONFIRMED" ? t.confirmedBody : t.requestedBody}</p>
        <p className="mt-5 text-xs text-ink-3">{t.reference}: <span className="font-heading font-bold text-ink" dir="ltr">{outcome.reference}</span></p>
        {onClose && <button type="button" onClick={onClose} className="mt-6 text-sm font-bold text-[var(--lp-accent,#6D3FE3)] underline underline-offset-4">{ui.backToPage}</button>}
      </div>
    );
  }

  const stages = [ui.stageSelect, willPay || (!requestMode && !free) ? ui.stagePay : ui.stageConfirm];
  const progress = (
    <div className="mb-7" data-testid="booking-progress">
      <ol className="grid grid-cols-2 gap-2.5">
        {stages.map((label, i) => {
          const active = (stage === "select" ? 0 : 1) >= i;
          return (
            <li key={label} aria-current={(stage === "select" ? 0 : 1) === i ? "step" : undefined}>
              <span className={`block text-center font-heading text-[1.05rem] ${active ? "font-bold text-[var(--lp-accent,#6D3FE3)]" : "font-semibold text-ink-3"}`}>{label}</span>
              <span className={`mt-2.5 block h-[5px] rounded-full ${active ? "bg-[var(--lp-accent,#6D3FE3)]" : "bg-[var(--lp-line,#E7E1F7)]"}`} />
            </li>
          );
        })}
      </ol>
    </div>
  );

  // Net first, then tax and the amount actually due: the customer sees the full total before paying.
  const priced = pkg && Number(pkg.pricing.gross) > 0;
  const totalLine = (label: string, value: string, strong = false) => (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "mt-2 border-t border-[var(--lp-line,#E3DDF2)] pt-2.5" : "text-[0.95rem] text-ink-2"}`}>
      <dt className={strong ? "text-[1.05rem] font-bold" : ""}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-heading text-[1.5rem] font-bold leading-none" : ""}`} dir="ltr">{value}</dd>
    </div>
  );
  const totalRow = (
    <dl className={`${card} space-y-1 border-[var(--lp-line,#E3DDF2)] px-5 py-3.5`} data-testid="booking-total">
      {priced ? (
        <>
          {totalLine(t.net, money(pkg, pkg.pricing.net))}
          {totalLine(t.vat(formatRate(pkg.pricing.taxRatePercent)), money(pkg, pkg.pricing.tax))}
          {totalLine(t.totalGross, money(pkg), true)}
        </>
      ) : (
        <div className="flex items-baseline justify-between gap-4"><dt className="font-semibold">{ui.total}</dt><dd className="font-heading text-[1.5rem] font-bold leading-none">{pkg ? t.free : "–"}</dd></div>
      )}
    </dl>
  );

  if (stage === "details") {
    const err = (k: keyof Details) => (touched && fieldErrors[k] ? <p id={`err-${k}`} className="mt-1 text-xs text-pink-ink">{fieldErrors[k]}</p> : null);
    const field = (k: "firstName" | "lastName" | "email" | "phone" | "company", label: string, type = "text", autoComplete?: string) => (
      <div>
        <label htmlFor={`bs-${k}`} className="mb-1.5 block text-[13px] font-bold text-ink-2">{label}</label>
        <input id={`bs-${k}`} type={type} autoComplete={autoComplete} dir={k === "email" || k === "phone" ? "ltr" : undefined} className={input} value={details[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={touched && Boolean(fieldErrors[k])} aria-describedby={touched && fieldErrors[k] ? `err-${k}` : undefined} />
        {err(k)}
      </div>
    );
    return (
      <div className={framed ? "" : "pb-4"} data-testid="booking-details">
        {progress}
        <div className={`${card} mb-5 flex items-center justify-between gap-3 border-[var(--lp-accent,#6D3FE3)]/30 bg-[var(--lp-accent-soft,#F3EEFF)] px-4 py-3`}>
          <div className="min-w-0">
            <p className="truncate font-heading font-bold">{pkg ? pick(pkg.name, locale) : pick(service.name, locale)}</p>
            {slot && <p className="text-sm text-ink-2">{fmtLong(slot)}</p>}
          </div>
          <button type="button" onClick={() => setStage("select")} className="shrink-0 text-sm font-bold text-[var(--lp-accent,#6D3FE3)] underline underline-offset-4">{ui.edit}</button>
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="mb-4 font-heading text-[1.6rem] font-bold outline-none">{ui.details}</h2>
        {error && <p role="alert" className="mb-4 rounded-[10px] border border-pink/40 bg-pink/10 px-4 py-3 text-sm">{error}</p>}
        <form className="grid gap-3.5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate>
          {field("firstName", t.firstName, "text", "given-name")}
          {field("lastName", t.lastName, "text", "family-name")}
          {field("email", t.email, "email", "email")}
          {field("phone", t.phone, "tel", "tel")}
          <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
            <input type="checkbox" checked={details.business} onChange={(e) => set("business", e.target.checked)} className="size-4 accent-[var(--lp-accent,#6D3FE3)]" />
            {ui.company}
          </label>
          {details.business && <div className="sm:col-span-2">{field("company", t.company, "text", "organization")}</div>}
          {needsAddress && (
            <div className="sm:col-span-2">
              <label htmlFor="bs-address" className="mb-1.5 block text-[13px] font-bold text-ink-2">{t.address}</label>
              <input id="bs-address" className={input} autoComplete="street-address" value={details.address} onChange={(e) => set("address", e.target.value)} aria-invalid={touched && Boolean(fieldErrors.address)} />
              {err("address")}
            </div>
          )}
          <details className="sm:col-span-2">
            <summary className="cursor-pointer text-sm font-semibold text-ink-2">{ui.noteToggle}</summary>
            <textarea rows={3} maxLength={1000} className={`${input} mt-2`} value={details.note} onChange={(e) => set("note", e.target.value)} aria-label={t.note} />
          </details>
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="bs-website">Website</label>
            <input id="bs-website" tabIndex={-1} autoComplete="off" value={details.website_url} onChange={(e) => set("website_url", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" checked={details.acceptTerms} onChange={(e) => set("acceptTerms", e.target.checked)} className="mt-0.5 size-4 accent-[var(--lp-accent,#6D3FE3)]" aria-invalid={touched && Boolean(fieldErrors.acceptTerms)} />
              <span>{t.acceptTerms} (<a href={links.terms} target="_blank" className="underline">{t.terms}</a>, <a href={links.privacy} target="_blank" className="underline">{t.privacy}</a>)</span>
            </label>
            {err("acceptTerms")}
          </div>
          <div className="mt-2 space-y-3 sm:col-span-2">
            {totalRow}
            {willPay && pkg && pkg.pricing.dueNow !== pkg.pricing.gross && <p className="text-center text-sm font-semibold">{ui.deposit(money(pkg, pkg.pricing.dueNow))}</p>}
            <button type="submit" disabled={busy} className={ctaBtn} data-testid="booking-submit">
              {willPay && <LockIcon />}
              {busy ? t.working : willPay && pkg ? ui.payNow(money(pkg, pkg.pricing.dueNow)) : requestMode ? t.requestButton : t.bookFreeButton}
            </button>
            <p className="text-center text-[13px] text-ink-3" data-testid="booking-note">{willPay ? ui.secure : dueNow > 0 ? ui.requestNote : ui.freeNote}</p>
            {dueNow > 0 && payPage && <p className="text-center text-[13px]"><a href={payPage} className="font-semibold text-ink underline underline-offset-4" data-testid="booking-pay-page">{ui.payPage}</a></p>}
          </div>
        </form>
      </div>
    );
  }

  const daySlots = (day && slotsByDay.get(day)) || [];
  return (
    <div data-testid="booking-studio">
      {progress}
      {error && <p role="alert" className="mb-4 rounded-[10px] border border-pink/40 bg-pink/10 px-4 py-3 text-sm">{error}</p>}

      {hasPackages && (
        <section aria-labelledby="bs-pkg">
          <h2 id="bs-pkg" className="mb-4 font-heading text-[1.75rem] font-bold leading-tight">{ui.choosePackage}</h2>
          {missingPackage && <p role="status" className="mb-3 rounded-[10px] bg-[var(--lp-accent-soft,#F3EEFF)] p-3 text-sm text-ink-2">{t.packageUnavailable}</p>}
          <div className="space-y-3" role="radiogroup" aria-labelledby="bs-pkg">
            {packages.map((p) => {
              const selected = p.key === pkgKey;
              const sub = pick(p.description, locale) || [p.durationMinutes ? t.duration(p.durationMinutes) : null].filter(Boolean).join(" · ");
              return (
                <button
                  key={p.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`package-${p.key}`}
                  onClick={() => choosePackage(p.key)}
                  className={`relative flex w-full items-center gap-3.5 px-4 py-[18px] text-start transition ${card} ${selected ? "border-2 border-[var(--lp-accent,#6D3FE3)] bg-[var(--lp-accent-soft,#F3EEFF)]" : p.highlighted ? "border-2 border-[var(--lp-cta,#FFD02A)] hover:brightness-[0.98]" : "border-[1.5px] border-[var(--lp-line,#E7E2F3)] hover:border-[var(--lp-accent,#6D3FE3)]/50"} ${p.highlighted ? "!bg-[color-mix(in_srgb,var(--lp-cta,#FFD02A)_22%,white)] pb-[18px] pt-6" : ""}`}
                >
                  {p.highlighted && <span className="absolute -top-3 start-4 rounded-[5px] bg-[var(--lp-cta,#FFD02A)] px-3 py-0.5 text-[0.9rem] font-bold text-[var(--lp-cta-text,#13102E)]">{ui.recommended}</span>}
                  <span aria-hidden="true" className={`flex size-[26px] shrink-0 items-center justify-center rounded-full ${selected ? "bg-[var(--lp-accent,#6D3FE3)] text-white" : "border-2 border-[var(--lp-line,#C9C2DC)] bg-white"}`}>
                    {selected && <svg viewBox="0 0 24 24" className="size-4"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-heading text-[1.3rem] font-bold leading-snug">{pick(p.name, locale)}</span>
                    {sub && <span className="mt-0.5 block text-[0.95rem] leading-snug text-ink-2">{sub}</span>}
                    {p.paymentMode !== "FULL" && p.paymentMode !== "FREE" && Number(p.pricing.dueNow) > 0 && <span className="mt-1 block text-xs text-ink-3">{ui.deposit(money(p, p.pricing.dueNow))}</span>}
                  </span>
                  <PackagePrice pkg={p} locale={locale} size="text-[1.5rem]" note={false} className="w-min shrink-0 [&>span]:flex-col [&>span]:items-end" />
                </button>
              );
            })}
          </div>
          {priced && <p className="mt-2.5 text-[13px] text-ink-3">{t.plusVat(formatRate(pkg.pricing.taxRatePercent))}</p>}
        </section>
      )}

      <section aria-labelledby="bs-time" className={hasPackages ? "mt-8" : ""}>
        <h2 id="bs-time" className="flex items-center gap-3 font-heading text-[1.6rem] font-bold leading-tight">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[30px] shrink-0"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          {ui.chooseTime}
        </h2>
        <div className="mt-5 flex items-center justify-center gap-10">
          <button type="button" onClick={() => shift(-1)} disabled={offset === 0} aria-label={t.earlier} className="rounded-full p-1.5 text-ink transition hover:bg-[var(--lp-accent-soft,#F3EEFF)] disabled:opacity-25"><Chevron dir="start" /></button>
          <p className="min-w-[8.5rem] text-center font-heading text-[1.2rem] font-bold" aria-live="polite">{monthLabel}</p>
          <button type="button" onClick={() => shift(1)} disabled={offset >= MAX_OFFSET} aria-label={t.later} className="rounded-full p-1.5 text-ink transition hover:bg-[var(--lp-accent-soft,#F3EEFF)] disabled:opacity-25"><Chevron dir="end" /></button>
        </div>
        {requestMode && <p className="mt-3 rounded-[10px] bg-[var(--lp-accent-soft,#F3EEFF)] px-4 py-3 text-sm">{t.requestMode}</p>}
        {notice && <p role="alert" data-testid="slot-notice" className="mt-3 rounded-[10px] border border-[var(--lp-cta,#FFD02A)] bg-[#FFF8DB] px-4 py-3 text-sm font-semibold">{notice}</p>}

        {slotsState === "error" ? (
          <div className="py-8 text-center">
            <p className="text-sm text-ink-3">{t.slotsError}</p>
            <button type="button" onClick={() => void loadSlots()} className="mt-3 text-sm font-bold text-[var(--lp-accent,#6D3FE3)] underline">{t.retry}</button>
          </div>
        ) : (
          <>
            <div className={`-mx-1 mt-4 flex snap-x gap-[9px] overflow-x-auto px-1 pb-1 [scrollbar-width:none] ${slotsState === "loading" ? "opacity-50" : ""}`} role="listbox" aria-label={t.date} data-testid="day-strip">
              {days.map((d) => {
                const open = slotsByDay.has(d);
                const selected = d === day;
                return (
                  <button
                    key={d}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={!open}
                    onClick={() => chooseDay(d)}
                    className={`flex h-[66px] w-[calc((100%-27px)/4)] min-w-[72px] shrink-0 snap-start flex-col items-center justify-center rounded-[10px] border transition ${selected ? "border-[var(--lp-accent,#6D3FE3)] bg-[var(--lp-accent,#6D3FE3)] text-white" : open ? "border-[var(--lp-line,#E3DDF2)] bg-white hover:border-[var(--lp-accent,#6D3FE3)]/60" : "border-transparent bg-[var(--lp-mute,#F4F1FA)] text-ink-3/50"}`}
                  >
                    <span className={`text-[0.9rem] leading-tight ${selected ? "font-semibold" : ""}`}>{fmtWeekday(d)}</span>
                    <span className="font-heading text-[1.4rem] font-bold leading-tight tabular-nums">{fmtDayNum(d)}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[0.9rem] text-ink-2">{ui.tz}</p>
            {slotsState === "idle" && slotsByDay.size === 0 && <p className="py-6 text-center text-sm text-ink-3">{ui.noDays}</p>}
            {slotsState === "loading" && !availability && <p className="py-6 text-center text-sm text-ink-3" aria-live="polite">{t.loadingSlots}</p>}
            <div className="mt-3 grid grid-cols-3 gap-[9px]" role="radiogroup" aria-label={day ? fmtWeekday(day) : t.date} data-testid="time-grid">
              {daySlots.map((s) => {
                const selected = slot?.start === s.start;
                return (
                  <button
                    key={s.start}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => chooseSlot(s)}
                    dir="ltr"
                    className={`h-[40px] rounded-[9px] border text-[1.05rem] tabular-nums transition ${selected ? "border-[var(--lp-accent,#6D3FE3)] bg-[var(--lp-accent,#6D3FE3)] font-bold text-white" : "border-[var(--lp-line,#E3DDF2)] bg-white hover:border-[var(--lp-accent,#6D3FE3)]"}`}
                  >
                    {fmtTime(s.start)}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      <div className={`mt-7 space-y-3 ${framed ? "" : "pb-[max(16px,env(safe-area-inset-bottom))]"}`}>
        {totalRow}
        <button type="button" onClick={toDetails} disabled={!ready} className={ctaBtn} data-testid="booking-continue" title={ready ? undefined : ui.pickFirst}>
          {willPay && <LockIcon />}
          {willPay || (!free && !requestMode) ? ui.toPayment : ui.toConfirm}
        </button>
        <p className="text-center text-[13px] text-ink-3">{willPay ? ui.secure : ready ? (dueNow > 0 ? ui.requestNote : ui.freeNote) : ui.pickFirst}</p>
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[22px]">
      <rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="currentColor" />
      <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="currentColor" strokeWidth="2.3" />
      <circle cx="12" cy="15.6" r="1.4" fill="#fff" />
    </svg>
  );
}
