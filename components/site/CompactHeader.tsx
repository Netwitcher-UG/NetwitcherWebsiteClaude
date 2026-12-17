import { BrandStar, BrandWordmark } from "@/components/brand/Logo";
import { chromeText } from "@/lib/i18n/chrome";
import type { SpLocale } from "@/lib/service-pages";
import type { ReactNode } from "react";

/** The header of an ad's landing page: who this is, the language, how to reach a person, the one action. No way out into the site menu. */
export function CompactHeader({ locale, languages, contact, contactLabel, action }: { locale: SpLocale; languages?: ReactNode; /** WhatsApp; left out when the page has it switched off. */ contact?: string; contactLabel: string; action?: ReactNode }) {
  const t = chromeText(locale);
  return (
    <header className="nw-header nw-header-compact" data-flow data-testid="compact-header">
      <div className="nw-bar">
        <a href={locale === "ar" ? "/ar" : "/"} className="nw-logo" aria-label={t.nav.homeAriaLabel}><BrandStar size={36} /><BrandWordmark height={14} /></a>
        <div className="nw-side">
          {contact && <a href={contact} target="_blank" rel="noopener noreferrer" className="nw-contact" aria-label={`${t.contact}: ${contactLabel}`}>
            <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"><path d="M12 3.500a8.500 8.500 0 0 0-7.300 12.900L3.500 20.500l4.200-1.100A8.500 8.500 0 1 0 12 3.500Z" /><path d="M8.800 8.300c-.8.700-.8 1.900 0 3.200 1 1.700 2.400 3 4.200 3.800 1.300.6 2.400.4 2.900-.5l.3-.9-2.100-1-.9 1c-1.300-.5-2.300-1.500-2.900-2.800l.8-.9-.8-2-1.500.1Z" fill="currentColor" stroke="none" /></svg>
            <span>{t.contact}</span>
          </a>}
          {languages}
          {action}
        </div>
      </div>
    </header>
  );
}
