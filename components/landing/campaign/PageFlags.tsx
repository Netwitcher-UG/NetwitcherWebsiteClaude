"use client";

import { useEffect } from "react";

/** Page switches from the Hub (WhatsApp, header, footer), applied while this landing page is shown. */
export function PageFlags({ whatsapp, header, footer }: { whatsapp: boolean; header: boolean; footer: boolean }) {
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.lp = "campaign";
    if (!whatsapp) d.lpWa = "off";
    if (!header) d.lpHeader = "off";
    if (!footer) d.lpFooter = "off";
    return () => {
      delete d.lp;
      delete d.lpWa;
      delete d.lpHeader;
      delete d.lpFooter;
    };
  }, [whatsapp, header, footer]);
  return null;
}
