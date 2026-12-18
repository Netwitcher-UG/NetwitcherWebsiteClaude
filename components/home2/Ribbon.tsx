"use client";

import { useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { ARROW_COLORS, ARROW_PATH, STAR_ORDER } from "@/components/arrows";
import type { Locale } from "@/lib/i18n/locale";

/**
 * Zwei gekreuzte Laufbänder. Sie laufen von selbst und nehmen beim
 * Scrollen Fahrt auf — die Richtung folgt der Scrollrichtung.
 */

const WORDS: Record<Locale, string[]> = {
  de: ["Content", "Reels", "Ads", "Websites", "Shops", "Software", "Branding", "SEO"],
  ar: ["محتوى", "ريلز", "إعلانات", "مواقع", "متاجر", "برمجيات", "هوية بصرية", "SEO"],
};

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

function Track({
  words,
  baseVelocity,
  tone,
}: {
  words: string[];
  baseVelocity: number;
  tone: "sweep" | "glass";
}) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-25, 0, v)}%`);
  const dir = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    let move = dir.current * baseVelocity * (Math.min(delta, 50) / 1000);
    move += dir.current * move * Math.abs(f);
    baseX.set(baseX.get() + move);
  });

  return (
    <div
      dir="ltr"
      className={`overflow-hidden py-3.5 md:py-5 ${
        tone === "sweep" ? "brand-sweep text-ink" : "bg-ink text-white"
      }`}
    >
      <motion.div className="flex w-max whitespace-nowrap will-change-transform" style={{ x }}>
        {[0, 1, 2, 3].map((k) => (
          <div key={k} className="flex shrink-0 items-center" aria-hidden={k > 0}>
            {words.map((w, i) => (
              <span key={w} className="flex items-center">
                <span className="px-5 font-boxi text-2xl uppercase md:px-8 md:text-4xl">{w}</span>
                <svg width="22" height="22" viewBox="0 0 100 100" aria-hidden="true" className="md:h-7 md:w-7">
                  <path
                    d={ARROW_PATH}
                    fill={tone === "sweep" ? "#150a33" : ARROW_COLORS[STAR_ORDER[i % 5]]}
                    transform="rotate(90 50 50)"
                  />
                </svg>
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

export function Ribbon({ locale = "de" }: { locale?: Locale }) {
  const words = WORDS[locale];
  return (
    <section aria-label={locale === "ar" ? "خدماتنا" : "Unsere Disziplinen"} className="relative overflow-hidden bg-paper py-10 md:py-16">
      <div className="-mx-[4%] rotate-[-2.2deg]">
        <Track words={words} baseVelocity={-1.6} tone="sweep" />
      </div>
      <div className="-mx-[4%] -mt-3 rotate-[1.6deg] md:-mt-5">
        <Track words={[...words].reverse()} baseVelocity={1.6} tone="glass" />
      </div>
    </section>
  );
}
