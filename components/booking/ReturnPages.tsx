import { ButtonLink } from "@/components/Button";
import { ResumePayment } from "@/components/booking/ResumePayment";
import { bookingText } from "@/lib/booking-i18n";
import { withLocale, type Locale } from "@/lib/i18n/locale";

const REF = /^B-\d{4}-\d{6}$/;

async function readRef(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  const sp = await searchParams;
  return typeof sp.ref === "string" && REF.test(sp.ref) ? sp.ref : null;
}

/**
 * Stripe's return page. It deliberately does not claim the booking is
 * confirmed: only the Hub's verified webhook confirms it, and the customer gets
 * the confirmation by email.
 */
export async function ThanksPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = bookingText(locale);
  const ref = await readRef(searchParams);
  return (
    <section className="pt-36 pb-24 md:pt-44">
      <div className="mx-auto max-w-xl px-4 text-center sm:px-6" role="status">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.thanksTitle}</h1>
        <p className="mt-5 text-sm leading-relaxed text-ink-3">{t.thanksBody}</p>
        {ref && <p className="mt-6 text-xs text-ink-3">{t.reference}: <span className="font-heading font-bold text-ink" dir="ltr">{ref}</span></p>}
        <div className="mt-10"><ButtonLink href={withLocale("/", locale)} variant="ghost">{t.toHome}</ButtonLink></div>
      </div>
    </section>
  );
}

export async function CancelledPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = bookingText(locale);
  const ref = await readRef(searchParams);
  return (
    <section className="pt-36 pb-24 md:pt-44">
      <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.cancelledTitle}</h1>
        <p className="mt-5 text-sm leading-relaxed text-ink-3">{t.cancelledBody}</p>
        <ResumePayment locale={locale} reference={ref} />
      </div>
    </section>
  );
}
