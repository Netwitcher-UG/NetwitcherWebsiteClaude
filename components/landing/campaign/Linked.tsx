"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { spPath, stillOpen, type CampaignData, type Offer, type Place } from "@/lib/service-pages";
import { dateLong, duration, isCalendar, offerLine, price, rate, spText, type T } from "@/lib/service-text";
import { track } from "@/lib/track";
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

export function LinkedCta({ where, className, testId, children, alias }: { where: string; className: string; testId?: string; children?: ReactNode; /** This offer instead of the chosen one. */ alias?: string }) {
  const { data, locale, t, carry, offer: chosen } = useLinked();
  const offer = alias ? data.offers.find((o) => o.alias === alias) : chosen;
  if (!offer) return null;
  const q = new URLSearchParams(carry);
  q.set("package", offer.alias);
  const place = offer.location ? PLACE_PARAM[offer.location] : undefined;
  if (place) q.set("location", place);
  return <a href={`${spPath(locale, data.service)}?${q}#book`} className={className} data-testid={testId} onClick={() => track("booking_cta_clicked", { where, package: offer.alias })}>{t(ctaKey(offer))}{children}</a>;
}

function PlaceChoice({ name }: { name: string }) {
  const { data, t, place, setPlace } = useLinked();
  if (data.locations.length < 2) return null;
  return (
    <fieldset data-testid={name}>
      <legend className="mb-2 font-heading font-bold">{t("place")}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-[var(--lp-radius-btn)] bg-[var(--lp-mute)] p-1">
        {data.locations.map((p) => (
          <label key={p} className="relative cursor-pointer">
            <input type="radio" name={name} className="peer absolute inset-0 size-full cursor-pointer opacity-0" checked={place === p} onChange={() => setPlace(p)} />
            <span className="flex min-h-[46px] items-center justify-center rounded-[calc(var(--lp-radius-btn)-2px)] px-3 text-center font-bold peer-checked:bg-[var(--lp-ink)] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--lp-accent)]">{t(`place${p}`)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function OfferPrice({ o, big }: { o: Offer; big?: boolean }) {
  const { t, locale } = useLinked();
  if (!o.pricing || o.priceMode === "QUOTE") return <p className="font-heading text-[1.5rem] font-bold">{t("onRequest")}</p>;
  const c = o.pricing.currency;
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {o.priceMode === "FROM" && <span className="text-sm">{t("from")}</span>}
        <b className={`font-heading font-bold leading-none tabular-nums ${big ? "text-[2.3rem]" : "text-[1.7rem]"}`}><bdi dir="ltr">{price(o.pricing.net, c, locale)}</bdi></b>
        {o.sale && <s className="opacity-70"><span className="sr-only">{t("regular")} </span><bdi dir="ltr">{price(o.sale.regular.net, c, locale)}</bdi></s>}
        <span className="text-sm">{t("net")} {t(o.monthly ? "perMonth" : "once")}</span>
      </p>
      <p className="mt-1 text-sm opacity-80">{t("inclVat", { gross: `⁦${price(o.pricing.gross, c, locale)}⁩`, rate: rate(o.pricing.taxRatePercent) })}</p>
    </div>
  );
}

const facts = (o: Offer, t: T, locale: Locale) => [o.count ? t("pieces", { n: o.count }) : null, o.durationMinutes ? duration(o.durationMinutes, locale) : null].filter(Boolean).join(" · ");
const until = (o: Offer, t: T, locale: Locale) => (o.campaign?.endsAt ? t("campaignUntil", { date: dateLong(new Date(Date.parse(o.campaign.endsAt) - 1000).toISOString(), locale) }) : null);

/** What do I get, what does it cost, what happens next: on the first screen, with one button. */
export function LinkedPanel({ name, cta, testId, whatsapp }: { name: string; cta: string; testId?: string; whatsapp: string }) {
  const { data, locale, t, offer } = useLinked();
  if (!offer) return <Ended whatsapp={whatsapp} cta={cta} />;
  const line = offerLine(offer, offer.location ?? undefined, locale);
  return (
    <div className="grid gap-4 lg:gap-5" data-testid={name}>
      {data.ended && <p className="rounded-[var(--lp-radius-card)] bg-[var(--lp-mute)] px-4 py-3" role="status">{t("campaignEnded", { label: data.ended.label })}</p>}
      <PlaceChoice name={`${name}-place`} />
      <div aria-live="polite" className="grid gap-2 lg:gap-3">
        <div>
          <p className="font-heading text-[1.25rem] font-bold leading-snug">{offer.name}</p>
          <p className="mt-1 leading-relaxed text-ink-2">{offer.summary || facts(offer, t, locale)}</p>
          {line && <p className="text-ink-2">{line}</p>}
        </div>
        <OfferPrice o={offer} big />
        {until(offer, t, locale) && <p className="text-sm">{until(offer, t, locale)}</p>}
      </div>
      <div>
        <LinkedCta where={name} className={cta} testId={testId} />
        <p className="mt-2.5 text-[0.95rem] leading-snug text-ink-2"><b>{t("campNext")}</b> {t(`${ctaKey(offer)}Next`)}</p>
      </div>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="justify-self-start py-2 text-[0.95rem] underline underline-offset-4">{t("whatsapp")}</a>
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

/** Further down: how often, every offer of the place, and what the same budget buys at the other one. */
export function LinkedOffers({ headline, intro, heading, button }: { headline: string; intro: string; heading: string; button: string }) {
  const { data, locale, t, shown, offer } = useLinked();
  const both = shown.some((o) => o.monthly) && shown.some((o) => !o.monthly);
  const [monthly, setMonthly] = useState(false);
  const list = both ? shown.filter((o) => o.monthly === monthly) : shown;
  if (!shown.length) return null;
  const cell = (alias: string) => { const o = data.offers.find((x) => x.alias === alias); return o ? <><b>{o.count ? t("pieces", { n: o.count }) : o.name}</b>{o.durationMinutes ? <span className="block text-sm text-ink-3">{duration(o.durationMinutes, locale)}</span> : null}</> : null; };
  return (
    <section className="bg-[var(--lp-mute)]" data-testid="section-packages">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-20">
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
            <li key={o.alias} data-testid={`price-${o.alias}`} className={`flex flex-col rounded-[var(--lp-radius-card)] border bg-white px-5 py-6 ${o.alias === offer?.alias ? "border-[var(--lp-ink)]" : "border-[var(--lp-line)]"}`}>
              <h3 className="font-heading text-[1.3rem] font-bold leading-snug">{o.name}</h3>
              <p className="mb-3 mt-1 text-ink-2">{facts(o, t, locale) || o.summary}</p>
              <OfferPrice o={o} />
              {until(o, t, locale) && <p className="mt-2 text-sm">{until(o, t, locale)}</p>}
              {o.deliverables.length > 0 && <ul className="mb-5 mt-4 space-y-1.5 border-t border-[var(--lp-line)] pt-4 leading-relaxed text-ink-2">{o.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>}
              <LinkedCta where="packages" alias={o.alias} className={button} />
            </li>
          ))}
        </ul>
        {data.sameBudget.length > 0 && (
          <div className="mt-10 max-w-[760px] overflow-x-auto" data-testid="same-budget">
            <h3 className="font-heading text-[1.3rem] font-bold">{t("budgetTitle")}</h3>
            <p className="mt-1 text-ink-2">{t("budgetText")}</p>
            <table className="mt-4 w-full border-collapse bg-white [&_td]:border [&_td]:border-[var(--lp-line)] [&_td]:p-3 [&_td]:align-top [&_th]:border [&_th]:border-[var(--lp-line)] [&_th]:p-3 [&_th]:text-start">
              <thead><tr><th scope="col">{t("price")}</th><th scope="col">{t("placeSTUDIO")}</th><th scope="col">{t("placeCUSTOMER_SITE")}</th></tr></thead>
              <tbody>{data.sameBudget.map((x) => <tr key={x.studio + x.onSite}><th scope="row"><bdi dir="ltr">{price(x.net, "EUR", locale)}</bdi> {t("net")}</th><td>{cell(x.studio)}</td><td>{cell(x.onSite)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
