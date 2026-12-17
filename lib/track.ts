/**
 * Funnel events as a browser CustomEvent ("netwitcher:track"). Nothing leaves
 * the browser: no analytics or ad pixel is installed, so these only become
 * measurements once a consented tracker is added and listens. Purchases are
 * never sent from here — the Hub counts a sale only from Stripe's verified
 * webhook.
 */
export type TrackEvent =
  | "landing_viewed"
  | "whatsapp_service_selected"
  | "whatsapp_clicked"
  | "package_selected"
  | "booking_started"
  | "time_selected"
  | "checkout_started"
  | "consultation_submitted"
  | "video_played"
  | "video_completed"
  | "portfolio_viewed"
  | "booking_cta_clicked"
  | "availability_viewed"
  | "date_selected"
  | "no_availability"
  | "booking_failed"
  | "payment_failed";

export function track(event: TrackEvent, detail: Record<string, string> = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("netwitcher:track", { detail: { event, ...detail } }));
}
