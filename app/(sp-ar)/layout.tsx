import type { Metadata, Viewport } from "next";
import { ServiceShell } from "@/components/service/shell";
import { arabicFonts } from "@/lib/service-fonts";
import { site } from "@/lib/site";

export const metadata: Metadata = { metadataBase: new URL(process.env.WEBSITE_PUBLIC_URL ?? site.url) };
export const viewport: Viewport = { themeColor: "#fffaf3" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ServiceShell locale="ar" fonts={arabicFonts}>{children}</ServiceShell>;
}
