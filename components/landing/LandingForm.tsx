"use client";

import { useId, useState } from "react";
import { attributionFromParams } from "@/lib/attribution";
import { track } from "@/lib/track";
import { adConversion, consentFields } from "@/components/service/consent";

type Field = { key: string; label: string; required: boolean; options: string[] };
const TYPES: Record<string, string> = { email: "email", phone: "tel", website: "url" };
const COPY = {
  de: { sending: "Wird gesendet …", error: "Das hat nicht geklappt. Bitte versuche es erneut oder schreib uns per WhatsApp.", tooMany: "Zu viele Anfragen. Bitte versuche es später erneut.", consentRequired: "Bitte stimme der Verarbeitung deiner Angaben zu.", choose: "Bitte wählen" },
  ar: { sending: "جارٍ الإرسال …", error: "لم ينجح الإرسال. حاول مرة أخرى أو راسلنا على واتساب.", tooMany: "طلبات كثيرة. حاول لاحقاً.", consentRequired: "يرجى الموافقة على معالجة بياناتك.", choose: "اختر" },
} as const;

/** The Hub's form block on the website: the inquiry becomes a lead in the Hub CRM. */
export function LandingForm({ slug, formKey, locale, headline, subline, fields, submitLabel, successMessage, consentText, newsletterConsentText, preview }: { slug: string; formKey: string; locale: "de" | "ar"; headline: string; subline: string; fields: Field[]; submitLabel: string; successMessage: string; consentText: string; newsletterConsentText: string; preview: boolean }) {
  const c = COPY[locale];
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "tooMany">("idle");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  // Optional marketing consent: separate from the inquiry, never pre-ticked.
  const [newsletter, setNewsletter] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consent) return setConsentError(true);
    if (preview) return setState("sent");
    setState("sending");
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(fields.map((f) => [f.key, String(form.get(f.key) ?? "")]));
    const res = await fetch("/api/landing/form", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, formKey, data, consentGiven: true, consentText, newsletterOptIn: Boolean(newsletterConsentText) && newsletter, language: locale, website_url: String(form.get("website_url") ?? ""), ...consentFields(), attribution: attributionFromParams(new URLSearchParams(window.location.search)) }) }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && body.ok) {
      track("consultation_submitted", { landingPage: slug });
      adConversion(body.conversion);
      setState("sent");
    } else setState(res?.status === 429 ? "tooMany" : "error");
  }

  return (
    <section id="anfrage" className="scroll-mt-24 bg-paper-2 py-20">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        {headline && <h2 className="font-heading text-3xl font-black tracking-tight">{headline}</h2>}
        {subline && <p className="mt-3 text-ink-3">{subline}</p>}
        {state === "sent" ? (
          <p role="status" className="mt-8 rounded border border-line bg-white p-6 font-heading font-bold">{successMessage}</p>
        ) : (
          <form onSubmit={submit} className="mt-8 grid gap-4 rounded border border-line bg-white p-6" noValidate={false}>
            {fields.map((f) => (
              <label key={f.key} className="grid gap-1.5 text-sm font-semibold">
                <span>{f.label}{f.required ? " *" : ""}</span>
                {f.key === "message" ? (
                  <textarea name={f.key} required={f.required} rows={4} maxLength={2000} className="rounded border border-line px-3 py-2 font-normal" />
                ) : f.options.length ? (
                  <select name={f.key} required={f.required} defaultValue="" className="rounded border border-line px-3 py-2 font-normal"><option value="" disabled>{c.choose}</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                ) : (
                  <input name={f.key} type={TYPES[f.key] ?? "text"} required={f.required} maxLength={300} autoComplete={f.key === "phone" ? "tel" : f.key === "name" ? "name" : f.key} className="rounded border border-line px-3 py-2 font-normal" />
                )}
              </label>
            ))}
            <input type="text" name="website_url" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <label htmlFor={`${id}-consent`} className="flex items-start gap-3 text-xs leading-relaxed text-ink-3">
              <input id={`${id}-consent`} type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setConsentError(false); }} className="mt-0.5" aria-invalid={consentError} />
              <span>{consentText}</span>
            </label>
            {newsletterConsentText && (
              <label htmlFor={`${id}-newsletter`} className="flex items-start gap-3 text-xs leading-relaxed text-ink-3">
                <input id={`${id}-newsletter`} type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} className="mt-0.5" />
                <span>{newsletterConsentText}</span>
              </label>
            )}
            {consentError && <p className="text-sm text-pink-ink" role="alert">{c.consentRequired}</p>}
            {(state === "error" || state === "tooMany") && <p className="text-sm text-pink-ink" role="alert">{state === "tooMany" ? c.tooMany : c.error}</p>}
            <button type="submit" disabled={state === "sending"} className="rounded-full bg-ink px-6 py-3 font-heading text-sm font-bold text-white disabled:opacity-60">{state === "sending" ? c.sending : submitLabel}</button>
          </form>
        )}
      </div>
    </section>
  );
}
