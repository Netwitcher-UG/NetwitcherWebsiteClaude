import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import { BrandStar } from "@/components/brand/Logo";
import { PackageSection } from "@/components/booking/PackageSection";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import { getHubService } from "@/lib/hub";
import { bookingHref } from "@/lib/booking-links";
import { withLocale, type Locale } from "@/lib/i18n/locale";
import { getService } from "@/lib/services";
import { getServiceAr } from "@/lib/services.ar";
import { getProject } from "@/lib/portfolio";
import { getProjectAr } from "@/lib/portfolio.ar";
import { postalAddress, site, whatsappHref } from "@/lib/site";
import { consultationHref } from "@/lib/booking-links";

export const PRODUCTION_SLUG = "foto-videoproduktion";

/** Real client projects with photo/video work (lib/portfolio). */
const PORTFOLIO_SLUGS = ["falioun-academy", "abziel"];

/*
 * Copy rules for this page (brief + PRODUCT.md): no testimonials, ratings,
 * customer counts, guarantees, delivery promises or scarcity. Prices, revisions
 * and delivery times appear only through the Hub's published packages.
 */
const COPY = {
  de: {
    crumbs: ["Startseite", "Leistungen"],
    eyebrow: "Foto- & Videoproduktion Berlin",
    headline: "Ein Shooting. Content für Wochen.",
    sub: "Professionelle Foto- und Videoproduktion für Unternehmen, Selbstständige und Marken in Berlin.",
    primary: "Jetzt Shooting buchen",
    primaryRequest: "Shooting anfragen",
    secondary: "Unsere Arbeiten ansehen",
    benefitsTitle: "Was du bekommst",
    benefits: [
      { h: "Content für alle Kanäle", b: "Aus einem Produktionstermin entstehen Fotos, Reels und Clips in den Formaten, die du brauchst: 9:16, 1:1 und 16:9, plattformgerecht exportiert." },
      { h: "Geplant statt improvisiert", b: "Vor dem Dreh klären wir Ziel, Motive und Shotlist. So wird die Zeit am Set zu Material, das du wirklich einsetzt." },
      { h: "Studio in Berlin oder bei dir", b: "Wir produzieren in unserem eigenen Content-Studio in Berlin oder kommen zu dir: ins Restaurant, in den Laden, in die Praxis oder ins Büro." },
    ],
    deliverablesTitle: "Im Leistungsumfang",
    portfolioEyebrow: "Arbeiten",
    portfolioTitle: "Echte Projekte aus unserer Produktion",
    portfolioAll: "Ganzes Portfolio ansehen",
    industriesTitle: "Für wen wir produzieren",
    industriesIntro: "Licht, Set und Schnitt richten wir an deiner Branche und deiner Zielgruppe aus.",
    industries: ["Restaurants & Gastronomie", "Beauty & Kosmetik", "Praxen & Gesundheit", "Einzelhandel", "E-Commerce & Produktmarken", "Bildung", "Personal Branding", "Unternehmen & Corporate"],
    processTitle: "So läuft es ab",
    process: [
      { h: "Paket und Termin wählen", b: "Du wählst online ein Paket und einen freien Termin. Bei Paketen mit Online-Zahlung ist der Termin nach der Zahlung fest." },
      { h: "Briefing & Vorbereitung", b: "Wir besprechen Ziel, Motive und Ablauf und erstellen die Shotlist. Du weißt vorher, was produziert wird." },
      { h: "Produktionstermin", b: "Wir produzieren im Studio in Berlin oder bei dir vor Ort, mit professionellem Licht und Set." },
      { h: "Schnitt, Korrektur & Lieferung", b: "Du bekommst das bearbeitete Material digital. Korrekturschleifen und Lieferzeit stehen im jeweiligen Paket." },
    ],
    faqTitle: "Gut zu wissen",
    faq: [
      { q: "Muss ich selbst vor die Kamera?", a: "Nein, nur wenn du möchtest. Viele Produktionen zeigen Produkte, Räume oder Abläufe. Sollen Personen im Bild sein, planen wir das im Briefing gemeinsam." },
      { q: "Wo findet das Shooting statt?", a: "In unserem Content-Studio in Berlin oder bei dir vor Ort. Wo dein Paket produziert wird, siehst du bei der Buchung." },
      { q: "Wie bereite ich mich vor?", a: "Nach der Buchung melden wir uns für das Briefing und sagen dir, was du vorbereiten oder mitbringen solltest, zum Beispiel Produkte, Outfits oder den Zugang zu deinen Räumen." },
      { q: "Wie laufen Bearbeitung, Korrekturen und Lieferung?", a: "Wir schneiden und bearbeiten das Material und liefern es dir digital. Wie viele Korrekturschleifen enthalten sind und wann du das Material bekommst, steht im jeweiligen Paket." },
      { q: "Kann ich den Termin verschieben oder absagen?", a: "Melde dich so früh wie möglich bei uns, dann finden wir gemeinsam eine Lösung." },
    ],
    finalTitle: "Bereit für deinen Content?",
    finalText: "Wähle dein Paket und deinen Termin – oder lass dich vorher kostenlos beraten.",
    consultation: "Kostenloses Erstgespräch",
    whatsapp: "Über WhatsApp beraten lassen",
  },
  ar: {
    crumbs: ["الرئيسية", "الخدمات"],
    eyebrow: "التصوير وإنتاج الفيديو في برلين",
    headline: "جلسة تصوير واحدة. محتوى لأسابيع.",
    sub: "تصوير فوتوغرافي وإنتاج فيديو احترافي للشركات وأصحاب الأعمال الحرة والعلامات التجارية في برلين.",
    primary: "احجز جلسة التصوير الآن",
    primaryRequest: "اطلب جلسة تصوير",
    secondary: "شاهد أعمالنا",
    benefitsTitle: "ما الذي تحصل عليه",
    benefits: [
      { h: "محتوى لكل القنوات", b: "من موعد إنتاج واحد نحصل على صور وريلز ومقاطع بالمقاسات التي تحتاجها: 9:16 و1:1 و16:9، مُصدَّرة بما يناسب كل منصة." },
      { h: "تخطيط مسبق لا ارتجال", b: "قبل التصوير نحدد معك الهدف واللقطات وقائمة المشاهد، فيتحول وقت التصوير إلى مادة تستخدمها فعلاً." },
      { h: "في استوديو برلين أو في موقعك", b: "نصوّر في استوديو المحتوى الخاص بنا في برلين أو نأتي إليك: إلى المطعم أو المتجر أو العيادة أو المكتب." },
    ],
    deliverablesTitle: "ضمن نطاق الخدمة",
    portfolioEyebrow: "أعمالنا",
    portfolioTitle: "مشاريع حقيقية من إنتاجنا",
    portfolioAll: "شاهد كل الأعمال",
    industriesTitle: "لمن ننتج",
    industriesIntro: "نكيّف الإضاءة والديكور والمونتاج حسب مجالك وجمهورك.",
    industries: ["المطاعم والضيافة", "التجميل والعناية", "العيادات والصحة", "متاجر التجزئة", "التجارة الإلكترونية والعلامات التجارية", "التعليم", "العلامة الشخصية", "الشركات"],
    processTitle: "كيف تسير العملية",
    process: [
      { h: "اختر الباقة والموعد", b: "تختار باقة وموعداً متاحاً أونلاين. في الباقات المدفوعة أونلاين يصبح الموعد مؤكداً بعد الدفع." },
      { h: "الإحاطة والتحضير", b: "نناقش الهدف واللقطات وسير العمل ونعدّ قائمة المشاهد، فتعرف مسبقاً ما الذي سيتم إنتاجه." },
      { h: "موعد الإنتاج", b: "نصوّر في الاستوديو في برلين أو في موقعك، بإضاءة وديكور احترافيين." },
      { h: "المونتاج والتعديل والتسليم", b: "تستلم المواد المعالجة رقمياً. عدد جولات التعديل ومدة التسليم مذكورة في كل باقة." },
    ],
    faqTitle: "معلومات مفيدة",
    faq: [
      { q: "هل يجب أن أظهر أمام الكاميرا؟", a: "لا، فقط إذا رغبت بذلك. كثير من الإنتاجات تعرض المنتجات أو الأماكن أو سير العمل. وإن أردت ظهور أشخاص، نخطط لذلك معاً في الإحاطة." },
      { q: "أين يتم التصوير؟", a: "في استوديو المحتوى الخاص بنا في برلين أو في موقعك. ستجد مكان إنتاج باقتك عند الحجز." },
      { q: "كيف أستعد؟", a: "بعد الحجز نتواصل معك للإحاطة ونخبرك بما يجب تحضيره أو إحضاره، مثل المنتجات أو الملابس أو إمكانية الوصول إلى المكان." },
      { q: "كيف تتم المعالجة والتعديلات والتسليم؟", a: "نقوم بالمونتاج والمعالجة ونسلّمك المواد رقمياً. عدد جولات التعديل وموعد الاستلام مذكوران في كل باقة." },
      { q: "هل يمكنني تأجيل الموعد أو إلغاؤه؟", a: "تواصل معنا في أقرب وقت ممكن، وسنجد حلاً معاً." },
    ],
    finalTitle: "جاهز لمحتواك؟",
    finalText: "اختر باقتك وموعدك – أو احصل أولاً على استشارة مجانية.",
    consultation: "استشارة أولى مجانية",
    whatsapp: "استشرنا عبر واتساب",
  },
} as const;

export async function ContentProductionPage({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  const base = locale === "ar" ? getServiceAr(PRODUCTION_SLUG) : getService(PRODUCTION_SLUG);
  const hub = await getHubService(PRODUCTION_SLUG);
  const bookable = Boolean(hub?.booking.bookable);
  const accent = ARROW_COLORS.sun;
  const projects = PORTFOLIO_SLUGS.map((s) => (locale === "ar" ? getProjectAr(s) : getProject(s))).filter((p) => p !== undefined);
  const primaryHref = bookable ? bookingHref(locale, PRODUCTION_SLUG) : `${withLocale("/kontakt", locale)}?service=${encodeURIComponent("Foto- & Videoproduktion")}`;
  const faq = [...c.faq, ...(base?.faq ?? [])];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: base?.title ?? c.eyebrow,
    description: c.sub,
    serviceType: "Photo and video production",
    provider: { "@type": "ProfessionalService", name: site.name, url: site.url, address: postalAddress },
    areaServed: "Berlin",
    // Offers only from published Hub packages; never invented.
    ...(hub && hub.packages.length > 0
      ? { offers: hub.packages.map((p) => ({ "@type": "Offer", name: p.name[locale] ?? p.name.de, price: p.pricing.net, priceCurrency: p.pricing.currency, priceSpecification: { "@type": "PriceSpecification", price: p.pricing.net, priceCurrency: p.pricing.currency, valueAddedTaxIncluded: false } })) }
      : {}),
  };
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* 1 · Hero */}
      <section className="relative overflow-hidden pt-36 pb-20 md:pt-44 md:pb-28">
        <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(700px 400px at 80% 0%, ${accent}2a, transparent 65%), radial-gradient(500px 300px at 10% 90%, ${ARROW_COLORS.pink}14, transparent 65%)` }} />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <nav aria-label={locale === "ar" ? "مسار التنقل" : "Brotkrumen"} className="mb-8 text-xs text-ink-3">
              <Link href={withLocale("/", locale)} className="hover:text-ink">{c.crumbs[0]}</Link>
              <span aria-hidden="true"> / </span>
              <Link href={withLocale("/leistungen", locale)} className="hover:text-ink">{c.crumbs[1]}</Link>
              <span aria-hidden="true"> / </span>
              <span className="text-ink">{base?.navTitle}</span>
            </nav>
            <p className="mb-4 font-heading text-xs font-medium uppercase tracking-[0.25em] text-ink-2">{c.eyebrow}</p>
            <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">{c.headline}</h1>
            <p className="mt-7 max-w-2xl text-base leading-relaxed text-ink-3 md:text-lg">{c.sub}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink href={primaryHref} variant="studio">{bookable ? c.primary : c.primaryRequest}</ButtonLink>
              <ButtonLink href="#arbeiten" variant="ghost">{c.secondary}</ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2 · Benefits */}
      <section className="py-20" aria-labelledby="benefits">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading title={<span id="benefits">{c.benefitsTitle}</span>} />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {c.benefits.map((b, i) => (
              <Reveal key={b.h} delay={i * 0.1}>
                <div className="h-full rounded border border-line bg-white p-8">
                  <svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true" className="mb-5">
                    <path d={ARROW_PATH} fill={[ARROW_COLORS.sun, ARROW_COLORS.pink, ARROW_COLORS.violet][i]} transform={`rotate(${i * 72} 50 50)`} />
                  </svg>
                  <h3 className="font-heading text-lg font-bold leading-snug">{b.h}</h3>
                  <p className="mt-3.5 text-sm leading-relaxed text-ink-3">{b.b}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {base && (
            <div className="mx-auto mt-14 max-w-4xl">
              <h3 className="mb-5 text-center font-heading text-sm font-bold uppercase tracking-[0.2em] text-ink-3">{c.deliverablesTitle}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {base.deliverables.map((d) => (
                  <li key={d} className="flex items-center gap-3 rounded border border-line bg-white px-5 py-3.5 text-sm">
                    <svg width="13" height="13" viewBox="0 0 100 100" aria-hidden="true" className="shrink-0 rtl:-scale-x-100"><path d={ARROW_PATH} fill={accent} transform="rotate(90 50 50)" /></svg>
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* 3 · Real portfolio */}
      {projects.length > 0 && (
        <section id="arbeiten" className="scroll-mt-24 bg-paper-2 py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow={c.portfolioEyebrow} eyebrowColor="text-pink-ink" title={c.portfolioTitle} />
            <div className="mt-12 space-y-8">
              {projects.map((p, i) => <ProjectCard key={p.slug} project={p} locale={locale} reversed={i % 2 === 1} />)}
            </div>
            <div className="mt-10 text-center">
              <ButtonLink href={withLocale("/portfolio", locale)} variant="link">{c.portfolioAll}</ButtonLink>
            </div>
          </div>
        </section>
      )}

      {/* 4 · Industries (who we produce for — not a list of past clients) */}
      <section className="py-20 md:py-24">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <SectionHeading title={c.industriesTitle} intro={c.industriesIntro} />
          <ul className="mt-10 flex flex-wrap justify-center gap-3">
            {c.industries.map((i) => <li key={i} className="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-bold">{i}</li>)}
          </ul>
        </div>
      </section>

      {/* 6 · Packages from Witcher Hub */}
      <div className="bg-paper-2"><PackageSection slug={PRODUCTION_SLUG} locale={locale} service={hub} /></div>

      {/* 7 · Process */}
      <section className="py-20 md:py-28" aria-labelledby="process">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading title={<span id="process">{c.processTitle}</span>} />
          <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {c.process.map((s, i) => (
              <Reveal as="li" key={s.h} delay={i * 0.08}>
                <div className="h-full rounded border border-line bg-white p-7">
                  <span className="font-heading text-3xl font-black text-violet/30 tabular-nums">0{i + 1}</span>
                  <h3 className="mt-3 font-heading text-base font-bold">{s.h}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-3">{s.b}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 9 · FAQ */}
      <section className="bg-paper-2 py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading title={c.faqTitle} />
          <div className="mt-10 space-y-4">
            {faq.map((f) => (
              <details key={f.q} className="group rounded border border-line bg-white px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-sm font-bold">
                  {f.q}
                  <span aria-hidden="true" className="text-ink-3 transition-transform duration-200 group-open:rotate-45">＋</span>
                </summary>
                <p className="mt-4 text-sm leading-relaxed text-ink-3">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 10 · Final booking CTA */}
      <section className="border-t border-line py-24 md:py-32" aria-labelledby="production-cta">
        <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
          <Reveal>
            <BrandStar size={56} className="mx-auto mb-8" />
            <h2 id="production-cta" className="font-heading text-3xl font-black tracking-tight md:text-4xl">{c.finalTitle}</h2>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-ink-3">{c.finalText}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <ButtonLink href={primaryHref} variant="studio">{bookable ? c.primary : c.primaryRequest}</ButtonLink>
              <ButtonLink href={consultationHref(locale)} variant="ghost">{c.consultation}</ButtonLink>
            </div>
            <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">{c.whatsapp}</a>
          </Reveal>
        </div>
      </section>
    </>
  );
}
