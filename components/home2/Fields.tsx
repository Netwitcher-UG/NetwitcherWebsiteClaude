"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/Reveal";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import { withLocale, type Locale } from "@/lib/i18n/locale";

/**
 * „Fünf Farben, ein Universum" als Kartenstapel: jede Disziplin schiebt
 * sich über die vorige, die zurückliegende Karte tritt einen Schritt nach
 * hinten. Der echte 3D-Logo-Arm jeder Farbe dreht sich mit dem Scrollen.
 */

type Field = {
  color: keyof typeof ARROW_COLORS;
  bg?: string;
  title: string;
  copy: string;
  items: string[];
  href: string;
};

const FIELDS: Record<Locale, Field[]> = {
  de: [
    {
      color: "pink",
      title: "Content & Studio",
      copy: "Foto, Video und Reels aus dem eigenen Studio in Berlin. Geplant, produziert, geschnitten.",
      items: ["Produktfotografie", "Reels & Short Video", "Werbevideo", "Creative Direction"],
      href: "/studio",
    },
    {
      color: "sky",
      title: "Social & Ads",
      copy: "Wir bringen Content zu den richtigen Menschen: organisch und bezahlt.",
      items: ["Social Media Management", "Meta Ads", "TikTok Ads", "Google Ads"],
      href: "/leistungen/performance-marketing",
    },
    {
      color: "mint",
      title: "Web & Shops",
      copy: "Websites und E-Commerce, gebaut auf Anfragen.",
      items: ["Webdesign", "Landingpages", "E-Commerce"],
      href: "/leistungen/webdesign-ecommerce",
    },
    {
      color: "violet",
      title: "Software & KI",
      copy: "Individuelle Tools, Portale und Automatisierung.",
      items: ["Softwareentwicklung", "KI-Workflows", "Technischer Support"],
      href: "/leistungen/softwareentwicklung",
    },
    {
      color: "sun",
      title: "Brand & Design",
      copy: "Logo, Design-System und Print, die wiedererkennbar machen.",
      items: ["Branding", "Design-Systeme", "Print"],
      href: "/leistungen/branding-design",
    },
  ],
  ar: [
    {
      color: "pink",
      title: "المحتوى والاستوديو",
      copy: "صور وفيديوهات وريلز من استوديونا الخاص في برلين. تخطيط وإنتاج ومونتاج كامل.",
      items: ["تصوير المنتجات", "ريلز وفيديوهات قصيرة", "فيديوهات إعلانية", "الإخراج الإبداعي"],
      href: "/studio",
    },
    {
      color: "sky",
      title: "وسائل التواصل والإعلانات",
      copy: "نوصل المحتوى إلى الأشخاص المناسبين: بشكل عضوي ومدفوع.",
      items: ["إدارة وسائل التواصل الاجتماعي", "إعلانات Meta", "إعلانات TikTok", "إعلانات Google"],
      href: "/leistungen/performance-marketing",
    },
    {
      color: "mint",
      title: "مواقع ومتاجر إلكترونية",
      copy: "مواقع ومتاجر إلكترونية مبنية لتحقيق نتائج ملموسة.",
      items: ["تصميم المواقع", "صفحات هبوط", "متاجر إلكترونية"],
      href: "/leistungen/webdesign-ecommerce",
    },
    {
      color: "violet",
      title: "برمجيات وذكاء اصطناعي",
      copy: "أدوات وبوابات وأتمتة مصممة خصيصاً لاحتياجاتك.",
      items: ["تطوير البرمجيات", "أتمتة بالذكاء الاصطناعي", "الدعم الفني"],
      href: "/leistungen/softwareentwicklung",
    },
    {
      color: "sun",
      title: "الهوية البصرية والتصميم",
      copy: "شعار ونظام تصميم ومطبوعات تجعل علامتك لا تُنسى.",
      items: ["الهوية البصرية", "أنظمة التصميم", "الطباعة"],
      href: "/leistungen/branding-design",
    },
  ],
};

const BG: Record<keyof typeof ARROW_COLORS, string> = {
  pink: "#fdeef5",
  sky: "#e9f7fd",
  mint: "#e9fbf7",
  violet: "#f1ecfd",
  sun: "#fdf8e4",
};

const RGB: Record<keyof typeof ARROW_COLORS, string> = {
  pink: "244,104,168",
  sky: "15,185,242",
  mint: "46,230,200",
  violet: "139,92,246",
  sun: "245,211,61",
};

function StackCard({
  f,
  i,
  total,
  progress,
  locale,
  more,
}: {
  f: Field;
  i: number;
  total: number;
  progress: MotionValue<number>;
  locale: Locale;
  more: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const hex = ARROW_COLORS[f.color];
  const rgb = RGB[f.color];

  // Sobald die nächste Karte kommt, tritt diese zurück.
  const start = i / total;
  const scale = useTransform(progress, [start, 1], [1, 1 - (total - 1 - i) * 0.035]);
  const dim = useTransform(progress, [start, Math.min(1, start + 1.4 / total)], [0, i === total - 1 ? 0 : 0.5]);

  // Der 3D-Arm dreht sich, solange die Karte durchs Bild läuft.
  const { scrollYProgress: own } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const armRotate = useTransform(own, [0, 1], [-38, 32]);
  const armY = useTransform(own, [0, 1], [50, -40]);

  return (
    <div
      ref={ref}
      className="sticky"
      style={{ top: `calc(${88 + i * 16}px)` }}
    >
      <motion.article
        className="relative origin-top overflow-hidden rounded-[32px] border border-line-2 shadow-soft md:rounded-[40px]"
        style={reduce ? { background: BG[f.color] } : { scale, background: BG[f.color] }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `radial-gradient(60% 90% at 88% 40%, rgba(${rgb},0.3), transparent 70%), radial-gradient(40% 60% at 0% 100%, rgba(255,255,255,0.7), transparent 70%)`,
          }}
        />
        <div className="relative grid min-h-[400px] items-center gap-6 p-7 md:min-h-[440px] md:grid-cols-[1.25fr_1fr] md:p-12 lg:p-16">
          <div>
            <p className="flex items-center gap-3 font-heading text-xs font-bold uppercase tracking-[0.25em] rtl:tracking-normal text-ink-2">
              <span dir="ltr">
                0{i + 1} / 0{total}
              </span>
              <span aria-hidden="true" className="h-px w-10" style={{ background: hex }} />
            </p>
            <h3 className="mt-5 font-boxi text-[1.75rem] leading-[1.1] text-ink sm:text-4xl lg:text-5xl">
              {f.title}
            </h3>
            <p className="mt-4 max-w-md text-base leading-relaxed text-ink-2 md:text-lg">{f.copy}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {f.items.map((it) => (
                <li
                  key={it}
                  className="rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-ink-2"
                >
                  {it}
                </li>
              ))}
            </ul>
            <Link
              href={withLocale(f.href, locale)}
              className="group mt-8 inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 font-heading text-sm font-bold text-white transition-transform duration-200 hover:-translate-y-0.5 rtl:pl-3 rtl:pr-6"
            >
              {more}
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-[72deg]"
                style={{ background: hex }}
              >
                <svg width="14" height="14" viewBox="0 0 100 100" aria-hidden="true" className="rtl:-scale-x-100">
                  <path d={ARROW_PATH} fill="#150a33" transform="rotate(90 50 50)" />
                </svg>
              </span>
            </Link>
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute -right-10 top-4 w-[46%] opacity-30 md:static md:w-auto md:opacity-100 rtl:-left-10 rtl:right-auto">
            <motion.img
              src={`/brand/arrow3d-${f.color}.png`}
              alt=""
              width={420}
              height={273}
              loading="lazy"
              className="mx-auto w-full max-w-[420px] drop-shadow-[0_30px_40px_rgba(21,10,51,0.25)] will-change-transform"
              style={reduce ? undefined : { rotate: armRotate, y: armY }}
            />
          </div>
        </div>
        {/* Abdunkeln, wenn die Karte in den Stapel zurücktritt */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-paper"
          style={{ opacity: reduce ? 0 : dim }}
        />
      </motion.article>
    </div>
  );
}

export function Fields({ locale = "de" }: { locale?: Locale }) {
  const fields = FIELDS[locale];
  const isAr = locale === "ar";
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 88px", "end end"] });

  return (
    <section className="relative bg-paper pb-24 pt-16 md:pb-32 md:pt-24" aria-labelledby="universum">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="universum" className="font-boxi text-3xl leading-[1.1] text-ink md:text-6xl">
              {isAr ? (
                <>خمسة ألوان. عالم واحد.</>
              ) : (
                <>
                  FÜNF FARBEN.
                  <br />
                  EIN <span className="brand-sweep bg-clip-text text-transparent">UNIVERSUM.</span>
                </>
              )}
            </h2>
            <p className="max-w-md text-base leading-relaxed text-ink-2 md:text-lg">
              {isAr
                ? "كل ذراع من نجمتنا يمثل تخصصاً. معاً يشكلون نظاماً متكاملاً: يُصنع المحتوى، يُنشر، ويصل إلى حيث يتحول الاهتمام إلى طلبات حقيقية."
                : "Jeder Arm unseres Sterns steht für eine Disziplin. Zusammen sind sie ein System: Content entsteht, wird verbreitet und landet dort, wo aus Aufmerksamkeit Anfragen werden."}
            </p>
          </div>
        </Reveal>

        <div ref={ref} className="mt-12 space-y-6 md:mt-16 md:space-y-10">
          {fields.map((f, i) => (
            <StackCard
              key={f.title}
              f={f}
              i={i}
              total={fields.length}
              progress={scrollYProgress}
              locale={locale}
              more={isAr ? "اكتشف المزيد" : "Mehr dazu"}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
