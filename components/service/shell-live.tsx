"use client";

import type { SpLocale } from "@/lib/service-pages";
import { spText } from "@/lib/service-text";
import { whatsappHref } from "@/lib/site";

/** The Hub did not answer. Somebody who came from an ad still gets a person. */
export function Unavailable({ locale, retry }: { locale: SpLocale; retry: () => void }) {
  const t = spText(locale);
  return (
    <div className="sp-panel sp-result">
      <h1 className="sp-h2">{t("unavailable")}</h1>
      <p>{t("unavailableText")}</p>
      <button type="button" className="sp-cta" onClick={retry}><span>{t("retry")}</span></button>
      <a className="sp-second" href={whatsappHref()}>{t("whatsapp")}</a>
    </div>
  );
}
