import { ButtonLink } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { getHubService, type HubService } from "@/lib/hub";
import { bookingHref } from "@/lib/booking-links";
import { bookingText, formatMoney, pick } from "@/lib/booking-i18n";
import { withLocale, type Locale } from "@/lib/i18n/locale";

const COPY = {
  de: { eyebrow: "Pakete", title: "Wähle dein Paket", intro: "Feste Leistungen, feste Preise. Termin und Zahlung erledigst du direkt online.", book: "Dieses Paket buchen", request: "Paket anfragen" },
  ar: { eyebrow: "الباقات", title: "اختر باقتك", intro: "خدمات محددة وأسعار واضحة. تحجز الموعد وتدفع مباشرة أونلاين.", book: "احجز هذه الباقة", request: "اطلب هذه الباقة" },
} as const;

/**
 * Packages and prices exactly as published in Witcher Hub. Nothing is
 * hard-coded here: without published packages (or while the Hub is
 * unreachable) the section renders nothing and the page keeps its other CTAs.
 */
export async function PackageSection({ slug, locale, service: given, id = "pakete", heading, carry }: { slug: string; locale: Locale; service?: HubService | null; id?: string; heading?: { eyebrow?: string; title?: string; intro?: string }; carry?: Record<string, string> }) {
  const service = given === undefined ? await getHubService(slug) : given;
  if (!service || service.packages.length === 0) return null;
  const c = { ...COPY[locale], ...Object.fromEntries(Object.entries(heading ?? {}).filter(([, v]) => v)) };
  const t = bookingText(locale);
  const bookable = service.booking.bookable;
  return (
    <section id={id} className="scroll-mt-24 py-20 md:py-28" aria-label={c.title}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading eyebrow={c.eyebrow} eyebrowColor="text-violet" title={c.title} intro={bookable ? c.intro : undefined} />
        <div className={`mx-auto mt-14 grid max-w-6xl gap-6 ${service.packages.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2"} ${service.packages.length === 1 ? "max-w-md md:grid-cols-1" : ""}`}>
          {service.packages.map((p, i) => {
            const priced = Number(p.pricing.gross) > 0;
            return (
              <Reveal key={p.key} delay={i * 0.08}>
                <article className={`relative flex h-full flex-col rounded-[24px] border-2 bg-white p-7 ${p.highlighted ? "border-violet shadow-lg shadow-violet/10" : "border-line"}`}>
                  {p.highlighted && <span className="absolute -top-3 start-6 rounded-full bg-sun px-3 py-0.5 text-xs font-bold">{t.recommended}</span>}
                  <h3 className="font-heading text-xl font-bold">{pick(p.name, locale)}</h3>
                  <p className="mt-3 font-heading text-3xl font-extrabold tabular-nums">{priced ? formatMoney(p.pricing.gross, p.pricing.currency, locale) : t.free}</p>
                  {priced && <p className="text-xs text-ink-3">{t.gross} · {t.netNote(formatMoney(p.pricing.net, p.pricing.currency, locale))}</p>}
                  {pick(p.description, locale) && <p className="mt-4 text-sm leading-relaxed text-ink-3">{pick(p.description, locale)}</p>}
                  <ul className="mt-5 space-y-2 text-sm">
                    {p.deliverables.map((d, k) => (
                      <li key={k} className="flex gap-2.5"><span aria-hidden="true" className="text-violet">✓</span>{pick(d, locale)}</li>
                    ))}
                    {p.durationMinutes && <li className="flex gap-2.5 text-ink-3"><span aria-hidden="true">·</span>{t.duration(p.durationMinutes)}</li>}
                    {p.revisions !== null && p.revisions > 0 && <li className="flex gap-2.5 text-ink-3"><span aria-hidden="true">·</span>{t.revisions(p.revisions)}</li>}
                    {p.deliveryDays !== null && p.deliveryDays > 0 && <li className="flex gap-2.5 text-ink-3"><span aria-hidden="true">·</span>{t.deliveryDays(p.deliveryDays)}</li>}
                  </ul>
                  {priced && p.paymentMode !== "FULL" && Number(p.pricing.dueNow) > 0 && (
                    <p className="mt-4 text-xs text-ink-3">{t.dueNowDeposit(formatMoney(p.pricing.dueNow, p.pricing.currency, locale))}</p>
                  )}
                  <div className="mt-auto pt-7">
                    <ButtonLink
                      href={bookable ? bookingHref(locale, service.slug, p.key, carry) : `${withLocale("/kontakt", locale)}?service=${encodeURIComponent(pick(service.name, "de"))}`}
                      variant={p.highlighted ? "primary" : "ghost"}
                      className="w-full"
                    >
                      {bookable ? c.book : c.request}
                    </ButtonLink>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
