"use client";

import { useEffect, useState } from "react";
import { bookingText } from "@/lib/booking-i18n";
import { withLocale, type Locale } from "@/lib/i18n/locale";

type Stored = { reference: string; email: string; service?: string; package?: string | null };

/**
 * After a cancelled Stripe payment: reopens the same checkout (the Hub hands
 * back the still-open session) using the reference and email this browser
 * stored when the booking started. Nothing personal is put in the URL.
 */
export function ResumePayment({ locale, reference }: { locale: Locale; reference: string | null }) {
  const t = bookingText(locale);
  const [stored, setStored] = useState<Stored | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "expired" | "error">("idle");

  useEffect(() => {
    try {
      const raw = JSON.parse(sessionStorage.getItem("nw-booking") ?? "null") as Stored | null;
      if (raw && (!reference || raw.reference === reference)) setStored(raw);
    } catch {
      /* nothing stored */
    }
  }, [reference]);

  const restart = withLocale(`/buchen${stored?.service ? `?service=${encodeURIComponent(stored.service)}${stored.package ? `&package=${encodeURIComponent(stored.package)}` : ""}` : ""}`, locale);

  async function resume() {
    if (!stored) return;
    setState("busy");
    const res = await fetch("/api/booking/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference: stored.reference, email: stored.email, locale }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.ok && typeof data.url === "string" && data.url.startsWith("https://")) {
      window.location.assign(data.url);
      return;
    }
    setState(res && (res.status === 409 || res.status === 404) ? "expired" : "error");
  }

  return (
    <div className="mt-10 flex flex-col items-center gap-4">
      {state === "expired" && <p role="alert" className="text-sm text-pink-ink">{t.resumeExpired}</p>}
      {state === "error" && <p role="alert" className="text-sm text-pink-ink">{t.genericError}</p>}
      {stored && state !== "expired" && (
        <button type="button" onClick={() => void resume()} disabled={state === "busy"} className="rounded-full bg-ink px-7 py-3.5 font-heading text-sm font-bold text-white hover:bg-deep-2 disabled:opacity-60">
          {state === "busy" ? t.working : t.resumePayment}
        </button>
      )}
      <a href={restart} className="text-sm font-bold text-ink-2 underline">{t.startOver}</a>
    </div>
  );
}
