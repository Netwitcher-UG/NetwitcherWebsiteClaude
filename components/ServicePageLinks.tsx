import Link from "next/link";
import { getServiceList, spPath } from "@/lib/service-pages";
import type { Locale } from "@/lib/i18n/locale";

const TEXT = {
  de: { title: "Direkt buchen oder bestellen", intro: "Pakete, Preise und freie Termine auf einen Blick." },
  ar: { title: "احجز أو اطلب مباشرة", intro: "الباقات والأسعار والمواعيد المتاحة في مكان واحد." },
};

/** Links to the service pages the Hub has published. Until the first one is online, nothing is shown. */
export async function ServicePageLinks({ locale }: { locale: Locale }) {
  const pages = ((await getServiceList().catch(() => null))?.pages ?? []).filter((p) => p.locales.includes(locale));
  if (pages.length === 0) return null;
  const t = TEXT[locale];
  return (
    <section className="pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-2xl font-extrabold md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-ink-3">{t.intro}</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p) => (
            <li key={p.slug}>
              <Link href={spPath(locale, p.slug)} className="flex min-h-13 items-center justify-between gap-4 rounded border border-line bg-white px-5 py-4 font-semibold transition-colors hover:border-violet/50">
                {p.name[locale] ?? p.slug}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0 text-violet rtl:rotate-180"><path d="M9 5l7 7-7 7" /></svg>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
