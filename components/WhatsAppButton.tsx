import { getDict } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/locale";
import { getWhatsAppConfig } from "@/lib/whatsapp";
import { WhatsAppSelector } from "@/components/WhatsAppSelector";

/** Floating WhatsApp button: opens a service selector (content from Witcher Hub, with a built-in fallback). */
export async function WhatsAppButton({ locale = "de" }: { locale?: Locale }) {
  const t = getDict(locale);
  const config = await getWhatsAppConfig();
  return (
    <WhatsAppSelector
      config={config}
      locale={locale}
      labels={{ ariaLabel: t.whatsapp.ariaLabel, tooltip: t.whatsapp.tooltip, close: t.whatsapp.close, hint: t.whatsapp.hint, packagePrefix: t.whatsapp.packagePrefix }}
    />
  );
}
