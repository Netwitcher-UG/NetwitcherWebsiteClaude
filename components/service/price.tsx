import type { Offer, SpLocale } from "@/lib/service-pages";
import { offerNote, percent, price, rate, savingOf, vatNoteOf, type T } from "@/lib/service-text";

/** Money on screen. Service pages, ad pages and the booking all use this, so a price looks and reads the same everywhere. */
const cents = (v: string) => Math.round(Number(v) * 100);
const money = (c: number) => (c / 100).toFixed(2);
/** Keeps an amount in one piece inside a right-to-left sentence. */
const iso = (s: string) => `⁦${s}⁩`;

export function SavingsBadge({ o, locale, t }: { o: Offer; locale: SpLocale; t: T }) {
  const s = savingOf(o);
  if (!s || !o.pricing) return null;
  return (
    <span className="nw-save">
      <span>{o.promotion?.badge || t("save", { amount: iso(price(s.amount, o.pricing.currency, locale)) })}</span>
      <bdi dir="ltr">{percent(s.percent, locale)}</bdi>
    </span>
  );
}

/** The sentence that belongs under a price, or once under a list of small prices. */
export function VatNote({ o, locale, later }: { o: Offer | null | undefined; locale: SpLocale; /** Named here, but not part of this order. */ later?: boolean }) {
  const text = o && vatNoteOf(o, locale, later);
  return text ? <span className="nw-price-vat">{text}</span> : null;
}

/** Price before VAT, struck regular price, what is saved, where VAT follows. `small` for lists, which carry the VAT sentence once below. */
export function PriceDisplay({ o, locale, t, small = false, note = false, later }: { o: Offer; locale: SpLocale; t: T; small?: boolean; note?: boolean; later?: boolean }) {
  if (!o.pricing || o.priceMode === "QUOTE")
    return <span className="nw-price" data-small={small || undefined}><span className="nw-price-main"><b>{t("onRequest")}</b></span></span>;
  const c = o.pricing.currency;
  const free = cents(o.pricing.gross) === 0;
  const text = note ? offerNote(o, locale) : null;
  return (
    <span className="nw-price" data-small={small || undefined}>
      <span className="nw-price-main">
        {/* "from" only where the Hub says the price starts there; a fixed package never reads as a starting price. */}
        {o.priceMode === "FROM" && !free && <small>{t("from")}</small>}
        <b>{free ? t("free") : <bdi dir="ltr">{price(o.pricing.net, c, locale)}</bdi>}</b>
        {/* The struck amount always says what it is: the value of the single services, never a former selling price. */}
        {o.sale && <span className="nw-price-was"><small>{t(o.promotion ? "valueLabel" : "regular")}</small> <s><bdi dir="ltr">{price(o.sale.regular.net, c, locale)}</bdi></s></span>}
        {!free && <small>{t("net")}{o.monthly ? ` ${t("perMonth")}` : ""}</small>}
      </span>
      <SavingsBadge o={o} locale={locale} t={t} />
      {!small && <VatNote o={o} locale={locale} later={later} />}
      {text && <span className="nw-price-note">{text}</span>}
    </span>
  );
}

export type Total = { net: string; tax: string; gross: string; dueNow: string; regularNet: string | null };

/** For the screen only. The Hub computes the amount itself and refuses if this one differs. */
export function totalOf(offer: Offer, extras: { net: string }[]): Total | null {
  if (!offer.pricing) return null;
  const add = offer.monthly ? [] : extras;
  const more = add.reduce((n, p) => n + cents(p.net), 0);
  const net = cents(offer.pricing.net) + more;
  const tax = add.length ? Math.round((net * Number(offer.pricing.taxRatePercent)) / 100) : cents(offer.pricing.tax);
  const gross = net + tax;
  const full = cents(offer.pricing.dueNow) === cents(offer.pricing.gross);
  const dueNow = full ? money(gross) : offer.paymentMode === "DEPOSIT_PERCENT" ? money(Math.round((gross * cents(offer.pricing.dueNow)) / cents(offer.pricing.gross))) : offer.pricing.dueNow;
  return { net: money(net), tax: money(tax), gross: money(gross), dueNow, regularNet: offer.sale ? money(cents(offer.sale.regular.net) + more) : null };
}

/** A monthly package renews by itself: said with the amount and the terms, in the price box and right above the paying button. */
export const monthlyTerms = (offer: Offer, monthly: string, t: T): string => [t("thenMonthly", { price: monthly }), offer.minTermMonths ? t("minTerm", { n: offer.minTermMonths }) : "", offer.cancelNoticeDays ? t("cancelNotice", { n: offer.cancelNoticeDays }) : ""].filter(Boolean).join(" ");

/** What the choice costs. Before the last step only net amounts; in the last step (`final`) VAT and the full amount, before anything is sent. */
export function TotalBox({ offer, total, charged, final, extras = [], t, locale }: { offer: Offer; total: Total; charged: boolean; final: boolean; extras?: { name: string; net: string }[]; t: T; locale: SpLocale }) {
  const c = offer.pricing!.currency;
  const p = (v: string) => <bdi dir="ltr">{price(v, c, locale)}</bdi>;
  const rest = cents(total.gross) - cents(total.dueNow);
  const save = savingOf(offer);
  const monthly = final ? price(total.gross, c, locale) : `${price(total.net, c, locale)} ${t("net")}`;
  return (
    <div className="sp-total">
      <dl>
        {extras.map((e) => <div key={e.name}><dt>+ {e.name}</dt><dd>{p(e.net)}</dd></div>)}
        {total.regularNet && <div><dt>{t(offer.promotion ? "valueLabel" : "regular")} ({t("net")})</dt><dd><s>{p(total.regularNet)}</s></dd></div>}
        {save && <div className="sp-saved"><dt>{offer.promotion?.title || t("offerPrice")} <bdi dir="ltr">{percent(save.percent, locale)}</bdi></dt><dd><bdi dir="ltr">−{price(save.amount, c, locale)}</bdi></dd></div>}
        {final ? (
          <>
            <div><dt>{t("netLine")}</dt><dd>{p(total.net)}</dd></div>
            <div><dt>{t("vatLine", { rate: rate(offer.pricing!.taxRatePercent) })}</dt><dd>{p(total.tax)}</dd></div>
            {charged && rest > 0 && <div><dt>{t("rest")}</dt><dd>{p(money(rest))}</dd></div>}
            <div className="sp-due"><dt>{t(charged ? "today" : offer.priceMode === "FIXED" ? "total" : "from")}</dt><dd>{p(charged ? total.dueNow : total.gross)}</dd></div>
          </>
        ) : <div className="sp-due"><dt>{t("netLine")}</dt><dd>{p(total.net)}</dd></div>}
      </dl>
      {!final && <p><VatNote o={offer} locale={locale} /></p>}
      {offer.monthly && <p>{monthlyTerms(offer, monthly, t)}</p>}
    </div>
  );
}
