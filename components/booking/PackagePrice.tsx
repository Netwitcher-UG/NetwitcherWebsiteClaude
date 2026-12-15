import type { HubPackage } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { bookingText, formatPrice, formatRate } from "@/lib/booking-i18n";

/**
 * A package price the way business customers compare it: net, the regular price
 * struck through while an offer runs, and the tax note directly underneath.
 * Screen readers hear which price is which.
 */
export function PackagePrice({ pkg, locale, className = "", size = "text-3xl", note = true, muted = "text-ink-3" }: { pkg: HubPackage; locale: Locale; className?: string; size?: string; note?: boolean; muted?: string }) {
  const t = bookingText(locale);
  if (Number(pkg.pricing.gross) === 0) return <span className={`block font-heading font-bold ${size} ${className}`}>{t.free}</span>;
  const price = (net: string) => <span dir="ltr">{formatPrice(net, pkg.pricing.currency, locale)}</span>;
  return (
    <span className={`block ${className}`}>
      <span className="flex flex-wrap items-baseline gap-x-3 font-heading tabular-nums">
        <span className={`font-bold leading-tight ${size}`}>{pkg.sale && <span className="sr-only">{t.offerPrice} </span>}{price(pkg.pricing.net)}</span>
        {pkg.sale && <span className={`text-[1.05rem] font-medium ${muted}`}><span className="sr-only">{t.regular} </span><s>{price(pkg.sale.regular.net)}</s></span>}
      </span>
      {note && <span className={`mt-0.5 block text-[13px] leading-snug ${muted}`}>{t.plusVat(formatRate(pkg.pricing.taxRatePercent))}</span>}
    </span>
  );
}
