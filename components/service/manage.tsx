"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { spPath } from "@/lib/service-path";
import type { Pricing, SpLocale } from "@/lib/service-pages";
import { dateLong, dayLong, dayNumeric, price, rate, spText, timeOf, type TextKey } from "@/lib/service-text";
import { site, visitAddress, whatsappHref } from "@/lib/site";
import { Field } from "./details";
import { Icon } from "./icons";
import { SlotPicker, type SlotAnswer } from "./slots";

type Conversion = { kind: string; id: string; value: string | null; currency: string | null } | null;
type Booking = { reference: string; status: string; startsAt: string; endsAt: string; locationType: string; meetingType: string | null; meetingUrl: string | null; service: string; package: string; paid: boolean; canChange: boolean; changeHours: number | null; payable: boolean; conversion: Conversion; price?: { net: string; gross: string; taxRatePercent: string; currency: string } | null; offer?: { confirmBy: string; late: boolean } | null };
type Order = {
  reference: string; kind: "ORDER" | "SUBSCRIPTION" | "QUOTE"; status: string; fulfillment: string; isTest: boolean; slug: string; firstName: string; service: string; package: string; monthly: boolean; pricing: Pricing | null;
  quote: (Pricing & { note: string; validUntil: string }) | null; amountDue: string; currency: string; payable: boolean; intake: { id: string; label: string; long: boolean; required: boolean }[]; answers: Record<string, string>; intakeCompleted: boolean; allowFiles: boolean; files: { name: string; sizeBytes: number }[];
  subscription: { status: string; currentPeriodEnd: string | null; cancelAtPeriodEnd: boolean; credits: { unit: string; total: number; left: number }[] } | null; conversion: Conversion; shoot: { alias: string } | null;
};
type Answer = { ok: boolean; error?: string; url?: string; startsAt?: string; file?: unknown };
type Props = { token: string; locale: SpLocale };

const ERR: Record<string, TextKey> = { slot_taken: "timeGone", price_changed: "ePrice", payments_unavailable: "ePayments", rate_limited: "eLimit", too_late: "tooLate", file_rejected: "fileBad" };

async function post(path: string, body: unknown): Promise<Answer> {
  try {
    return (await (await fetch(`/api/sp/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json()) as Answer;
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** No advertising measurement here: the Hub reports what it stored, with the visitor's yes. Loads a personal page. After a payment it asks again for a while, because only Stripe's message to the Hub counts, not this address. */
function useRecord<R extends { conversion: Conversion }>(kind: "booking" | "order", { token, locale }: Props, settled: (r: R) => boolean) {
  const [record, setRecord] = useState<R | "missing" | "failed" | null>(null);
  const [returned, setReturned] = useState(false);
  const done = useRef(settled);
  done.current = settled;
  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/sp/${kind}/${token}?locale=${locale}`, { cache: "no-store" });
      const d = (await r.json()) as { ok: boolean } & Record<string, R>;
      const value = d.ok ? d[kind] : null;
      setRecord(value ?? (r.status === 404 ? "missing" : "failed"));
      return value;
    } catch {
      setRecord((old) => old ?? "failed");
      return null;
    }
  }, [kind, token, locale]);
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const back = new URLSearchParams(location.search).has("paid");
    setReturned(back);
    const run = async (n: number) => {
      const r = await load();
      if (stop) return;
      if (r && done.current(r)) {
        setReturned(false);
        return;
      }
      if (back && n < 40) timer = setTimeout(() => void run(n + 1), n < 10 ? 1500 : 5000);
      else setReturned(false);
    };
    void run(0);
    return () => { stop = true; clearTimeout(timer); };
  }, [load]);
  return { record, returned, load };
}

function Frame({ kicker, title, text, good, received, children }: { kicker: string; title: string; text?: string; good?: boolean; /** Arrived, not yet confirmed: a quiet mark, never the green tick. */ received?: boolean; children?: ReactNode }) {
  return (
    <div className="sp-personal">
      <header>
        {good && <span className="sp-tick"><Icon name="check" size={30} /></span>}
        {received && !good && <span className="sp-tick" data-soft><Icon name="calendar" size={28} /></span>}
        <p className="sp-kicker">{kicker}</p>
        <h1 className="sp-h1">{title}</h1>
        {text && <p className="sp-sub">{text}</p>}
      </header>
      {children}
    </div>
  );
}

function Missing({ locale, failed, retry }: { locale: SpLocale; failed: boolean; retry: () => void }) {
  const t = spText(locale);
  return (
    <div className="sp-panel sp-result">
      <h1 className="sp-h2">{t(failed ? "unavailable" : "linkGoneTitle")}</h1>
      <p>{t(failed ? "unavailableText" : "linkGoneText")}</p>
      {failed && <button type="button" className="sp-cta" onClick={retry}><span>{t("retry")}</span></button>}
      <a className="sp-second" href={whatsappHref()}>{t("whatsapp")}</a>
    </div>
  );
}

const Wait = ({ locale }: { locale: SpLocale }) => <div className="sp-panel sp-result" aria-busy="true"><p>{spText(locale)("sending")}</p></div>;

export function BookingPage(props: Props) {
  const { token, locale } = props;
  const t = useMemo(() => spText(locale), [locale]);
  const { record, returned, load } = useRecord<Booking>("booking", props, (b) => b.status === "CONFIRMED");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [start, setStart] = useState<string | null>(null);
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(null);
  const [round, setRound] = useState(0);
  const slots = useCallback(async (from: string, to: string, signal: AbortSignal) => (await (await fetch(`/api/sp/booking/${token}?from=${from}&to=${to}`, { signal, cache: "no-store" })).json()) as SlotAnswer, [token]);
  if (record === null) return <Wait locale={locale} />;
  if (record === "missing" || record === "failed") return <Missing locale={locale} failed={record === "failed"} retry={load} />;
  const b = record;
  const act = async (body: Record<string, unknown>, done: TextKey | null) => {
    setBusy(true);
    setMessage(null);
    const r = await post(`booking/${token}`, { ...body, locale });
    if (r.ok && r.url) return location.assign(r.url);
    setBusy(false);
    if (!r.ok) {
      setMessage({ bad: true, text: t(ERR[r.error ?? ""] ?? "eFailed") });
      if (r.error === "slot_taken") { setStart(null); setRound((n) => n + 1); }
      return;
    }
    setMode("view");
    setStart(null);
    if (done) setMessage({ bad: false, text: t(done) });
    void load();
  };
  const waiting = returned && b.status !== "CONFIRMED";
  const over = b.status === "CONFIRMED" && Date.parse(b.endsAt) < Date.now();
  const state = waiting ? "CHECK" : over ? "COMPLETED" : b.status === "CONFIRMED" ? "CONFIRMED" : b.payable ? "HELD" : b.status === "CANCELLED" || b.status === "EXPIRED" ? "CANCELLED" : "REQUEST";
  const place = b.meetingType === "PHONE" ? t("phoneCall") : b.locationType === "ONLINE" ? t("online") : b.locationType === "CUSTOMER_SITE" ? t("atCustomer") : t("atStudio", { address: visitAddress });
  return (
    <Frame kicker={t("yourBooking")} title={t(`s${state}`)} text={t(`s${state}text`)} good={state === "CONFIRMED"} received={state === "REQUEST"}>
      <dl className="sp-facts" aria-live="polite">
        <div><dt>{b.service}</dt><dd>{b.package}</dd></div>
        <div><dt>{t("when")}</dt><dd>{dayLong(b.startsAt, locale)}<br /><bdi dir="ltr">{timeOf(b.startsAt)} – {timeOf(b.endsAt)}</bdi> <small>({t("berlinTime")})</small></dd></div>
        <div><dt>{t("where")}</dt><dd>{place}</dd></div>
        {b.price && Number(b.price.gross) > 0 && <div><dt>{t("price")}</dt><dd><bdi dir="ltr">{price(b.price.net, b.price.currency, locale)}</bdi> {t("net")}<br /><small>{t("inclVat", { gross: price(b.price.gross, b.price.currency, locale), rate: rate(b.price.taxRatePercent) })}</small></dd></div>}
        <div><dt>{t("reference")}</dt><dd><bdi dir="ltr">{b.reference}</bdi></dd></div>
      </dl>
      {message && <p className={message.bad ? "sp-error" : "sp-notice"} role={message.bad ? "alert" : "status"}>{message.text}</p>}
      {state === "REQUEST" && b.offer && <p className="sp-notice">{b.offer.late ? t("offerLate") : t("confirmBy", { date: dayNumeric(b.offer.confirmBy) })}</p>}
      {state === "REQUEST" && (
        <section className="bk-after">
          <h2 className="sp-h3">{t("after")}</h2>
          <ol><li>{t("after1")}</li>{b.price && Number(b.price.gross) > 0 && <li>{t("after2")}</li>}<li>{t("after4")}</li></ol>
          <a className="sp-second" href={whatsappHref(b.reference)} target="_blank" rel="noopener noreferrer">{t("whatsapp")}</a>
        </section>
      )}
      {b.meetingUrl && !over && <a className="sp-cta" href={b.meetingUrl} target="_blank" rel="noopener noreferrer"><Icon name="video" size={22} /><span>{t("joinMeet")}</span></a>}
      {state === "HELD" && <><button type="button" className="sp-cta" disabled={busy} onClick={() => void act({ action: "pay" }, null)}><Icon name="lock" size={22} /><span>{t("toPay")}</span></button><p className="sp-fine">{t("stripe")}</p></>}
      {state === "CONFIRMED" && mode === "view" && (b.canChange ? <div className="sp-pair"><button type="button" className="sp-second" onClick={() => { setMode("move"); setMessage(null); }}>{t("move")}</button><button type="button" className="sp-second" onClick={() => { setMode("cancel"); setMessage(null); }}>{t("cancel")}</button><p className="sp-fine">{t("changeUntil", { n: b.changeHours ?? 0 })}</p></div> : <p className="sp-fine">{t(b.changeHours === null ? "changeAsk" : "tooLate")} <a className="sp-link" href={whatsappHref(b.reference)}>{t("whatsapp")}</a></p>)}
      {mode === "move" && <div className="sp-panel"><SlotPicker load={slots} loadKey={`${token}|${round}`} value={start} onChange={setStart} locale={locale} t={t} title={t("move")} /><div className="sp-pair"><button type="button" className="sp-cta" disabled={!start || busy} onClick={() => void act({ action: "reschedule", start }, "moved")}><span>{t("moveTo")}</span></button><button type="button" className="sp-second" onClick={() => setMode("view")}>{t("back")}</button></div></div>}
      {mode === "cancel" && <div className="sp-panel" role="group" aria-label={t("cancel")}><p><b>{t("cancelSure")}</b></p><div className="sp-pair"><button type="button" className="sp-second sp-danger" disabled={busy} onClick={() => void act({ action: "cancel" }, null)}>{t("cancelYes")}</button><button type="button" className="sp-second" onClick={() => setMode("view")}>{t("keep")}</button></div></div>}
    </Frame>
  );
}

export function OrderPage(props: Props) {
  const { token, locale } = props;
  const t = useMemo(() => spText(locale), [locale]);
  const { record, returned, load } = useRecord<Order>("order", props, (o) => o.status === "PAID");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ bad: boolean; text: string } | null>(null);
  if (record === null) return <Wait locale={locale} />;
  if (record === "missing" || record === "failed") return <Missing locale={locale} failed={record === "failed"} retry={load} />;
  const o = record;
  const act = async (body: Record<string, unknown>, done: TextKey | null) => {
    setBusy(true);
    setMessage(null);
    const r = await post(`order-change/${token}`, { ...body, locale });
    if (r.ok && r.url) { location.assign(r.url); return r; }
    setBusy(false);
    setMessage(r.ok ? (done ? { bad: false, text: t(done) } : null) : { bad: true, text: t(ERR[r.error ?? ""] ?? "eFailed") });
    await load();
    return r;
  };
  const paid = o.status === "PAID";
  const expired = o.status === "QUOTE_SENT" && o.quote && Date.parse(o.quote.validUntil) < Date.now();
  const [title, text]: [TextKey, TextKey | null] =
    returned && !paid ? ["sCHECK", "sCHECKtext"]
    : paid ? ["oPAID", o.intake.length && !o.intakeCompleted ? "oPAIDtext" : "oREADYtext"]
    : o.status === "QUOTE_REQUESTED" ? ["oQUOTE", "oQUOTEtext"]
    : o.status === "QUOTE_SENT" ? ["oOFFER", "oOFFERtext"]
    : o.status === "QUOTE_ACCEPTED" ? ["oACCEPTED", o.payable ? "oPENDINGtext" : "oREADYtext"]
    : o.status === "QUOTE_DECLINED" ? ["oDECLINED", "oDECLINEDtext"]
    : o.payable ? ["oPENDING", "oPENDINGtext"]
    : ["oCLOSED", null];
  const p = (v: string) => <bdi dir="ltr">{price(v, o.currency, locale)}</bdi>;
  const offer = o.quote ?? o.pricing;
  return (
    <Frame kicker={t("yourOrderPage")} title={t(title)} text={text ? t(text) : undefined} good={paid}>
      <dl className="sp-facts" aria-live="polite">
        <div><dt>{o.service}</dt><dd>{o.package}</dd></div>
        {offer && <div><dt>{t(o.monthly ? "perMonth" : "total")}</dt><dd>{p(offer.gross)} <small>({t("netLine")} {p(offer.net)}, {t("vatLine", { rate: rate(offer.taxRatePercent) })})</small></dd></div>}
        <div><dt>{t("reference")}</dt><dd><bdi dir="ltr">{o.reference}</bdi></dd></div>
      </dl>
      {message && <p className={message.bad ? "sp-error" : "sp-notice"} role={message.bad ? "alert" : "status"}>{message.text}</p>}
      {o.status === "QUOTE_SENT" && o.quote && (
        <div className="sp-panel">
          {o.quote.note && <p className="sp-prewrap">{o.quote.note}</p>}
          <p className="sp-fine sp-start">{t("validUntil", { date: dateLong(o.quote.validUntil, locale) })}. {t("today")}: {p(o.quote.dueNow)}</p>
          {!expired && <div className="sp-pair"><button type="button" className="sp-cta" disabled={busy} onClick={() => void act({ action: "quote", accept: true, expectedGross: o.quote!.gross }, null)}><span>{t("accept")}</span></button><button type="button" className="sp-second" disabled={busy} onClick={() => void act({ action: "quote", accept: false, expectedGross: o.quote!.gross }, null)}>{t("decline")}</button></div>}
        </div>
      )}
      {o.payable && !returned && o.status !== "QUOTE_SENT" && <><button type="button" className="sp-cta" disabled={busy} onClick={() => void act({ action: "pay" }, null)}><Icon name="lock" size={22} /><span>{t("payNow", { price: price(o.amountDue, o.currency, locale) })}</span></button><p className="sp-fine">{t("stripe")}</p></>}
      {o.status === "QUOTE_REQUESTED" && <a className="sp-cta" href={`${spPath(locale, "beratung")}?from=${o.slug}`}><Icon name="calendar" size={22} /><span>{t("bookCall")}</span></a>}
      {o.subscription && paid && <Subscription s={o.subscription} t={t} locale={locale} />}
      {o.shoot && <Shoot token={token} locale={locale} left={o.subscription?.credits.find((c) => c.unit === "shoots")?.left ?? 0} done={() => void load()} />}
      {paid && (o.intake.length > 0 || o.allowFiles) && <Intake key={String(o.intakeCompleted)} o={o} token={token} locale={locale} save={(answers, complete) => act({ action: "intake", answers, complete }, complete ? null : "intakeSaved")} busy={busy} reload={load} />}
    </Frame>
  );
}

function Subscription({ s, t, locale }: { s: NonNullable<Order["subscription"]>; t: ReturnType<typeof spText>; locale: SpLocale }) {
  return (
    <section className="sp-panel">
      {s.credits.length > 0 && <><h2 className="sp-h3">{t("credits")}</h2><ul className="sp-credits">{s.credits.map((c) => <li key={c.unit}><b>{t(c.unit as TextKey)}</b><progress max={c.total} value={c.left} aria-label={t(c.unit as TextKey)} /><span>{t("creditLine", { left: c.left, total: c.total })}</span></li>)}</ul></>}
      {s.currentPeriodEnd && <p>{t(s.cancelAtPeriodEnd ? "ends" : "renews", { date: dateLong(s.currentPeriodEnd, locale) })}</p>}
      <p className="sp-fine sp-start">{t("subCancel")} <a className="sp-link" href={`mailto:${site.email}`}>{site.email}</a></p>
    </section>
  );
}

function Shoot({ token, locale, left, done }: { token: string; locale: SpLocale; left: number; done: () => void }) {
  const t = useMemo(() => spText(locale), [locale]);
  const [start, setStart] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const slots = useCallback(async (from: string, to: string, signal: AbortSignal) => (await (await fetch(`/api/sp/order/${token}?from=${from}&to=${to}`, { signal, cache: "no-store" })).json()) as SlotAnswer, [token]);
  if (booked) return <p className="sp-notice" role="status">{t("shootDone")} {dayLong(booked, locale)} <bdi dir="ltr">{timeOf(booked)}</bdi></p>;
  if (left < 1) return null;
  const book = async () => {
    setBusy(true);
    setError(null);
    const r = await post(`order-change/${token}`, { action: "shoot", start, locale });
    setBusy(false);
    if (r.ok) { setBooked(r.startsAt ?? start); done(); return; }
    setError(t(ERR[r.error ?? ""] ?? "eFailed"));
    if (r.error === "slot_taken") { setStart(null); setRound((n) => n + 1); }
  };
  return (
    <section className="sp-panel">
      <SlotPicker load={slots} loadKey={`shoot|${round}`} value={start} onChange={setStart} locale={locale} t={t} title={t("shootTitle")} />
      {error && <p className="sp-error" role="alert">{error}</p>}
      <button type="button" className="sp-cta" disabled={!start || busy} onClick={() => void book()}><span>{t("shootBook")}</span></button>
    </section>
  );
}

function Intake({ o, token, locale, save, busy, reload }: { o: Order; token: string; locale: SpLocale; save: (a: Record<string, string>, complete: boolean) => Promise<Answer>; busy: boolean; reload: () => Promise<unknown> }) {
  const t = useMemo(() => spText(locale), [locale]);
  const [v, setV] = useState<Record<string, string>>(o.answers);
  const [missing, setMissing] = useState<string[]>([]);
  const [upload, setUpload] = useState<string | null>(null);
  const [fileError, setFileError] = useState(false);
  const locked = o.intakeCompleted;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const open = o.intake.filter((f) => f.required && !v[f.id]?.trim()).map((f) => f.id);
    setMissing(open);
    if (!open.length) await save(v, true);
  };
  const add = async (files: FileList | null) => {
    setFileError(false);
    for (const file of files ?? []) {
      setUpload(file.name);
      const r = await fetch(`/api/sp/files/${token}`, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "x-file-name": encodeURIComponent(file.name) }, body: file }).then((x) => x.json() as Promise<Answer>, () => ({ ok: false }) as Answer);
      if (!r.ok) { setFileError(true); break; }
    }
    setUpload(null);
    await reload();
  };
  return (
    <form className="sp-panel" onSubmit={submit} noValidate>
      <h2 className="sp-h2">{t("intakeTitle")}</h2>
      {o.intake.map((f) => (
        <Field key={f.id} label={f.label} optional={f.required ? undefined : t("optional")} error={missing.includes(f.id) ? t("intakeMissing") : undefined}>
          {f.long ? <textarea rows={4} maxLength={4000} readOnly={locked} value={v[f.id] ?? ""} onChange={(e) => setV({ ...v, [f.id]: e.target.value })} /> : <input maxLength={4000} readOnly={locked} value={v[f.id] ?? ""} onChange={(e) => setV({ ...v, [f.id]: e.target.value })} />}
        </Field>
      ))}
      {o.allowFiles && (
        <div className="sp-files">
          <h3 className="sp-h3">{t("files")}</h3>
          <p className="sp-fine sp-start">{t("filesHint")}</p>
          <ul>{o.files.map((f, i) => <li key={i}><Icon name="file" size={20} /><bdi>{f.name}</bdi><small><bdi dir="ltr">{(f.sizeBytes / 1048576).toFixed(1)} MB</bdi></small></li>)}</ul>
          {fileError && <p className="sp-error" role="alert">{t("fileBad")}</p>}
          <label className="sp-second sp-file"><input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/quicktime,application/zip,text/plain" disabled={Boolean(upload)} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />{upload ? `${t("uploading")}: ${upload}` : t("addFile")}</label>
        </div>
      )}
      {!locked && o.intake.length > 0 && <div className="sp-pair"><button className="sp-cta" disabled={busy}><span>{t("intakeDone")}</span></button><button type="button" className="sp-second" disabled={busy} onClick={() => void save(v, false)}>{t("intakeSave")}</button></div>}
    </form>
  );
}
