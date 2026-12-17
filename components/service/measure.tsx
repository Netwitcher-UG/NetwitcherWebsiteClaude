"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Tracking } from "@/lib/service-pages";
import { CONSENT_EVENT, CONSENT_OPEN, adStep, configured, type AdStep, isPrivate, mustAsk, pageRestored, pageView, readChoice, saveChoice } from "./consent";

const SITE_STEPS: Record<string, AdStep> = { video_played: "portfolio_video_play", video_completed: "portfolio_video_complete", portfolio_viewed: "portfolio_video_play", package_selected: "package_selected", booking_started: "booking_started", availability_viewed: "calendar_viewed", date_selected: "date_selected", time_selected: "time_selected", whatsapp_clicked: "whatsapp_clicked", consultation_submitted: "consultation_requested" };

type Texts = Record<"title" | "text" | "yes" | "no" | "now" | "on" | "off" | "privacy", string>;

/** Counts pages and steps after a yes, and asks for it where it is missing. One per root layout. */
export function Measure({ tracking, text, privacyHref }: { tracking: Tracking; text: Texts; privacyHref: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<boolean | null>(null);
  const [due, setDue] = useState(false);

  useEffect(() => {
    const closed = isPrivate(path, location.search);
    const c = readChoice();
    setState(c?.ads ?? null);
    setOpen(!closed && mustAsk(c, tracking));
    pageView(tracking, path);
    const changed = () => { setState(readChoice()?.ads ?? null); pageView(tracking, location.pathname); };
    const again = () => { setDue(true); setOpen(true); };
    const restored = (e: PageTransitionEvent) => { if (e.persisted) { pageRestored(); pageView(tracking, location.pathname); } };
    addEventListener(CONSENT_EVENT, changed);
    addEventListener(CONSENT_OPEN, again);
    addEventListener("pageshow", restored);
    return () => { removeEventListener(CONSENT_EVENT, changed); removeEventListener(CONSENT_OPEN, again); removeEventListener("pageshow", restored); };
  }, [path, tracking]);

  // The older booking and the website's forms announce their steps as browser events.
  useEffect(() => {
    const step = (e: Event) => {
      const d = (e as CustomEvent<Record<string, string>>).detail ?? {};
      if (isPrivate(location.pathname, location.search)) return;
      const name = SITE_STEPS[d.event ?? ""];
      if (name) adStep(name, { package: d.package, location: d.location });
    };
    // Plain WhatsApp links count as well; the number and the text stay out.
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test((a as HTMLAnchorElement).href) && !a.hasAttribute("data-wa-tracked")) adStep("whatsapp_clicked");
    };
    addEventListener("netwitcher:track", step);
    document.addEventListener("click", click);
    return () => { removeEventListener("netwitcher:track", step); document.removeEventListener("click", click); };
  }, []);

  // On a phone the question would cover price and main button of the first screen: there it waits
  // for the first scroll or ten seconds. Nothing is measured before the answer, whenever it is asked.
  useEffect(() => {
    if (matchMedia("(min-width: 640px)").matches) { setDue(true); return; }
    const show = () => setDue(true);
    const moved = () => { if (scrollY > 160) show(); };
    const wait = window.setTimeout(show, 10000);
    addEventListener("scroll", moved, { passive: true });
    return () => { window.clearTimeout(wait); removeEventListener("scroll", moved); };
  }, []);

  // While the question is open it owns the lower edge: fixed buttons step aside.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-consent-open", open && due);
    return () => document.documentElement.removeAttribute("data-consent-open");
  }, [open, due]);

  if (!open || !due || !configured(tracking).length) return null;
  const answer = (yes: boolean) => { setOpen(false); saveChoice(yes, tracking); };
  return (
    <section className="nw-ask" aria-label={text.title}>
      <h2>{text.title}</h2>
      <p>{text.text} <a href={privacyHref}>{text.privacy}</a></p>
      {state !== null && <p><b>{text.now.replace("{state}", state ? text.on : text.off)}</b></p>}
      <div className="nw-ask-do"><button type="button" onClick={() => answer(false)}>{text.no}</button><button type="button" onClick={() => answer(true)}>{text.yes}</button></div>
    </section>
  );
}

export function ConsentLink({ children, className }: { children: React.ReactNode; className?: string }) {
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(isPrivate(path, location.search)), [path]);
  return hidden ? null : <button type="button" className={className} onClick={() => dispatchEvent(new Event(CONSENT_OPEN))}>{children}</button>;
}
