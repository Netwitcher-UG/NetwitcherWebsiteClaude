import type { Metadata } from "next";
import { CancelledPage } from "@/components/booking/ReturnPages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Termin buchen", robots: { index: false, follow: false } };

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <CancelledPage locale="de" searchParams={searchParams} />;
}
