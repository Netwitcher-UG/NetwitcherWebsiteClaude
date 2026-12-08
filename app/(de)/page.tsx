import type { Metadata } from "next";
import { NightHero } from "@/components/home2/NightHero";
import { Ribbon } from "@/components/home2/Ribbon";
import { Fields } from "@/components/home2/Fields";
import { Path } from "@/components/home2/Path";
import { Studio } from "@/components/home2/Studio";
import { Encore } from "@/components/home2/Encore";
import { ScrollBar } from "@/components/home2/ScrollBar";

export const metadata: Metadata = {
  title: "Netwitcher, Digital Agency Berlin: Content, Ads, Web & Software",
  description:
    "Netwitcher macht Magie aus deiner Marke: Foto & Video aus dem eigenen Studio Berlin, Social Media & Ads, Websites, Shops und Software. Magic in Every Click.",
};

/**
 * Startseite. WITCH, der Kamera-Kopf, empfängt — danach:
 * Universum (Leistungen) → Weg (Prozess) → Studio (Beweis) → Finale (CTA).
 */
export default function HomePage() {
  return (
    <div className="bg-paper text-ink">
      <ScrollBar />
      <NightHero locale="de" />
      <Ribbon locale="de" />
      <Fields locale="de" />
      <Path locale="de" />
      <Studio locale="de" />
      <Encore locale="de" />
    </div>
  );
}
