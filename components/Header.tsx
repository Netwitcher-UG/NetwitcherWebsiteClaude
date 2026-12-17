"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandStar, BrandWordmark } from "./brand/Logo";
import { SocialIcon } from "./icons";
import { Languages } from "./site/Languages";
import { chromeText } from "@/lib/i18n/chrome";
import { withLocale } from "@/lib/i18n/locale";
import { navServicesAr, navServicesDe } from "@/lib/i18n/nav-services";
import type { SpLocale } from "@/lib/service-pages";
import { socialLinks } from "@/lib/site";

export type NavLink = { href: string; label: string };
const Chevron = () => <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Back = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="nw-flip"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/**
 * The official header of every Netwitcher page, in German, Arabic and English.
 * `flow`: it takes its own space instead of lying over the page's first section.
 * While somebody books (html[data-sp-mode]) the same header becomes quiet: logo,
 * way back to the offer, language. Styles: app/chrome.css.
 */
export function Header({ locale = "de", flow = false, services, pages }: { locale?: SpLocale; flow?: boolean; services?: NavLink[]; pages?: Record<string, SpLocale[]> }) {
  const t = chromeText(locale);
  // English visitors get the official pages in German until those exist in English.
  const site = locale === "ar" ? "ar" : "de";
  const L = (href: string) => withLocale(href, site);
  // Service pages have their own root layout, so a way out of them is a full load: fetching the homepage ahead would only cost data.
  const prefetch = flow ? false : undefined;
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const sentinel = useRef<HTMLSpanElement>(null);

  const items = [
    { href: L("/studio"), label: t.nav.studio },
    { href: L("/portfolio"), label: t.nav.portfolio },
    { href: L("/ueber-uns"), label: t.nav.about },
    { href: L("/blog"), label: t.nav.blog },
  ];
  const menu: NavLink[] = services ?? [{ href: L("/studio"), label: t.nav.studioDropdownLabel }, ...(site === "ar" ? navServicesAr : navServicesDe).map((s) => ({ href: L(s.href), label: s.navTitle }))];
  const at = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    if (sentinel.current) io.observe(sentinel.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => { setOpen(false); setList(false); }, [pathname]);
  useEffect(() => {
    if (!open && !list) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (open) burger.current?.focus();
      setOpen(false);
      setList(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, list]);

  return (
    <>
      <span ref={sentinel} className="nw-sentinel" aria-hidden="true" />
      <header className="nw-header" data-site-header data-flow={flow || undefined} data-scrolled={scrolled || undefined} data-open={open || undefined}>
        <div className="nw-bar">
          <Link prefetch={prefetch} href={L("/")} className="nw-logo" aria-label={t.nav.homeAriaLabel}><BrandStar size={38} /><BrandWordmark height={14} /></Link>

          <nav className="nw-nav" aria-label={t.nav.mainNavAriaLabel}>
            <div className="nw-drop" data-open={list || undefined} onMouseEnter={() => setList(true)} onMouseLeave={() => setList(false)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setList(false); }}>
              <Link prefetch={prefetch} href={L("/leistungen")} aria-current={at(L("/leistungen")) ? "page" : undefined}>{t.nav.services}</Link>
              <button type="button" className="nw-drop-btn" aria-expanded={list} aria-controls="nw-services" aria-label={t.footer.allServicesLink} onClick={() => setList((x) => !x)}><Chevron /></button>
              <div className="nw-drop-panel" id="nw-services"><ul>{menu.map((s) => <li key={s.href}><Link prefetch={false} href={s.href} aria-current={at(s.href) ? "page" : undefined}>{s.label}</Link></li>)}</ul></div>
            </div>
            {items.map((i) => <Link prefetch={prefetch} key={i.href} href={i.href} aria-current={at(i.href) ? "page" : undefined}>{i.label}</Link>)}
          </nav>

          <BackToOffer label={t.backToOffer} />

          <div className="nw-side">
            <div className="nw-social">{socialLinks.map((s) => <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.ariaLabel}><SocialIcon icon={s.id} /></a>)}</div>
            <div className="nw-lang-bar"><Languages locale={locale} label={t.languages} pages={pages} /></div>
            <Link prefetch={prefetch} href={L("/kontakt")} className="nw-btn nw-btn-s nw-side-cta">{t.nav.contactCta}</Link>
            <button ref={burger} type="button" className="nw-burger" aria-expanded={open} aria-controls="nw-mobile" aria-label={open ? t.nav.menuClose : t.nav.menuOpen} onClick={() => setOpen((x) => !x)}><i /><i /></button>
          </div>
        </div>

        <div className="nw-mobile" id="nw-mobile" inert={!open}>
          <nav aria-label={t.nav.mobileNavAriaLabel}>
            <ul className="nw-mobile-main">
              <li><Link prefetch={prefetch} href={L("/leistungen")}>{t.nav.services}</Link></li>
              {items.map((i) => <li key={i.href}><Link prefetch={prefetch} href={i.href} aria-current={at(i.href) ? "page" : undefined}>{i.label}</Link></li>)}
            </ul>
            <Link prefetch={prefetch} href={L("/kontakt")} className="nw-btn nw-mobile-cta">{t.nav.contactCta}</Link>
            <div className="nw-mobile-foot">
              <Languages locale={locale} label={t.languages} pages={pages} />
              <div className="nw-social">{socialLinks.map((s) => <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.ariaLabel}><SocialIcon icon={s.id} /></a>)}</div>
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}

export const LEAVE_BOOKING = "nw:leave-booking";

/** Only visible while somebody books. Back to the ad's page when the visit began there, otherwise to the offer on this page. */
function BackToOffer({ label }: { label: string }) {
  return (
    <a
      href="#offer"
      className="nw-back"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const q = new URLSearchParams(location.search);
        const lp = q.get("lp");
        if (lp && /^[a-z0-9-]{2,80}$/.test(lp)) {
          for (const k of ["lp", "package", "location", "billing"]) q.delete(k);
          return location.assign(`${location.pathname.startsWith("/ar/") ? "/ar" : ""}/lp/${lp}${q.size ? `?${q}` : ""}`);
        }
        dispatchEvent(new Event(LEAVE_BOOKING));
      }}
    >
      <Back />
      <span>{label}</span>
    </a>
  );
}
