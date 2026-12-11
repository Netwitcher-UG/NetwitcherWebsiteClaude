import type { Metadata } from "next";
import { getHubLandingPage, type HubLandingPage } from "./hub";
import type { Locale } from "./i18n/locale";

/**
 * Campaign landing pages are managed in Witcher Hub (Landing Pages, target
 * "Website") and rendered here with the website's components. A page is
 * public once published in the Hub; `?preview=<token>` (the link from the Hub)
 * shows the latest saved version, unpublished changes included.
 */
export async function loadLandingPage(slug: string, locale: Locale, preview: string | undefined): Promise<HubLandingPage | null> {
  const page = await getHubLandingPage(slug, preview);
  if (!page) return null;
  // Arabic pages live under /ar, all others (de, en) at the root.
  return (page.language === "ar") === (locale === "ar") ? page : null;
}

export function landingPath(slug: string, locale: Locale): string {
  return `${locale === "ar" ? "/ar" : ""}/lp/${slug}`;
}

/** Indexing: only published pages without the Hub's noindex flag. Previews and channel copies stay out. */
export function landingMetadata(page: HubLandingPage | null, slug: string, locale: Locale): Metadata {
  if (!page) return { robots: { index: false, follow: false } };
  const indexable = page.published && !page.preview && !page.seo.noindex;
  return {
    title: { absolute: page.seo.title || page.title },
    description: page.seo.description || undefined,
    alternates: { canonical: landingPath(slug, locale) },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { title: page.seo.title || page.title, description: page.seo.description || undefined, ...(page.seo.ogImage && /^https:\/\//.test(page.seo.ogImage) ? { images: [page.seo.ogImage] } : {}) },
  };
}
