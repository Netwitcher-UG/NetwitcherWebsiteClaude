import type { CSSProperties, ReactNode } from "react";
import type { HubBlock, HubLandingPage, HubPackage, HubService } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { withLocale } from "@/lib/i18n/locale";
import { formatPrice as formatMoney, pick } from "@/lib/booking-i18n";
import { StickyCta } from "@/components/landing/campaign/StickyCta";
import { HeroVideo, ReelsStrip } from "@/components/landing/campaign/media";
import { safeMedia, type Media } from "@/lib/landing-media";
import { CampaignBooking, OpenBookingLink } from "@/components/landing/campaign/CampaignBooking";
import { PageFlags } from "@/components/landing/campaign/PageFlags";

const UI = {
  de: { from: "ab", gross: "inkl. MwSt.", close: "Schließen", play: "Video abspielen", outputs: (n: number) => `${n} Ergebnisse`, hours: (h: string) => `${h} Std.`, choose: "Dieses Paket wählen", faq: "Häufige Fragen" },
  ar: { from: "ابتداءً من", gross: "شامل الضريبة", close: "إغلاق", play: "شغّل الفيديو", outputs: (n: number) => `${n} مخرجات`, hours: (h: string) => `${h} ساعة`, choose: "اختار هالباقة", faq: "أسئلة بتتكرر" },
} as const;

const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const HEX = /^#[0-9a-fA-F]{6}$/;
const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);

/** Design tokens from the page's design block, validated again here: only hex colours reach CSS. */
export function campaignTheme(design: HubBlock | undefined): CSSProperties {
  const p = design?.props ?? {};
  const radius = p.radius === "soft" ? 8 : p.radius === "pill" ? 26 : 14;
  const accent = hex(p.accentColor, "#6D3FE3");
  return {
    "--lp-cta": hex(p.ctaColor, "#FFD02A"),
    "--lp-cta-text": hex(p.ctaTextColor, "#13102E"),
    "--lp-accent": accent,
    "--lp-accent-soft": `color-mix(in srgb, ${accent} 9%, white)`,
    "--lp-ink": hex(p.textColor, "#13102E"),
    "--lp-bg-from": hex(p.backgroundFrom, "#FCFBFF"),
    "--lp-bg-to": hex(p.backgroundTo, "#F3EEFF"),
    "--lp-radius-btn": `${radius}px`,
    "--lp-radius-card": `${Math.max(8, radius)}px`,
    "--lp-radius-media": `${Math.max(10, radius + 6)}px`,
  } as CSSProperties;
}

/** The package the hero advertises: the cheapest paid one, so name, contents and "from" price describe the same package. */
export function leadPackage(packages: HubPackage[]): HubPackage | null {
  return packages.filter((p) => Number(p.pricing.gross) > 0).reduce<HubPackage | null>((m, p) => (!m || Number(p.pricing.gross) < Number(m.pricing.gross) ? p : m), null);
}

function Headline({ text, highlight }: { text: string; highlight: string }) {
  const i = highlight ? text.indexOf(highlight) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="relative inline-block whitespace-nowrap">
        {highlight}
        <svg aria-hidden="true" viewBox="0 0 200 18" preserveAspectRatio="none" className="absolute inset-x-[4%] -bottom-[0.08em] h-[0.26em] w-[92%]">
          <path d="M4 12 C 55 3, 120 2, 196 9" fill="none" stroke="var(--lp-cta,#FFD02A)" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </span>
      {text.slice(i + highlight.length)}
    </>
  );
}

/**
 * The approved campaign design: location line, headline with underline,
 * video, the cheapest package with its "from" price, yellow call to action,
 * work samples, and the booking (package + date + time on one screen) inside
 * the page. Everything comes from the Hub page and the live catalogue.
 */
export function CampaignLanding({ page, locale, hub, carry, fallbackHref, renderOther }: { page: HubLandingPage; locale: Locale; hub: HubService | null; carry: string; fallbackHref: string; renderOther: (block: HubBlock, index: number) => Promise<ReactNode> | ReactNode }) {
  const ui = UI[locale];
  const blocks = page.blocks;
  const design = blocks.find((b) => b.type === "design");
  const hero = blocks.find((b) => b.type === "hero")!;
  const h = hero.props;
  const reels = blocks.find((b) => b.type === "reels");
  const pkgKeys = arr<string>(blocks.find((b) => b.type === "packages")?.props?.packageKeys);
  const offered = (hub?.packages ?? []).filter((x) => !pkgKeys.length || pkgKeys.includes(x.key));
  const lead = h.showOffer === false ? null : leadPackage(offered);
  const bookable = Boolean(hub?.booking.bookable);
  const bookingHref = hub && bookable ? `${withLocale("/buchen", locale)}?service=${encodeURIComponent(hub.slug)}${lead ? `&package=${encodeURIComponent(lead.key)}` : ""}${carry ? `&${carry}` : ""}` : fallbackHref;
  const ctaLabel = str((h.cta as { label?: string } | null)?.label);
  const v = h.video as { src?: string; poster?: string; label?: string; autoplay?: boolean } | null;
  const video = v && safeMedia(v.src) ? { src: v.src, poster: safeMedia(v.poster) ? v.poster : "", label: str(v.label), autoplay: Boolean(v.autoplay) } : null;
  const image = h.image as { src?: string; alt?: string } | null;
  const reelItems: Media[] = arr<Media>(reels?.props?.items).filter((m) => safeMedia(m.src)).map((m) => ({ src: m.src, poster: safeMedia(m.poster) ? m.poster : "", title: str(m.title), orientation: m.orientation === "horizontal" ? "horizontal" : "vertical" }));
  const dp = design?.props ?? {};
  const cta = "flex h-[50px] w-full items-center justify-center gap-3 rounded-[var(--lp-radius-btn,14px)] bg-[var(--lp-cta,#FFD02A)] px-6 font-heading text-[1.2rem] font-extrabold text-[var(--lp-cta-text,#13102E)] shadow-[0_8px_20px_-10px_rgba(240,180,0,0.8)] transition hover:brightness-[1.03] active:scale-[0.99]";
  const arrow = <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 -scale-x-100 rtl:scale-x-100"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const sub = lead ? pick(lead.description, locale) || [lead.durationMinutes ? ui.hours(String(Math.round((lead.durationMinutes / 60) * 10) / 10)) : null, lead.deliverableCount ? ui.outputs(lead.deliverableCount) : null].filter(Boolean).join(" · ") : "";

  // The remaining sections keep the page order (hero, design and reels are placed above).
  const rest = blocks.map((b, i) => [b, i] as const).filter(([b]) => !["hero", "design", "reels"].includes(b.type));

  return (
    <div style={campaignTheme(design)} className="nw-campaign bg-[linear-gradient(180deg,var(--lp-bg-from)_0%,var(--lp-bg-to)_100%)] text-[var(--lp-ink)]" data-testid="campaign-page">
      <PageFlags whatsapp={dp.showWhatsApp !== false} header={dp.showHeader !== false} footer={dp.showFooter !== false} />
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_320px_at_85%_-5%,color-mix(in_srgb,var(--lp-accent)_12%,transparent),transparent_70%),radial-gradient(420px_300px_at_0%_40%,color-mix(in_srgb,var(--lp-accent)_8%,transparent),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1200px] gap-x-14 px-4 pb-8 pt-[92px] sm:px-6 lg:grid-cols-[minmax(0,1fr)_460px] lg:pb-20 lg:pt-36">
          <div className="min-w-0">
            {str(h.location) && (
              <p className="flex items-center gap-2 text-[1rem] font-medium text-ink-2 md:text-lg" data-testid="hero-location">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[22px] shrink-0 text-[var(--lp-accent)]"><path d="M12 2.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z" fill="currentColor" /></svg>
                {str(h.location)}
              </p>
            )}
            <h1 className="mt-3.5 text-balance font-heading text-[2.45rem] font-black leading-[1.28] tracking-tight text-[var(--lp-ink)] sm:text-5xl lg:text-[3.6rem] lg:leading-[1.2]">
              <Headline text={str(h.headline)} highlight={str(h.highlight)} />
            </h1>
            {str(h.subline) && <p className="mt-3 max-w-xl text-[1.02rem] leading-relaxed text-ink-2 lg:text-lg">{str(h.subline)}</p>}

            <div className="-mx-2 mt-6 sm:mx-0">
              {video ? (
                <HeroVideo video={video} closeLabel={ui.close} playLabel={ui.play} />
              ) : image?.src && safeMedia(image.src) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image.src} alt={image.alt ?? ""} className="aspect-[1.92/1] w-full rounded-[var(--lp-radius-media)] object-cover" />
              ) : null}
            </div>

            {lead && (
              <div data-testid="hero-offer" className="-mx-1.5 mt-5 rounded-[var(--lp-radius-media)] border-[1.5px] border-[#E3DDF2] bg-white/80 px-5 pb-3.5 pt-4 shadow-[0_10px_30px_-24px_rgba(19,16,46,0.5)] sm:mx-0">
                <p className="font-heading text-[1.55rem] font-black leading-snug">{pick(lead.name, locale)}</p>
                {sub && <p className="mt-0.5 text-[1.02rem] text-ink-2">{sub}</p>}
                <div className="mt-3 flex items-end justify-between gap-3 border-t border-[#E7E2F3] pt-2.5">
                  <span className="pb-1 leading-tight">
                    <span className="block text-[1rem] text-ink-2">{ui.from}</span>
                    <span className="block text-[11px] text-ink-3">{ui.gross}</span>
                  </span>
                  <span className="font-heading text-[2.35rem] font-black leading-none tabular-nums" dir="ltr" data-testid="hero-price">{formatMoney(lead.pricing.gross, lead.pricing.currency, locale)}</span>
                </div>
              </div>
            )}

            {ctaLabel && (
              <div className="-mx-2 mt-5 sm:mx-0 lg:hidden">
                {bookable ? (
                  <OpenBookingLink href={bookingHref} where="hero" className={cta} testId="hero-cta">
                    <span className="flex-1 text-center">{ctaLabel}</span>
                    {arrow}
                  </OpenBookingLink>
                ) : (
                  <a href={fallbackHref} className={cta} data-testid="hero-cta"><span className="flex-1 text-center">{ctaLabel}</span>{arrow}</a>
                )}
              </div>
            )}

            {reels && <ReelsStrip items={reelItems} headline={str(reels.props.headline)} closeLabel={ui.close} />}
          </div>

          {hub && bookable && (
            <div className="min-w-0">
              <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-[var(--lp-radius-lg,24px)] lg:[scrollbar-width:thin]">
                <CampaignBooking
                  locale={locale}
                  service={hub}
                  packageKeys={pkgKeys}
                  initialPackage={lead?.key ?? null}
                  links={{ terms: withLocale("/agb", locale), privacy: withLocale("/datenschutz", locale) }}
                  landingPage={page.slug}
                  closeLabel={ui.close}
                  homeHref={withLocale("/", locale)}
                />
              </div>
            </div>
          )}
        </div>
      </section>
      {rest.map(([b, i]) => (
        <CampaignSection key={b.id} block={b} index={i} locale={locale} bookingHref={bookingHref} bookable={bookable} offered={offered} render={renderOther} />
      ))}
      {ctaLabel && dp.stickyCta !== false && (
        <>
          <div aria-hidden className="h-24 lg:hidden" />
          <StickyCta>
            {bookable ? <OpenBookingLink href={bookingHref} where="sticky" className={cta}><span className="flex-1 text-center">{ctaLabel}</span>{arrow}</OpenBookingLink> : <a href={fallbackHref} className={cta}><span className="flex-1 text-center">{ctaLabel}</span>{arrow}</a>}
          </StickyCta>
        </>
      )}
    </div>
  );
}

/** Optional sections in the campaign's visual language; anything else uses the website's own renderer. */
async function CampaignSection({ block, index, locale, bookingHref, bookable, offered, render }: { block: HubBlock; index: number; locale: Locale; bookingHref: string; bookable: boolean; offered: HubPackage[]; render: (block: HubBlock, index: number) => Promise<ReactNode> | ReactNode }) {
  const ui = UI[locale];
  const p = block.props;
  const wrap = (children: ReactNode, testId?: string) => <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:py-16" data-testid={testId}>{children}</section>;
  const title = (t: string) => (t ? <h2 className="mb-6 text-balance font-heading text-[1.85rem] font-black leading-tight lg:text-[2.4rem]">{t}</h2> : null);
  const card = "rounded-[var(--lp-radius-media,20px)] border-[1.5px] border-[#E3DDF2] bg-white/85 p-5";
  switch (block.type) {
    case "features": {
      const items = arr<{ title?: string; text?: string }>(p.items);
      return wrap(<>{title(str(p.headline))}<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{items.map((it, i) => <div key={i} className={card}><span aria-hidden="true" className="mb-3 flex size-9 items-center justify-center rounded-full bg-[var(--lp-accent-soft)] text-[var(--lp-accent)]"><svg viewBox="0 0 24 24" className="size-5"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span><h3 className="font-heading text-[1.2rem] font-extrabold">{it.title}</h3>{it.text && <p className="mt-1.5 text-[0.98rem] leading-relaxed text-ink-2">{it.text}</p>}</div>)}</div></>, "section-features");
    }
    case "faq": {
      const items = arr<{ question?: string; answer?: string }>(p.items);
      if (!items.length) return null;
      return wrap(<>{title(str(p.headline) || ui.faq)}<div className="space-y-2.5">{items.map((f) => <details key={f.question} className={`group ${card} py-4`}><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-[1.05rem] font-extrabold">{f.question}<span aria-hidden="true" className="text-xl text-[var(--lp-accent)] transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 text-[0.98rem] leading-relaxed text-ink-2">{f.answer}</p></details>)}</div></>, "section-faq");
    }
    case "packages": {
      if (!offered.length) return null;
      return wrap(<>{title(str(p.headline))}{str(p.intro) && <p className="-mt-3 mb-5 text-ink-2">{str(p.intro)}</p>}<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{offered.map((x) => <div key={x.key} className={`${card} flex flex-col ${x.highlighted ? "border-2 border-[var(--lp-accent)]" : ""}`}><p className="font-heading text-[1.3rem] font-black">{pick(x.name, locale)}</p>{pick(x.description, locale) && <p className="mt-1 text-[0.98rem] text-ink-2">{pick(x.description, locale)}</p>}{x.deliverables.length > 0 && <ul className="mt-3 space-y-1 text-[0.95rem]">{x.deliverables.map((d, i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-[var(--lp-accent)]">✓</span>{pick(d, locale)}</li>)}</ul>}<p className="mt-auto pt-4 font-heading text-[1.9rem] font-black tabular-nums" dir="ltr">{formatMoney(x.pricing.gross, x.pricing.currency, locale)}</p>{bookable && <OpenBookingLink href={bookingHref.replace(/([?&])package=[^&]*/, `$1package=${encodeURIComponent(x.key)}`)} where="packages" className="mt-3 flex h-11 items-center justify-center rounded-[var(--lp-radius-btn)] border-2 border-[var(--lp-accent)] font-bold text-[var(--lp-accent)]">{ui.choose}</OpenBookingLink>}</div>)}</div></>, "section-packages");
    }
    case "cta": {
      const c = p.cta as { label?: string } | null;
      return wrap(<div className={`${card} text-center`}><h2 className="text-balance font-heading text-[1.8rem] font-black">{str(p.headline)}</h2>{str(p.subline) && <p className="mx-auto mt-2 max-w-lg text-ink-2">{str(p.subline)}</p>}{c?.label && bookable && <OpenBookingLink href={bookingHref} where="final-cta" className="mx-auto mt-5 flex h-[50px] max-w-md items-center justify-center rounded-[var(--lp-radius-btn)] bg-[var(--lp-cta)] px-6 font-heading text-[1.15rem] font-extrabold text-[var(--lp-cta-text)]">{c.label}</OpenBookingLink>}</div>, "section-cta");
    }
    case "text":
      return wrap(<div className="max-w-3xl">{title(str(p.headline))}<div className="space-y-3 text-[1.02rem] leading-relaxed text-ink-2">{str(p.body).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div></div>);
    default:
      return <>{await render(block, index)}</>;
  }
}
