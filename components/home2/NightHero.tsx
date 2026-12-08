"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ButtonLink } from "@/components/Button";
import { BrandStar } from "@/components/brand/Logo";
import { ARROW_COLORS, ARROW_PATH } from "@/components/arrows";
import { HeroStage } from "@/components/mascot/HeroStage";
import { withLocale, type Locale } from "@/lib/i18n/locale";

/**
 * Nachtbühne-Hero: die Überschrift baut sich Wort für Wort auf, dahinter
 * atmet ein Polarlicht in den fünf Markenfarben. WITCH steht darunter auf
 * einer Bühne, die sich beim Scrollen aus der Schräge aufrichtet.
 */

const ease = [0.22, 1, 0.36, 1] as const;

type Word = { t: string; sweep?: boolean };

const LINES: Record<Locale, Word[][]> = {
  de: [
    [{ t: "WIR" }, { t: "MACHEN" }],
    [{ t: "MAGIE", sweep: true }, { t: "AUS" }],
    [{ t: "DEINER" }, { t: "MARKE." }],
  ],
  ar: [
    [{ t: "نصنع" }, { t: "السحر", sweep: true }],
    [{ t: "لعلامتك" }, { t: "التجارية." }],
  ],
};

const CHIPS: Record<Locale, { color: keyof typeof ARROW_COLORS; label: string; href: string; pos: string; dur: number }[]> = {
  de: [
    { color: "pink", label: "Content & Studio", href: "/studio", pos: "left-[5%] top-[20%]", dur: 5.4 },
    { color: "sky", label: "Social & Ads", href: "/leistungen/performance-marketing", pos: "left-[9%] top-[52%]", dur: 6.2 },
    { color: "mint", label: "Web & Shops", href: "/leistungen/webdesign-ecommerce", pos: "right-[6%] top-[16%]", dur: 5.8 },
    { color: "violet", label: "Software & KI", href: "/leistungen/softwareentwicklung", pos: "right-[10%] top-[46%]", dur: 6.6 },
    { color: "sun", label: "Brand & Design", href: "/leistungen/branding-design", pos: "right-[5%] top-[72%]", dur: 5.1 },
  ],
  ar: [
    { color: "pink", label: "المحتوى والاستوديو", href: "/studio", pos: "right-[5%] top-[20%]", dur: 5.4 },
    { color: "sky", label: "التواصل والإعلانات", href: "/leistungen/performance-marketing", pos: "right-[9%] top-[52%]", dur: 6.2 },
    { color: "mint", label: "مواقع ومتاجر", href: "/leistungen/webdesign-ecommerce", pos: "left-[6%] top-[16%]", dur: 5.8 },
    { color: "violet", label: "برمجيات وذكاء اصطناعي", href: "/leistungen/softwareentwicklung", pos: "left-[10%] top-[46%]", dur: 6.6 },
    { color: "sun", label: "الهوية والتصميم", href: "/leistungen/branding-design", pos: "left-[5%] top-[72%]", dur: 5.1 },
  ],
};

// Feste Positionen statt Zufall: identisch auf Server und Client.
const DUST = [
  { c: "pink", x: 6, y: 22, s: 20, d: 9, r: -20 },
  { c: "sky", x: 16, y: 58, s: 13, d: 12, r: 40 },
  { c: "mint", x: 88, y: 18, s: 17, d: 10, r: 110 },
  { c: "sun", x: 93, y: 50, s: 12, d: 13, r: -70 },
  { c: "violet", x: 78, y: 36, s: 22, d: 11, r: 160 },
  { c: "sun", x: 26, y: 12, s: 11, d: 14, r: 15 },
  { c: "mint", x: 4, y: 44, s: 12, d: 15, r: 200 },
  { c: "pink", x: 70, y: 9, s: 10, d: 12, r: -130 },
] as const;

export function NightHero({ locale = "de" }: { locale?: Locale }) {
  const reduce = useReducedMotion();
  const isAr = locale === "ar";
  const L = (href: string) => withLocale(href, locale);
  const stageRef = useRef<HTMLDivElement>(null);

  // Bühne richtet sich auf, während sie ins Bild fährt.
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ["start end", "start 18%"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.6 });
  const rotateX = useTransform(p, [0, 1], [16, 0]);
  const scale = useTransform(p, [0, 1], [0.88, 1]);
  const glowOpacity = useTransform(p, [0, 1], [0.35, 1]);

  let wordIndex = 0;

  return (
    <section
      className="relative overflow-hidden bg-paper pt-28 md:pt-36"
      aria-label={isAr ? "نتويتشر، وكالة رقمية في برلين" : "Netwitcher, Digital Agency Berlin"}
    >
      {/* Polarlicht */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {[
          { c: "139,92,246", a: 0.3, cls: "left-[-12%] top-[-18%] h-[70vw] w-[70vw] max-h-[900px] max-w-[900px]", x: [0, 70, -30, 0], y: [0, 40, 80, 0], d: 19 },
          { c: "244,104,168", a: 0.24, cls: "right-[-16%] top-[2%] h-[60vw] w-[60vw] max-h-[760px] max-w-[760px]", x: [0, -60, 20, 0], y: [0, 70, -20, 0], d: 23 },
          { c: "15,185,242", a: 0.2, cls: "left-[24%] top-[34%] h-[56vw] w-[56vw] max-h-[720px] max-w-[720px]", x: [0, 50, -60, 0], y: [0, -50, 30, 0], d: 27 },
        ].map((b, i) => (
          <motion.div
            key={i}
            className={`absolute rounded-full ${b.cls}`}
            style={{ background: `radial-gradient(closest-side, rgba(${b.c},${b.a}), transparent)` }}
            animate={reduce ? undefined : { x: b.x, y: b.y, scale: [1, 1.12, 0.94, 1] }}
            transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
        <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(21,10,51,0.14)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_60%_at_50%_30%,#000,transparent)]" />
      </div>

      {/* Sternenstaub: kleine Logo-Arme treiben durchs Bild */}
      {!reduce && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 hidden h-[760px] md:block">
          {DUST.map((a, i) => (
            <motion.svg
              key={i}
              width={a.s}
              height={a.s}
              viewBox="0 0 100 100"
              className="absolute"
              style={{ left: `${a.x}%`, top: `${a.y}%` }}
              initial={{ opacity: 0, rotate: a.r }}
              animate={{ opacity: [0, 0.9, 0.9, 0], y: [30, -50], rotate: [a.r, a.r + 60] }}
              transition={{ duration: a.d, repeat: Infinity, delay: i * 0.9, ease: "linear", times: [0, 0.15, 0.8, 1] }}
            >
              <path d={ARROW_PATH} fill={ARROW_COLORS[a.c]} />
            </motion.svg>
          ))}
        </div>
      )}

      <div className="relative mx-auto max-w-[1500px] px-5 text-center sm:px-8">
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="mx-auto inline-flex items-center gap-2.5 rounded-full border border-line bg-white/70 py-1.5 pl-2 pr-4 font-heading text-[11px] font-bold uppercase tracking-[0.26em] text-ink-3 shadow-soft backdrop-blur-sm rtl:pl-4 rtl:pr-2 rtl:tracking-normal"
        >
          <motion.span
            className="inline-flex"
            animate={reduce ? undefined : { rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          >
            <BrandStar size={20} />
          </motion.span>
          {isAr ? "وكالة رقمية · برلين" : "Digital Agency · Berlin"}
        </motion.p>

        <h1
          className={`mx-auto mt-7 font-boxi text-ink ${
            isAr
              ? "text-[13vw] leading-[1.25] lg:text-[7vw] 2xl:text-[6.5rem]"
              : "text-[10.4vw] leading-[1.02] lg:text-[6.9vw] 2xl:text-[6.5rem]"
          }`}
        >
          {LINES[locale].map((line, li) => (
            <span key={li} className="block">
              {line.map((w) => {
                const i = wordIndex++;
                return (
                  <span
                    key={w.t}
                    className={`inline-block overflow-hidden align-bottom ${isAr ? "px-[0.12em] pb-[0.28em] pt-[0.1em]" : "px-[0.14em]"}`}
                  >
                    <motion.span
                      className={`inline-block will-change-transform ${w.sweep ? "brand-sweep sweep-shimmer bg-clip-text text-transparent" : ""}`}
                      initial={reduce ? false : { y: "115%", rotate: 6 }}
                      animate={{ y: "0%", rotate: 0 }}
                      transition={{ duration: 0.95, delay: 0.15 + i * 0.09, ease }}
                    >
                      {w.t}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.85, ease }}
        >
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">
            {isAr
              ? "محتوى، وحملات، ومواقع، وبرمجيات من فريق واحد. سحرٌ في كل نقرة."
              : "Content, Kampagnen, Websites und Software aus einem Team. Magic in Every Click."}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href={L("/kontakt")} className="cta-glow">
              {isAr ? "ابدأ مشروعك" : "Projekt starten"}
            </ButtonLink>
            <ButtonLink
              href={L("/leistungen")}
              variant="ghost"
            >
              {isAr ? "ماذا نقدم" : "Was wir können"}
            </ButtonLink>
          </div>
        </motion.div>
      </div>

      {/* WITCH-Bühne: kippt aus der Schräge in die Fläche */}
      <div ref={stageRef} className="relative mx-auto mt-14 w-full max-w-[1560px] px-4 pb-16 [perspective:1600px] sm:px-6 md:mt-20 md:pb-24">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] top-[-6%] h-[60%] rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.4),transparent)] blur-2xl"
          style={{ opacity: reduce ? 1 : glowOpacity }}
        />
        <motion.div
          className="relative origin-top will-change-transform"
          style={reduce ? undefined : { rotateX, scale }}
        >
          <HeroStage locale={locale} bare />

          {/* Die fünf Disziplinen umkreisen WITCH */}
          <ul className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
            {CHIPS[locale].map((c, i) => (
              <motion.li
                key={c.label}
                className={`absolute ${c.pos}`}
                initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.6, delay: 0.25 + i * 0.1, ease }}
              >
                <motion.div
                  animate={reduce ? undefined : { y: [0, -10, 0] }}
                  transition={{ duration: c.dur, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }}
                >
                  <Link
                    href={L(c.href)}
                    className="group pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-2.5 pl-3 pr-5 font-heading text-sm font-bold text-white backdrop-blur-md transition-colors duration-200 hover:bg-white/20 rtl:pl-5 rtl:pr-3"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:rotate-90"
                    >
                      <path d={ARROW_PATH} fill={ARROW_COLORS[c.color]} />
                    </svg>
                    {c.label}
                  </Link>
                </motion.div>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
