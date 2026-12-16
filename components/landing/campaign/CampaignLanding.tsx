import type { CSSProperties, ReactNode } from "react";
import type { HubBlock, HubLandingPage, HubPackage, HubService } from "@/lib/hub";
import type { Locale } from "@/lib/i18n/locale";
import { withLocale } from "@/lib/i18n/locale";
import { bookingText, formatRate, formatSaleEnd, pick } from "@/lib/booking-i18n";
import { PackagePrice } from "@/components/booking/PackagePrice";
import { StickyCta } from "@/components/landing/campaign/StickyCta";
import { HeroVideo, ReelsStrip } from "@/components/landing/campaign/media";
import { captionsOf, safeMedia, type Media } from "@/lib/landing-media";
import { CampaignBooking, OpenBookingLink } from "@/components/landing/campaign/CampaignBooking";
import { PageFlags } from "@/components/landing/campaign/PageFlags";
import { LinkedCta, LinkedOffers, LinkedPanel, LinkedProvider } from "@/components/landing/campaign/Linked";
import { runningOffer, YearEndBand, type RunningOffer } from "@/components/landing/campaign/YearEndBand";
import { getProject } from "@/lib/portfolio";
import { getProjectAr } from "@/lib/portfolio.ar";

const UI = {
  de: { from: "ab", close: "Schließen", play: "Video abspielen", outputs: (n: number) => `${n} Ergebnisse`, hours: (h: string) => `${h} Std.`, choose: "Auswählen", recommended: "Empfohlen", faq: "Häufige Fragen", net: (r: string) => `Alle Preise sind Nettopreise zzgl. ${r} % MwSt. und richten sich an Unternehmen.`, offerEnds: (d: string) => `Die Angebotspreise gelten für Buchungen bis ${d} Uhr (Berliner Zeit). Danach gilt wieder der reguläre Preis.`, project: "Projekt ansehen" },
  ar: { from: "ابتداءً من", close: "إغلاق", play: "تشغيل الفيديو", outputs: (n: number) => `${n} مخرجات`, hours: (h: string) => `${h} ساعات`, choose: "اختيار", recommended: "نوصي بها", faq: "أسئلة شائعة", net: (r: string) => `جميع الأسعار موجّهة للشركات، وهي صافية ولا تشمل ضريبة القيمة المضافة (MwSt. ${r}%).`, offerEnds: (d: string) => `تسري أسعار العرض على الحجوزات حتى ${d} بتوقيت برلين، وبعدها يعود السعر الأساسي.`, project: "تفاصيل المشروع" },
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
  const ink = hex(p.textColor, "#13102E");
  return {
    "--lp-cta": hex(p.ctaColor, "#FFD02A"),
    "--lp-cta-text": hex(p.ctaTextColor, "#13102E"),
    "--lp-accent": accent,
    "--lp-accent-soft": `color-mix(in srgb, ${accent} 9%, white)`,
    "--lp-ink": ink,
    "--lp-line": `color-mix(in srgb, ${ink} 15%, white)`,
    "--lp-mute": `color-mix(in srgb, ${ink} 4%, white)`,
    // Secondary text follows the page's ink instead of the website's violet greys.
    "--color-ink-2": `color-mix(in srgb, ${ink} 82%, white)`,
    "--color-ink-3": `color-mix(in srgb, ${ink} 68%, white)`,
    "--lp-bg-from": hex(p.backgroundFrom, "#FFFFFF"),
    "--lp-bg-to": hex(p.backgroundTo, "#FFFFFF"),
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
      <span className="underline decoration-[var(--lp-cta)] decoration-[0.12em] underline-offset-[0.2em]">{highlight}</span>
      {text.slice(i + highlight.length)}
    </>
  );
}

/**
 * The campaign design: photo, plain headline, the cheapest package with its net
 * price, yellow call to action, work samples, and the booking (package + date +
 * time on one screen) inside the page. With the Hub's year-end look and a
 * running offer, a band with a countdown leads the page. Everything comes from
 * the Hub page and the live catalogue.
 */
export function CampaignLanding({ page, locale, hub: catalogue, carry, fallbackHref, whatsappHref, renderOther }: { page: HubLandingPage; locale: Locale; hub: HubService | null; carry: string; fallbackHref: string; whatsappHref: string; renderOther: (block: HubBlock, index: number) => Promise<ReactNode> | ReactNode }) {
  const ui = UI[locale];
  const linked = page.campaign;
  // A linked campaign never shows the older catalogue's packages next to its own.
  const hub = linked ? null : catalogue;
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
  const v = h.video as { src?: string; poster?: string; label?: string; autoplay?: boolean; captions?: string } | null;
  const video = v && safeMedia(v.src) ? { src: v.src, poster: safeMedia(v.poster) ? v.poster : "", label: str(v.label), autoplay: Boolean(v.autoplay), captions: captionsOf(v.captions) } : null;
  const image = h.image as { src?: string; alt?: string } | null;
  const hasMedia = Boolean(video || (image?.src && safeMedia(image.src)));
  const reelItems: Media[] = arr<Media>(reels?.props?.items).filter((m) => safeMedia(m.src)).map((m) => ({ src: m.src, poster: safeMedia(m.poster) ? m.poster : "", title: str(m.title), captions: captionsOf(m.captions), orientation: m.orientation === "horizontal" ? "horizontal" : "vertical" }));
  const dp = design?.props ?? {};
  // The seasonal look needs a real running offer: no offer, no band and no countdown.
  const saleEnds = (linked?.offers ?? []).map((o) => o.sale?.endsAt).filter((x): x is string => Boolean(x)).sort((a, b) => Date.parse(a) - Date.parse(b));
  const offer = dp.skin === "yearEnd" ? (linked ? (saleEnds.length ? { endsAt: saleEnds[0], serverNow: serverNow() } : null) : runningOffer(offered)) : null;
  const arrow = <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 -scale-x-100 rtl:scale-x-100"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const sub = lead ? pick(lead.description, locale) || [lead.durationMinutes ? ui.hours(String(Math.round((lead.durationMinutes / 60) * 10) / 10)) : null, lead.deliverableCount ? ui.outputs(lead.deliverableCount) : null].filter(Boolean).join(" · ") : "";

  // The remaining sections keep the page order (hero, design and reels are placed above).
  const rest = blocks.map((b, i) => [b, i] as const).filter(([b]) => !["hero", "design", "reels"].includes(b.type));
  const pkgBlock = blocks.find((b) => b.type === "packages")?.props;
  const offersSection = linked ? <LinkedOffers key="offers" headline={str(pkgBlock?.headline)} intro={str(pkgBlock?.intro)} heading={H2} button="mt-auto flex min-h-11 items-center justify-center rounded-[var(--lp-radius-btn)] border border-[var(--lp-ink)] px-6 py-2 text-center font-heading font-bold transition hover:bg-[var(--lp-mute)]" /> : null;

  const body = (
    <div style={campaignTheme(design)} className="nw-campaign bg-[linear-gradient(180deg,var(--lp-bg-from)_0%,var(--lp-bg-to)_100%)] pt-[72px] text-[var(--lp-ink)] lg:pt-[92px]" data-testid="campaign-page">
      <PageFlags whatsapp={dp.showWhatsApp !== false} header={dp.showHeader !== false} footer={dp.showFooter !== false} />
      {offer && <YearEndBand offer={offer} locale={locale} />}
      <section className={`mx-auto grid max-w-[1200px] gap-x-14 px-4 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_460px] lg:pb-20 lg:pt-12 ${hasMedia ? "" : "pt-8"}`}>
        <div className="min-w-0">
          <div className="flex flex-col">
            {hasMedia && (
              <figure className="relative -mx-4 sm:mx-0 sm:mt-6 lg:order-3 lg:mt-8">
                {video ? (
                  <HeroVideo video={video} closeLabel={ui.close} playLabel={ui.play} compact={Boolean(linked)} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image!.src} alt={image!.alt ?? ""} fetchPriority="high" className="aspect-video w-full object-cover object-[50%_60%] sm:rounded-[var(--lp-radius-media)] lg:aspect-video" />
                )}
                {str(h.location) && <figcaption className="absolute bottom-0 start-0 bg-[var(--lp-bg-from)] pe-4 ps-4 pt-2 text-sm font-medium text-ink-2 sm:ps-3" data-testid="hero-location">{str(h.location)}</figcaption>}
              </figure>
            )}
            <h1 className="mt-5 text-balance font-heading text-[2rem] font-bold leading-[1.3] text-[var(--lp-ink)] sm:text-[2.6rem] lg:order-1 lg:mt-0 lg:text-[3.1rem] lg:leading-[1.25]">
              <Headline text={str(h.headline)} highlight={str(h.highlight)} />
            </h1>
            {str(h.subline) && <p className="mt-2.5 max-w-[60ch] text-[1.05rem] leading-relaxed text-ink-2 lg:order-2 lg:mt-4 lg:text-[1.15rem]">{str(h.subline)}</p>}
            {lead && (
              <div data-testid="hero-offer" className="mt-5 flex items-start justify-between gap-5 border-t border-[var(--lp-line)] pt-4 lg:order-4 lg:mt-7">
                <div className="min-w-0">
                  <p className="font-heading text-[1.15rem] font-bold leading-snug">{pick(lead.name, locale)}</p>
                  {sub && <p className="mt-0.5 text-[0.95rem] leading-snug text-ink-2">{sub}</p>}
                </div>
                <div className="w-[170px] shrink-0" data-testid="hero-price">
                  {offered.length > 1 && <span className="block text-[13px] leading-tight text-ink-3">{ui.from}</span>}
                  <PackagePrice pkg={lead} locale={locale} size="text-[1.9rem]" />
                </div>
              </div>
            )}
            {linked && <div className="mt-4 border-t border-[var(--lp-line)] pt-4 lg:hidden"><LinkedPanel name="hero-offer" cta={CTA} testId="hero-cta" whatsapp={whatsappHref} /></div>}
            {!linked && ctaLabel && (
              <div className="mt-5 lg:hidden">
                {bookable ? (
                  <OpenBookingLink href={bookingHref} where="hero" className={CTA} testId="hero-cta">{ctaLabel}{arrow}</OpenBookingLink>
                ) : (
                  <a href={fallbackHref} className={CTA} data-testid="hero-cta">{ctaLabel}{arrow}</a>
                )}
              </div>
            )}
          </div>
          {reels && <ReelsStrip items={reelItems} headline={str(reels.props.headline)} closeLabel={ui.close} />}
        </div>

        {linked && (
          <aside className="hidden min-w-0 lg:block">
            <div className="sticky top-24 rounded-[var(--lp-radius-card)] border border-[var(--lp-line)] bg-white p-7"><LinkedPanel name="panel-offer" cta={CTA} whatsapp={whatsappHref} /></div>
          </aside>
        )}
        {hub && bookable && (
          <div className="min-w-0">
            <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
              <CampaignBooking
                locale={locale}
                service={hub}
                packageKeys={pkgKeys}
                initialPackage={lead?.key ?? null}
                links={{ terms: withLocale("/agb", locale), privacy: withLocale("/datenschutz", locale) }}
                landingPage={page.slug}
                closeLabel={ui.close}
                homeHref={withLocale("/", locale)}
                offer={offer}
              />
            </div>
          </div>
        )}
      </section>
      {linked && !pkgBlock && offersSection}
      {rest.map(([b, i]) => linked && b.type === "packages" ? offersSection : linked && b.type === "cta" ? (
        <section key={b.id} className="bg-[var(--lp-cta)] text-[var(--lp-cta-text)]" data-testid="section-cta">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-20">
            <div><h2 className={H2}>{str(b.props.headline)}</h2>{str(b.props.subline) && <p className="mt-2 max-w-[55ch] text-[1.05rem] leading-relaxed">{str(b.props.subline)}</p>}</div>
            <LinkedCta where="final-cta" className="flex min-h-[52px] shrink-0 items-center justify-center rounded-[var(--lp-radius-btn)] bg-[var(--lp-ink)] px-8 py-2 text-center font-heading text-[1.1rem] font-bold text-white transition hover:brightness-125" />
          </div>
        </section>
      ) : (
        <CampaignSection key={b.id} block={b} index={i} locale={locale} bookingHref={bookingHref} bookable={bookable} offered={offered} offer={offer} render={renderOther} />
      ))}
      {linked ? linked.available && dp.stickyCta !== false && (
        <>
          <div aria-hidden className="h-[76px] lg:hidden" />
          <StickyCta><LinkedCta where="sticky" className={CTA} /></StickyCta>
        </>
      ) : ctaLabel && dp.stickyCta !== false && (
        <>
          <div aria-hidden className="h-[76px] lg:hidden" />
          <StickyCta>
            {bookable ? <OpenBookingLink href={bookingHref} where="sticky" className={CTA}>{ctaLabel}{arrow}</OpenBookingLink> : <a href={fallbackHref} className={CTA}>{ctaLabel}{arrow}</a>}
          </StickyCta>
        </>
      )}
    </div>
  );
  return linked ? <LinkedProvider data={linked} locale={locale} carry={carry}>{body}</LinkedProvider> : body;
}

const serverNow = () => Date.now();
const CTA = "flex h-[52px] w-full items-center justify-center gap-2.5 rounded-[var(--lp-radius-btn,14px)] bg-[var(--lp-cta,#FFD02A)] px-6 font-heading text-[1.1rem] font-bold text-[var(--lp-cta-text,#13102E)] transition hover:brightness-95 active:scale-[0.99]";
/** Price panels side by side on wide screens, by number of packages. */
const COLUMNS: Record<number, string> = { 1: "lg:max-w-[420px]", 2: "lg:grid-cols-2", 3: "lg:grid-cols-[1fr_1.15fr_1fr]", 4: "sm:grid-cols-2 lg:grid-cols-4" };
const H2 = "text-balance font-heading text-[1.75rem] font-bold leading-tight lg:text-[2.4rem]";
const SPLIT = "grid gap-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16";

/** Optional sections in the campaign's visual language; anything else uses the website's own renderer. */
async function CampaignSection({ block, index, locale, bookingHref, bookable, offered, offer, render }: { block: HubBlock; index: number; locale: Locale; bookingHref: string; bookable: boolean; offered: HubPackage[]; offer: RunningOffer | null; render: (block: HubBlock, index: number) => Promise<ReactNode> | ReactNode }) {
  const ui = UI[locale];
  const p = block.props;
  const wrap = (children: ReactNode, testId?: string, outer = "") => <section className={outer} data-testid={testId}><div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-20">{children}</div></section>;
  const title = (t: string) => (t ? <h2 className={H2}>{t}</h2> : null);
  switch (block.type) {
    case "features": {
      const items = arr<{ title?: string; text?: string }>(p.items);
      return wrap(
        <div className={SPLIT}>
          {title(str(p.headline))}
          <dl className="divide-y divide-[var(--lp-line)] border-y border-[var(--lp-line)]">
            {items.map((it, i) => (
              <div key={i} className="grid gap-1 py-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-8">
                <dt className="font-heading text-[1.1rem] font-bold">{it.title}</dt>
                {it.text && <dd className="leading-relaxed text-ink-2">{it.text}</dd>}
              </div>
            ))}
          </dl>
        </div>,
        "section-features",
      );
    }
    case "faq": {
      const items = arr<{ question?: string; answer?: string }>(p.items);
      if (!items.length) return null;
      return wrap(
        <div className={SPLIT}>
          {title(str(p.headline) || ui.faq)}
          <div className="divide-y divide-[var(--lp-line)] border-y border-[var(--lp-line)]">
            {items.map((f) => (
              <details key={f.question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4.5 font-heading text-[1.05rem] font-bold [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </summary>
                <p className="max-w-[65ch] pb-5 leading-relaxed text-ink-2">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>,
        "section-faq",
      );
    }
    case "packages": {
      if (!offered.length) return null;
      const paid = offered.find((x) => Number(x.pricing.gross) > 0);
      const t = bookingText(locale);
      // During the year-end look the price list is the page's dark section; otherwise a quiet one.
      const dark = Boolean(offer);
      const soft = dark ? "text-white/75" : "text-ink-3";
      return wrap(
        <>
          {title(str(p.headline))}
          {str(p.intro) && <p className={`mt-2 max-w-[60ch] leading-relaxed ${dark ? "text-white/85" : "text-ink-2"}`}>{str(p.intro)}</p>}
          <ul className={`mt-8 grid gap-4 lg:items-center lg:gap-5 ${COLUMNS[Math.min(offered.length, 4)]}`}>
            {offered.map((x) => {
              // The recommended package is a solid yellow panel, taller than its neighbours; the others stay outlined.
              const top = x.highlighted;
              const text = top ? "text-[var(--lp-cta-text)]" : dark ? "text-white/85" : "text-ink-2";
              return (
                <li
                  key={x.key}
                  data-testid={`price-${x.key}`}
                  className={`flex flex-col rounded-[var(--lp-radius-card)] px-5 py-6 lg:px-7 ${top ? "bg-[var(--lp-cta)] text-[var(--lp-cta-text)] lg:py-12" : `border lg:py-8 ${dark ? "border-white/25" : "border-[var(--lp-line)] bg-white"}`}`}
                >
                  {top && <p className="mb-4 self-start rounded-[5px] bg-[var(--lp-cta-text)] px-3 py-1 font-heading text-[0.95rem] font-bold text-white" data-testid="recommended">{ui.recommended}</p>}
                  <h3 className={`font-heading font-bold leading-snug ${top ? "text-[1.55rem] lg:text-[1.8rem]" : "text-[1.3rem]"}`}>{pick(x.name, locale)}</h3>
                  <PackagePrice pkg={x} locale={locale} className="mt-3" size={top ? "text-[2.7rem] lg:text-[3.2rem]" : "text-[2.1rem]"} muted={top ? "text-[var(--lp-cta-text)]/80" : soft} />
                  {x.deliverables.length > 0 ? (
                    <ul className={`mt-4 space-y-1.5 border-t pt-4 leading-relaxed ${text} ${top ? "border-[var(--lp-cta-text)]/25 font-medium" : dark ? "border-white/20" : "border-[var(--lp-line)]"}`}>{x.deliverables.map((d, i) => <li key={i}>{pick(d, locale)}</li>)}</ul>
                  ) : (
                    <p className={`mt-4 ${text}`}>{pick(x.description, locale)}</p>
                  )}
                  {bookable && (
                    <OpenBookingLink
                      href={bookingHref.replace(/([?&])package=[^&]*/, `$1package=${encodeURIComponent(x.key)}`)}
                      where="packages"
                      pkg={x.key}
                      label={`${ui.choose}: ${pick(x.name, locale)}`}
                      className={`mt-6 flex items-center justify-center rounded-[var(--lp-radius-btn)] px-6 font-heading font-bold transition ${top ? "h-[52px] bg-[var(--lp-cta-text)] text-[1.1rem] text-white hover:opacity-90" : dark ? "h-11 border border-white/50 hover:bg-white/10" : "h-11 border border-[var(--lp-ink)] hover:bg-[var(--lp-mute)]"}`}
                    >
                      {ui.choose}
                    </OpenBookingLink>
                  )}
                </li>
              );
            })}
          </ul>
          <div className={`mt-6 max-w-[75ch] space-y-1 text-sm leading-relaxed ${soft}`}>
            {paid && <p>{ui.net(formatRate(paid.pricing.taxRatePercent))}</p>}
            {offer ? <p>{ui.offerEnds(formatSaleEnd(offer.endsAt, locale, true))}</p> : paid?.sale && <p>{t.saleUntil(formatSaleEnd(paid.sale.endsAt, locale))}</p>}
          </div>
        </>,
        "section-packages",
        dark ? "bg-[var(--lp-ink)] text-white" : "bg-[var(--lp-mute)]",
      );
    }
    case "gallery": {
      const items = arr<{ src?: string; alt?: string; caption?: string }>(p.items).filter((i) => safeMedia(i.src));
      if (!items.length) return null;
      return wrap(
        <>
          {title(str(p.headline))}
          <div className={`mt-6 grid grid-cols-2 gap-2 lg:gap-3 ${items.length >= 3 ? "lg:grid-cols-4" : ""}`}>
            {items.map((i, n) => {
              const wide = items.length % 2 === 1 && n === 0;
              return (
                <figure key={i.src} className={wide ? "relative col-span-2" : ""}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.src} alt={i.alt ?? ""} loading="lazy" className={`w-full rounded-[var(--lp-radius-media)] object-cover ${wide ? "aspect-[5/4] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full" : "aspect-[3/4]"}`} />
                  {i.caption && <figcaption className={`mt-2 text-sm text-ink-3 ${wide ? "lg:sr-only" : ""}`}>{i.caption}</figcaption>}
                </figure>
              );
            })}
          </div>
        </>,
        "section-gallery",
      );
    }
    case "portfolio": {
      const projects = arr<string>(p.projectSlugs).map((s) => (locale === "ar" ? getProjectAr(s) : getProject(s))).filter((x) => x !== undefined);
      if (!projects.length) return null;
      return wrap(
        <>
          {title(str(p.headline))}
          <div className="mt-6 space-y-12 lg:space-y-16">
            {projects.map((x) => {
              // Only figures the website's own case study already publishes, with their period.
              const shop = x.tiktokShopSection;
              return (
                <article key={x.slug} className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.cover.src} alt={x.cover.alt} loading="lazy" className="aspect-[16/10] w-full rounded-[var(--lp-radius-media)] bg-[var(--lp-mute)] object-cover" />
                  <div>
                    <h3 className="font-heading text-[1.35rem] font-bold leading-snug">{x.client}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-2">{shop ? shop.intro : x.description}</p>
                    {shop && (
                      <>
                        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--lp-line)] pt-4">
                          {shop.kpis.filter((k) => k.unit !== "percent").filter((_, i) => i % 2 === 0).slice(0, 2).map((k) => (
                            <div key={k.label} className="flex flex-col-reverse justify-end">
                              <dt className="text-sm text-ink-3">{k.label}</dt>
                              <dd className="font-heading text-[1.5rem] font-bold tabular-nums lg:text-[1.9rem]"><span dir="ltr">{new Intl.NumberFormat("de-DE").format(k.value)}</span></dd>
                            </div>
                          ))}
                        </dl>
                        <p className="mt-2 text-[13px] text-ink-3">{shop.period} (TikTok Shop)</p>
                      </>
                    )}
                    <a href={withLocale(`/portfolio/${x.slug}`, locale)} className="mt-4 inline-block font-bold underline decoration-[var(--lp-cta)] decoration-2 underline-offset-[6px]">{ui.project}</a>
                  </div>
                </article>
              );
            })}
          </div>
        </>,
        "section-portfolio",
      );
    }
    case "cta": {
      const c = p.cta as { label?: string } | null;
      return wrap(
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            {title(str(p.headline))}
            {str(p.subline) && <p className="mt-2 max-w-[55ch] text-[1.05rem] leading-relaxed">{str(p.subline)}</p>}
          </div>
          {c?.label && bookable && <OpenBookingLink href={bookingHref} where="final-cta" className="flex h-[52px] shrink-0 items-center justify-center rounded-[var(--lp-radius-btn)] bg-[var(--lp-ink)] px-8 font-heading text-[1.1rem] font-bold text-white transition hover:brightness-125">{c.label}</OpenBookingLink>}
        </div>,
        "section-cta",
        "bg-[var(--lp-cta)] text-[var(--lp-cta-text)]",
      );
    }
    case "text":
      return wrap(<div className={SPLIT}>{title(str(p.headline))}<div className="max-w-[65ch] space-y-3 text-[1.05rem] leading-relaxed text-ink-2">{str(p.body).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div></div>);
    default:
      return <>{await render(block, index)}</>;
  }
}
