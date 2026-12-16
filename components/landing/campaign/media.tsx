"use client";
/* eslint-disable @next/next/no-img-element -- media addresses are managed in the Hub */

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

import { embedOf, type Media } from "@/lib/landing-media";

export type { Media };

export function PlayBadge({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <span aria-hidden="true" className={`flex items-center justify-center rounded-full bg-white/95 text-[#13102E] shadow-[0_6px_20px_rgba(0,0,0,0.25)] ${size === "lg" ? "size-[56px]" : "size-[27px]"}`}>
      <svg viewBox="0 0 24 24" className={size === "lg" ? "ms-1 size-6" : "ms-0.5 size-3.5"}><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>
    </span>
  );
}

/** "reel.ar.vtt" is named after its language. */
const captionName = (src: string) => ({ ar: "عربي", de: "Deutsch", en: "English" })[/\.(ar|de|en)\.vtt$/.exec(src)?.[1] as "ar" | "de" | "en"] ?? "CC";

/** Full-screen player for one or several videos (arrow keys / swipe buttons switch). */
export function MediaViewer({ items, index, onClose, onIndex, closeLabel }: { items: Media[]; index: number; onClose: () => void; onIndex: (i: number) => void; closeLabel: string }) {
  const item = items[index];
  const ref = useRef<HTMLDivElement>(null);
  // The file itself knows its shape best: a portrait clip opens portrait, wherever it is used.
  const [measured, setMeasured] = useState<{ src: string; vertical: boolean } | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex(Math.min(items.length - 1, index + 1));
      if (e.key === "ArrowLeft") onIndex(Math.max(0, index - 1));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [index, items.length, onClose, onIndex]);
  if (!item) return null;
  const embed = embedOf(item.src);
  const vertical = (measured?.src === item.src ? measured.vertical : null) ?? item.orientation !== "horizontal";
  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={item.title || closeLabel} className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-3 outline-none" onClick={onClose} data-testid="media-viewer">
      <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute end-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-2xl text-white backdrop-blur">×</button>
      <div className={vertical ? "aspect-[9/16] h-[min(86vh,calc(92vw*16/9))]" : "aspect-video w-[min(94vw,calc(86vh*16/9))]"} onClick={(e) => e.stopPropagation()}>
        {embed ? (
          <iframe src={embed} title={item.title || "Video"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="size-full rounded-[18px] bg-black" />
        ) : (
          <video key={item.src} src={item.src} poster={item.poster || undefined} controls autoPlay playsInline onLoadedMetadata={(e) => setMeasured({ src: item.src, vertical: e.currentTarget.videoHeight > e.currentTarget.videoWidth })} className="size-full rounded-[18px] bg-black object-contain">
            {item.captions && <track kind="captions" src={item.captions} label={captionName(item.captions)} default />}
          </video>
        )}
      </div>
      {items.length > 1 && (
        <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          {items.map((m, i) => <button key={`${m.src}-${i}`} type="button" aria-label={`${i + 1}`} onClick={() => onIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/40"}`} />)}
        </div>
      )}
    </div>
  );
}

/** Hero video card: poster (or muted loop) with play button and label; opens the player on click. */
export function HeroVideo({ video, closeLabel, playLabel, compact }: { /** Lower on phones, so offer, price and button share the first screen. */ compact?: boolean; video: { src: string; poster: string; label: string; autoplay: boolean; captions?: string }; closeLabel: string; playLabel: string }) {
  const [open, setOpen] = useState(false);
  const file = !embedOf(video.src);
  return (
    <>
      <button type="button" onClick={() => { setOpen(true); track("video_played", { where: "hero" }); }} aria-label={video.label || playLabel} data-testid="hero-video" className={`group relative block w-full overflow-hidden bg-[var(--lp-ink,#1d1838)] sm:rounded-[var(--lp-radius-media,20px)] ${compact ? "aspect-[5/2] sm:aspect-video" : "aspect-video"}`}>
        {file && video.autoplay ? (
          <>
            {video.poster && <img src={video.poster} alt="" className="absolute inset-0 size-full object-cover object-[50%_60%]" />}
            <video src={video.src} poster={video.poster || undefined} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0 size-full object-cover object-[50%_60%] motion-reduce:hidden" />
          </>
        ) : video.poster ? (
          <img src={video.poster} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.02]" />
        ) : file ? (
          <video src={`${video.src}#t=0.5`} preload="metadata" muted playsInline className="absolute inset-0 size-full object-cover" />
        ) : null}
        <span className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
        <span className="absolute inset-0 flex items-center justify-center transition group-hover:scale-105"><PlayBadge /></span>
        {video.label && <span className="absolute bottom-3 start-3 rounded-[8px] bg-black/75 px-3 py-1.5 text-[0.9rem] font-bold text-white">{video.label}</span>}
      </button>
      {open && <MediaViewer items={[{ src: video.src, poster: video.poster, title: video.label, captions: video.captions, orientation: "horizontal" }]} index={0} onIndex={() => undefined} onClose={() => setOpen(false)} closeLabel={closeLabel} />}
    </>
  );
}

/** Work samples: up to two side by side, three or more as a swipeable strip; opens the player. */
export function ReelsStrip({ items, headline, closeLabel }: { items: Media[]; headline: string; closeLabel: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!items.length) return null;
  return (
    <section className="pt-10 lg:pt-14" data-testid="reels">
      {headline && <h2 className="font-heading text-[1.6rem] font-bold leading-tight lg:text-[2rem]">{headline}</h2>}
      <div className={items.length <= 2 ? "mt-4 grid grid-cols-2 gap-2 lg:gap-3" : "-mx-4 mt-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-3 lg:overflow-visible lg:px-0"}>
        {items.map((m, i) => (
          <button
            key={`${m.src}-${i}`}
            type="button"
            onClick={() => { setOpen(i); track("portfolio_viewed", { item: String(i + 1) }); }}
            aria-label={m.title || headline}
            className={`group relative shrink-0 snap-start overflow-hidden rounded-[var(--lp-radius-media,14px)] bg-[var(--lp-ink,#1d1838)] ${items.length <= 2 ? "aspect-[4/5]" : m.orientation === "horizontal" ? "aspect-video w-[min(72vw,320px)] lg:w-auto" : "aspect-[9/16] w-[calc((100%-16px)/3)] min-w-[100px] lg:w-auto"}`}
          >
            {m.poster ? <img src={m.poster} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" /> : embedOf(m.src) ? null : <video src={`${m.src}#t=0.5`} preload="metadata" muted playsInline className="absolute inset-0 size-full object-cover" />}
            <span className="absolute inset-x-0 bottom-2.5 flex justify-center"><PlayBadge size="sm" /></span>
          </button>
        ))}
      </div>
      {open !== null && <MediaViewer items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} closeLabel={closeLabel} />}
    </section>
  );
}
