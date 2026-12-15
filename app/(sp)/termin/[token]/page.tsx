import type { Metadata } from "next";
import { BookingPage } from "@/components/service/manage";
import { getServiceList } from "@/lib/service-pages";

/** Personal page behind a signed link: never indexed, never sent along as a referrer. */
export const metadata: Metadata = { title: "Netwitcher", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const list = await getServiceList();
  return <BookingPage token={token} locale="de" tracking={list?.tracking ?? { meta: null, tiktok: null, ga4: null }} />;
}
