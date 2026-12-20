import { site } from "@/lib/site";

/**
 * WhatsApp service selector — content and loading.
 *
 * Witcher Hub is the source of truth (Website & Sales → WhatsApp). The website
 * reads the published configuration server-side from the Hub's catalogue
 * endpoint and caches it for five minutes. If the Hub is not configured or not
 * reachable, the built-in fallback below keeps the button working — it mirrors
 * the Hub's default options and is only ever a safety net.
 */

export type WaLang = "de" | "ar" | "en";
export type WaText = Partial<Record<WaLang, string>>;
export type WaOption = { key: string; icon: string; label: WaText; message: WaText; phoneNumber: string; serviceSlugs: string[] };
export type WaConfig = { enabled: boolean; greeting: WaText; options: WaOption[]; source: "hub" | "fallback" };

const phone = site.whatsappNumber;

export const FALLBACK_WHATSAPP: WaConfig = {
  enabled: true,
  source: "fallback",
  greeting: { de: "Hallo! Wie können wir dir helfen?", ar: "أهلاً وسهلاً! كيف يمكننا مساعدتك؟", en: "Hi! How can we help you?" },
  options: [
    {
      key: "foto-video", icon: "camera", phoneNumber: phone, serviceSlugs: ["foto-videoproduktion", "studio"],
      label: { de: "Foto- und Videoproduktion", ar: "التصوير وإنتاج الفيديو", en: "Photo & video production" },
      message: {
        de: "Hallo Netwitcher, ich interessiere mich für eine professionelle Foto- oder Videoproduktion in Berlin und möchte gerne mehr erfahren.",
        ar: "مرحباً Netwitcher، أرغب بالاستفسار عن خدمات التصوير وإنتاج الفيديوهات الاحترافية في برلين.",
        en: "Hi Netwitcher, I'm interested in professional photo or video production in Berlin and would like to learn more.",
      },
    },
    {
      key: "social-media", icon: "share", phoneNumber: phone, serviceSlugs: ["social-media-management"],
      label: { de: "Social Media Management", ar: "إدارة وسائل التواصل الاجتماعي", en: "Social media management" },
      message: {
        de: "Hallo Netwitcher, ich interessiere mich für Social Media Management und möchte gerne mehr erfahren.",
        ar: "مرحباً Netwitcher، أرغب بالاستفسار عن خدمة إدارة حسابات التواصل الاجتماعي.",
        en: "Hi Netwitcher, I'm interested in social media management and would like to learn more.",
      },
    },
    {
      key: "ads", icon: "target", phoneNumber: phone, serviceSlugs: ["performance-marketing"],
      label: { de: "Google, Meta & TikTok Ads", ar: "إعلانات Google وMeta وTikTok", en: "Google, Meta & TikTok ads" },
      message: {
        de: "Hallo Netwitcher, ich möchte Werbekampagnen auf Google, Meta oder TikTok schalten und würde mich gerne beraten lassen.",
        ar: "مرحباً Netwitcher، أرغب بإطلاق حملات إعلانية على Google أو Meta أو TikTok وأود الاستفسار عن خدماتكم.",
        en: "Hi Netwitcher, I'd like to run ad campaigns on Google, Meta or TikTok and would appreciate some advice.",
      },
    },
    {
      key: "web", icon: "globe", phoneNumber: phone, serviceSlugs: ["webdesign-ecommerce", "seo"],
      label: { de: "Websites & Online-Shops", ar: "المواقع والمتاجر الإلكترونية", en: "Websites & online shops" },
      message: {
        de: "Hallo Netwitcher, ich möchte eine professionelle Website oder einen Online-Shop erstellen lassen und würde mich gerne beraten lassen.",
        ar: "مرحباً Netwitcher، أرغب بإنشاء موقع إلكتروني أو متجر احترافي وأود الاستفسار عن خدماتكم.",
        en: "Hi Netwitcher, I'd like a professional website or online shop built and would appreciate some advice.",
      },
    },
    {
      key: "marketplaces", icon: "cart", phoneNumber: phone, serviceSlugs: [],
      label: { de: "TikTok Shop & Marktplatz-Management", ar: "إدارة TikTok Shop والأسواق الإلكترونية", en: "TikTok Shop & marketplace management" },
      message: {
        de: "Hallo Netwitcher, ich interessiere mich für TikTok Shop bzw. Marktplatz-Management (z. B. Amazon, Kaufland) und möchte gerne mehr erfahren.",
        ar: "مرحباً Netwitcher، أرغب بالاستفسار عن إدارة TikTok Shop والأسواق الإلكترونية مثل Amazon وKaufland.",
        en: "Hi Netwitcher, I'm interested in TikTok Shop or marketplace management (e.g. Amazon, Kaufland) and would like to learn more.",
      },
    },
    {
      key: "ai-automation", icon: "cpu", phoneNumber: phone, serviceSlugs: ["softwareentwicklung"],
      label: { de: "KI & Automatisierung", ar: "الذكاء الاصطناعي والأتمتة", en: "AI & automation" },
      message: {
        de: "Hallo Netwitcher, ich interessiere mich für KI-Lösungen und Automatisierung für mein Unternehmen und möchte gerne mehr erfahren.",
        ar: "مرحباً Netwitcher، أرغب بالاستفسار عن حلول الذكاء الاصطناعي والأتمتة لشركتي.",
        en: "Hi Netwitcher, I'm interested in AI solutions and automation for my business and would like to learn more.",
      },
    },
    {
      key: "branding", icon: "palette", phoneNumber: phone, serviceSlugs: ["branding-design", "druck-printdesign"],
      label: { de: "Branding & Design", ar: "الهوية البصرية والتصميم", en: "Branding & design" },
      message: {
        de: "Hallo Netwitcher, ich interessiere mich für Branding und Design (z. B. Logo oder Markenauftritt) und möchte gerne mehr erfahren.",
        ar: "مرحباً Netwitcher، أرغب بالاستفسار عن خدمات الهوية البصرية والتصميم مثل الشعار وهوية العلامة التجارية.",
        en: "Hi Netwitcher, I'm interested in branding and design (e.g. a logo or brand identity) and would like to learn more.",
      },
    },
    {
      key: "general", icon: "chat", phoneNumber: phone, serviceSlugs: [],
      label: { de: "Allgemeine Beratung", ar: "استشارة عامة", en: "General consultation" },
      message: {
        de: "Hallo Netwitcher, ich hätte gerne eine allgemeine Beratung zu euren Leistungen.",
        ar: "مرحباً Netwitcher، أرغب باستشارة عامة حول خدماتكم.",
        en: "Hi Netwitcher, I'd like a general consultation about your services.",
      },
    },
  ],
};

const isText = (v: unknown): v is WaText => !!v && typeof v === "object" && !Array.isArray(v);

/** Accepts only well-formed Hub data; anything else falls back. */
export function parseHubWhatsApp(raw: unknown): WaConfig | null {
  const w = (raw as { whatsapp?: unknown } | null)?.whatsapp as Record<string, unknown> | null | undefined;
  if (!w || typeof w.enabled !== "boolean" || !isText(w.greeting) || !Array.isArray(w.options)) return null;
  const options = w.options.filter(
    (o): o is WaOption => !!o && typeof o.key === "string" && isText(o.label) && isText(o.message) && typeof o.phoneNumber === "string" && /^\d{8,15}$/.test(o.phoneNumber) && Array.isArray(o.serviceSlugs),
  );
  if (options.length === 0) return null;
  return { enabled: w.enabled, greeting: w.greeting, options, source: "hub" };
}

export async function getWhatsAppConfig(): Promise<WaConfig> {
  const base = process.env.HUB_API_URL;
  const token = process.env.HUB_WEBSITE_TOKEN;
  if (!base || !token) return FALLBACK_WHATSAPP;
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}/api/public/website/catalog`, {
      headers: { authorization: `Bearer ${token}` },
      next: { revalidate: 300, tags: ["hub-catalog"] },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return FALLBACK_WHATSAPP;
    return parseHubWhatsApp(await res.json()) ?? FALLBACK_WHATSAPP;
  } catch {
    return FALLBACK_WHATSAPP;
  }
}
