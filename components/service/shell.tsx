import type { ReactNode } from "react";
import { Footer, CompactFooter } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getServiceList, spPath, type SpLocale } from "@/lib/service-pages";
import { dirOf, spText } from "@/lib/service-text";
import { Measure } from "./measure";
import "../../app/tokens.css";
import "../../app/chrome.css";
import "./service.css";

/** The English pages share the German site's other pages until those exist in English. */
const siteBase = (locale: SpLocale) => (locale === "ar" ? "/ar" : "");
/** A link into the booking shows the booking from the first frame, not the page for a moment. */
const BOOKING_FIRST = `var m={"#book":1,"#package":1,"#time":1,"#details":1,"#review":1,"#callback":1}[location.hash];if(m)document.documentElement.dataset.spMode="open"`;

export async function ServiceShell({ locale, fonts, children }: { locale: SpLocale; fonts: string; children: ReactNode }) {
  const t = spText(locale);
  const list = await getServiceList();
  const services = (list?.pages ?? []).filter((p) => p.locales.includes(locale)).map((p) => ({ href: spPath(locale, p.slug), label: p.name[locale] || p.name.de || p.slug }));
  const pages = Object.fromEntries((list?.pages ?? []).map((p) => [p.slug, p.locales]));
  const tracking = list?.tracking ?? { meta: null, tiktok: null, ga4: null };
  const tools = [tracking.meta && "Meta", tracking.tiktok && "TikTok", tracking.ga4 && "Google Analytics"].filter(Boolean) as string[];
  // German and Arabic show the same menu as the rest of the site; in English only the service pages exist.
  const menu = locale === "en" && services.length ? services : undefined;
  return (
    <html lang={locale} dir={dirOf(locale)} className={fonts} suppressHydrationWarning>
      <body className="sp">
        <script dangerouslySetInnerHTML={{ __html: BOOKING_FIRST }} />
        <a href="#main" className="sp-skip">{t("skip")}</a>
        <Header locale={locale} flow services={menu} pages={pages} />
        <main id="main">{children}</main>
        <Footer locale={locale} services={menu} />
        <CompactFooter locale={locale} className="nw-footer-booking" />
        {tools.length > 0 && <Measure tracking={tracking} text={{ title: t("consentTitle"), text: t("consentText", { tools: tools.join(", ") }), yes: t("consentYes"), no: t("consentNo"), now: t("consentNow"), on: t("consentOn"), off: t("consentOff"), privacy: t("privacy") }} privacyHref={`${siteBase(locale)}/datenschutz`} />}
      </body>
    </html>
  );
}

export function NotFoundView({ locale }: { locale: SpLocale }) {
  const t = spText(locale);
  return <div className="sp-panel sp-result"><h1 className="sp-h2">{t("notFound")}</h1><a className="sp-cta" href={siteBase(locale) || "/"}><span>{t("home")}</span></a></div>;
}
