import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { BookingStudio } from "@/components/booking/BookingStudio";
import { BookingChooser } from "@/components/booking/BookingChooser";
import type { HubService } from "@/lib/hub";
import { getHubService, getHubServices } from "@/lib/hub";
import { bookingText, pick } from "@/lib/booking-i18n";
import { withLocale, type Locale } from "@/lib/i18n/locale";
import { whatsappHref } from "@/lib/site";
import { CONSULTATION_SERVICE, consultationHref } from "@/lib/booking-links";
import { getServiceList, spPath } from "@/lib/service-pages";

const SLUG = /^[a-z0-9-]{2,80}$/;

/**
 * Server shell of the booking flow, shared by /buchen and /ar/buchen. Reads the
 * catalogue fresh (no cache), so the visitor never starts from an outdated
 * price. When the Hub is unreachable or the service is not bookable online, it
 * offers the consultation, contact and WhatsApp paths instead.
 */
export async function BookingPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = bookingText(locale);
  const sp = await searchParams;
  const slug = typeof sp.service === "string" && SLUG.test(sp.service) ? sp.service : null;
  const pkg = typeof sp.package === "string" && SLUG.test(sp.package) ? sp.package : null;

  // The consultation has its own page once the Hub has published it. Links in old posts and
  // ads keep working and keep their campaign parameters; until then this page serves it.
  if (slug === CONSULTATION_SERVICE && (await getServiceList().catch(() => null))?.pages.some((p) => p.slug === "beratung" && p.locales.includes(locale))) {
    const carry = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" && k !== "service" && k !== "package" ? [[k, v]] : [])));
    redirect(`${spPath(locale, "beratung")}${carry.size ? `?${carry}` : ""}`);
  }

  let service = slug ? await getHubService(slug, { fresh: true }) : null;
  let choices: HubService[] = [];
  if (!slug) {
    // Without a service: the only bookable one directly, otherwise a chooser with every bookable package.
    const bookable = (await getHubServices({ fresh: true }))?.filter((s) => s.booking.bookable && s.packages.length > 0) ?? [];
    if (bookable.length === 1) service = bookable[0];
    else choices = bookable;
  }
  const bookable = service && service.booking.bookable;
  // Priced packages are requests on this page. Where the same service has its own page, that is where it can be paid online.
  const payPage = bookable && (await getServiceList().catch(() => null))?.pages.some((p) => p.slug === service!.slug && p.locales.includes(locale)) ? spPath(locale, service!.slug) : null;

  return (
    <section className="pt-32 pb-24 md:pt-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-3 font-heading text-xs font-medium uppercase tracking-[0.25em] text-violet-ink">{t.pageTitle}</p>
        <h1 className="mb-10 text-3xl font-extrabold tracking-tight md:text-4xl">{service ? pick(service.name, locale) : t.pageTitle}</h1>
        {choices.length > 1 ? (
          <BookingChooser locale={locale} services={choices} />
        ) : bookable ? (
          <div className="max-w-[560px]">
            <BookingStudio locale={locale} service={service!} initialPackage={pkg} payPage={payPage} links={{ terms: withLocale("/agb", locale), privacy: withLocale("/datenschutz", locale) }} />
          </div>
        ) : null}
        {choices.length > 1 ? null : bookable ? (
          <p className="mt-8 text-sm text-ink-3">
            <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4" data-testid="booking-whatsapp-link">{t.whatsapp}</a>
          </p>
        ) : (
          <div className="max-w-2xl rounded border border-line bg-white p-8">
            <h2 className="font-heading text-xl font-extrabold">{service ? t.notBookableTitle : t.unavailableTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-3">{service ? t.notBookableBody : t.unavailableBody}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={consultationHref(locale)}>{t.consultation}</ButtonLink>
              <ButtonLink href={`${withLocale("/kontakt", locale)}${service ? `?service=${encodeURIComponent(pick(service.name, "de"))}` : ""}`} variant="ghost">{t.contact}</ButtonLink>
              <ButtonLink href={whatsappHref()} variant="whatsapp" external>{t.whatsapp}</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
