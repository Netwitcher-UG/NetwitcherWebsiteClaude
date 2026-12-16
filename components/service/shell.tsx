import type { ReactNode } from "react";
import { BrandStar, BrandWordmark } from "@/components/brand/Logo";
import { getServiceList, spPath, type SpLocale } from "@/lib/service-pages";
import { dirOf, spText } from "@/lib/service-text";
import { site, socialLinks } from "@/lib/site";
import { ConsentLink, Measure } from "./measure";
import { LanguageLinks, Menu } from "./shell-live";
import "./service.css";

/** The English pages share the German site's other pages until those exist in English. */
const siteBase = (locale: SpLocale) => (locale === "ar" ? "/ar" : "");

export async function ServiceShell({ locale, fonts, children }: { locale: SpLocale; fonts: string; children: ReactNode }) {
  const t = spText(locale);
  const list = await getServiceList();
  const base = siteBase(locale);
  const services = (list?.pages ?? []).filter((p) => p.locales.includes(locale)).map((p) => ({ href: spPath(locale, p.slug), label: p.name[locale] || p.name.de || p.slug }));
  const locales = Object.fromEntries((list?.pages ?? []).map((p) => [p.slug, p.locales]));
  const tracking = list?.tracking ?? { meta: null, tiktok: null, ga4: null };
  const tools = [tracking.meta && "Meta", tracking.tiktok && "TikTok", tracking.ga4 && "Google Analytics"].filter(Boolean) as string[];
  const main = [
    { href: `${base}/leistungen`, label: t("services") },
    { href: `${base}/studio`, label: "Studio" },
    { href: `${base}/portfolio`, label: t("work") },
    { href: `${base}/ueber-uns`, label: t("about") },
    { href: `${base}/kontakt`, label: t("contact") },
  ];
  return (
    <html lang={locale} dir={dirOf(locale)} className={fonts}>
      <body className="sp">
        <a href="#main" className="sp-skip">{t("skip")}</a>
        <header className="sp-top-bar">
          <a href={base || "/"} className="sp-logo" aria-label={`Netwitcher, ${t("home")}`}><BrandStar size={36} /><BrandWordmark height={15} /></a>
          <nav className="sp-nav" aria-label={t("menu")}>{main.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}</nav>
          <LanguageLinks locale={locale} locales={locales} label={t("languages")} className="sp-lang sp-lang-bar" />
          <Menu labels={{ menu: t("menu"), close: t("close") }}>
            <nav aria-label={t("menu")}>
              <ul className="sp-menu-main">{main.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul>
              {services.length > 0 && <><h2>{t("services")}</h2><ul className="sp-menu-services">{services.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul></>}
            </nav>
            <LanguageLinks locale={locale} locales={locales} label={t("languages")} className="sp-lang" />
          </Menu>
        </header>
        <main id="main">{children}</main>
        <footer className="sp-foot">
          <div>
            <p className="sp-logo"><BrandStar size={34} /><BrandWordmark height={14} /></p>
            <address>{site.legalName}<br />{site.street}, {site.zip} {site.city}<br /><a href={site.phoneHref}><bdi dir="ltr">{site.phone}</bdi></a><br /><a href={`mailto:${site.email}`}><bdi dir="ltr">{site.email}</bdi></a></address>
          </div>
          {services.length > 0 && <nav aria-label={t("services")}><h2>{t("services")}</h2><ul className="sp-foot-services">{services.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul></nav>}
          <nav aria-label="Netwitcher"><h2>Netwitcher</h2><ul>
            <li><a href={`${base}/impressum`}>{t("imprint")}</a></li>
            <li><a href={`${base}/datenschutz`}>{t("privacy")}</a></li>
            <li><a href={`${base}/agb`}>{t("terms")}</a></li>
            {tools.length > 0 && <li><ConsentLink>{t("cookies")}</ConsentLink></li>}
            {socialLinks.filter((s) => s.id !== "whatsapp").map((s) => <li key={s.id}><a href={s.href} target="_blank" rel="noopener noreferrer">{{ facebook: "Facebook", tiktok: "TikTok", instagram: "Instagram", whatsapp: "" }[s.id]}</a></li>)}
          </ul></nav>
        </footer>
        {tools.length > 0 && <Measure tracking={tracking} text={{ title: t("consentTitle"), text: t("consentText", { tools: tools.join(", ") }), yes: t("consentYes"), no: t("consentNo"), now: t("consentNow"), on: t("consentOn"), off: t("consentOff"), privacy: t("privacy") }} privacyHref={`${base}/datenschutz`} />}
      </body>
    </html>
  );
}

export function NotFoundView({ locale }: { locale: SpLocale }) {
  const t = spText(locale);
  return <div className="sp-panel sp-result"><h1 className="sp-h2">{t("notFound")}</h1><a className="sp-cta" href={siteBase(locale) || "/"}><span>{t("home")}</span></a></div>;
}
