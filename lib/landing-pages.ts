import type { Locale } from "./i18n/locale";

/**
 * Campaign landing pages — configuration.
 *
 * One template (components/landing/LandingPage.tsx) renders every campaign;
 * an ad never gets its own hard-coded page. Pages reference the Hub catalogue
 * by service slug and package keys only: prices, deliverables and booking
 * always come from Witcher Hub, never from here.
 *
 * Phase 5 moves these records into Witcher Hub (Landing Pages); this file is
 * the interim source with the same shape.
 *
 * status "draft"  → 404 in production unless ?preview=<LANDING_PREVIEW_TOKEN>;
 *                   always noindex, never in the sitemap.
 * index false     → published but noindex (e.g. channel variants of one page).
 */
export type LandingPageConfig = {
  slug: string;
  status: "draft" | "published";
  locale: Locale;
  campaign: string;
  audience: string;
  channel?: "google" | "meta" | "tiktok" | "any";
  index: boolean;
  /** Canonical slug when this page is a channel variant of another. */
  canonicalOf?: string;
  service: string;
  /** Subset of the service's published packages, in this order. Empty = all. */
  packages: string[];
  portfolio: string[];
  hero: { eyebrow: string; headline: string; sub: string; primary: string; secondary?: string };
  benefits: { title: string; items: { h: string; b: string }[] };
  /** Only verified testimonials, supplied by the owner. */
  testimonials: { quote: string; name: string; role?: string }[];
  faq: { q: string; a: string }[];
  finalCta: { title: string; text: string };
  seo: { title: string; description: string };
};

export const landingPages: LandingPageConfig[] = [
  {
    slug: "content-produktion-berlin",
    status: "draft",
    locale: "de",
    campaign: "Content-Produktion Berlin",
    audience: "Unternehmen, Selbstständige und Marken in Berlin, die regelmäßig Content brauchen",
    channel: "any",
    index: false,
    service: "foto-videoproduktion",
    packages: [],
    portfolio: ["falioun-academy", "abziel"],
    hero: {
      eyebrow: "Content-Produktion in Berlin",
      headline: "Ein Shooting. Content für Wochen.",
      sub: "Fotos, Reels und Videos für Instagram, TikTok, Website und Ads – produziert in unserem Berliner Studio oder bei dir vor Ort.",
      primary: "Jetzt Shooting buchen",
      secondary: "Pakete ansehen",
    },
    benefits: {
      title: "Warum mit Netwitcher produzieren",
      items: [
        { h: "Ein Termin, viele Formate", b: "Wir planen den Dreh so, dass aus einem Termin Material für mehrere Kanäle und Wochen entsteht – im Hoch- und Querformat." },
        { h: "Content, der für Ads taugt", b: "Wir produzieren mit Hook, klarer Botschaft und Handlungsaufforderung – das Material, das Kampagnen brauchen." },
        { h: "Eigenes Studio in Berlin", b: "Licht, Set und Technik stehen bereit. Oder wir kommen zu dir, wenn dein Ort Teil der Geschichte ist." },
      ],
    },
    testimonials: [],
    faq: [
      { q: "Muss ich selbst vor die Kamera?", a: "Nein, nur wenn du möchtest. Sollen Personen im Bild sein, planen wir das im Briefing gemeinsam." },
      { q: "Was passiert nach der Buchung?", a: "Du bekommst eine Bestätigung per E-Mail. Danach melden wir uns für das Briefing und die Shotlist." },
      { q: "Wie laufen Korrekturen und Lieferung?", a: "Wie viele Korrekturschleifen enthalten sind und wann du das Material bekommst, steht im jeweiligen Paket." },
    ],
    finalCta: { title: "Bereit für deinen Content?", text: "Wähle Paket und Termin – oder lass dich vorher kostenlos beraten." },
    seo: {
      title: "Content-Produktion Berlin: Fotos, Reels & Videos | Netwitcher",
      description: "Content-Produktion in Berlin: Fotos, Reels und Videos für Social Media, Website und Ads – im eigenen Studio oder bei dir vor Ort. Paket wählen und Termin online buchen.",
    },
  },
];

export const getLandingPage = (slug: string) => landingPages.find((p) => p.slug === slug);

/** Published, indexable pages — the only ones the sitemap lists. */
export const indexableLandingPages = () => landingPages.filter((p) => p.status === "published" && p.index && !p.canonicalOf);

export function canViewLandingPage(page: LandingPageConfig, previewToken: string | undefined): boolean {
  if (page.status === "published") return true;
  if (process.env.NODE_ENV !== "production") return true;
  const expected = process.env.LANDING_PREVIEW_TOKEN;
  return Boolean(expected && previewToken && previewToken === expected);
}
