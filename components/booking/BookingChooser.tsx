import Link from "next/link";
import type { HubService } from "@/lib/hub";
import { bookingHref } from "@/lib/booking-links";
import { bookingText, formatMoney, pick } from "@/lib/booking-i18n";
import type { Locale } from "@/lib/i18n/locale";
import { TrustPanel } from "@/components/booking/TrustPanel";

const COPY = {
  de: { intro: "Wähle, was du buchen möchtest. Preis, Termin und Bezahlung erledigst du in wenigen Schritten online.", from: "ab", choose: "Auswählen", unsure: "Noch unsicher, was passt?", unsureBody: "Buche ein kostenloses Erstgespräch. Wir hören zu und sagen dir ehrlich, was sinnvoll ist." },
  ar: { intro: "اختر ما تريد حجزه. السعر والموعد والدفع تتم أونلاين في خطوات قليلة.", from: "ابتداءً من", choose: "اختيار", unsure: "لست متأكداً ما المناسب لك؟", unsureBody: "احجز استشارة أولى مجانية. نستمع إليك ونقول لك بصراحة ما المناسب." },
} as const;

const isFreeOnly = (s: HubService) => s.packages.length > 0 && s.packages.every((p) => Number(p.pricing.gross) === 0);

/** /buchen without a service: every bookable service with its packages, the free consultation first. */
export function BookingChooser({ locale, services }: { locale: Locale; services: HubService[] }) {
  const t = bookingText(locale);
  const c = COPY[locale];
  const free = services.filter(isFreeOnly);
  const paid = services.filter((s) => !isFreeOnly(s));
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-10">
        <p className="max-w-2xl text-ink-3">{c.intro}</p>
        {free.map((s) => (
          <Link key={s.slug} href={bookingHref(locale, s.slug, s.packages[0]?.key)} className="block rounded border-2 border-mint bg-mint/10 p-6 transition hover:border-ink/40">
            <span className="block font-heading text-lg font-bold">{c.unsure}</span>
            <span className="mt-1 block text-sm text-ink-3">{c.unsureBody}</span>
            <span className="mt-3 inline-block font-heading text-sm font-bold">{pick(s.name, locale)} · {t.free} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span></span>
          </Link>
        ))}
        {paid.map((s) => (
          <section key={s.slug} aria-label={pick(s.name, locale)}>
            <h2 className="mb-4 font-heading text-xl font-extrabold">{pick(s.name, locale)}</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {s.packages.map((p) => (
                <Link key={p.key} href={bookingHref(locale, s.slug, p.key)} className={`relative flex flex-col rounded border-2 bg-white p-5 transition hover:border-violet ${p.highlighted ? "border-violet" : "border-line"}`}>
                  {p.highlighted && <span className="absolute -top-3 start-4 rounded-full bg-sun px-3 py-0.5 text-xs font-bold">{t.recommended}</span>}
                  <span className="font-heading font-bold">{pick(p.name, locale)}</span>
                  <span className="mt-1 font-heading text-2xl font-extrabold tabular-nums">{Number(p.pricing.gross) > 0 ? formatMoney(p.pricing.gross, p.pricing.currency, locale) : t.free}</span>
                  {Number(p.pricing.gross) > 0 && <span className="text-xs text-ink-3">{t.gross}</span>}
                  {pick(p.description, locale) && <span className="mt-3 text-sm text-ink-3">{pick(p.description, locale)}</span>}
                  <span className="mt-auto pt-4 text-sm font-bold text-violet">{c.choose} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span></span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
      <aside><div className="lg:sticky lg:top-28"><TrustPanel locale={locale} /></div></aside>
    </div>
  );
}
