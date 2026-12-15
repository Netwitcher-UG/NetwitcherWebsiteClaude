import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/blog";
import { blogPostsAr } from "@/lib/blog.ar";
import { portfolioProjects } from "@/lib/portfolio";
import { portfolioProjectsAr } from "@/lib/portfolio.ar";
import { leistungenServices } from "@/lib/services";
import { leistungenServicesAr } from "@/lib/services.ar";
import { getHubLandingRefs } from "@/lib/hub";
import { getServiceList, spPath, type SpLocale } from "@/lib/service-pages";
import { site } from "@/lib/site";

/** Jeder Eintrag bekommt via alternates.languages einen hreflang-Verweis
 *  auf die jeweils andere Sprachversion derselben Seite — beide Bäume
 *  teilen exakt dieselben Pfadsegmente (siehe lib/i18n/locale.ts), das
 *  Mapping ist daher ein reiner Präfix. */
function entry(dePath: string, opts: { lastModified?: Date; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }) {
  const arPath = dePath === "" ? "/ar" : `/ar${dePath}`;
  return {
    url: `${site.url}${dePath}`,
    lastModified: opts.lastModified ?? new Date(),
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates: { languages: { de: `${site.url}${dePath}`, ar: `${site.url}${arPath}` } },
  };
}

function entryAr(arPath: string, dePath: string, opts: { lastModified?: Date; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }) {
  return {
    url: `${site.url}/ar${arPath}`,
    lastModified: opts.lastModified ?? new Date(),
    changeFrequency: opts.changeFrequency,
    priority: opts.priority,
    alternates: { languages: { de: `${site.url}${dePath}`, ar: `${site.url}/ar${arPath}` } },
  };
}

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPaths = [
    "",
    "/leistungen",
    "/studio",
    "/portfolio",
    "/projekte",
    "/ueber-uns",
    "/produkte/fekrahub",
    "/blog",
    "/kontakt",
  ];
  const staticPages = staticPaths.map((path) =>
    entry(path, { lastModified: now, changeFrequency: "monthly", priority: path === "" ? 1 : 0.8 })
  );
  const staticPagesAr = staticPaths.map((path) =>
    entryAr(path, path, { lastModified: now, changeFrequency: "monthly", priority: path === "" ? 1 : 0.8 })
  );

  const servicePages = leistungenServices.map((s) =>
    entry(s.href, { lastModified: now, changeFrequency: "monthly", priority: 0.9 })
  );
  const servicePagesAr = leistungenServicesAr.map((s) =>
    entryAr(s.href, s.href, { lastModified: now, changeFrequency: "monthly", priority: 0.9 })
  );

  const posts = blogPosts.map((p) =>
    entry(`/blog/${p.slug}`, { lastModified: new Date(p.date), changeFrequency: "yearly", priority: 0.6 })
  );
  const postsAr = blogPostsAr.map((p) =>
    entryAr(`/blog/${p.slug}`, `/blog/${p.slug}`, { lastModified: new Date(p.date), changeFrequency: "yearly", priority: 0.6 })
  );

  const projects = portfolioProjects.map((p) =>
    entry(`/portfolio/${p.slug}`, { lastModified: now, changeFrequency: "monthly", priority: 0.8 })
  );
  const projectsAr = portfolioProjectsAr.map((p) =>
    entryAr(`/portfolio/${p.slug}`, `/portfolio/${p.slug}`, { lastModified: now, changeFrequency: "monthly", priority: 0.8 })
  );

  // Campaign pages from Witcher Hub: only published ones without noindex; drafts,
  // channel copies and booking/payment pages stay out of the sitemap.
  const landing = (await getHubLandingRefs()).filter((p) => !p.noindex).map((p) => ({
    url: `${site.url}${p.language === "ar" ? "/ar" : ""}/lp/${p.slug}`,
    lastModified: p.publishedAt ? new Date(p.publishedAt) : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Service pages from Witcher Hub: one permanent address per language. Filtered views
  // (?industry, ?package) point to it as canonical and are not listed.
  const offers = ((await getServiceList().catch(() => null))?.pages ?? []).flatMap((p) => {
    const at = (l: SpLocale) => `${site.url}${spPath(l, p.slug)}`;
    const languages = { ...Object.fromEntries(p.locales.map((l) => [l, at(l)])), ...(p.locales.includes("de") ? { "x-default": at("de") } : {}) };
    return p.locales.map((l) => ({ url: at(l), lastModified: p.updatedAt ? new Date(p.updatedAt) : now, changeFrequency: "monthly" as const, priority: 0.9, alternates: { languages } }));
  });

  return [
    ...staticPages,
    ...offers,
    ...landing,
    ...servicePages,
    ...projects,
    ...posts,
    ...staticPagesAr,
    ...servicePagesAr,
    ...projectsAr,
    ...postsAr,
  ];
}
