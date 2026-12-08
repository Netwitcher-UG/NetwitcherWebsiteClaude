import type { Metadata } from "next";
import { NightHero } from "@/components/home2/NightHero";
import { Ribbon } from "@/components/home2/Ribbon";
import { Fields } from "@/components/home2/Fields";
import { Path } from "@/components/home2/Path";
import { Studio } from "@/components/home2/Studio";
import { Encore } from "@/components/home2/Encore";
import { ScrollBar } from "@/components/home2/ScrollBar";

export const metadata: Metadata = {
  title: "نتويتشر، وكالة رقمية في برلين: محتوى وإعلانات ومواقع وبرمجيات",
  description:
    "نتويتشر تصنع السحر لعلامتك التجارية: تصوير وفيديو من استوديونا الخاص في برلين، وسائل التواصل الاجتماعي والإعلانات، مواقع ومتاجر إلكترونية وبرمجيات. Magic in Every Click.",
  alternates: { canonical: "/ar" },
};

/**
 * Startseite (Arabisch). Gleiche Struktur/Komponenten wie die deutsche
 * Startseite, nur mit locale="ar" durchgereicht — siehe app/(de)/page.tsx.
 */
export default function HomePageAr() {
  return (
    <div className="bg-paper text-ink">
      <ScrollBar />
      <NightHero locale="ar" />
      <Ribbon locale="ar" />
      <Fields locale="ar" />
      <Path locale="ar" />
      <Studio locale="ar" />
      <Encore locale="ar" />
    </div>
  );
}
