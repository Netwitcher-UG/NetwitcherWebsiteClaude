"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Offer, Scope, SpLocale } from "@/lib/service-pages";
import { asksScope, dateNumeric, dayLong, isCalendar, isQuote, offerFacts, offerNote, price, revisionsLine, spText, timeOf, type T } from "@/lib/service-text";
import { billingOf, Details, Review, problemsOf, type Errors, type Sale, type When } from "./details";
import { offersFor, PlaceSwitch, useFlow, type Mode } from "./flow";
import { Icon } from "./icons";
import { PriceDisplay, TotalBox, totalOf, VatNote } from "./price";
import { SlotPicker, type SlotAnswer } from "./slots";
import { readForm, writeForm, type Form } from "./store";
import { track } from "./track";

const cents = (v: string) => Math.round(Number(v) * 100);
type Step = Exclude<Mode, "page" | "callback">;
const STEP_TEXT = { choose: "stepPackage", time: "stepTime", details: "stepDetails", review: "stepReview" } as const;

/**
 * The booking: one question per step, the choice and the price always in view.
 * Every step is an entry in the browser's history, so Back behaves as expected.
 * Nothing here decides a price, a free time or whether an offer still runs; the
 * Hub checks all of that again when the request arrives.
 */
export function FlowView() {
  const f = useFlow();
  const { page, mode, choice, setChoice, group, setGroup, preview, scope, setScope, extras, setExtras } = f;
  const locale = page.locale;
  const t = useMemo(() => spText(locale), [locale]);
  const offers = offersFor(page, page.groups.length ? group : null, f.place);
  const offer = offers.find((o) => o.alias === choice.alias) ?? null;
  const [slotMode, setSlotMode] = useState<"INSTANT" | "REQUEST">("INSTANT");
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ field: string; text: string } | null>(null);
  const [round, setRound] = useState(0);
  const [form, setFormState] = useState<Form>(readForm);
  const [errors, setErrors] = useState<Errors>({});
  const heading = useRef<HTMLHeadingElement>(null);

  const priced = page.extras.filter((e) => e.pricing);
  const chosenExtras = offer && !offer.monthly ? priced.filter((e) => extras.includes(e.id)) : [];
  const calendar = offer ? isCalendar(offer) : page.flow === "BOOK_AND_PAY" || page.flow === "FREE_CONSULTATION";
  const free = offer?.flow === "FREE_CONSULTATION" || (offer?.pricing ? cents(offer.pricing.gross) === 0 : false);
  const quote = offer ? isQuote(offer) && !calendar : page.flow === "SCOPE_AND_QUOTE";
  // The Hub takes these without payment: a price to check, no online payment yet, or a calendar it could not read.
  const request = !free && !quote && Boolean(offer && (offer.needsReview || !offer.payNow || (calendar && (offer.priceMode !== "FIXED" || slotMode === "REQUEST"))));
  // The questions this order asks: before a quote, or because the page asks them for this group of offers.
  const asked = page.scope.filter((s) => asksScope(s, offer, quote));
  // One offer and a question about it: the step is the question, not a choice between one thing.
  const single = offers.length === 1 && offer !== null && asked.length > 0 && page.locations.length < 2;
  const total = offer ? totalOf(offer, chosenExtras.map((e) => e.pricing!)) : null;
  const pays = Boolean(offer && total && !free && !quote && !request);
  const sale: Sale = pays ? "pay" : free ? "free" : quote ? "quote" : "request";
  const minutes = offer?.durationMinutes ? offer.durationMinutes + chosenExtras.reduce((n, e) => n + e.minutes, 0) : null;
  const onSite = Boolean(offer && calendar && offer.location === "CUSTOMER_SITE");
  const canPhone = free && Boolean(page.booking?.allowPhone);

  const onlyOne = page.offers.length < 2 && !quote;
  const steps: Step[] = free && calendar ? ["time", "details"] : [...(onlyOne && calendar ? [] : ["choose" as const]), ...(calendar ? ["time" as const] : []), "details", "review"];
  // A reload or a shared address can name a step whose answers are missing: stay at the first open question.
  const wanted: Mode = mode === "page" ? steps[0] : mode;
  const step = ((): Step | "callback" => {
    if (wanted === "callback" && offer) return "callback";
    if (!offer || wanted === "callback" || !steps.includes(wanted)) return steps[0];
    if (wanted !== "choose" && wanted !== "time" && calendar && !choice.start) return "time";
    if (wanted === "review" && Object.keys(problemsOf(form, { onSite, phone: canPhone && form.phoneCall, legal: false, area: offer?.area === "BERLIN", bill: billingOf(sale, offer, onSite, form)?.ask }, t)).length) return "details";
    return wanted;
  })();
  const at = steps.indexOf(step as Step);

  useEffect(() => {
    if (mode !== "page") heading.current?.focus({ preventScroll: true });
  }, [mode, step]);

  const setForm = (patch: Partial<Form>) => {
    const next = { ...form, ...patch };
    setFormState(next);
    writeForm(next);
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))));
  };

  const alias = offer?.alias ?? "";
  const extraKey = chosenExtras.map((e) => e.id).join(",");
  const load = useCallback(
    async (from: string, to: string, signal: AbortSignal): Promise<SlotAnswer> => {
      const q = new URLSearchParams({ package: alias, from, to, extras: extraKey, ...(preview ? { preview } : {}) });
      const r = await fetch(`/api/sp/availability/${page.slug}?${q}`, { signal, cache: "no-store" });
      return (await r.json()) as SlotAnswer;
    },
    [alias, extraKey, preview, page.slug],
  );

  const chooseOffer = (a: string) => {
    if (a === choice.alias) return;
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
  const toggleScope = (id: string, value: string, multiple: boolean) => {
    const now = scope[id] ?? [];
    setProblem(null);
    setScope({ ...scope, [id]: !multiple ? [value] : now.includes(value) ? now.filter((v) => v !== value) : [...now, value] });
  };
  const toggleExtra = (id: string) => {
    setExtras(extras.includes(id) ? extras.filter((y) => y !== id) : [...extras, id]);
    setNotice(null);
  };
  const fail = (field: string, text: string) => {
    setProblem({ field, text });
    track("form_error", { detail: field });
    document.getElementById(`sp-${field}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const next = () => {
    if (step === "choose") {
      if (!offer) return fail("package", t("pickPackage"));
      const open = asked.find((s) => !scope[s.id]?.length);
      if (open) return fail(`scope-${open.id}`, t("pickScope"));
    }
    if (step === "time" && !choice.start) return fail("time", t("pickTime"));
    setProblem(null);
    f.go(steps[at + 1]);
  };
  const taken = (why: "timeGone" | "placeMoved") => {
    setChoice({ start: null });
    setNotice(t(why));
    setRound((n) => n + 1);
    f.go("time");
  };
  const error = (field: string) => problem?.field === field && <p className="sp-error" role="alert">{problem.text}</p>;

  const when: When = calendar && choice.start ? { day: dayLong(choice.start, locale), date: dateNumeric(choice.start), from: timeOf(choice.start), to: minutes ? timeOf(new Date(Date.parse(choice.start) + minutes * 60000).toISOString()) : null } : null;
  const hint = pays ? t("stripe") : free ? t("freeHint") : quote ? t("quoteHint") : t(calendar ? "requestHint" : "orderHint");
  const withSummary = step !== "callback" && offer !== null && !(free && step === "time");
  const extraList = priced.length > 0 && !offer?.monthly && !free ? (
    <fieldset className="sp-plain bk-extras">
      <legend className="sp-h3">{t("extras")}</legend>
      <div>
        {priced.map((e) => (
          <label key={e.id} className="sp-chip">
            <input type="checkbox" checked={extras.includes(e.id)} onChange={() => toggleExtra(e.id)} />
            <span>{e.name} <bdi dir="ltr">+ {price(e.pricing!.net, e.pricing!.currency, locale)}</bdi></span>
          </label>
        ))}
      </div>
    </fieldset>
  ) : null;
  const shared = offer && { offer, sale, form, setForm, errors, setErrors, heading, onSite, canPhone, total, extras: chosenExtras.map((e) => ({ id: e.id, name: e.name })), onSlotTaken: taken };

  return (
    <div className="bk" data-step={step} data-single={single || undefined} data-free={free || undefined} data-testid="booking">
      {step === "callback"
        ? <button type="button" className="sp-link bk-return" onClick={f.back}><Icon name="chevron" size={18} className="sp-back" />{t("back")}</button>
        : <Progress steps={steps} at={at} t={t} go={f.go} />}

      <div className="bk-grid" data-alone={withSummary ? undefined : true}>
        {withSummary && offer && (
          <Summary
            offer={offer} t={t} locale={locale} when={when} calendar={calendar} priced={!free && !quote} total={step === "review" && total ? total.gross : null} image={page.thumb}
            onPackage={steps.includes("choose") && step !== "choose" ? () => f.go("choose") : undefined}
            onTime={when && step !== "time" ? () => f.go("time") : undefined}
          >
            {!free && !quote && total && <TotalBox offer={offer} total={total} charged={pays} final={step === "review"} extras={chosenExtras.map((e) => ({ name: e.name, net: e.pricing!.net }))} t={t} locale={locale} />}
          </Summary>
        )}
        <div className="bk-main" key={step}>
          {step === "choose" && (
            <>
              <h1 className="sp-h2" tabIndex={-1} ref={heading}>{t(single ? "oneQuestion" : quote ? "chooseProject" : "choosePackage")}</h1>
              {f.linkNotice && <p className="sp-notice" role="status">{t(f.linkNotice === "gone" ? "linkGone" : "noMonthly")}</p>}
              <PlaceSwitch legend={t("place")} labels={{ STUDIO: t("placeSTUDIO"), CUSTOMER_SITE: t("placeCUSTOMER_SITE") }} name="sp-flow-place" />
              {page.groups.length > 0 && !single && (
                <fieldset className="sp-switch">
                  <legend className="sr">{t("choosePackage")}</legend>
                  {page.groups.map((g) => <label key={g.key}><input type="radio" name="sp-flow-group" checked={group === g.key} onChange={() => setGroup(g.key)} /><span>{g.label}</span></label>)}
                </fieldset>
              )}
              {!single && <fieldset id="sp-package" className="sp-plain">
                <legend className="sr">{t("choosePackage")}</legend>
                <p className="bk-vat"><VatNote o={offers.find((o) => o.alias === choice.alias) ?? offers.find((o) => o.pricing)} locale={locale} /></p>
                <div className="bk-offers" key={`${f.place}-${group}`}>{offers.map((o) => <OfferOption key={o.alias} o={o} on={o.alias === choice.alias} pick={() => chooseOffer(o.alias)} t={t} locale={locale} />)}</div>
                {error("package")}
              </fieldset>}
              {asked.map((s) => s.options.some((o) => o.text || o.offer) ? (
                <ScopeCards key={s.id} s={s} value={scope[s.id]} pick={(v) => toggleScope(s.id, v, s.multiple)} offers={page.offers} t={t} locale={locale}>{error(`scope-${s.id}`)}</ScopeCards>
              ) : (
                <fieldset key={s.id} id={`sp-scope-${s.id}`} className="sp-scope">
                  <legend>{s.label}{s.multiple && <small>{t("multiple")}</small>}</legend>
                  <div>{s.options.map((o) => <label key={o.value} className="sp-chip"><input type={s.multiple ? "checkbox" : "radio"} name={`scope-${s.id}`} checked={scope[s.id]?.includes(o.value) ?? false} onChange={() => toggleScope(s.id, o.value, s.multiple)} /><span>{o.label}</span></label>)}</div>
                  {error(`scope-${s.id}`)}
                </fieldset>
              ))}
              {!calendar && !quote && extraList}
            </>
          )}

          {step === "time" && offer && (
            <>
              <div id="sp-time">
                <SlotPicker
                  load={load} loadKey={`${alias}|${extraKey}|${round}`} value={choice.start} onChange={pickTime} locale={locale} t={t} heading={heading}
                  title={t(free ? "chooseCall" : page.slug === "podcast" && offer.location === "STUDIO" ? "chooseStudio" : "chooseShoot")}
                  onMode={setSlotMode} notice={notice ?? (f.placeNotice ? t("placeChanged") : null)} minutes={minutes}
                  onLoaded={() => track("availability_view", { packageAlias: alias, location: offer.location, once: true })}
                  onEmpty={() => track("no_slots", { packageAlias: alias })}
                  onDay={() => track("date_selected", { packageAlias: alias, location: offer.location, once: true })}
                />
                {error("time")}
              </div>
              {request && <p className="bk-held">{t("notHeld")}</p>}
              {extraList}
              <p className="bk-call">{t("noFit")} <a href="#callback" className="sp-link" onClick={(e) => { e.preventDefault(); f.go("callback"); }}>{t("callback")}</a></p>
            </>
          )}

          {(step === "details" || step === "callback") && shared && <Details {...shared} kind={step} onNext={() => f.go("review")} />}
          {step === "review" && shared && <Review {...shared} when={when} calendar={calendar} canChoose={steps.includes("choose")} />}
        </div>

        {(step === "choose" || step === "time") && (
          <div className="bk-do">
            <div className="bk-do-in">
              {step === "time" && when ? (
                <p aria-live="polite"><b>{when.day}</b><bdi dir="ltr">{when.from}{when.to ? ` – ${when.to}` : ""}</bdi></p>
              ) : step === "choose" && offer && total && !free && !quote ? (
                <p><b>{offer.name}</b><span><bdi dir="ltr">{price(total.net, offer.pricing!.currency, locale)}</bdi> {t("net")}</span></p>
              ) : null}
              <button type="button" className="sp-cta" onClick={next}><span>{t(step === "choose" && calendar ? "toTime" : "toDetails")}</span><Icon name="chevron" size={20} className="sp-fwd" /></button>
            </div>
            {!(step === "choose" && calendar) && <small className="bk-hint">{hint}</small>}
          </div>
        )}
      </div>
      {preview && <p className="sp-fine">{t("previewNote")}</p>}
    </div>
  );
}

function Progress({ steps, at, t, go }: { steps: Step[]; at: number; t: T; go: (s: Step) => void }) {
  return (
    <nav className="bk-steps" aria-label={t("bookingSteps")}>
      <p className="bk-now" role="status"><span>{t("stepOf", { n: at + 1, m: steps.length })}</span> <b>{t(STEP_TEXT[steps[at]])}</b></p>
      <ol>
        {steps.map((s, i) => {
          const inside = <><i>{i < at ? <Icon name="check" size={15} /> : i + 1}</i><span>{t(STEP_TEXT[s])}</span></>;
          return <li key={s} data-state={i < at ? "done" : i === at ? "now" : "next"} aria-current={i === at ? "step" : undefined}>{i < at ? <button type="button" onClick={() => go(s)}>{inside}</button> : <div>{inside}</div>}</li>;
        })}
      </ol>
    </nav>
  );
}

function OfferOption({ o, on, pick, t, locale }: { o: Offer; on: boolean; pick: () => void; t: T; locale: SpLocale }) {
  const facts = offerFacts(o, locale);
  return (
    <div className="bk-offer" data-on={on || undefined}>
      <label>
        <input type="radio" name="sp-offer" checked={on} onChange={pick} />
        <i aria-hidden="true"><Icon name="check" size={16} /></i>
        <span className="bk-offer-text"><b>{o.name}</b><small>{facts.length ? facts.join(" · ") : o.summary}</small></span>
        <PriceDisplay o={o} locale={locale} t={t} small />
      </label>
      {o.deliverables.length > 0 && (
        <details>
          <summary>{t("packageHas")}<Icon name="plus" size={18} /></summary>
          <ul className="sp-ticks">{o.deliverables.map((d) => <li key={d}><Icon name="check" size={18} />{d}</li>)}</ul>
          {o.exclusions.length > 0 && <><p className="bk-not">{t("notIncluded")}</p><ul className="sp-ticks sp-not">{o.exclusions.map((d) => <li key={d}><Icon name="minus" size={18} />{d}</li>)}</ul></>}
        </details>
      )}
    </div>
  );
}

/** A question whose answers need a sentence or a price: one card per answer, nothing chosen beforehand. */
function ScopeCards({ s, value = [], pick, offers, t, locale, children }: { s: Scope; value?: string[]; pick: (v: string) => void; offers: Offer[]; t: T; locale: SpLocale; children: ReactNode }) {
  return (
    <fieldset id={`sp-scope-${s.id}`} className="sp-plain bk-ask">
      <legend className="sp-h3">{s.label}{s.multiple && <small>{t("multiple")}</small>}</legend>
      <div className="bk-offers">
        {s.options.map((o) => {
          const offer = offers.find((x) => x.alias === o.offer);
          return (
            <div key={o.value} className="bk-offer" data-on={value.includes(o.value) || undefined}>
              <label>
                <input type={s.multiple ? "checkbox" : "radio"} name={`scope-${s.id}`} checked={value.includes(o.value)} onChange={() => pick(o.value)} />
                <i aria-hidden="true"><Icon name="check" size={16} /></i>
                <span className="bk-offer-text"><b>{o.label}</b>{offer && <small className="bk-ask-what">{offer.summary}</small>}{o.text && <small>{o.text}</small>}</span>
                {offer && <PriceDisplay o={offer} locale={locale} t={t} small />}
              </label>
            </div>
          );
        })}
      </div>
      <p className="bk-vat"><VatNote o={offers.find((x) => x.pricing && s.options.some((o) => o.offer === x.alias))} locale={locale} later /></p>
      {children}
    </fieldset>
  );
}

/** Beside the steps on a wide screen; one line that opens on a phone. */
function Summary({ offer, t, locale, when, calendar, priced, total, image, onPackage, onTime, children }: { offer: Offer; t: T; locale: SpLocale; when: When; calendar: boolean; priced: boolean; /** The final price with VAT, in the last step only. */ total: string | null; image: string | null; onPackage?: () => void; onTime?: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const facts = offerFacts(offer, locale);
  const note = priced ? offerNote(offer, locale) : null;
  const c = offer.pricing?.currency;
  return (
    <section className="bk-sum" data-open={open || undefined} aria-label={t("summary")}>
      <button type="button" className="bk-sum-bar" aria-expanded={open} aria-controls="bk-sum-body" onClick={() => setOpen((x) => !x)}>
        <span><b>{offer.name}</b><small>{when ? <>{when.day}{locale === "ar" ? "، " : ", "}<bdi dir="ltr">{when.from}</bdi></> : facts.join(" · ")}</small></span>
        {priced && offer.pricing && <strong><bdi dir="ltr">{price(total ?? offer.pricing.net, c, locale)}</bdi>{offer.sale && !total && <small className="bk-was">{t(offer.promotion ? "valueLabel" : "regular")} <s><bdi dir="ltr">{price(offer.sale.regular.net, c, locale)}</bdi></s></small>}<small>{total ? t("grossIncl", { rate: Number(offer.pricing.taxRatePercent) }) : t("net")}</small></strong>}
        <Icon name="chevron" size={18} className="bk-turn" />
      </button>
      <div className="bk-sum-body" id="bk-sum-body">
        <div className="bk-sum-row">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small picture the Hub chose, at a fixed size */}
          {image && <img className="bk-sum-pic" src={image} alt="" width={64} height={64} loading="lazy" decoding="async" />}
          <div><h2>{offer.name}</h2><p>{facts.length ? facts.join(" · ") : offer.summary}</p></div>
          {onPackage && <button type="button" className="sp-link" onClick={onPackage}>{t("change")}<span className="sr">: {t("stepPackage")}</span></button>}
        </div>
        {calendar && (
          <div className="bk-sum-row">
            <div><h3>{t("stepTime")}</h3>{when ? <p>{when.day}<br /><bdi dir="ltr">{when.from}{when.to ? ` – ${when.to}` : ""}</bdi> <small>{t("berlinTime")}</small></p> : <p>{t("noTimePicked")}</p>}</div>
            {onTime && <button type="button" className="sp-link" onClick={onTime}>{t("change")}<span className="sr">: {t("stepTime")}</span></button>}
          </div>
        )}
        {children}
        {revisionsLine(offer, locale) && <p className="bk-incl"><Icon name="check" size={18} />{revisionsLine(offer, locale)}</p>}
        {note && <p className="bk-note">{note}</p>}
      </div>
    </section>
  );
}
