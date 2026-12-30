"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { BERLIN, dayKey, dayLong, dayShort, duration, monthName, timeOf, weekdayShort, zoneName, type T } from "@/lib/service-text";
import type { SpLocale } from "@/lib/service-pages";
import { Icon } from "./icons";

export type Slot = { start: string; end: string };
export type SlotAnswer = { ok: boolean; error?: string; mode?: "INSTANT" | "REQUEST"; slots?: Slot[]; alternatives?: Slot[] };

const PARTS = [["morning", 0, 12], ["afternoon", 12, 17], ["evening", 17, 24]] as const;
const WEEK = [0, 1, 2, 3, 4, 5, 6];
const monthStart = (key: string) => `${key.slice(0, 7)}-01`;
const shift = (month: string, n: number) => { const d = new Date(`${month}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const plusDays = (key: string, n: number) => { const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ZONES = ["Europe/London", "Europe/Istanbul", "Asia/Damascus", "Asia/Riyadh", "Asia/Dubai", "Africa/Cairo", "America/New_York"];
const monthEnd = (month: string) => { const d = new Date(`${shift(month, 1)}T12:00:00Z`); d.setUTCDate(0); return d.toISOString().slice(0, 10); };

/**
 * Free times, one month at a time. Days and times are native radio buttons, so
 * arrow keys, screen readers and touch work as everywhere else. A slow answer for
 * an earlier choice is thrown away, and no time is ever picked for the visitor.
 */
export function SlotPicker({ load, loadKey, value, onChange, locale, t, title, onMode, onEmpty, onLoaded, onDay, heading, notice, minutes, intro }: {
  load: (from: string, to: string, signal: AbortSignal) => Promise<SlotAnswer>; loadKey: string; value: string | null; onChange: (start: string | null, dropped?: boolean) => void; locale: SpLocale; t: T; title: string;
  onMode?: (mode: "INSTANT" | "REQUEST") => void; onEmpty?: () => void; onLoaded?: () => void; /** Somebody picked a day themselves. */ onDay?: () => void; heading?: RefObject<HTMLHeadingElement | null>; notice?: string | null; /** Length of the chosen offer, shown with the times. */ minutes?: number | null; /** A sentence under the title. */ intro?: string;
}) {
  // Appointments happen in Berlin, so that is where the clock starts. The change is only for reading.
  const [zone, setZone] = useState(BERLIN);
  const [own, setOwn] = useState(BERLIN);
  useEffect(() => { try { setOwn(Intl.DateTimeFormat().resolvedOptions().timeZone || BERLIN); } catch { /* stays in Berlin */ } }, []);
  const today = dayKey(new Date().toISOString());
  const [month, setMonth] = useState(monthStart(value ? dayKey(value) : today));
  const [answer, setAnswer] = useState<{ month: string; slots: Slot[]; alternatives: Slot[] } | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [day, setDay] = useState<string | null>(value ? dayKey(value) : null);
  const [jumped, setJumped] = useState(false);
  const [round, setRound] = useState(0);
  const id = useId();
  const live = useRef({ load, onChange, onMode, onEmpty, onLoaded, onDay, value });
  live.current = { load, onChange, onMode, onEmpty, onLoaded, onDay, value };
  const first = useRef(true);

  useEffect(() => {
    const abort = new AbortController();
    setState("loading");
    // Elsewhere a Berlin evening can already be the next day: one day more on both sides.
    const wide = zone === BERLIN ? 0 : 1;
    const start = plusDays(month, -wide);
    const from = start < today ? today : start;
    live.current.load(from, plusDays(monthEnd(month), wide), abort.signal).then((r) => {
      if (abort.signal.aborted) return;
      if (!r.ok) return setState("failed");
      const slots = (r.slots ?? []).filter((s) => zone === BERLIN || dayKey(s.start, zone).slice(0, 7) === month.slice(0, 7));
      const alternatives = r.alternatives ?? [];
      live.current.onMode?.(r.mode ?? "INSTANT");
      // The opening view never starts on a full month: go to the first one with a free day and say so.
      if (first.current && !slots.length && alternatives.length) {
        first.current = false;
        setJumped(true);
        return setMonth(monthStart(dayKey(alternatives[0].start, zone)));
      }
      first.current = false;
      if (!slots.length) live.current.onEmpty?.();
      setAnswer({ month, slots, alternatives });
      setState("ready");
      live.current.onLoaded?.();
      const chosen = live.current.value;
      if (chosen && dayKey(chosen, zone).slice(0, 7) === month.slice(0, 7) && !slots.some((s) => s.start === chosen)) live.current.onChange(null, true);
      // The first free day opens so times are visible at once; picking the time stays with the visitor.
      setDay((d) => {
        const keep = chosen ? dayKey(chosen, zone) : d;
        return keep && slots.some((s) => dayKey(s.start, zone) === keep) ? keep : slots[0] ? dayKey(slots[0].start, zone) : null;
      });
    }, () => { if (!abort.signal.aborted) setState("failed"); });
    return () => abort.abort();
  }, [month, loadKey, round, today, zone]);

  const days = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of answer?.slots ?? []) m.set(dayKey(s.start, zone), [...(m.get(dayKey(s.start, zone)) ?? []), s]);
    return m;
  }, [answer, zone]);
  // The first time of each of the next three free days, one tap away.
  const soon = useMemo(() => [...days.values()].slice(0, 3).map((l) => l[0]), [days]);
  const times = day ? (days.get(day) ?? []) : [];
  // The whole month as on a wall calendar, Monday first. Days without a free time stay visible but cannot be chosen.
  const grid = useMemo(() => {
    const lead = (new Date(`${month}T12:00:00Z`).getUTCDay() + 6) % 7;
    const count = Number(monthEnd(month).slice(8));
    return [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, "0")}`)];
  }, [month]);
  const go = (n: number) => { setJumped(false); setMonth((m) => shift(m, n)); };
  const pick = useCallback((s: Slot) => { live.current.onDay?.(); const k = dayKey(s.start, zone); setMonth(monthStart(k)); setDay(k); live.current.onChange(s.start); }, [zone]);
  const busy = state === "loading";

  return (
    <section className="sp-slots" aria-busy={busy}>
      {heading ? <h1 className="sp-h2" tabIndex={-1} ref={heading}>{title}</h1> : <h2 className="sp-h2">{title}</h2>}
      {intro && <p>{intro}</p>}
      <div className="sp-when">
        {minutes ? <p>{t("shootLength", { d: duration(minutes, locale) })}</p> : null}
        <label>
          {t("zone")}
          <select value={zone} onChange={(e) => setZone(e.target.value)} data-testid="time-zone">
            {[...new Set([BERLIN, own, ...ZONES])].map((z) => <option key={z} value={z}>{z === BERLIN ? t("berlinTime") : z === own ? t("zoneMine", { z: zoneName(z) }) : zoneName(z)}</option>)}
          </select>
        </label>
      </div>
      {state === "ready" && !jumped && soon.length > 0 && !value && month <= monthStart(today) && (
        <div className="sp-soon" data-testid="next-free"><p className="sp-small">{t("nextFree")}</p><div className="sp-near">{soon.map((s) => <button type="button" key={s.start} className="sp-nearest" onClick={() => pick(s)}>{dayShort(s.start, locale, zone)}{" "}<bdi dir="ltr">{timeOf(s.start, zone)}</bdi></button>)}</div></div>
      )}
      {(notice || jumped) && <p className="sp-notice" role="status">{notice ?? t("jumped")}</p>}
      {state === "failed" ? (
        <p className="sp-notice" role="alert">{t("timesFailed")} <button type="button" className="sp-link" onClick={() => setRound((n) => n + 1)}>{t("retry")}</button></p>
      ) : (
        <div className="sp-cal">
          <div className="sp-cal-month">
            <div className="sp-month">
              <button type="button" className="sp-round" onClick={() => go(-1)} disabled={month <= monthStart(today)} aria-label={t("prevMonth")}><Icon name="chevron" size={22} className="sp-back" /></button>
              <span aria-live="polite">{monthName(`${month}T12:00:00Z`, locale)}</span>
              <button type="button" className="sp-round" onClick={() => go(1)} aria-label={t("nextMonth")}><Icon name="chevron" size={22} className="sp-fwd" /></button>
            </div>
            <fieldset className="sp-plain" disabled={busy}>
              <legend className="sr">{title}</legend>
              <div className="sp-grid">
                {WEEK.map((i) => <span key={`h${i}`} className="sp-dow" aria-hidden="true">{weekdayShort(`2024-01-0${i + 1}T12:00:00Z`, locale)}</span>)}
                {grid.map((k, i) => {
                  const list = k && answer?.month === month ? days.get(k) : undefined;
                  if (!k) return <span key={i} />;
                  if (!list) return <span key={i} className="sp-date" data-today={k === today || undefined} aria-hidden="true"><b>{Number(k.slice(8))}</b></span>;
                  return (
                    <label key={i} className="sp-date" data-today={k === today || undefined}>
                      <input type="radio" name={`${id}-day`} checked={day === k} onChange={() => { onDay?.(); setDay(k); if (value && dayKey(value, zone) !== k) onChange(null); }} aria-label={`${dayLong(list[0].start, locale, zone)}, ${t("freeTimes", { n: list.length })}`} />
                      <b aria-hidden="true">{Number(k.slice(8))}</b>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
          <div className="sp-cal-day">
            {busy && !times.length ? (
              <div className="sp-times" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((n) => <span key={n} className="sp-wait" />)}</div>
            ) : days.size === 0 ? (
              <div role="status">
                <p className="sp-notice">{t("noTimes")}</p>
                {(answer?.alternatives.length ?? 0) > 0 && <><p className="sp-small">{t("nearest")}</p><div className="sp-near">{answer!.alternatives.map((s) => <button type="button" key={s.start} className="sp-nearest" onClick={() => pick(s)}>{dayLong(s.start, locale, zone)}<bdi dir="ltr">{timeOf(s.start, zone)}</bdi></button>)}</div></>}
              </div>
            ) : day && times.length ? (
              <fieldset className="sp-plain" disabled={busy}>
                <legend className="sp-dayname">{dayLong(times[0].start, locale, zone)} <small>{zone === BERLIN ? t("berlinTime") : t("zoneIn", { z: zoneName(zone) })}</small></legend>
                {PARTS.map(([key, from, to]) => {
                  const part = times.filter((s) => { const h = Number(timeOf(s.start, zone).slice(0, 2)); return h >= from && h < to; });
                  return part.length ? (
                    <div key={key} className="sp-part" role="group" aria-label={t(key)}>
                      <p className="sp-small" aria-hidden="true">{t(key)}</p>
                      <div className="sp-times">
                        {part.map((s) => (
                          <label key={s.start} className="sp-time">
                            <input type="radio" name={`${id}-time`} checked={value === s.start} onChange={() => onChange(s.start)} />
                            <bdi dir="ltr">{timeOf(s.start, zone)}</bdi>
                            {zone !== BERLIN && <small className="sp-berlin">{t("zoneBerlin", { t: timeOf(s.start) })}</small>}
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })}
              </fieldset>
            ) : null}
          </div>
        </div>
      )}
      <p className="sr" role="status">{busy ? t("loadingTimes") : ""}</p>
    </section>
  );
}
