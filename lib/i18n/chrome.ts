import type { SpLocale } from "@/lib/service-pages";
import { ar, de, type Dictionary } from "./dictionary";

/** Header and footer exist in all three languages; the rest of the official site so far in German and Arabic. */
export type ChromeText = Pick<Dictionary, "nav" | "footer"> & { languages: string; address: string; backToOffer: string; contact: string; legal: string };

const en: ChromeText = {
  nav: {
    services: "Services", studio: "Studio", portfolio: "Portfolio", about: "About us", blog: "Blog", contactCta: "Start a project",
    studioDropdownLabel: "Content creation & studio Berlin", homeAriaLabel: "Netwitcher, home", mainNavAriaLabel: "Main navigation", mobileNavAriaLabel: "Mobile navigation", menuOpen: "Open menu", menuClose: "Close menu",
  },
  footer: {
    tagline: "Magic in Every Click",
    description: "Creative agency and content studio in Berlin. We produce strong content and campaigns that make brands visible and reach customers.",
    servicesHeading: "Services", studioLink: "Content creation & studio", allServicesLink: "All services", companyHeading: "Company", aboutLink: "About us", portfolioLink: "Portfolio", productsLink: "Products: FekraHub", blogLink: "Blog",
    contactLink: "Contact", imprintLink: "Legal notice (German)", privacyLink: "Privacy (German)", termsLink: "Terms (German)", contactHeading: "Contact", whatsappLink: "Message us on WhatsApp", countryLabel: "Berlin, Germany", bookIntroCta: "Book a free call", copyrightCity: "Berlin",
  },
  languages: "Language", address: "Berlin, Germany", backToOffer: "Back to the offer", contact: "Contact", legal: "Legal",
};

const ALL: Record<SpLocale, ChromeText> = {
  de: { nav: de.nav, footer: de.footer, languages: "Sprache", address: "Berlin", backToOffer: "Zurück zum Angebot", contact: "Kontakt", legal: "Rechtliches" },
  ar: { nav: ar.nav, footer: ar.footer, languages: "اللغة", address: "برلين", backToOffer: "رجوع للعرض", contact: "تواصل معنا", legal: "معلومات قانونية" },
  en,
};
export const chromeText = (locale: SpLocale): ChromeText => ALL[locale];
