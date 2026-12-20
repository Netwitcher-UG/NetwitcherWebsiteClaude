import type { Offer, SpLocale } from "@/lib/service-pages";
import { leadOf, offerNote, percent, price, rate, savingOf, type T } from "@/lib/service-text";

/** Money on screen. Service pages, ad pages and the booking all use this, so a price looks and reads the same everywhere. */
const cents = (v: string) => Math.round(Number(v) * 100);
const money = (c: number) => (c / 100).toFixed(2);
/** Keeps an amount in one piece inside a right-to-left sentence. */
const iso = (s: string) => `⁦${s}⁩`;

export function SavingsBadge({ o, locale, t, lead = leadOf(o) }: { o: Offer; locale: SpLocale; t: T; lead?: "gross" | "net" }) {
  const s = savingOf(o, lead);
  if (!s || !o.pricing) return null;
  return (
    <span className="nw-save">
      <span>{(lead === "net" && o.promotion?.badge) || t("save", { amount: iso(price(s.amount, o.pricing.currency, locale)) })}</span>
      <bdi dir="ltr">{percent(s.percent, locale)}</bdi>
    </span>
  );
}

/** Offer price, struck regular price, what is saved, VAT. `small` for lists. */
export function PriceDisplay({ o, locale, t, small = false, note = false }: { o: Offer; locale: SpLocale; t: T; small?: boolean; note?: boolean; /** The cheapest of several. */ from?: boolean }) {
  if (!o.pricing || o.priceMode === "QUOTE")
    return <span className="nw-price" data-small={small || undefined}><span className="nw-price-main"><b>{t("onRequest")}</b></span></span>;
  const c = o.pricing.currency;
  const free = cents(o.pricing.gross) === 0;
  const text = note ? offerNote(o, locale) : null;
  // One order everywhere: the amount that leads, what it is compared with on the same basis, then the other basis.
  const lead = leadOf(o);
  const per = o.monthly ? ` ${t("perMonth")}` : "";
  return (
    <span className="nw-price" data-small={small || undefined} data-lead={lead}>
      <span className="nw-price-main">
        {/* "from" only where the Hub says the price starts there; a fixed package never reads as a starting price. */}
        {o.priceMode === "FROM" && !free && <small>{t("from")}</small>}
        <b>{free ? t("free") : <bdi dir="ltr">{price(o.pricing[lead], c, locale)}</bdi>}</b>
        {/* The struck amount always says what it is: the value of the single services, never a former selling price. */}
        {o.sale && <span className="nw-price-was"><small>{t(o.promotion ? "valueLabel" : "regular")}</small> <s><bdi dir="ltr">{price(o.sale.regular[lead], c, locale)}</bdi></s></span>}
        {!free && !(o.sale && lead === "gross") && <small>{lead === "gross" ? t("grossIncl", { rate: rate(o.pricing.taxRatePercent) }) : t("net")}{per}</small>}
      </span>
      <SavingsBadge o={o} locale={locale} t={t} lead={lead} />
      {!free && <span className="nw-price-vat">{lead === "gross" ? `${o.sale ? `${t("grossIncl", { rate: rate(o.pricing.taxRatePercent) })}${per} · ` : ""}${t("netBeside", { net: iso(price(o.pricing.net, c, locale)) })}` : t("inclVat", { gross: iso(price(o.pricing.gross, c, locale)), rate: rate(o.pricing.taxRatePercent) })}</span>}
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

export function TotalBox({ offer, total, charged, extras = [], t, locale }: { offer: Offer; total: Total; charged: boolean; extras?: { name: string; net: string }[]; t: T; locale: SpLocale }) {
  const c = offer.pricing!.currency;
  const p = (v: string) => <bdi dir="ltr">{price(v, c, locale)}</bdi>;
  const rest = cents(total.gross) - cents(total.dueNow);
  const save = savingOf(offer);
  return (
    <div className="sp-total">
      <dl>
        {extras.map((e) => <div key={e.name}><dt>+ {e.name}</dt><dd>{p(e.net)}</dd></div>)}
        {total.regularNet && <div><dt>{t(offer.promotion ? "valueLabel" : "regular")} ({t("net")})</dt><dd><s>{p(total.regularNet)}</s></dd></div>}
        {save && <div className="sp-saved"><dt>{offer.promotion?.title || t("offerPrice")} <bdi dir="ltr">{percent(save.percent, locale)}</bdi></dt><dd><bdi dir="ltr">−{price(save.amount, c, locale)}</bdi></dd></div>}
        <div><dt>{t("netLine")}</dt><dd>{p(total.net)}</dd></div>
        <div><dt>{t("vatLine", { rate: rate(offer.pricing!.taxRatePercent) })}</dt><dd>{p(total.tax)}</dd></div>
        {charged && rest > 0 && <div><dt>{t("rest")}</dt><dd>{p(money(rest))}</dd></div>}
        <div className="sp-due"><dt>{t(charged ? "today" : offer.priceMode === "FIXED" ? "total" : "from")}</dt><dd>{p(charged ? total.dueNow : total.gross)}</dd></div>
      </dl>
      {offer.monthly && <p>{t("thenMonthly", { price: price(total.gross, c, locale) })}{offer.minTermMonths ? ` ${t("minTerm", { n: offer.minTermMonths })}` : ""}{offer.cancelNoticeDays ? ` ${t("cancelNotice", { n: offer.cancelNoticeDays })}` : ""}</p>}
    </div>
  );
}
