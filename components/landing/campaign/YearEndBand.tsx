import { Countdown } from "@/components/landing/campaign/Countdown";
import { formatSaleEnd } from "@/lib/booking-i18n";
import type { HubPackage } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";

export type RunningOffer = { endsAt: string; serverNow: number };

const COPY = {
  de: { title: "Jahresend-Angebote", until: (d: string) => `Nur bis ${d}` },
  ar: { title: "عروض نهاية السنة", until: (d: string) => `حتى ${d} فقط` },
} as const;

/** The offer of these packages that ends first, or null when none is running. */
export function runningOffer(packages: HubPackage[]): RunningOffer | null {
  const ends = packages.map((p) => p.sale?.endsAt).filter((x): x is string => Boolean(x)).sort((a, b) => Date.parse(a) - Date.parse(b));
  return ends.length ? { endsAt: ends[0], serverNow: Date.now() } : null;
}

/** A firework drawn as plain lines in the page's yellow; draws itself once. */
function Firework({ className, rays = 16 }: { className: string; rays?: number }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" className={`lp-firework pointer-events-none absolute ${className}`}>
      {Array.from({ length: rays }, (_, i) => {
        const long = i % 2 === 0;
        return <path key={i} d={`M0 ${long ? -17 : -24}V${long ? -48 : -36}`} pathLength={1} transform={`rotate(${(360 / rays) * i})`} stroke="currentColor" strokeWidth={long ? 1.7 : 1.3} strokeLinecap="round" />;
      })}
    </svg>
  );
}

export function YearEndBand({ offer, locale }: { offer: RunningOffer; locale: Locale }) {
  const c = COPY[locale];
  return (
    <section aria-label={c.title} data-testid="year-end-band" className="relative overflow-hidden bg-[var(--lp-ink)] text-white">
      {/* The fireworks keep to the empty side of the band, never behind words or digits. */}
      <div className="text-[var(--lp-mark)]">
        <Firework className="-top-7 end-5 size-[104px] sm:-top-10 sm:end-auto sm:start-[44%] sm:size-[150px] lg:-top-14 lg:size-[200px]" />
        <Firework rays={12} className="end-[112px] top-6 size-[44px] sm:end-auto sm:start-[38%] sm:top-auto sm:-bottom-3 sm:size-[64px] lg:bottom-1 lg:size-[84px]" />
      </div>
      <div className="relative mx-auto max-w-[1200px] px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:py-6">
        <div>
          <p className="font-heading text-[1.5rem] font-bold leading-tight sm:text-[1.7rem] lg:text-[2.2rem]">{c.title}</p>
          <p className="mt-0.5 text-sm text-white/80 sm:text-base">{c.until(formatSaleEnd(offer.endsAt, locale))}</p>
        </div>
        <div className="mt-3.5 border-t border-white/20 pt-3.5 sm:mt-0 sm:border-0 sm:pt-0"><Countdown endsAt={offer.endsAt} serverNow={offer.serverNow} locale={locale} /></div>
      </div>
    </section>
  );
}

/** The same offer inside the full-screen booking on phones. */
export function YearEndStrip({ offer, locale }: { offer: RunningOffer; locale: Locale }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-[var(--lp-radius-card)] bg-[var(--lp-ink)] px-4 py-3 text-white" data-testid="year-end-strip">
      <p className="font-heading text-[1.05rem] font-bold">{COPY[locale].title}</p>
      <Countdown endsAt={offer.endsAt} serverNow={offer.serverNow} locale={locale} compact />
    </div>
  );
}
