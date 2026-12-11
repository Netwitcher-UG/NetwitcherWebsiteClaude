"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/locale";
import type { WaConfig, WaOption, WaText } from "@/lib/whatsapp";

type Labels = { ariaLabel: string; tooltip: string; close: string; hint: string; packagePrefix: string };

/** Text in the active website locale. The browser's language is never consulted. */
const pick = (text: WaText, locale: Locale) => text[locale] || text.de || "";

/** On /leistungen/<slug>, /ar/leistungen/<slug>, /studio …: options for that service come first. */
export function orderForPath(options: WaOption[], pathname: string): { ordered: WaOption[]; matched: Set<string> } {
  const segments = pathname.split("/").filter(Boolean).filter((s) => s !== "ar");
  const slug = segments[0] === "leistungen" ? segments[1] : segments[0];
  const matching = slug ? options.filter((o) => o.serviceSlugs.includes(slug)) : [];
  return { ordered: [...matching, ...options.filter((o) => !matching.includes(o))], matched: new Set(matching.map((o) => o.key)) };
}

export function waHref(option: WaOption, locale: Locale, packageName?: string | null, packagePrefix = ""): string {
  const base = pick(option.message, locale);
  const text = packageName ? `${base}\n${packagePrefix} ${packageName}` : base;
  return `https://wa.me/${option.phoneNumber}?text=${encodeURIComponent(text)}`;
}

/** Hook for analytics: nothing leaves the browser unless a consented tracker listens. */
function track(event: string, detail: Record<string, string>) {
  window.dispatchEvent(new CustomEvent("netwitcher:track", { detail: { event, ...detail } }));
}

const ICONS: Record<string, string> = {
  camera: "M4 8h3l2-2.5h6L17 8h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  share: "M18 8a3 3 0 1 0-2.8-4M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 6a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z",
  cart: "M3 4h2l2.4 11h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  cpu: "M7 7h10v10H7zM10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4",
  palette: "M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.8 1.3-1.7-.4-1.2.4-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01",
  chat: "M4 5h16v11H9l-5 4z",
  sparkles: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.sparkles} />
    </svg>
  );
}

const WA_PATH =
  "M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.83 14.12c-.25.7-1.45 1.33-2.02 1.42-.52.08-1.17.11-1.88-.12-.44-.14-.99-.32-1.7-.63-3-1.29-4.95-4.3-5.1-4.5-.15-.2-1.22-1.62-1.22-3.08 0-1.47.77-2.19 1.04-2.49.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.84 2.06.92 2.21.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.76 1.26 1.64 2.04 1.13 1 2.07 1.32 2.37 1.47.3.15.47.12.64-.07.17-.2.74-.86.93-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.12.07.72-.17 1.42Z";

export function WhatsAppSelector({ config, locale, labels }: { config: WaConfig; locale: Locale; labels: Labels }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [packageName, setPackageName] = useState<string | null>(null);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rtl = locale === "ar";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    // A package page can name its package with ?paket=…; it is added to the message.
    setPackageName(new URLSearchParams(window.location.search).get("paket")?.slice(0, 80) || null);
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (!config.enabled || config.options.length === 0) return null;
  const { ordered: options, matched } = orderForPath(config.options, pathname);

  return (
    <div className="fixed bottom-6 right-6 z-50" dir={rtl ? "rtl" : "ltr"}>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={pick(config.greeting, locale)}
          className="absolute bottom-[4.5rem] right-0 w-[min(22rem,calc(100vw-3rem))] overflow-hidden rounded-[20px] border border-line bg-paper shadow-[0_24px_60px_rgba(21,10,51,.22)]"
        >
          <div className="flex items-start justify-between gap-3 bg-deep px-5 py-4 text-white">
            <p className="text-base font-bold leading-snug">{pick(config.greeting, locale)}</p>
            <button type="button" onClick={() => { setOpen(false); buttonRef.current?.focus(); }} aria-label={labels.close} className="-m-1 rounded-full p-1 text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-mint">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <ul className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
            {options.map((option) => (
              <li key={option.key}>
                <a
                  href={waHref(option, locale, packageName, labels.packagePrefix)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    track("whatsapp_service_selected", { option: option.key, locale, path: pathname });
                    track("whatsapp_clicked", { option: option.key, locale, path: pathname });
                    setOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-[14px] px-3 py-3 text-start text-sm font-semibold text-ink transition-colors hover:bg-paper-2 focus-visible:bg-paper-2 focus-visible:outline-2 focus-visible:outline-violet ${matched.has(option.key) ? "bg-paper-2/70" : ""}`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-3 text-violet"><Icon name={option.icon} /></span>
                  <span className="flex-1">{pick(option.label, locale)}</span>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className={`text-ink-3 ${rtl ? "rotate-180" : ""}`} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                </a>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-5 py-3 text-xs text-ink-3">{labels.hint}</p>
        </div>
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={labels.ariaLabel}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="dialog"
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp shadow-[0_8px_30px_rgba(37,211,102,.35)] transition-transform duration-200 hover:scale-110 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet motion-reduce:hover:scale-100"
      >
        {!open ? <span aria-hidden="true" className="absolute inset-0 rounded-full bg-whatsapp/60 animate-pulse-ring motion-reduce:hidden" /> : null}
        <svg width="28" height="28" viewBox="0 0 24 24" fill="#06060F" aria-hidden="true" className="relative"><path d={WA_PATH} /></svg>
        {!open ? (
          <span className={`pointer-events-none absolute ${rtl ? "left-full ml-3" : "right-full mr-3"} hidden whitespace-nowrap rounded border border-line bg-paper-2 px-4 py-2 text-xs font-medium text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:block`}>
            {labels.tooltip}
          </span>
        ) : null}
      </button>
    </div>
  );
}
