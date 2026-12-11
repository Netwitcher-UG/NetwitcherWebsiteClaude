import { ButtonLink } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import { BrandStar } from "@/components/brand/Logo";
import { PackageSection } from "@/components/booking/PackageSection";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import { getHubService } from "@/lib/hub";
import { bookingHref } from "@/lib/booking-links";
import { withLocale } from "@/lib/i18n/locale";
import type { LandingPageConfig } from "@/lib/landing-pages";
import { getProject } from "@/lib/portfolio";
import { getProjectAr } from "@/lib/portfolio.ar";
import { site, whatsappHref } from "@/lib/site";

const UI = {
  de: { draft: "Entwurf – nicht öffentlich", work: "Echte Projekte", consultation: "Kostenloses Erstgespräch", whatsapp: "Über WhatsApp beraten lassen", request: "Jetzt anfragen", faq: "Gut zu wissen", voices: "Kundenstimmen" },
  ar: { draft: "مسودة – غير منشورة", work: "مشاريع حقيقية", consultation: "استشارة أولى مجانية", whatsapp: "استشرنا عبر واتساب", request: "أرسل طلبك الآن", faq: "معلومات مفيدة", voices: "آراء العملاء" },
} as const;

/** The one campaign template. Everything commercial comes from the Hub via the service slug. */
export async function LandingPage({ page }: { page: LandingPageConfig }) {
  const ui = UI[page.locale];
  const hub = await getHubService(page.service);
  const bookable = Boolean(hub?.booking.bookable);
  const service = hub && page.packages.length
    ? { ...hub, packages: page.packages.map((k) => hub.packages.find((p) => p.key === k)).filter((p) => p !== undefined) }
    : hub;
  const primaryHref = bookable ? bookingHref(page.locale, page.service) : `${withLocale("/kontakt", page.locale)}?service=${encodeURIComponent(page.campaign)}`;
  const projects = page.portfolio.map((s) => (page.locale === "ar" ? getProjectAr(s) : getProject(s))).filter((p) => p !== undefined);
  const hasPackages = Boolean(service && service.packages.length);

  return (
    <>
      {page.status === "draft" && (
        <div className="fixed inset-x-0 top-0 z-[60] bg-pink py-1.5 text-center text-xs font-bold text-white">{ui.draft}</div>
      )}

      <section className="relative overflow-hidden pt-36 pb-20 md:pt-44 md:pb-28">
        <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(700px 400px at 80% 0%, ${ARROW_COLORS.sun}2a, transparent 65%), radial-gradient(500px 300px at 10% 90%, ${ARROW_COLORS.violet}14, transparent 65%)` }} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <p className="mb-4 font-heading text-xs font-medium uppercase tracking-[0.25em] text-ink-2">{page.hero.eyebrow}</p>
            <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">{page.hero.headline}</h1>
            <p className="mt-7 max-w-2xl text-base leading-relaxed text-ink-3 md:text-lg">{page.hero.sub}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink href={primaryHref} variant="studio">{bookable ? page.hero.primary : ui.request}</ButtonLink>
              {page.hero.secondary && hasPackages && <ButtonLink href="#pakete" variant="ghost">{page.hero.secondary}</ButtonLink>}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading title={page.benefits.title} />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {page.benefits.items.map((b, i) => (
              <Reveal key={b.h} delay={i * 0.1}>
                <div className="h-full rounded border border-line bg-white p-8">
                  <svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true" className="mb-5"><path d={ARROW_PATH} fill={[ARROW_COLORS.sun, ARROW_COLORS.pink, ARROW_COLORS.violet][i % 3]} transform={`rotate(${i * 72} 50 50)`} /></svg>
                  <h2 className="font-heading text-lg font-bold">{b.h}</h2>
                  <p className="mt-3.5 text-sm leading-relaxed text-ink-3">{b.b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {projects.length > 0 && (
        <section className="bg-paper-2 py-20 md:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading title={ui.work} />
            <div className="mt-12 space-y-8">{projects.map((p, i) => <ProjectCard key={p.slug} project={p} locale={page.locale} reversed={i % 2 === 1} />)}</div>
          </div>
        </section>
      )}

      <PackageSection slug={page.service} locale={page.locale} service={service} />

      {page.testimonials.length > 0 && (
        <section className="bg-paper-2 py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <SectionHeading title={ui.voices} />
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {page.testimonials.map((q) => (
                <figure key={q.name} className="rounded border border-line bg-white p-7">
                  <blockquote className="text-sm leading-relaxed">„{q.quote}“</blockquote>
                  <figcaption className="mt-4 text-xs text-ink-3"><b className="text-ink">{q.name}</b>{q.role ? ` · ${q.role}` : ""}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {page.faq.length > 0 && (
        <section className="py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading title={ui.faq} />
            <div className="mt-10 space-y-4">
              {page.faq.map((f) => (
                <details key={f.q} className="group rounded border border-line bg-white px-6 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-sm font-bold">{f.q}<span aria-hidden="true" className="text-ink-3 transition-transform duration-200 group-open:rotate-45">＋</span></summary>
                  <p className="mt-4 text-sm leading-relaxed text-ink-3">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-line py-24">
        <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
          <BrandStar size={56} className="mx-auto mb-8" />
          <h2 className="font-heading text-3xl font-black tracking-tight md:text-4xl">{page.finalCta.title}</h2>
          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-3">{page.finalCta.text}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <ButtonLink href={primaryHref} variant="studio">{bookable ? page.hero.primary : ui.request}</ButtonLink>
            <ButtonLink href={site.calendlyUrl} external variant="ghost">{ui.consultation}</ButtonLink>
          </div>
          <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-sm text-ink-3 hover:text-ink hover:underline">{ui.whatsapp}</a>
        </div>
      </section>
    </>
  );
}
