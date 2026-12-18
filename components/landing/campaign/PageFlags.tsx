"use client";

import { useEffect } from "react";

/** An ad page is shown: the floating WhatsApp button steps aside where the page offers WhatsApp itself. */
export function PageFlags({ whatsapp }: { whatsapp: boolean }) {
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.lp = "campaign";
    if (!whatsapp) d.lpWa = "off";
    return () => {
      delete d.lp;
      delete d.lpWa;
    };
  }, [whatsapp]);
  return null;
}
