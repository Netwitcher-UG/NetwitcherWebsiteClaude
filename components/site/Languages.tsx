"use client";

import { usePathname } from "next/navigation";
import type { SpLocale } from "@/lib/service-pages";

const SHORT: Record<SpLocale, string> = { de: "DE", ar: "AR", en: "EN" };
const FULL: Record<SpLocale, string> = { de: "Deutsch", ar: "العربية", en: "English" };
const ORDER: SpLocale[] = ["de", "ar", "en"];

/**
 * The same page in another language, with the campaign, the package and the place
 * from the address kept. `pages` says which service pages exist in which
 * language; every other page exists in German and Arabic. `to` names the
 * addresses outright, for a page whose other languages live elsewhere (a campaign).
 */
export function Languages({ locale, label, pages, to }: { locale: SpLocale; label: string; pages?: Record<string, SpLocale[]>; to?: Partial<Record<SpLocale, string>> }) {
  const path = usePathname() || "/";
  const rest = path.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
  const offered = to ? ORDER.filter((l) => l === locale || to[l]) : (pages?.[rest.split("/")[1] ?? ""] ?? (pages ? ORDER : (["de", "ar"] as SpLocale[])));
  const href = (l: SpLocale) => (l === locale ? path : to?.[l] ?? (l === "de" ? rest : `/${l}${rest === "/" ? "" : rest}`));
  if (offered.length < 2) return null;
  return (
    <nav className="nw-lang" aria-label={label}>
      {ORDER.filter((l) => offered.includes(l)).map((l) => (
        <a
          key={l}
          href={href(l)}
          hrefLang={l}
          lang={l}
          aria-label={`${SHORT[l]}, ${FULL[l]}`}
          aria-current={l === locale ? "true" : undefined}
          onClick={(e) => {
            // The current language is no reload, and the booking step in the address stays.
            if (l === locale) return e.preventDefault();
            if ((!location.search && !location.hash) || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            const goal = new URL(e.currentTarget.href);
            new URLSearchParams(location.search).forEach((v, k) => { if (!goal.searchParams.has(k)) goal.searchParams.set(k, v); });
            // Details without a chosen time would start empty in the other language: back to the choosing step.
            goal.hash = location.hash === "#details" || location.hash === "#review" ? "#book" : location.hash;
            location.assign(goal);
          }}
        >
          {SHORT[l]}
        </a>
      ))}
    </nav>
  );
}
