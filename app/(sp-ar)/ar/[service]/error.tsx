"use client";

import { Unavailable } from "@/components/service/shell-live";

export default function Error({ reset }: { reset: () => void }) {
  return <Unavailable locale="ar" retry={reset} />;
}
