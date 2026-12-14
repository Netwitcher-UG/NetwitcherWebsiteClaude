import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { landingLocaleRedirect, landingMetadata, loadLandingPage } from "@/lib/landing-pages";
import { attributionFromParams, paramsOf } from "@/lib/attribution";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const previewOf = (sp: Record<string, string | string[] | undefined>) => (typeof sp.preview === "string" ? sp.preview : undefined);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  return landingMetadata(await loadLandingPage(slug, "de", previewOf(await searchParams)), slug, "de");
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = await loadLandingPage(slug, "de", previewOf(sp));
  if (!page) {
    const elsewhere = await landingLocaleRedirect(slug, "de", sp);
    if (elsewhere) redirect(elsewhere);
    notFound();
  }
  return <LandingPage page={page} locale="de" attribution={attributionFromParams(paramsOf(sp))} />;
}
