import type { Offer, SpLocale } from "./service-pages";

/** Helpers the browser may load. lib/service-pages.ts talks to the Hub and stays on the server. */

export const spPrefix = (locale: SpLocale) => (locale === "de" ? "" : `/${locale}`);
export const spPath = (locale: SpLocale, slug: string) => `${spPrefix(locale)}/${slug}`;
/** A campaign offer is gone with its last day, also from a cached copy. */
export const stillOpen = (o: Offer, now: number) => !o.campaign?.endsAt || Date.parse(o.campaign.endsAt) > now;
