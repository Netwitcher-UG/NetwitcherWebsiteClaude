"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { spPath, stillOpen } from "@/lib/service-path";
import type { CampaignData, Offer, Place } from "@/lib/service-pages";
import { dateLong, dayNumeric, duration, isCalendar, offerFacts, pieces, price, revisionsLine, spText, type T } from "@/lib/service-text";
import { PriceDisplay } from "@/components/service/price";
import { Languages } from "@/components/site/Languages";
import { Countdown } from "@/components/landing/campaign/Countdown";
import { track } from "@/lib/track";
import type { SpLocale } from "@/lib/service-pages";
import type { Locale } from "@/lib/i18n/locale";

/**
 * A campaign that advertises a published service. Offers, prices, scope and
 * places come from that service at this moment; nothing here is typed into the
 * campaign. The one button leads into the service's own booking with the chosen
 * package and the campaign attached, so there is a single checkout to keep right.
 */
type Ctx = { data: CampaignData; locale: Locale; t: T; carry: string; place: Place | null; setPlace: (p: Place) => void; shown: Offer[]; offer: Offer | null; choose: (alias: string) => void };
const C = createContext<Ctx | null>(null);
const useLinked = () => useContext(C)!;

const cheapest = (list: Offer[]) => [...list].filter((o) => o.pricing && o.priceMode !== "QUOTE").sort((a, b) => Number(a.pricing!.net) - Number(b.pricing!.net))[0] ?? list[0] ?? null;
const at = (offers: Offer[], place: Place | null) => offers.filter((o) => !place || !o.location || o.location === "ONLINE" || o.location === place);

export function LinkedProvider({ data, locale, carry, children }: { data: CampaignData; locale: Locale; carry: string; children: ReactNode }) {
  const t = spText(locale);
  const [place, setPlaceState] = useState<Place | null>(data.locations.length > 1 ? (data.location ?? data.locations[0]) : null);
  const [alias, setAlias] = useState<string | null>(() => cheapest(at(data.offers, data.locations.length > 1 ? (data.location ?? data.locations[0]) : null))?.alias ?? null);
  // A dated offer ends while the page is open: it disappears instead of starting over.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const ends = data.offers.map((o) => (o.campaign?.endsAt ? Date.parse(o.campaign.endsAt) - Date.now() : NaN)).filter((ms) => ms > 0 && ms < 86_400_000);
    const timers = ends.map((ms) => setTimeout(() => setNow(Date.now()), ms + 500));
    return () => timers.forEach(clearTimeout);
  }, [data.offers]);
  const value = useMemo<Ctx>(() => {
    const open = now === null ? data.offers : data.offers.filter((o) => stillOpen(o, now));
    const shown = at(open, place);
    const offer = shown.find((o) => o.alias === alias) ?? cheapest(shown);
    const choose = (a: string) => { setAlias(a); track("package_selected", { package: a, location: open.find((o) => o.alias === a)?.location ?? "", landingPage: "linked" }); };
    return {
      data, locale, t, carry, place, shown, offer, choose,
      setPlace: (p) => {
        if (p === place) return;
        const there = at(open, p);
        const next = there.find((o) => o.scope && o.scope === offer?.scope) ?? cheapest(there);
        setPlaceState(p);
        if (next) choose(next.alias);
      },
    };
  }, [data, locale, t, carry, place, alias, now]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

/** What the button may promise, from the chosen offer itself. */
export const ctaKey = (o: Offer) => (o.paymentMode === "FREE" || o.flow === "FREE_CONSULTATION" ? "campFree" : !isCalendar(o) ? (o.payNow ? "campBuy" : "campAsk") : o.payNow ? "campPay" : "campRequest") as "campFree" | "campBuy" | "campAsk" | "campPay" | "campRequest";
const PLACE_PARAM: Partial<Record<Place, string>> = { STUDIO: "studio", CUSTOMER_SITE: "onsite" };

/** The service's own booking, with the package, the place and the campaign attached. */
function bookingHref(data: CampaignData, offer: Offer, locale: SpLocale, carry: string, hash = "#book") {
  const q = new URLSearchParams(carry);
  q.set("package", offer.alias);
  const place = offer.location ? PLACE_PARAM[offer.location] : undefined;
  if (place) q.set("location", place);
  return `${spPath(locale, data.service)}?${q}${hash}`;
}

export function LinkedCta({ where, className, testId, children, alias }: { where: string; className: string; testId?: string; children?: ReactNode; /** This offer instead of the chosen one. */ alias?: string }) {
  const { data, locale, t, carry, offer: chosen } = useLinked();
  const offer = alias ? data.offers.find((o) => o.alias === alias) : chosen;
  if (!offer) return null;
  return <a href={bookingHref(data, offer, locale, carry)} className={className} data-testid={testId} onClick={() => track("booking_cta_clicked", { where, package: offer.alias })}>{t(ctaKey(offer))}{children}</a>;
}

/** A campaign exists in one language. The others lead to the same service with the same package, place and campaign. */
export function LinkedLanguages({ label, locales }: { label: string; locales: SpLocale[] }) {
  const { data, locale, carry, offer } = useLinked();
  const to = Object.fromEntries(locales.filter((l) => l !== locale).map((l) => [l, offer ? bookingHref(data, offer, l, carry, "") : `${spPath(l, data.service)}?${carry}`]));
  return <Languages locale={locale} label={label} to={to} />;
}

/** The price next to the button that stays in reach on phones. */
export function StickyPrice() {
  const { offer, t, locale } = useLinked();
  if (!offer?.pricing || offer.priceMode === "QUOTE" || Number(offer.pricing.gross) === 0) return null;
  return <p className="shrink-0 text-sm leading-tight text-ink-2"><b className="block font-heading text-[1.2rem] text-[var(--lp-ink)]"><bdi dir="ltr">{price(offer.pricing.net, offer.pricing.currency, locale)}</bdi></b>{t("net")}</p>;
}

/**
 * The running offer as the Hub describes it: title, last day and, where it is
 * switched on, the time left until a date can still be confirmed at this price.
 * Without a running offer there is no band.
 */
export function PromotionBand({ serverNow }: { serverNow: number }) {
  const { offer, locale, t } = useLinked();
  const p = offer?.sale ? offer.promotion : null;
  // Paid online: the offer runs to its end and the payment decides. A request: our confirmation date decides.
  const until = offer?.payNow ? p?.endsAt : (p?.confirmBy ?? p?.endsAt);
  const byUs = Boolean(p?.confirmBy) && !offer?.payNow;
  if (!p?.title || !until) return null;
  return (
    <section aria-label={p.title} data-testid="promotion-band" className="bg-[var(--lp-mark)] text-[var(--lp-mark-text)]">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <p className="text-[0.95rem] leading-snug"><b className="font-heading">{p.title}</b> <span className="block sm:inline">{t(byUs ? "promoBy" : "campaignUntil", { date: dayNumeric(until) })}</span></p>
        {p.countdown && <Countdown endsAt={until} serverNow={serverNow} locale={locale} compact />}
      </div>
    </section>
  );
}

function PlaceChoice({ name }: { name: string }) {
  const { data, t, place, setPlace } = useLinked();
  if (data.locations.length < 2) return null;
  return (
    <fieldset data-testid={name} className="nw-choice">
      <legend>{t("place")}</legend>
      <div>
        {data.locations.map((p) => (
          <label key={p}><input type="radio" name={name} checked={place === p} onChange={() => setPlace(p)} /><span>{t(`place${p}`)}</span></label>
        ))}
      </div>
    </fieldset>
  );
}

const facts = (o: Offer, locale: Locale) => offerFacts(o, locale).join(" · ") || o.summary;
const until = (o: Offer, t: T, locale: Locale) => (o.campaign?.endsAt ? t("campaignUntil", { date: dateLong(new Date(Date.parse(o.campaign.endsAt) - 1000).toISOString(), locale) }) : null);

/** What do I get, what does it cost, what happens next: on the first screen, with one button. */
export function LinkedPanel({ name, cta, testId, whatsapp }: { name: string; cta: string; testId?: string; whatsapp: string }) {
  const { data, locale, t, offer, shown } = useLinked();
  if (!offer) return <Ended whatsapp={whatsapp} cta={cta} />;
  return (
    <div className="grid gap-3 lg:gap-5" data-testid={name}>
      {data.ended && <p className="rounded-[var(--lp-radius-card)] bg-[var(--lp-mute)] px-4 py-3" role="status">{t("campaignEnded", { label: data.ended.label })}</p>}
      <PlaceChoice name={`${name}-place`} />
      <div aria-live="polite">
        <div key={offer.alias} className="nw-swap grid gap-2">
          <div>
            <p className="font-heading text-[1.3rem] font-bold leading-snug">{offer.name}</p>
            <p className="mt-0.5 leading-relaxed text-ink-2">{facts(offer, locale)}{offer.area === "BERLIN" && <> · <b>{t("berlinOnly")}</b></>}</p>
          </div>
          {/* The button's own line says how payment and confirmation work, so the first screen keeps the button in view. */}
          <PriceDisplay o={offer} t={t} locale={locale} note={!offer.payNow} />
          {until(offer, t, locale) && <p className="text-sm">{until(offer, t, locale)}</p>}
        </div>
      </div>
      <div>
        <LinkedCta where={name} className={cta} testId={testId} />
        <p className="mt-2.5 text-[0.95rem] leading-snug text-ink-2">{offer.payNow && offer.sale ? t("payBy", { date: dayNumeric(offer.promotion?.endsAt ?? offer.sale.endsAt) }) : t(`${ctaKey(offer)}Next`)}</p>
        {revisionsLine(offer, locale) && <p className="mt-1.5 text-[0.95rem] leading-snug text-ink-2">{revisionsLine(offer, locale)}</p>}
      </div>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-self-start text-[0.95rem] font-bold underline underline-offset-4">{t("whatsapp")}</a>
    </div>
  );
}

function Ended({ whatsapp, cta }: { whatsapp: string; cta: string }) {
  const { data, t } = useLinked();
  return (
    <div className="grid gap-4" data-testid="campaign-unavailable">
      <p className="font-heading text-[1.25rem] font-bold leading-snug" role="status">{data.ended ? t("campOver", { label: data.ended.label }) : t("campNone")}</p>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cta} data-testid="hero-cta">{t("whatsapp")}</a>
    </div>
  );
}

const Ticks = ({ items, not }: { items: string[]; not?: boolean }) => (
  <ul className={`space-y-2 leading-relaxed ${not ? "text-ink-3" : "text-ink-2"}`}>
    {items.map((d) => (
      <li key={d} className="flex gap-2.5">
        <svg viewBox="0 0 24 24" aria-hidden="true" className={`mt-[5px] size-[18px] shrink-0 ${not ? "" : "text-[var(--lp-accent)]"}`}><path d={not ? "M6 12h12" : "M5 12.500l4.500 4.500L19 7.500"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {d}
      </li>
    ))}
  </ul>
);

/**
 * Further down. Several packages at the chosen place: compare and choose. Only
 * one: price and button are already on the first screen, so this says what is in
 * it. Never the same card twice.
 */
export function LinkedOffers({ headline, intro, heading, button }: { headline: string; intro: string; heading: string; button: string }) {
  const { data, locale, t, shown, offer } = useLinked();
  const both = shown.some((o) => o.monthly) && shown.some((o) => !o.monthly);
  const [monthly, setMonthly] = useState(false);
  const list = both ? shown.filter((o) => o.monthly === monthly) : shown;
  if (!shown.length || !offer) return null;
  const single = shown.length === 1;
  const cell = (alias: string) => { const o = data.offers.find((x) => x.alias === alias); return o ? <><b>{o.count ? pieces(o.count, locale) : o.name}</b>{o.durationMinutes ? <span className="block text-sm text-ink-3">{duration(o.durationMinutes, locale)}</span> : null}</> : null; };
  const budget = data.sameBudget.length > 0 && (
    <div data-testid="same-budget">
      <h3 className="font-heading text-[1.3rem] font-bold">{t("budgetTitle")}</h3>
      <p className="mt-1 text-ink-2">{t("budgetText")}</p>
      <table className="mt-4 w-full border-collapse bg-white [&_td]:border [&_td]:border-[var(--lp-line)] [&_td]:p-3 [&_td]:align-top [&_th]:border [&_th]:border-[var(--lp-line)] [&_th]:p-3 [&_th]:text-start">
        <thead><tr><th scope="col">{t("price")}</th><th scope="col">{t("placeSTUDIO")}</th><th scope="col">{t("placeCUSTOMER_SITE")}</th></tr></thead>
        <tbody>{data.sameBudget.map((x) => <tr key={x.studio + x.onSite}><th scope="row"><bdi dir="ltr">{price(x.net, "EUR", locale)}</bdi> {t("net")}</th><td>{cell(x.studio)}</td><td>{cell(x.onSite)}</td></tr>)}</tbody>
      </table>
    </div>
  );
  return (
    <section className="bg-[var(--lp-mute)]" data-testid="section-packages">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
        {single ? (
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div key={offer.alias} className="nw-swap">
              <h2 className={heading}>{t("inPackage")}</h2>
              <p className="mt-2 text-ink-2"><b>{offer.name}</b> · {facts(offer, locale)}</p>
              <div className="mt-6 grid gap-5"><Ticks items={offer.deliverables} />{offer.exclusions.length > 0 && <div><p className="mb-2 font-bold">{t("notIncluded")}</p><Ticks items={offer.exclusions} not /></div>}</div>
            </div>
            {budget}
          </div>
        ) : (
          <>
            <h2 className={heading}>{headline || t("offersTitle")}</h2>
            {intro && <p className="mt-2 max-w-[60ch] leading-relaxed text-ink-2">{intro}</p>}
            <div className="mt-6 grid max-w-[460px] gap-4">
              <PlaceChoice name="offers-place" />
              {both && (
                <fieldset className="flex gap-5">
                  <legend className="sr-only">{t("campOften")}</legend>
                  {[false, true].map((m) => <label key={String(m)} className="flex min-h-11 cursor-pointer items-center gap-2"><input type="radio" name="often" className="size-5 accent-[var(--lp-ink)]" checked={monthly === m} onChange={() => setMonthly(m)} />{t(m ? "perMonth" : "once")}</label>)}
                </fieldset>
              )}
            </div>
            <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {list.map((o) => (
                <li key={o.alias} data-testid={`price-${o.alias}`} className="flex flex-col rounded-[var(--lp-radius-card)] bg-white p-6 shadow-[0_0_0_1px_var(--lp-line)]">
                  <h3 className="font-heading text-[1.3rem] font-bold leading-snug">{o.name}</h3>
                  <p className="mb-4 mt-1 text-ink-2">{facts(o, locale)}</p>
                  <PriceDisplay o={o} t={t} locale={locale} />
                  {until(o, t, locale) && <p className="mt-2 text-sm">{until(o, t, locale)}</p>}
                  {o.deliverables.length > 0 && <div className="mb-6 mt-5 border-t border-[var(--lp-line)] pt-5"><Ticks items={o.deliverables} /></div>}
                  <LinkedCta where="packages" alias={o.alias} className={button} />
                </li>
              ))}
            </ul>
            {budget && <div className="mt-12 max-w-[760px]">{budget}</div>}
          </>
        )}
      </div>
    </section>
  );
}
