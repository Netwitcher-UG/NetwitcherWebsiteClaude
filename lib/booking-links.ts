import { withLocale, type Locale } from "./i18n/locale";

/** One booking entry point for every page: /buchen with the service (and package) preselected. */
export function bookingHref(locale: Locale, service: string, pkg?: string | null): string {
  const q = new URLSearchParams({ service, ...(pkg ? { package: pkg } : {}) });
  return withLocale(`/buchen?${q}`, locale);
}
