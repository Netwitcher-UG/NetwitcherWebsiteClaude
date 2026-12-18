"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/Reveal";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import type { Locale } from "@/lib/i18n/locale";

/**
 * „Vom Blick zum Klick": die Linie wird vom Scrollen gezeichnet, ein
 * Pfeil reist an ihrer Spitze mit, jede Station zündet, sobald er sie
 * erreicht.
 */

type Step = { color: keyof typeof ARROW_COLORS; title: string; copy: string };

const STEPS: Record<Locale, Step[]> = {
  de: [
    { color: "pink", title: "Auffallen", copy: "Konzept und Produktion: Fotos, Reels und Videos, die im Feed stoppen." },
    { color: "sky", title: "Verbreiten", copy: "Social Media und Ads bringen den Content zu den richtigen Menschen." },
    { color: "mint", title: "Ankommen", copy: "Website, Landingpage oder Shop: ein Ziel, das aus Besuch Absicht macht." },
    { color: "violet", title: "Bewirken", copy: "Anfragen, Termine, Verkäufe. Messbar, nicht gefühlt." },
  ],
  ar: [
    { color: "pink", title: "الإبهار", copy: "فكرة وإنتاج بصري يجذبان الانتباه أثناء التصفح." },
    { color: "sky", title: "الانتشار", copy: "وسائل التواصل الاجتماعي والإعلانات توصل المحتوى إلى الجمهور المناسب." },
    { color: "mint", title: "الوصول", copy: "موقع أو صفحة هبوط أو متجر: وجهة تحوّل الزيارة إلى نية حقيقية للشراء." },
    { color: "violet", title: "التأثير", copy: "طلبات، ومواعيد، ومبيعات. نتائج قابلة للقياس، لا مجرد انطباعات." },
  ],
};

function Station({ s, i, total, p }: { s: Step; i: number; total: number; p: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const at = i / total;
  const on = useTransform(p, [at - 0.04, at + 0.1], [0, 1]);
  const opacity = useTransform(on, [0, 1], [0.28, 1]);
  const y = useTransform(on, [0, 1], [18, 0]);
  const dot = useTransform(on, [0, 1], [0.55, 1]);
  const hex = ARROW_COLORS[s.color];
  const halo = useTransform(on, (v) => `0 0 ${v * 34}px ${hex}88`);

  return (
    <motion.li
      className="relative ps-14 md:ps-0 md:pt-16"
      style={reduce ? undefined : { y }}
    >
      <motion.span
        aria-hidden="true"
        className="absolute start-0 top-0 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white md:top-0"
        style={reduce ? undefined : { scale: dot, boxShadow: halo }}
      >
        <svg width="22" height="22" viewBox="0 0 100 100" className="rtl:-scale-x-100">
          <path d={ARROW_PATH} fill={hex} transform="rotate(90 50 50)" />
        </svg>
      </motion.span>
      <p dir="ltr" className="font-boxi text-5xl leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(21,10,51,0.55)] md:text-7xl rtl:text-right">
        0{i + 1}
      </p>
      <h3 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-ink">{s.title}</h3>
      <p className="mt-2.5 max-w-[19rem] text-[15px] leading-relaxed text-ink-2">{s.copy}</p>
    </motion.li>
  );
}

export function Path({ locale = "de" }: { locale?: Locale }) {
  const reduce = useReducedMotion();
  const isAr = locale === "ar";
  const steps = STEPS[locale];
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 82%", "end 55%"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.5 });
  const travel = useTransform(p, (v) => `${(isAr ? -1 : 1) * v * 100}%`);

  return (
    <section className="relative overflow-hidden bg-paper-2 py-24 md:py-36" aria-labelledby="journey">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ink/10 to-transparent"
      />
      <div className="mx-auto max-w-[1500px] px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="journey" className="font-boxi text-3xl leading-[1.1] text-ink md:text-6xl">
              {isAr ? (
                <>من النظرة إلى النقرة.</>
              ) : (
                <>
                  VOM BLICK
                  <br />
                  ZUM KLICK.
                </>
              )}
            </h2>
            <p className="max-w-sm text-base leading-relaxed text-ink-2 md:text-lg">
              {isAr
                ? "لا تشتت، بل مسار واحد. كل خدمة تبني على التي تليها."
                : "Kein Bauchladen, ein Weg. Jede Leistung zahlt auf die nächste Station ein."}
            </p>
          </div>
        </Reveal>

        <div ref={ref} className="relative mt-14 md:mt-20">
          {/* Schiene + gezeichnete Linie: mobil senkrecht, ab md waagerecht */}
          <div aria-hidden="true" className="absolute bottom-6 start-[21px] top-6 w-[3px] rounded-full bg-ink/10 md:hidden">
            <motion.div
              className="h-full w-full origin-top rounded-full bg-gradient-to-b from-pink via-sky to-violet"
              style={{ scaleY: reduce ? 1 : p }}
            />
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 top-[21px] hidden h-[3px] rounded-full bg-ink/10 md:block">
            <motion.div
              className="brand-sweep h-full w-full origin-left rounded-full rtl:origin-right"
              style={reduce ? undefined : { scaleX: p }}
            />
            {!reduce && (
              <motion.div className="absolute inset-x-0 top-1/2" style={{ x: travel }}>
                <span className="absolute start-0 top-0 -mt-[13px] -ms-[13px] flex h-[26px] w-[26px] items-center justify-center rounded-full bg-ink shadow-[0_0_24px_rgba(139,92,246,0.7)]">
                  <svg width="14" height="14" viewBox="0 0 100 100" className="rtl:-scale-x-100">
                    <path d={ARROW_PATH} fill="#ffffff" transform="rotate(90 50 50)" />
                  </svg>
                </span>
              </motion.div>
            )}
          </div>

          <ol className="grid gap-12 md:grid-cols-4 md:gap-8">
            {steps.map((s, i) => (
              <Station key={s.title} s={s} i={i} total={steps.length} p={p} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
