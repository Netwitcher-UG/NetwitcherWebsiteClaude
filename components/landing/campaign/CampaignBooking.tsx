"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BookingStudio } from "@/components/booking/BookingStudio";
import { YearEndStrip, type RunningOffer } from "@/components/landing/campaign/YearEndBand";
import { BrandStar, BrandWordmark } from "@/components/brand/Logo";
import type { HubService } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { track } from "@/lib/track";

const OPEN = "nw:open-booking";
const HASH = "#buchen";

function useDesktop(): boolean | null {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

/**
 * A link to the booking that, with JavaScript, opens the booking inside the
 * landing page instead (same URL, campaign parameters and choices kept). Without
 * JavaScript it is an ordinary link to /buchen with the same attribution.
 */
export function OpenBookingLink({ href, className, children, where, testId, pkg, label }: { href: string; className: string; children: ReactNode; where: string; testId?: string; /** Preselects this package in the booking. */ pkg?: string; label?: string }) {
  return (
    <a
      href={href}
      className={className}
      data-testid={testId}
      aria-label={label}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        track("booking_cta_clicked", { where });
        window.dispatchEvent(new CustomEvent<string | undefined>(OPEN, { detail: pkg }));
      }}
    >
      {children}
    </a>
  );
}

/**
 * The booking of a campaign page. Desktop: always visible next to the
 * marketing column. Mobile: a full-screen layer over the page that the
 * back button (or ×) closes without losing the selection.
 */
export function CampaignBooking({ locale, service, packageKeys, initialPackage, links, landingPage, closeLabel, homeHref, offer }: { locale: Locale; service: HubService; packageKeys: string[]; initialPackage: string | null; links: { terms: string; privacy: string }; landingPage: string; closeLabel: string; homeHref: string; offer: RunningOffer | null }) {
  const desktop = useDesktop();
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState<{ key: string } | null>(null);
  const pushed = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      history.back();
    } else setOpen(false);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const key = (e as CustomEvent<string | undefined>).detail;
      if (key) setWanted({ key });
      if (window.matchMedia("(min-width: 1024px)").matches) {
        panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        panel.current?.querySelector<HTMLElement>("[role=radio]")?.focus({ preventScroll: true });
        return;
      }
      if (location.hash !== HASH) {
        history.pushState({ nwBooking: true }, "", `${location.pathname}${location.search}${HASH}`);
        pushed.current = true;
      }
      setOpen(true);
    };
    const onPop = () => {
      pushed.current = false;
      setOpen(location.hash === HASH);
    };
    window.addEventListener(OPEN, onOpen);
    window.addEventListener("popstate", onPop);
    // A shared link with #buchen opens the booking directly.
    if (location.hash === HASH) setOpen(true);
    return () => {
      window.removeEventListener(OPEN, onOpen);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  // While the booking is open (mobile) or on screen (desktop), floating buttons step aside.
  useEffect(() => {
    const root = document.documentElement;
    if (desktop === false) {
      if (open) {
        root.dataset.booking = "open";
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        layer.current?.focus();
        return () => {
          delete root.dataset.booking;
          document.body.style.overflow = prev;
        };
      }
      return;
    }
    if (desktop && panel.current) {
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) root.dataset.booking = "visible";
        else delete root.dataset.booking;
      });
      io.observe(panel.current);
      return () => {
        io.disconnect();
        delete root.dataset.booking;
      };
    }
  }, [desktop, open]);

  const studio = <BookingStudio locale={locale} service={service} initialPackage={wanted?.key ?? initialPackage} wanted={wanted} packageKeys={packageKeys} links={links} landingPage={landingPage} onClose={desktop ? undefined : close} framed={Boolean(desktop)} />;

  if (desktop) {
    return (
      <div ref={panel} id="buchen" className="scroll-mt-28 rounded-[var(--lp-radius-media,20px)] border border-[var(--lp-line,#E6E0F4)] bg-white p-7" data-testid="booking-panel">
        {studio}
      </div>
    );
  }
  if (!open) return null;
  return (
    <div ref={layer} tabIndex={-1} role="dialog" aria-modal="true" aria-label={service.name[locale] ?? ""} className="fixed inset-0 z-[80] overflow-y-auto bg-[linear-gradient(180deg,var(--lp-bg-from,#FCFBFF),var(--lp-bg-to,#F3EEFF))] outline-none" data-testid="booking-layer">
      <div className="mx-auto max-w-[560px] px-4">
        <div className="flex items-center justify-between py-4">
          <a href={homeHref} className="flex items-center gap-2" aria-label="Netwitcher">
            <BrandStar size={34} />
            <BrandWordmark height={13} className="text-ink" />
          </a>
          <button type="button" onClick={close} aria-label={closeLabel} data-testid="booking-close" className="flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-black/5">
            <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="pt-1">{offer && <YearEndStrip offer={offer} locale={locale} />}{studio}</div>
      </div>
    </div>
  );
}
