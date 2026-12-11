import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { canViewLandingPage, getLandingPage } from "@/lib/landing-pages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getLandingPage(slug);
  if (!page || page.locale !== "de") return {};
  const indexable = page.status === "published" && page.index && !page.canonicalOf;
  return {
    title: { absolute: page.seo.title },
    description: page.seo.description,
    alternates: { canonical: `/lp/${page.canonicalOf ?? page.slug}` },
    robots: indexable ? undefined : { index: false, follow: true },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = getLandingPage(slug);
  if (!page || page.locale !== "de" || !canViewLandingPage(page, typeof sp.preview === "string" ? sp.preview : undefined)) notFound();
  return <LandingPage page={page} />;
}
