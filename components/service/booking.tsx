"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Offer, Pricing, SpLocale } from "@/lib/service-pages";
import { dayLong, isCalendar, isQuote, offerLine, price, rate, spText, timeOf, type T } from "@/lib/service-text";
import { Details } from "./details";
import { offersFor, PlaceSwitch, useFlow } from "./flow";
import { Icon } from "./icons";
import { SlotPicker, type SlotAnswer } from "./slots";
import { track } from "./track";

const cents = (v: string) => Math.round(Number(v) * 100);
const money = (c: number) => (c / 100).toFixed(2);

export type Total = { net: string; tax: string; gross: string; dueNow: string };

/** For the screen only. The Hub computes the amount itself and refuses if this one differs. */
function totalOf(offer: Offer, extras: Pricing[]): Total | null {
  if (!offer.pricing) return null;
  const add = offer.monthly ? [] : extras;
  const net = cents(offer.pricing.net) + add.reduce((n, p) => n + cents(p.net), 0);
  const tax = add.length ? Math.round((net * Number(offer.pricing.taxRatePercent)) / 100) : cents(offer.pricing.tax);
  const gross = net + tax;
  const full = cents(offer.pricing.dueNow) === cents(offer.pricing.gross);
  const dueNow = full ? money(gross) : offer.paymentMode === "DEPOSIT_PERCENT" ? money(Math.round((gross * cents(offer.pricing.dueNow)) / cents(offer.pricing.gross))) : offer.pricing.dueNow;
  return { net: money(net), tax: money(tax), gross: money(gross), dueNow };
}

export function FlowView() {
  const f = useFlow();
  const { page, mode, choice, setChoice, group, setGroup, preview, scope, setScope } = f;
  const locale = page.locale;
  const t = useMemo(() => spText(locale), [locale]);
  const offers = offersFor(page, page.groups.length ? group : null, f.place);
  const offer = offers.find((o) => o.alias === choice.alias) ?? null;
  const [extras, setExtras] = useState<string[]>([]);
  const [slotMode, setSlotMode] = useState<"INSTANT" | "REQUEST">("INSTANT");
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ field: string; text: string } | null>(null);
  const [round, setRound] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  const priced = page.extras.filter((e) => e.pricing);
  const chosenExtras = priced.filter((e) => extras.includes(e.id));
  const calendar = offer ? isCalendar(offer) : page.flow === "BOOK_AND_PAY" || page.flow === "FREE_CONSULTATION";
  const free = offer?.flow === "FREE_CONSULTATION" || (offer?.pricing ? cents(offer.pricing.gross) === 0 : false);
  const quote = offer ? isQuote(offer) && !calendar : page.flow === "SCOPE_AND_QUOTE";
  // The Hub takes these without payment: a price to check, no online payment yet, or a calendar it could not read.
  const request = !free && !quote && Boolean(offer && (offer.needsReview || (calendar && (offer.priceMode !== "FIXED" || slotMode === "REQUEST"))));
  const total = offer ? totalOf(offer, chosenExtras.map((e) => e.pricing!)) : null;
  const pays = Boolean(offer && total && !free && !quote && !request);

  useEffect(() => {
    if (mode !== "page") heading.current?.focus({ preventScroll: true });
  }, [mode]);

  const alias = offer?.alias ?? "";
  const extraKey = extras.join(",");
  const load = useCallback(
    async (from: string, to: string, signal: AbortSignal): Promise<SlotAnswer> => {
      const q = new URLSearchParams({ package: alias, from, to, extras: extraKey, ...(preview ? { preview } : {}) });
      const r = await fetch(`/api/sp/availability/${page.slug}?${q}`, { signal, cache: "no-store" });
      return (await r.json()) as SlotAnswer;
    },
    [alias, extraKey, preview, page.slug],
  );

  const chooseOffer = (a: string) => {
    setChoice({ alias: a });
    setProblem(null);
    setNotice(null);
    track("package_selected", { packageAlias: a, location: offers.find((o) => o.alias === a)?.location });
  };
  const pickTime = (start: string | null, dropped?: boolean) => {
    setChoice({ start });
    setProblem(null);
    setNotice(dropped ? t("timeDropped") : null);
    if (start) track("slot_selected", { packageAlias: alias, location: offer?.location });
  };

  const next = () => {
    const fail = (field: string, text: string) => {
      setProblem({ field, text });
      track("form_error", { detail: field });
      document.getElementById(`sp-${field}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    const open = quote ? page.scope.find((s) => !scope[s.id]?.length) : undefined;
    if (open) return fail(`scope-${open.id}`, t("pickScope"));
    if (!offer) return fail("package", t("pickPackage"));
    if (calendar && !choice.start) return fail("time", t("pickTime"));
    setProblem(null);
    f.go("details");
  };

  const tabs = quote ? [t("tabScope"), t("tabDetails")] : free ? [t("tabTime"), t("tabDetails")] : calendar ? [t("tabDate"), t(pays ? "tabPay" : "tabDetails")] : [t("tabPackage"), t(pays ? "tabPay" : "tabDetails")];
  const error = (field: string) =>
    problem?.field === field && (
      <p className="sp-error" role="alert">
        {problem.text}
      </p>
    );
  const timeTitle = t(free ? "chooseCall" : page.slug === "podcast" ? "chooseStudio" : "chooseShoot");
  // A reload on the second step has no choice yet: start with the first one.
  const step = mode === "page" ? "choose" : mode === "details" && (!offer || (calendar && !choice.start)) ? "choose" : mode;
  const toggleScope = (id: string, value: string, multiple: boolean) => {
    const now = scope[id] ?? [];
    setProblem(null);
    setScope({ ...scope, [id]: !multiple ? [value] : now.includes(value) ? now.filter((v) => v !== value) : [...now, value] });
  };

  return (
    <div className="sp-flow" data-single={!calendar || undefined} data-free={(free && offers.length === 1) || undefined}>
      <div className="sp-flow-top">
        <button type="button" className="sp-backlink" onClick={f.back}>
          <Icon name="chevron" size={18} className="sp-back" />
          {t("back")}
        </button>
        {step !== "callback" && (
          <ol className="sp-tabs">
            {tabs.map((label, i) => (
              <li key={i} aria-current={(step === "details" ? 1 : 0) === i ? "step" : undefined}>
                {label}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="sp-choose" hidden={step !== "choose"}>
        <div className="sp-col">
          <PlaceSwitch legend={t("place")} labels={{ STUDIO: t("placeSTUDIO"), CUSTOMER_SITE: t("placeCUSTOMER_SITE") }} name="sp-flow-place" />
          {page.groups.length > 0 && (
            <fieldset className="sp-switch">
              <legend className="sr">{t("choosePackage")}</legend>
              {page.groups.map((g) => (
                <label key={g.key}>
                  <input type="radio" name="sp-flow-group" checked={group === g.key} onChange={() => setGroup(g.key)} />
                  <span>{g.label}</span>
                </label>
              ))}
            </fieldset>
          )}
          {f.linkNotice && (
            <p className="sp-notice" role="status">
              {t(f.linkNotice === "gone" ? "linkGone" : "noMonthly")}
            </p>
          )}
          {quote &&
            page.scope.map((s) => (
              <fieldset key={s.id} id={`sp-scope-${s.id}`} className="sp-scope">
                <legend>
                  {s.label}
                  {s.multiple && <small>{t("multiple")}</small>}
                </legend>
                <div>
                  {s.options.map((o) => (
                    <label key={o.value} className="sp-chip">
                      <input type={s.multiple ? "checkbox" : "radio"} name={`scope-${s.id}`} checked={scope[s.id]?.includes(o.value) ?? false} onChange={() => toggleScope(s.id, o.value, s.multiple)} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
                {error(`scope-${s.id}`)}
              </fieldset>
            ))}
          {free && offers.length === 1 ? (
            <div className="sp-freehead">
              <h1 className="sp-h2" tabIndex={-1} ref={heading}>
                {offer?.name ?? page.name}
              </h1>
              <p>{offer?.summary}</p>
            </div>
          ) : (
            <fieldset id="sp-package" className="sp-plain">
              <legend>
                <h1 className="sp-h2" tabIndex={-1} ref={heading}>
                  {t(quote ? "chooseProject" : "choosePackage")}
                </h1>
              </legend>
              <div className="sp-options">
                {offers.map((o) => (
                  <OfferOption key={o.alias} o={o} on={o.alias === choice.alias} pick={() => chooseOffer(o.alias)} line={offerLine(o, o.location ?? undefined, locale, 1)} t={t} locale={locale} />
                ))}
              </div>
              {error("package")}
            </fieldset>
          )}
          {priced.length > 0 && offer && !offer.monthly && !quote && (
            <fieldset className="sp-plain">
              <legend className="sp-h3">{t("extras")}</legend>
              <div className="sp-options">
                {priced.map((e) => (
                  <label key={e.id} className="sp-option sp-extra">
                    <input
                      type="checkbox"
                      checked={extras.includes(e.id)}
                      onChange={() => {
                        setExtras((x) => (x.includes(e.id) ? x.filter((y) => y !== e.id) : [...x, e.id]));
                        setNotice(null);
                      }}
                    />
                    <i aria-hidden="true">
                      <Icon name="check" size={16} />
                    </i>
                    <span>
                      <b>{e.name}</b>
                    </span>
                    <strong>
                      <bdi dir="ltr">+ {price(e.pricing!.net, e.pricing!.currency, locale)}</bdi>
                    </strong>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </div>
        <div className="sp-col sp-col-side">
          {calendar && offer && (
            <div id="sp-time">
              <SlotPicker
                load={load}
                loadKey={`${alias}|${extraKey}|${round}`}
                value={choice.start}
                onChange={pickTime}
                locale={locale}
                t={t}
                title={timeTitle}
                onMode={setSlotMode}
                notice={notice ?? (f.placeNotice ? t("placeChanged") : null)}
                minutes={offer.durationMinutes ? offer.durationMinutes + chosenExtras.reduce((n, e) => n + e.minutes, 0) : null}
                onLoaded={() => track("availability_view", { packageAlias: alias, once: true })}
                onEmpty={() => track("no_slots", { packageAlias: alias })}
              />
              {error("time")}
              <p className="sp-small">
                {t("noFit")}{" "}
                <a
                  href="#callback"
                  className="sp-link"
                  onClick={(e) => {
                    e.preventDefault();
                    f.go("callback");
                  }}
                >
                  {t("callback")}
                </a>
              </p>
            </div>
          )}
          <div className="sp-sum">
            {offer && !free && total && <TotalBox offer={offer} total={total} charged={pays} t={t} locale={locale} />}
            {calendar && choice.start && offer && (
              <p className="sp-chosen">
                <small>{t("yourTime")}</small>
                {dayLong(choice.start, locale)}{locale === "ar" ? "، " : ", "}
                <bdi dir="ltr">
                  {timeOf(choice.start)}
                  {offer.durationMinutes ? ` – ${timeOf(new Date(Date.parse(choice.start) + (offer.durationMinutes + chosenExtras.reduce((n, e) => n + e.minutes, 0)) * 60000).toISOString())}` : ""}
                </bdi>{" "}
                <small>{t("berlinTime")}</small>
              </p>
            )}
            <button type="button" className="sp-cta" onClick={next}>
              {pays && <Icon name="lock" size={22} />}
              <span>{t(pays ? "toPay" : "toDetails")}</span>
            </button>
            <p className="sp-fine">{pays ? t("stripe") : free ? t("freeHint") : quote ? t("quoteHint") : request ? t(calendar ? "requestHint" : "orderHint") : null}</p>
          </div>
        </div>
      </div>

      {offer && step !== "choose" && (
        <Details
          key={step}
          kind={step === "callback" ? "callback" : "details"}
          offer={offer}
          extras={chosenExtras.map((e) => ({ id: e.id, name: e.name }))}
          total={total}
          kindOfSale={pays ? "pay" : free ? "free" : quote ? "quote" : "request"}
          heading={heading}
          onSlotTaken={(why) => {
            setChoice({ start: null });
            setNotice(t(why));
            setRound((n) => n + 1);
            f.back();
          }}
        />
      )}
      {preview && <p className="sp-fine">{t("previewNote")}</p>}
    </div>
  );
}

function OfferOption({ o, on, pick, line, t, locale }: { o: Offer; on: boolean; pick: () => void; line: string; t: T; locale: SpLocale }) {
  const join = locale === "ar" ? "، " : ", ";
  return (
    <label className="sp-option">
      <input type="radio" name="sp-offer" checked={on} onChange={pick} />
      <i aria-hidden="true">
        <Icon name="check" size={18} />
      </i>
      <span>
        <b>{o.summary || o.name}</b>
        <small>{o.summary ? [o.name, line].filter(Boolean).join(join) : line}</small>
      </span>
      <strong>
        {o.priceMode === "QUOTE" || !o.pricing ? (
          <small>{t("onRequest")}</small>
        ) : (
          <>
            {o.priceMode === "FROM" && <small>{t("from")}</small>}
            {o.sale && (
              <s>
                <span className="sr">{t("regular")} </span>
                <bdi dir="ltr">{price(o.sale.regular.net, o.pricing.currency, locale)}</bdi>
              </s>
            )}
            <bdi dir="ltr">{price(o.pricing.net, o.pricing.currency, locale)}</bdi>
            <small>{o.monthly ? `${t("net")} ${t("perMonth")}` : t("net")}</small>
          </>
        )}
      </strong>
    </label>
  );
}

export function TotalBox({ offer, total, charged, t, locale }: { offer: Offer; total: Total; charged: boolean; t: T; locale: SpLocale }) {
  const c = offer.pricing!.currency;
  const p = (v: string) => <bdi dir="ltr">{price(v, c, locale)}</bdi>;
  const rest = cents(total.gross) - cents(total.dueNow);
  return (
    <div className="sp-total">
      <dl>
        <div>
          <dt>{t("netLine")}</dt>
          <dd>{p(total.net)}</dd>
        </div>
        <div>
          <dt>{t("vatLine", { rate: rate(offer.pricing!.taxRatePercent) })}</dt>
          <dd>{p(total.tax)}</dd>
        </div>
        {charged && rest > 0 && (
          <div>
            <dt>{t("rest")}</dt>
            <dd>{p(money(rest))}</dd>
          </div>
        )}
        <div className="sp-due">
          <dt>{t(charged ? "today" : offer.priceMode === "FIXED" ? "total" : "from")}</dt>
          <dd>{p(charged ? total.dueNow : total.gross)}</dd>
        </div>
      </dl>
      {offer.monthly && (
        <p>
          {t("thenMonthly", { price: price(total.gross, c, locale) })}
          {offer.minTermMonths ? ` ${t("minTerm", { n: offer.minTermMonths })}` : ""}
          {offer.cancelNoticeDays ? ` ${t("cancelNotice", { n: offer.cancelNoticeDays })}` : ""}
        </p>
      )}
    </div>
  );
}
