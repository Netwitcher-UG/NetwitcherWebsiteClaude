import { whatsappHref } from "@/lib/site";
import type { Locale } from "@/lib/i18n/locale";

/**
 * What a visitor can rely on before they book. Every line describes how the
 * booking actually works (net price, VAT and total from the Hub, Stripe checkout, email
 * confirmation, data used for the booking only); no ratings, counts or guarantees.
 */
const COPY = {
  de: {
    title: "Gut zu wissen",
    items: [
      ["Klarer Preis", "Pakete zeigen den Nettopreis. Vor dem Bezahlen siehst du MwSt. und Gesamtbetrag einzeln."],
      ["Sicher bezahlen", "Die Zahlung läuft über Stripe. Kartendaten sehen und speichern wir nicht."],
      ["Sofort Bescheid", "Du bekommst eine Bestätigung per E-Mail mit dem Termin für deinen Kalender."],
      ["Deine Daten bleiben bei der Buchung", "Wir nutzen sie nur für diesen Termin, nicht für Werbung ohne deine Zustimmung."],
    ],
    question: "Noch eine Frage? Schreib uns auf WhatsApp",
  },
  ar: {
    title: "معلومات تهمك",
    items: [
      ["سعر واضح", "أسعار الباقات صافية، وقبل الدفع ترى الضريبة والمجموع كلاً على حدة."],
      ["دفع آمن", "يتم الدفع عبر Stripe، ولا نرى بيانات بطاقتك ولا نحفظها."],
      ["تأكيد فوري", "تصلك رسالة تأكيد بالبريد الإلكتروني مع الموعد لإضافته إلى تقويمك."],
      ["بياناتك للحجز فقط", "نستخدمها لهذا الموعد فقط، ولا نرسل لك إعلانات بدون موافقتك."],
    ],
    question: "لديك سؤال؟ راسلنا على واتساب",
  },
} as const;

export function TrustPanel({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const c = COPY[locale];
  return (
    <div className={compact ? "" : "rounded border border-line bg-white p-6"}>
      <h2 className="mb-4 font-heading text-sm font-bold uppercase tracking-[0.15em] text-ink-3">{c.title}</h2>
      <ul className="space-y-3 text-sm">
        {c.items.map(([head, body]) => (
          <li key={head} className="flex gap-3">
            <span aria-hidden="true" className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint/30 text-xs font-bold text-ink">✓</span>
            <span><span className="font-bold">{head}.</span> <span className="text-ink-3">{body}</span></span>
          </li>
        ))}
      </ul>
      <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-sm font-bold text-violet-ink underline underline-offset-4">{c.question}</a>
    </div>
  );
}
