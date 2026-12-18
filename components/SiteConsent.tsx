import { getServiceList, type SpLocale } from "@/lib/service-pages";
import { spText } from "@/lib/service-text";
import { Measure } from "@/components/service/measure";

const NAMES = { meta: "Meta", tiktok: "TikTok", ga4: "Google Analytics" } as const;

/** The same question and the same answer on every public page of the website, also on campaign pages. */
export async function SiteConsent({ locale }: { locale: SpLocale }) {
  const tracking = (await getServiceList().catch(() => null))?.tracking;
  const tools = tracking ? (["meta", "tiktok", "ga4"] as const).filter((p) => tracking[p]).map((p) => NAMES[p]) : [];
  if (!tracking || !tools.length) return null;
  const t = spText(locale);
  return (
    <aside data-testid="site-consent">
      <Measure tracking={tracking} privacyHref={locale === "ar" ? "/ar/datenschutz" : "/datenschutz"} text={{ title: t("consentTitle"), text: t("consentText", { tools: tools.join(", ") }), yes: t("consentYes"), no: t("consentNo"), now: t("consentNow"), on: t("consentOn"), off: t("consentOff"), privacy: t("privacy") }} />
    </aside>
  );
}
