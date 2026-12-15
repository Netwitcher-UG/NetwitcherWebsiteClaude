import type { Metadata } from "next";
import { BookingPage } from "@/components/booking/BookingPage";

export const dynamic = "force-dynamic";

// Booking and payment pages are not indexed (one flow for all services, no unique content).
export const metadata: Metadata = { title: "Termin buchen", robots: { index: false, follow: true }, alternates: { canonical: "/buchen" } };

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <BookingPage locale="de" searchParams={searchParams} />;
}
