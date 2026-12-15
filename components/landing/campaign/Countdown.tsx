"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { formatSaleEnd } from "@/lib/booking-i18n";

const UNITS = {
  de: ["Tage", "Std.", "Min.", "Sek."],
  ar: ["يوم", "ساعة", "دقيقة", "ثانية"],
} as const;
const LABEL = { de: (d: string) => `Angebot endet am ${d} Uhr, Berliner Zeit`, ar: (d: string) => `ينتهي العرض ${d} بتوقيت برلين` };

/**
 * Time left until the offer's real end in the Hub. Starts from the server's
 * clock so server and browser render the same first frame. At zero the page
 * reloads its data: prices go back to the regular ones and the offer disappears.
 */
export function Countdown({ endsAt, serverNow, locale, compact = false }: { endsAt: string; serverNow: number; locale: Locale; compact?: boolean }) {
  const router = useRouter();
  const end = Date.parse(endsAt);
  const [now, setNow] = useState(serverNow);
  const ended = useRef(false);
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= end && !ended.current) {
        ended.current = true;
        router.refresh();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end, router]);

  const left = Math.max(0, Math.floor((end - now) / 1000));
  const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  return (
    <div role="timer" aria-label={LABEL[locale](formatSaleEnd(endsAt, locale, true))} data-testid="countdown" className={compact ? "flex shrink-0" : "flex sm:shrink-0"}>
      {parts.map((v, i) => (
        <span key={i} aria-hidden="true" className={`flex flex-col items-center border-current/20 ${i ? "border-s" : ""} ${compact ? "min-w-[42px] px-1" : "flex-1 px-1 sm:min-w-[72px] sm:flex-none lg:min-w-[84px]"}`}>
          <span className={`font-heading font-bold leading-none tabular-nums ${compact ? "text-[1.15rem]" : "text-[1.75rem] sm:text-[2rem] lg:text-[2.6rem]"}`}>{String(v).padStart(2, "0")}</span>
          <span className={`mt-1 leading-none opacity-75 ${compact ? "text-[11px]" : "text-[11px] sm:text-sm"}`}>{UNITS[locale][i]}</span>
        </span>
      ))}
    </div>
  );
}
