/* eslint-disable @next/next/no-img-element -- landing media URLs are managed in the Hub and may live on any host */
import { ButtonLink } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import { BrandStar } from "@/components/brand/Logo";
import { PackageSection } from "@/components/booking/PackageSection";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import { LandingForm } from "@/components/landing/LandingForm";
import { LandingVisit } from "@/components/landing/LandingVisit";
import { FunnelReporter } from "@/components/landing/FunnelReporter";
import { getHubService, type HubBlock, type HubLandingPage } from "@/lib/hub";
import { bookingHref } from "@/lib/booking-links";
import { PackagePrice } from "@/components/booking/PackagePrice";
import { attributionQuery, type Attribution } from "@/lib/attribution";
import { withLocale, type Locale } from "@/lib/i18n/locale";
import { getProject } from "@/lib/portfolio";
import { getProjectAr } from "@/lib/portfolio.ar";
import { whatsappHref } from "@/lib/site";
import { getServiceList } from "@/lib/service-pages";
import { CompactHeader } from "@/components/site/CompactHeader";
import { CompactFooter } from "@/components/Footer";
import { chromeText } from "@/lib/i18n/chrome";
import { CampaignLanding } from "@/components/landing/campaign/CampaignLanding";

const UI = {
  de: { draft: "Vorschau – nicht öffentlich", unpublished: "Vorschau der zuletzt gespeicherten Version", request: "Jetzt anfragen", whatsapp: "Über WhatsApp beraten lassen", from: "ab", sample: "Aus unserer Arbeit", outputs: (n: number) => `${n} Ergebnisse`, hours: (h: string) => `${h} Std.` },
  ar: { draft: "معاينة – غير منشورة", unpublished: "معاينة آخر إصدار محفوظ", request: "أرسل طلبك الآن", whatsapp: "استشرنا عبر واتساب", from: "ابتداءً من", sample: "من أعمالنا", outputs: (n: number) => `${n} مخرجات`, hours: (h: string) => `${h} ساعة` },
} as const;

type Cta = { label: string; href: string; variant?: string };
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const cta = (v: unknown): Cta | null => {
  const c = v as Partial<Cta> | null;
  return c && typeof c.label === "string" && c.label ? { label: c.label, href: str(c.href) || "#anfrage", variant: str(c.variant) } : null;
};
const BOOKING = /^booking(?::([a-z0-9-]{2,60}))?$/;

/**
 * A Witcher Hub landing page rendered with the website's own components. The
 * Hub supplies copy and block order; packages, prices and booking come live
 * from the catalogue of the page's service, portfolio from the website's real
 * projects. Unknown or Hub-only blocks (newsletter, footer) are skipped; a form's newsletter opt-in is kept.
 */
export async function LandingPage({ page, locale, attribution }: { page: HubLandingPage; locale: Locale; attribution: Attribution | null }) {
  const ui = UI[locale];
  const hub = page.service ? await getHubService(page.service) : null;
  const bookable = Boolean(hub?.booking.bookable);
  // Every booking link carries the campaign parameters plus this page, so the booking is attributed without cookies.
  const carry = attributionQuery({ ...(attribution ?? { utmSource: null, utmMedium: null, utmCampaign: null, utmContent: null, utmTerm: null, clickIds: null }), landingPage: page.slug });
  const hasForm = page.blocks.some((b) => b.type === "form");
  const fallbackHref = hasForm ? "#anfrage" : `${withLocale("/kontakt", locale)}?service=${encodeURIComponent(page.title)}`;

  /** "booking" / "booking:<pkg>" → the booking flow, or the inquiry route when the service is not bookable online. */
  const resolve = (c: Cta): { href: string; label: string; external: boolean } => {
    const m = BOOKING.exec(c.href);
    if (m) return hub && bookable ? { href: bookingHref(locale, hub.slug, m[1] ?? null, carry), label: c.label, external: false } : { href: fallbackHref, label: ui.request, external: false };
    if (c.href === "#form") return { href: "#anfrage", label: c.label, external: false };
    if (c.href.startsWith("#") || c.href.startsWith("/")) return { href: c.href, label: c.label, external: false };
    return /^https:\/\//.test(c.href) ? { href: c.href, label: c.label, external: true } : { href: fallbackHref, label: c.label, external: false };
  };
  // Hero offer: the page's packages exactly as published (never a typed price) and one real work sample.
  const pkgBlock = page.blocks.find((b) => b.type === "packages");
  const pkgKeys = arr<string>(pkgBlock?.props?.packageKeys);
  const offered = (hub?.packages ?? []).filter((x) => !pkgKeys.length || pkgKeys.includes(x.key)).filter((x) => Number(x.pricing.gross) > 0);
  const cheapest = offered.reduce<(typeof offered)[number] | null>((m, x) => (!m || Number(x.pricing.gross) < Number(m.pricing.gross) ? x : m), null);
  const lead = offered.find((x) => x.highlighted) ?? cheapest;
  const portfolioSlug = arr<string>(page.blocks.find((b) => b.type === "portfolio")?.props?.projectSlugs)[0];
  const sampleProject = portfolioSlug ? (locale === "ar" ? getProjectAr(portfolioSlug) : getProject(portfolioSlug)) : undefined;
  const sample = sampleProject?.cover?.src ? { src: sampleProject.cover.src, alt: sampleProject.cover.alt, title: sampleProject.title } : null;
  const pick = (t: Record<string, string> | undefined) => (t ? t[locale] || t.de || "" : "");

  const Button = ({ c, ghost }: { c: Cta; ghost?: boolean }) => {
    const r = resolve(c);
    return <ButtonLink href={r.href} external={r.external} variant={ghost || c.variant === "secondary" ? "ghost" : "studio"}>{r.label}</ButtonLink>;
  };

  const render = async (block: HubBlock, index: number) => {
    const p = block.props;
    switch (block.type) {
      case "hero": {
        const primary = cta(p.cta);
        const secondary = cta(p.secondaryCta);
        const image = p.image as { src?: string; alt?: string } | null;
        return (
          <section key={block.id} className="relative overflow-hidden pt-10 pb-12 md:pt-20 md:pb-28">
            <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(700px 400px at 80% 0%, ${ARROW_COLORS.sun}2a, transparent 65%), radial-gradient(500px 300px at 10% 90%, ${ARROW_COLORS.violet}14, transparent 65%)` }} />
            <div className={`relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 ${image?.src ? "lg:grid-cols-[1.1fr_0.9fr]" : ""}`}>
              <Reveal>
                {str(p.eyebrow) && <p className="mb-4 font-heading text-xs font-medium uppercase tracking-[0.25em] text-ink-2">{str(p.eyebrow)}</p>}
                <h1 className="max-w-4xl text-[2rem] font-extrabold leading-[1.05] tracking-tight md:text-6xl">{str(p.headline)}</h1>
                {str(p.subline) && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-3 md:mt-7 md:text-lg">{str(p.subline)}</p>}
                {(lead || sample) && (
                  <div data-testid="hero-offer" className="mt-5 flex max-w-xl items-center gap-3 rounded-2xl border border-line bg-white/80 p-3 shadow-sm backdrop-blur md:mt-8">
                    {sample && <img src={sample.src} alt={sample.alt} title={`${ui.sample}: ${sample.title}`} className="size-16 shrink-0 rounded-xl object-cover md:size-20" />}
                    {lead && (
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-bold">{pick(lead.name)}</p>
                        <p className="text-xs text-ink-3">{[lead.durationMinutes ? ui.hours(String(Math.round((lead.durationMinutes / 60) * 10) / 10)) : null, lead.deliverableCount ? ui.outputs(lead.deliverableCount) : null].filter(Boolean).join(" · ")}</p>
                        {cheapest && <div className="mt-0.5 flex gap-1.5 text-sm"><span className="text-ink-3">{ui.from}</span><PackagePrice pkg={cheapest} locale={locale} size="text-sm" /></div>}
                      </div>
                    )}
                  </div>
                )}
                <div className="mt-6 flex flex-wrap gap-3 md:mt-10 md:gap-4">{primary && <Button c={primary} />}{secondary && <Button c={secondary} ghost />}</div>
              </Reveal>
              {image?.src && <img src={image.src} alt={image.alt ?? ""} className="w-full rounded-[24px] border border-line object-cover" />}
            </div>
          </section>
        );
      }
      case "features": {
        const items = arr<{ title?: string; text?: string }>(p.items);
        return (
          <section key={block.id} className="py-16 md:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeading eyebrow={str(p.eyebrow) || undefined} title={str(p.headline)} />
              <div className={`mt-12 grid gap-6 ${items.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
                {items.map((b, i) => (
                  <Reveal key={`${b.title}-${i}`} delay={i * 0.1}>
                    <div className="h-full rounded border border-line bg-white p-8">
                      <svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true" className="mb-5"><path d={ARROW_PATH} fill={[ARROW_COLORS.sun, ARROW_COLORS.pink, ARROW_COLORS.violet][i % 3]} transform={`rotate(${i * 72} 50 50)`} /></svg>
                      <h2 className="font-heading text-lg font-bold">{b.title}</h2>
                      {b.text && <p className="mt-3.5 text-sm leading-relaxed text-ink-3">{b.text}</p>}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );
      }
      case "services": {
        const items = arr<{ name?: string; description?: string; bullets?: string[] }>(p.items);
        return (
          <section key={block.id} className="bg-paper-2 py-16 md:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeading eyebrow={str(p.eyebrow) || undefined} title={str(p.headline)} />
              <div className="mt-12 grid gap-6 md:grid-cols-2">
                {items.map((s, i) => (
                  <div key={`${s.name}-${i}`} className="rounded border border-line bg-white p-8">
                    <h3 className="font-heading text-xl font-bold">{s.name}</h3>
                    {s.description && <p className="mt-3 text-sm leading-relaxed text-ink-3">{s.description}</p>}
                    {arr<string>(s.bullets).length > 0 && <ul className="mt-4 space-y-1.5 text-sm">{arr<string>(s.bullets).map((b) => <li key={b} className="flex gap-2"><span aria-hidden="true">✓</span>{b}</li>)}</ul>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }
      case "proof": {
        // The Hub only sends testimonials the owner marked as verified.
        const stats = arr<{ value?: string; label?: string }>(p.stats);
        const quotes = arr<{ quote?: string; name?: string; role?: string }>(p.testimonials);
        if (!stats.length && !quotes.length) return null;
        return (
          <section key={block.id} className="bg-paper-2 py-20">
            <div className="mx-auto max-w-5xl px-4 sm:px-6">
              <SectionHeading eyebrow={str(p.eyebrow) || undefined} title={str(p.headline)} />
              {stats.length > 0 && <dl className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">{stats.map((s) => <div key={`${s.value}${s.label}`}><dt className="text-xs text-ink-3">{s.label}</dt><dd className="font-heading text-3xl font-black">{s.value}</dd></div>)}</dl>}
              {quotes.length > 0 && (
                <div className="mt-10 grid gap-6 md:grid-cols-2">
                  {quotes.map((q) => (
                    <figure key={`${q.name}${q.quote?.slice(0, 20)}`} className="rounded border border-line bg-white p-7">
                      <blockquote className="text-sm leading-relaxed">{locale === "ar" ? `«${q.quote}»` : `„${q.quote}“`}</blockquote>
                      <figcaption className="mt-4 text-xs text-ink-3"><b className="text-ink">{q.name}</b>{q.role ? ` · ${q.role}` : ""}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }
      case "gallery": {
        const items = arr<{ src?: string; alt?: string; caption?: string }>(p.items).filter((i) => i.src && /^(https:\/\/|\/)/.test(i.src));
        if (!items.length) return null;
        const ratio = p.aspect === "square" ? "aspect-square" : p.aspect === "wide" ? "aspect-video" : "aspect-[9/16]";
        return (
          <section key={block.id} className="py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeading eyebrow={str(p.eyebrow) || undefined} title={str(p.headline)} />
              <div className={`mt-10 grid gap-4 ${p.aspect === "wide" ? "md:grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
                {items.map((i) => <figure key={i.src}><img src={i.src} alt={i.alt ?? ""} loading="lazy" className={`${ratio} w-full rounded-[18px] object-cover`} />{i.caption && <figcaption className="mt-2 text-xs text-ink-3">{i.caption}</figcaption>}</figure>)}
              </div>
            </div>
          </section>
        );
      }
      case "text":
        return (
          <section key={block.id} className="py-16">
            <div className={`mx-auto max-w-3xl px-4 sm:px-6 ${p.align === "center" ? "text-center" : ""}`}>
              {str(p.eyebrow) && <p className="mb-3 font-heading text-xs font-medium uppercase tracking-[0.25em] text-ink-2">{str(p.eyebrow)}</p>}
              {str(p.headline) && <h2 className="font-heading text-3xl font-black tracking-tight">{str(p.headline)}</h2>}
              <div className="mt-5 space-y-4 text-base leading-relaxed text-ink-3">{str(p.body).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
            </div>
          </section>
        );
      case "faq": {
        const items = arr<{ question?: string; answer?: string }>(p.items);
        if (!items.length) return null;
        return (
          <section key={block.id} className="py-20">
            <div className="mx-auto max-w-3xl px-4 sm:px-6">
              <SectionHeading title={str(p.headline)} />
              <div className="mt-10 space-y-4">
                {items.map((f) => (
                  <details key={f.question} className="group rounded border border-line bg-white px-6 py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-sm font-bold">{f.question}<span aria-hidden="true" className="text-ink-3 transition-transform duration-200 group-open:rotate-45">＋</span></summary>
                    <p className="mt-4 text-sm leading-relaxed text-ink-3">{f.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        );
      }
      case "offer": {
        const c = cta(p.cta);
        return (
          <section key={block.id} className="py-16">
            <div className="mx-auto max-w-3xl rounded-[24px] border-2 border-violet bg-white px-6 py-10 sm:px-10">
              {str(p.eyebrow) && <p className="mb-3 font-heading text-xs font-medium uppercase tracking-[0.25em] text-violet-ink">{str(p.eyebrow)}</p>}
              <h2 className="font-heading text-3xl font-black tracking-tight">{str(p.headline)}</h2>
              {str(p.body) && <p className="mt-4 text-ink-3">{str(p.body)}</p>}
              {arr<string>(p.bullets).length > 0 && <ul className="mt-5 space-y-2 text-sm">{arr<string>(p.bullets).map((b) => <li key={b} className="flex gap-2"><span aria-hidden="true">✓</span>{b}</li>)}</ul>}
              {c && <div className="mt-8"><Button c={c} /></div>}
              {str(p.note) && <p className="mt-4 text-xs text-ink-3">{str(p.note)}</p>}
            </div>
          </section>
        );
      }
      case "cta": {
        const c = cta(p.cta);
        return (
          <section key={block.id} className="border-t border-line py-24">
            <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
              <BrandStar size={56} className="mx-auto mb-8" />
              <h2 className="font-heading text-3xl font-black tracking-tight md:text-4xl">{str(p.headline)}</h2>
              {str(p.subline) && <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-3">{str(p.subline)}</p>}
              {c && <div className="mt-9 flex flex-wrap justify-center gap-4"><Button c={c} /></div>}
              <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-sm text-ink-3 hover:text-ink hover:underline">{ui.whatsapp}</a>
            </div>
          </section>
        );
      }
      case "packages": {
        if (!hub) return null;
        const keys = arr<string>(p.packageKeys);
        const service = keys.length ? { ...hub, packages: keys.map((k) => hub.packages.find((x) => x.key === k)).filter((x) => x !== undefined) } : hub;
        return <PackageSection key={block.id} slug={hub.slug} locale={locale} service={service} carry={carry} heading={{ eyebrow: str(p.eyebrow), title: str(p.headline), intro: str(p.intro) }} />;
      }
      case "portfolio": {
        const projects = arr<string>(p.projectSlugs).map((s) => (locale === "ar" ? getProjectAr(s) : getProject(s))).filter((x) => x !== undefined);
        if (!projects.length) return null;
        return (
          <section key={block.id} className="bg-paper-2 py-20 md:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeading eyebrow={str(p.eyebrow) || undefined} title={str(p.headline)} />
              <div className="mt-12 space-y-8">{projects.map((x, i) => <ProjectCard key={x.slug} project={x} locale={locale} reversed={i % 2 === 1} />)}</div>
            </div>
          </section>
        );
      }
      case "form": {
        const fields = arr<{ key?: string; label?: string; required?: boolean; options?: string[] }>(p.fields).filter((f) => typeof f.key === "string").map((f) => ({ key: f.key!, label: f.label || f.key!, required: Boolean(f.required), options: arr<string>(f.options) }));
        return <LandingForm key={block.id} slug={page.slug} formKey={`form-${index}`} locale={locale === "ar" ? "ar" : "de"} headline={str(p.headline)} subline={str(p.subline)} fields={fields} submitLabel={str(p.submitLabel) || ui.request} successMessage={str(p.successMessage)} consentText={str(p.consentText)} newsletterConsentText={str(p.newsletterConsentText)} preview={page.preview && !page.published} />;
      }
      default:
        return null;
    }
  };

  const languages = page.campaign ? ((await getServiceList())?.pages.find((p) => p.slug === page.campaign!.service)?.locales ?? [locale]) : [locale];

  // The approved campaign design (Hub: hero layout "campaign").
  const heroBlock = page.blocks.find((b) => b.type === "hero");
  if (heroBlock && (heroBlock.props?.layout === "campaign" || page.campaign)) {
    return (
      <>
        {page.preview && <div className="nw-preview">{page.published ? ui.unpublished : ui.draft} · v{page.version}</div>}
        {!page.preview && <><LandingVisit slug={page.slug} /><FunnelReporter slug={page.slug} /></>}
        <CampaignLanding page={page} locale={locale} hub={hub} carry={new URLSearchParams(carry).toString()} fallbackHref={fallbackHref} whatsappHref={whatsappHref()} languages={languages} renderOther={render} />
      </>
    );
  }
  const sections = await Promise.all(page.blocks.filter((b) => !["design", "reels"].includes(b.type)).map(render));
  // Mobile: the page's main action stays in reach (the first hero button). It
  // leaves the bottom-right corner to the floating WhatsApp button.
  const heroCta = cta(page.blocks.find((b) => b.type === "hero")?.props?.cta);
  const sticky = heroCta ? resolve(heroCta) : null;
  return (
    <>
      {page.preview && <div className="nw-preview">{page.published ? ui.unpublished : ui.draft} · v{page.version}</div>}
      {!page.preview && <><LandingVisit slug={page.slug} /><FunnelReporter slug={page.slug} /></>}
      <div data-chrome="compact">
        <CompactHeader locale={locale} contact={whatsappHref()} contactLabel={chromeText(locale).footer.whatsappLink} />
        {sections}
        <CompactFooter locale={locale} />
      </div>
      {sticky && (
        <>
          <div aria-hidden className="h-24 md:hidden" />
          <div data-testid="sticky-cta" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white py-3 ps-4 pe-24 md:hidden">
            <a href={sticky.href} {...(sticky.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="nw-btn w-full">
              {sticky.label}
            </a>
          </div>
        </>
      )}
    </>
  );
}
