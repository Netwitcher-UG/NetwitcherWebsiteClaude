"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Tracking } from "@/lib/service-pages";
import { CONSENT_EVENT, CONSENT_OPEN, adStep, configured, isPrivate, mustAsk, pageRestored, pageView, readChoice, saveChoice } from "./consent";

type Texts = Record<"title" | "text" | "yes" | "no" | "now" | "on" | "off" | "privacy", string>;

/** Counts pages and steps after a yes, and asks for it where it is missing. One per root layout. */
export function Measure({ tracking, text, privacyHref }: { tracking: Tracking; text: Texts; privacyHref: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<boolean | null>(null);

  useEffect(() => {
    const closed = isPrivate(path, location.search);
    const c = readChoice();
    setState(c?.ads ?? null);
    setOpen(!closed && mustAsk(c, tracking));
    pageView(tracking, path);
    const changed = () => { setState(readChoice()?.ads ?? null); pageView(tracking, location.pathname); };
    const again = () => setOpen(true);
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
      if (d.event === "package_selected" || d.event === "booking_started" || d.event === "time_selected" || d.event === "whatsapp_clicked") adStep(d.event, { package: d.package, location: d.location });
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

  // While the question is open it owns the lower edge: fixed buttons step aside.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-consent-open", open);
    return () => document.documentElement.removeAttribute("data-consent-open");
  }, [open]);

  if (!open || !configured(tracking).length) return null;
  const answer = (yes: boolean) => { setOpen(false); saveChoice(yes, tracking); };
  return (
    <section className="sp-consent" aria-label={text.title}>
      <h2>{text.title}</h2>
      <p>{text.text} <a href={privacyHref}>{text.privacy}</a></p>
      {state !== null && <p><b>{text.now.replace("{state}", state ? text.on : text.off)}</b></p>}
      <div><button type="button" onClick={() => answer(false)}>{text.no}</button><button type="button" onClick={() => answer(true)}>{text.yes}</button></div>
    </section>
  );
}

export function ConsentLink({ children, className }: { children: React.ReactNode; className?: string }) {
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(isPrivate(path, location.search)), [path]);
  return hidden ? null : <button type="button" className={className} onClick={() => dispatchEvent(new Event(CONSENT_OPEN))}>{children}</button>;
}
