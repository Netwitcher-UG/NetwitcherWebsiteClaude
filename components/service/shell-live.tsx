"use client";

import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import type { SpLocale } from "@/lib/service-pages";
import { spText } from "@/lib/service-text";
import { whatsappHref } from "@/lib/site";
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
