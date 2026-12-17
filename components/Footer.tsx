import Link from "next/link";
import { BrandStar, BrandWordmark } from "./brand/Logo";
import type { NavLink } from "./Header";
import { SocialIcon } from "./icons";
import { ConsentLink } from "./service/measure";
import { chromeText } from "@/lib/i18n/chrome";
import { getDict } from "@/lib/i18n/dictionary";
import { withLocale } from "@/lib/i18n/locale";
import { navServicesAr, navServicesDe } from "@/lib/i18n/nav-services";
import { getServiceList, type SpLocale } from "@/lib/service-pages";
import { spText } from "@/lib/service-text";
import { site, socialLinks, whatsappHref } from "@/lib/site";

const siteOf = (locale: SpLocale) => (locale === "ar" ? "ar" : "de") as "ar" | "de";

/** The official footer of every Netwitcher page. Ad pages and the booking use CompactFooter. */
export async function Footer({ locale = "de", services }: { locale?: SpLocale; services?: NavLink[] }) {
  const t = chromeText(locale);
  const at = siteOf(locale);
  const L = (href: string) => withLocale(href, at);
  const nav: NavLink[] = services ?? (at === "ar" ? navServicesAr : navServicesDe).slice(0, 6).map((s) => ({ href: L(s.href), label: s.navTitle }));
  const company: NavLink[] = [
    { href: L("/ueber-uns"), label: t.footer.aboutLink }, { href: L("/portfolio"), label: t.footer.portfolioLink }, { href: L("/produkte/fekrahub"), label: t.footer.productsLink }, { href: L("/blog"), label: t.footer.blogLink }, { href: L("/kontakt"), label: t.footer.contactLink },
  ];
  return (
    <footer className="nw-footer" data-site-footer>
      <div className="nw-sweep" aria-hidden="true" />
      <div className="nw-footer-in">
        <div className="nw-footer-brand">
          <Link href={L("/")} className="nw-logo" aria-label={t.nav.homeAriaLabel}><BrandStar size={42} /><BrandWordmark height={14} /></Link>
          <p>{t.footer.description}</p>
          <div className="nw-social">{socialLinks.map((s) => <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.ariaLabel}><SocialIcon icon={s.id} /></a>)}</div>
        </div>
        <nav aria-label={t.footer.servicesHeading}>
          <h2>{t.footer.servicesHeading}</h2>
          <ul className={nav.length > 8 ? "nw-cols" : undefined}>
            <li><Link prefetch={false} href={L("/studio")}>{t.footer.studioLink}</Link></li>
            {nav.map((s) => <li key={s.href}><Link prefetch={false} href={s.href}>{s.label}</Link></li>)}
            <li><Link prefetch={false} href={L("/leistungen")} className="nw-strong">{t.footer.allServicesLink}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t.footer.companyHeading}>
          <h2>{t.footer.companyHeading}</h2>
          <ul>{company.map((l) => <li key={l.href}><Link prefetch={false} href={l.href}>{l.label}</Link></li>)}</ul>
        </nav>
        <div>
          <h2>{t.footer.contactHeading}</h2>
          <address>
            <span dir="ltr">{site.visit.street}</span>
            <span dir="ltr">{site.visit.zip} {site.visit.city}</span>
          </address>
          <ul>
            <li><a href={site.phoneHref}><bdi dir="ltr">{site.phone}</bdi></a></li>
            <li><a href={`mailto:${site.email}`}><bdi dir="ltr">{site.email}</bdi></a></li>
            <li><a href={whatsappHref(getDict(at).whatsapp.defaultMessage)} target="_blank" rel="noopener noreferrer" className="nw-strong">{t.footer.whatsappLink}</a></li>
          </ul>
        </div>
      </div>
      <Legal locale={locale} />
    </footer>
  );
}

/** Footer of ad pages and of the booking: nothing that leads away, everything the law asks for. */
export async function CompactFooter({ locale, className = "" }: { locale: SpLocale; className?: string }) {
  return <footer className={`nw-footer nw-footer-compact ${className}`} data-testid="compact-footer"><Legal locale={locale} /></footer>;
}

async function Legal({ locale }: { locale: SpLocale }) {
  const t = chromeText(locale);
  const L = (href: string) => withLocale(href, siteOf(locale));
  const tracking = (await getServiceList().catch(() => null))?.tracking;
  return (
    <div className="nw-legal">
      <p>© {new Date().getFullYear()} {site.legalName}, {t.footer.copyrightCity}</p>
      <nav aria-label={t.legal}>
        <ul>
          <li><Link prefetch={false} href={L("/kontakt")}>{t.footer.contactLink}</Link></li>
          <li><Link prefetch={false} href={L("/impressum")}>{t.footer.imprintLink}</Link></li>
          <li><Link prefetch={false} href={L("/datenschutz")}>{t.footer.privacyLink}</Link></li>
          <li><Link prefetch={false} href={L("/agb")}>{t.footer.termsLink}</Link></li>
          {tracking && (tracking.meta || tracking.tiktok || tracking.ga4) && <li><ConsentLink>{spText(locale)("cookies")}</ConsentLink></li>}
        </ul>
      </nav>
    </div>
  );
}
