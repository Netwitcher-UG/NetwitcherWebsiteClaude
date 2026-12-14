import { withLocale, type Locale } from "./i18n/locale";

/**
 * One booking entry point for every page: /buchen with the service (and
 * package) preselected. `carry` passes campaign parameters along (UTM, click
 * ids, landing page) so the booking can be attributed without cookies.
 */
export function bookingHref(locale: Locale, service: string, pkg?: string | null, carry: Record<string, string> = {}): string {
  const q = new URLSearchParams({ service, ...(pkg ? { package: pkg } : {}), ...carry });
  return withLocale(`/buchen?${q}`, locale);
}

/** Website slug of the free consultation in the Hub catalogue. */
export const CONSULTATION_SERVICE = "erstgespraech";

/** The free consultation, booked on the site (no Google appointment page). */
export function consultationHref(locale: Locale): string {
  return bookingHref(locale, CONSULTATION_SERVICE);
}
