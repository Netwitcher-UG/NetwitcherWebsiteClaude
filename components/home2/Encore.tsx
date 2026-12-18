"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { BrandWordmark } from "@/components/brand/Logo";
import { ARROW_PATH } from "@/components/arrows";
import { withLocale, type Locale } from "@/lib/i18n/locale";

/**
 * Finale: die fünf Arme fliegen beim Scrollen von aussen zusammen und
 * bilden den Stern. Danach ein Satz, ein magnetischer Klick.
 */

// Exakter Arm des offiziellen Sterns (siehe components/brand/Logo.tsx).
const ARM =
  "M546.76 440.83L546.76 472.71C546.76 483.87 534.27 490.47 525.05 484.18L464.39 442.82C459.67 439.60 453.46 439.60 448.74 442.81L388.00 484.20C378.78 490.49 366.29 483.88 366.29 472.72L366.29 440.83C366.29 436.24 368.56 431.94 372.36 429.35L448.74 377.31C453.46 374.09 459.67 374.09 464.39 377.31L540.70 429.35C544.49 431.94 546.76 436.24 546.76 440.83Z";
const ARMS = ["#F5D33D", "#0FB9F2", "#2EE6C8", "#8B5CF6", "#F468A8"];

function Arm({ color, i, p }: { color: string; i: number; p: MotionValue<number> }) {
  // Gestaffelt: jeder Arm landet etwas später.
  const from = i * 0.09;
  const y = useTransform(p, [from, from + 0.6], [150, 0], { clamp: true });
  const opacity = useTransform(p, [from, from + 0.25], [0, 1]);
  return (
    <g transform={`translate(100 100) rotate(${i * 72})`}>
      <motion.g style={{ y, opacity }}>
        <g transform="translate(0 65.5) scale(0.46)">
          <path transform="translate(-456.53 -432.29)" d={ARM} fill={color} />
        </g>
      </motion.g>
    </g>
  );
}

function MagneticLink({ href, children }: { href: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18 });
  return (
    <motion.div
      className="inline-block p-4"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.3);
        y.set((e.clientY - r.top - r.height / 2) * 0.3);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <Link
        href={href}
        className="cta-glow group inline-flex items-center gap-4 rounded-full bg-ink py-4 pl-9 pr-4 font-heading text-base font-bold text-white transition-colors duration-200 hover:bg-ink-2 md:text-lg rtl:pl-4 rtl:pr-9"
      >
        {children}
        <span className="brand-sweep flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-500 group-hover:rotate-[144deg]">
          <svg width="18" height="18" viewBox="0 0 100 100" aria-hidden="true" className="rtl:-scale-x-100">
            <path d={ARROW_PATH} fill="#150a33" transform="rotate(90 50 50)" />
          </svg>
        </span>
      </Link>
    </motion.div>
  );
}

export function Encore({ locale = "de" }: { locale?: Locale }) {
  const reduce = useReducedMotion();
  const isAr = locale === "ar";
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "center 55%"] });
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 20, mass: 0.6 });
  const one = useMotionValue(1);
  const spin = useTransform(p, [0, 1], [-90, 0]);
  const halo = useTransform(p, [0.6, 1], [0, 1]);
  const copyO = useTransform(p, [0.55, 0.95], [0, 1]);
  const copyY = useTransform(p, [0.55, 0.95], [28, 0]);

  return (
    <section className="relative bg-paper px-4 pb-24 pt-4 sm:px-6 md:pb-32" aria-labelledby="finale">
      <div
        ref={ref}
        className="relative mx-auto max-w-[1560px] overflow-hidden rounded-[32px] border border-line-2 bg-white px-6 shadow-soft pb-28 pt-20 text-center md:rounded-[48px] md:pb-44 md:pt-28"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(45% 55% at 12% 100%, rgba(244,104,168,0.20), transparent 70%), radial-gradient(45% 55% at 88% 100%, rgba(15,185,242,0.18), transparent 70%), radial-gradient(50% 60% at 50% 0%, rgba(139,92,246,0.18), transparent 70%)",
          }}
        />

        <div className="relative mx-auto h-[150px] w-[150px] md:h-[210px] md:w-[210px]">
          <motion.div
            aria-hidden="true"
            className="absolute inset-[-45%] rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.28),transparent)]"
            style={{ opacity: reduce ? 1 : halo }}
          />
          <motion.svg
            viewBox="0 0 200 200"
            aria-hidden="true"
            className="relative h-full w-full overflow-visible"
            style={reduce ? undefined : { rotate: spin }}
          >
            {ARMS.map((c, i) => (
              <Arm key={c} color={c} i={i} p={reduce ? one : p} />
            ))}
          </motion.svg>
        </div>

        <motion.div className="relative" style={reduce ? undefined : { opacity: copyO, y: copyY }}>
          <h2
            id="finale"
            className="mx-auto mt-10 max-w-5xl font-boxi text-3xl leading-[1.1] text-ink sm:text-5xl lg:text-7xl"
          >
            {isAr ? (
              <>
                علامتك تستحق <span className="brand-sweep sweep-shimmer bg-clip-text text-transparent">السحر.</span>
              </>
            ) : (
              <>
                DEINE MARKE HAT
                <br />
                <span className="brand-sweep sweep-shimmer bg-clip-text text-transparent">MAGIE</span> VERDIENT.
              </>
            )}
          </h2>
          <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-ink-2">
            {isAr
              ? "أخبرنا في ثلاث خطوات بسيطة عمّا تحتاجه، ونرد عليك خلال يوم عمل واحد."
              : "Erzähl uns in drei kurzen Schritten, was ansteht. Antwort innerhalb eines Werktags."}
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            <MagneticLink href={withLocale("/kontakt", locale)}>
              {isAr ? "ابدأ مشروعك" : "Projekt starten"}
            </MagneticLink>
            <Link
              href={withLocale("/kontakt#termin", locale)}
              className="font-heading text-sm font-bold text-ink-2 underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {isAr ? "احجز مكالمة تعارف" : "Erstgespräch buchen"}
            </Link>
          </div>
        </motion.div>

        {/* Schriftzug als Bühnenboden */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-[3%] flex justify-center opacity-[0.05]" dir="ltr">
          <BrandWordmark height={150} className="h-auto w-[92%] text-ink" />
        </div>
      </div>
    </section>
  );
}
