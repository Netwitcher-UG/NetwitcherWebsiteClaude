"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Reveal } from "@/components/Reveal";
import { Media } from "@/components/ui/Media";
import { ButtonLink } from "@/components/Button";
import { media } from "@/lib/media";
import { withLocale, type Locale } from "@/lib/i18n/locale";

/**
 * „Aus dem Studio": echte Aufnahmen aus dem eigenen Studio. Ein
 * laufender Dreh (Hochformat, wie gedreht) führt, daneben treiben drei
 * Standbilder in unterschiedlichem Tempo am Blick vorbei.
 */

const LABELS = {
  de: {
    bts: "Dreh im Studio",
    set: "Set & Licht",
    desk: "Empfang, Studio Berlin",
    mood: "Podcast-Set am Abend",
    live: "Echter Dreh",
  },
  ar: {
    bts: "تصوير داخل الاستوديو",
    set: "الديكور والإضاءة",
    desk: "الاستقبال، استوديو برلين",
    mood: "ديكور البودكاست مساءً",
    live: "تصوير حقيقي",
  },
} as const;

function Shot({
  children,
  label,
  y,
  className = "",
}: {
  children: React.ReactNode;
  label: string;
  y: MotionValue<number>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.figure className={`group ${className}`} style={reduce ? undefined : { y }}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-card shadow-lift">{children}</div>
      <figcaption className="mt-3 text-sm font-semibold text-ink-3">{label}</figcaption>
    </motion.figure>
  );
}

export function Studio({ locale = "de" }: { locale?: Locale }) {
  const reduce = useReducedMotion();
  const isAr = locale === "ar";
  const L = LABELS[locale];

  const gridRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { scrollYProgress: drift } = useScroll({ target: gridRef, offset: ["start end", "end start"] });
  const y1 = useTransform(drift, [0, 1], [40, -40]);
  const y2 = useTransform(drift, [0, 1], [110, -50]);
  const y3 = useTransform(drift, [0, 1], [10, -70]);
  const y4 = useTransform(drift, [0, 1], [130, -20]);

  // Video nur abspielen, solange es sichtbar ist.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || reduce) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.15 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);

  const img = "h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]";
  const sizes = "(min-width: 768px) 24vw, 46vw";

  return (
    <section className="relative overflow-hidden bg-paper py-24 md:py-36" aria-labelledby="showcase">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 id="showcase" className="font-boxi text-3xl leading-[1.1] text-ink md:text-6xl">
                {isAr ? (
                  "من داخل الاستوديو."
                ) : (
                  <>
                    AUS DEM
                    <br />
                    <span className="brand-sweep bg-clip-text text-transparent">STUDIO.</span>
                  </>
                )}
              </h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-2 md:text-lg">
                {isAr
                  ? "استوديو خاص. إضاءة خاصة. مونتاج خاص. كل اللقطات هنا من تصويرنا داخل استوديو نتويتشر."
                  : "Eigenes Studio. Eigenes Licht. Eigener Schnitt. Alle Aufnahmen hier stammen aus unseren eigenen Drehs im Netwitcher-Studio."}
              </p>
            </div>
            <ButtonLink href={withLocale("/portfolio", locale)} variant="ghost">
              {isAr ? "عرض الأعمال" : "Portfolio ansehen"}
            </ButtonLink>
          </div>
        </Reveal>

        <div ref={gridRef} className="mt-12 grid grid-cols-2 gap-x-4 gap-y-16 md:mt-16 md:grid-cols-4 md:gap-6">
          <Shot label={L.bts} y={y1}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a video poster cannot load lazily, an image can */}
            <img src="/media/real/studio-bts-poster.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <video
              ref={videoRef}
              className="relative h-full w-full object-cover"
              src="/media/real/studio-bts.mp4"
              muted
              loop
              playsInline
              preload="none"
              aria-label={media.realBts.alt}
            />
            <span className="absolute start-3 top-3 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-ink backdrop-blur-sm rtl:tracking-normal">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink opacity-70 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-pink" />
              </span>
              {L.live}
            </span>
          </Shot>
          <Shot label={L.set} y={y2}>
            <Media asset={media.realSet} sizes={sizes} className={img} />
          </Shot>
          <Shot label={L.desk} y={y3}>
            <Media asset={media.realDesk} sizes={sizes} className={img} />
          </Shot>
          <Shot label={L.mood} y={y4}>
            <Media asset={media.realNeon} sizes={sizes} className={img} />
          </Shot>
        </div>

        <Reveal delay={0.1}>
          <p className="mt-16 max-w-xl text-base leading-relaxed text-ink-2 md:mt-24 md:text-lg">
            {isAr ? (
              <>
                يسعدنا أن نعرض لك أمثلة حقيقية من أعمال عملائنا في{" "}
                <Link
                  href={withLocale("/kontakt#termin", locale)}
                  className="font-semibold text-ink underline underline-offset-4 hover:text-violet-ink"
                >
                  مكالمة التعارف
                </Link>
                .
              </>
            ) : (
              <>
                Konkrete Kundencases zeigen wir dir gern im{" "}
                <Link
                  href="/kontakt#termin"
                  className="font-semibold text-ink underline underline-offset-4 hover:text-violet-ink"
                >
                  Erstgespräch
                </Link>
                .
              </>
            )}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
