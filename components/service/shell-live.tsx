"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SpLocale, Tracking } from "@/lib/service-pages";
import { spText } from "@/lib/service-text";
import { whatsappHref } from "@/lib/site";
import { CONSENT_EVENT, CONSENT_OPEN, readChoice, saveChoice, startAds } from "./consent";
import { Icon } from "./icons";

export function Menu({ labels, children }: { labels: { menu: string; close: string }; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="sp-burger" aria-label={labels.menu} onClick={() => dialog.current?.showModal()}><Icon name="menu" size={30} /></button>
      <dialog ref={dialog} className="sp-menu" aria-label={labels.menu} onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) dialog.current?.close(); }}>
        <div>
          <button type="button" className="sp-round" aria-label={labels.close} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          {children}
        </div>
      </dialog>
    </>
  );
}

const NAMES: Record<SpLocale, string> = { ar: "عربي", de: "Deutsch", en: "English" };

/** Same page, same campaign link, other language. */
export function LanguageLinks({ locale, locales, label, className }: { locale: SpLocale; locales: Record<string, SpLocale[]>; label: string; className: string }) {
  const path = usePathname();
  const rest = path.replace(/^\/(ar|en)(?=\/)/, "");
  const slug = rest.split("/")[1] ?? "";
  const offered = locales[slug] ?? (["ar", "de", "en"] as SpLocale[]);
  return (
    <nav className={className} aria-label={label}>
      {offered.map((l) => (
        <a key={l} href={`${l === "de" ? "" : `/${l}`}${rest}`} hrefLang={l} lang={l} aria-current={l === locale ? "true" : undefined} onClick={(e) => { if (location.search && !e.metaKey && !e.ctrlKey) { e.preventDefault(); location.assign(e.currentTarget.getAttribute("href") + location.search); } }}>{NAMES[l]}</a>
      ))}
    </nav>
  );
}

export const ConsentLink = ({ children }: { children: ReactNode }) => <button type="button" onClick={() => dispatchEvent(new Event(CONSENT_OPEN))}>{children}</button>;

/** Both answers look the same size and are one tap away; the page works behind it. */
export function ConsentBanner({ tracking, text, privacyHref }: { tracking: Tracking; text: Record<"title" | "text" | "yes" | "no" | "now" | "on" | "off" | "privacy", string>; privacyHref: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<boolean | null>(null);
  const preview = typeof location !== "undefined" && new URLSearchParams(location.search).has("preview");
  useEffect(() => {
    const c = readChoice();
    setState(c?.ads ?? null);
    if (!c && !preview) setOpen(true);
    const again = () => setOpen(true);
    const changed = () => { setState(readChoice()?.ads ?? null); startAds(tracking); };
    addEventListener(CONSENT_OPEN, again);
    addEventListener(CONSENT_EVENT, changed);
    return () => { removeEventListener(CONSENT_OPEN, again); removeEventListener(CONSENT_EVENT, changed); };
  }, [tracking, preview]);
  if (!open) return null;
  const answer = (yes: boolean) => { setOpen(false); saveChoice(yes); };
  return (
    <section className="sp-consent" aria-label={text.title}>
      <h2>{text.title}</h2>
      <p>{text.text} <a href={privacyHref}>{text.privacy}</a></p>
      {state !== null && <p><b>{text.now.replace("{state}", state ? text.on : text.off)}</b></p>}
      <div><button type="button" onClick={() => answer(false)}>{text.no}</button><button type="button" onClick={() => answer(true)}>{text.yes}</button></div>
    </section>
  );
}

/** The Hub did not answer. Somebody who came from an ad still gets a person. */
export function Unavailable({ locale, retry }: { locale: SpLocale; retry: () => void }) {
  const t = spText(locale);
  return (
    <div className="sp-panel sp-result">
      <h1 className="sp-h2">{t("unavailable")}</h1>
      <p>{t("unavailableText")}</p>
      <button type="button" className="sp-cta" onClick={retry}><span>{t("retry")}</span></button>
      <a className="sp-second" href={whatsappHref()}>{t("whatsapp")}</a>
    </div>
  );
}
