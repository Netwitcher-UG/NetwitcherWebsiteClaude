import type { Metadata } from "next";
import { ContentProductionPage, PRODUCTION_SLUG } from "@/components/production/ContentProductionPage";
import { getServiceAr } from "@/lib/services.ar";

// Same URL as before (it used to come from leistungen/[slug]); packages refresh every 5 minutes.
export const revalidate = 300;

export function generateMetadata(): Metadata {
  const service = getServiceAr(PRODUCTION_SLUG);
  return {
    title: service?.seo.title,
    description: service?.seo.description,
    alternates: { canonical: "/ar/leistungen/foto-videoproduktion", languages: { de: "/leistungen/foto-videoproduktion", ar: "/ar/leistungen/foto-videoproduktion" } },
  };
}

export default function Page() {
  return <ContentProductionPage locale="ar" />;
}
