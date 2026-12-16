import type { Metadata } from "next";
import { BookingPage } from "@/components/service/manage";

/** Personal page behind a signed link: never indexed, never sent along as a referrer. */
export const metadata: Metadata = { title: "Netwitcher", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <BookingPage token={token} locale="ar" />;
}
