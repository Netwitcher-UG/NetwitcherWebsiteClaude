"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import type { GalleryItem, ServicePageData, SpLocale } from "@/lib/service-pages";
import { dayLong, spText, timeOf } from "@/lib/service-text";
import { useFlow } from "./flow";
import { Icon, Play, WhatsApp } from "./icons";
import type { Slot, SlotAnswer } from "./slots";
import { track } from "./track";
import { DESKTOP_MIN, TABLET_MIN, frameVars, readFrames, type Frames } from "./frame";
import { sameImage, useHeroBridge } from "./hero-bridge";

/** A photo first, framed per device as set in the Hub. The film only loads when somebody asks for it. */
export function HeroMedia({ hero, locale, hubOrigin = null }: { hero: NonNullable<ServicePageData["hero"]>; locale: SpLocale; hubOrigin?: string | null }) {
  const t = spText(locale);
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement & HTMLButtonElement>(null);
  const { frames, bridge, live, ask } = useHeroBridge(readFrames(hero), hubOrigin, box);
  const framed = { "data-framed": "", style: frameVars(frames) as React.CSSProperties, ref: box, ...(bridge ? { "data-bridge": "" } : {}), ...(live ? { "data-editing": "" } : {}) };
  const poster = <FramedPicture frames={frames} alt={hero.alt} />;
  const edit = bridge && !live ? <span className="sp-edit-image" role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); e.stopPropagation(); ask(); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ask(); } }}>{t("editImage")}</span> : null;
  const editing = live ? <span className="sp-edit-image" data-live>{t("editingImage")}</span> : null;
  if (!hero.video) return <div className="sp-poster" {...framed}>{poster}{hero.chip && <span className="sp-chiplabel">{hero.chip}</span>}{edit}{editing}</div>;
  if (playing && !live)
    return (
      <div className="sp-poster sp-playing">
        <video ref={video} src={hero.video} poster={hero.image} controls autoPlay playsInline onEnded={() => track("proof_complete", { detail: "hero" })} aria-label={hero.alt} />
      </div>
    );
  return (
    <button type="button" className="sp-poster" {...framed} onClick={() => { if (live) return; setPlaying(true); track("proof_play", { detail: "hero" }); }} aria-label={`${t("play")}: ${hero.chip || hero.alt}`}>
      {poster}
      <span className="sp-play"><Play size={34} /></span>
      {hero.chip && <span className="sp-chiplabel">{hero.chip}</span>}
      {edit}{editing}
    </button>
  );
}

const SIZES = "(max-width: 1023px) 94vw, 700px";

/** One file for every device is a plain image; a device with its own file gets a <picture> source at its breakpoint. */
function FramedPicture({ frames, alt }: { frames: Frames; alt: string }) {
  if (sameImage(frames)) return <Image src={frames.mobile.image} alt={alt} fill priority sizes={SIZES} quality={80} />;
  const props = (src: string) => getImageProps({ src, alt, fill: true, sizes: SIZES, quality: 80, priority: true }).props;
  const desktop = props(frames.desktop.image);
  const tablet = props(frames.tablet.image);
  const mobile = props(frames.mobile.image);
  return (
    <picture>
      <source media={`(min-width: ${DESKTOP_MIN}px)`} srcSet={desktop.srcSet} sizes={SIZES} />
      <source media={`(min-width: ${TABLET_MIN}px)`} srcSet={tablet.srcSet} sizes={SIZES} />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- props from getImageProps, alt included */}
      <img {...mobile} />
    </picture>
  );
}

const shape = (g: GalleryItem) => (g.kind === "video" ? "reel" : g.src.startsWith("/portfolio/") ? "wide" : "photo");

/** Samples open in a full viewer: swipe, arrows or keys. Closing returns to the same spot and the same thumbnail. */
export function Gallery({ items, locale, title }: { items: GalleryItem[]; locale: SpLocale; title: string }) {
  const t = spText(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = (i: number, el: HTMLElement) => {
    opener.current = el;
    setAt(i);
    track("proof_play", { detail: items[i].id });
    dialog.current?.showModal();
    history.pushState({ viewer: true }, "");
    requestAnimationFrame(() => rail.current?.children[i]?.scrollIntoView({ behavior: "instant", block: "nearest", inline: "center" }));
  };
  const move = (n: number) => {
    if (at === null) return;
    const next = Math.min(items.length - 1, Math.max(0, at + n));
    rail.current?.children[next]?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest", inline: "center" });
  };
  useEffect(() => {
    const d = dialog.current;
    // The viewer has its own history entry: Back on a phone closes it and stays on the page.
    const closed = () => { setAt(null); opener.current?.focus({ preventScroll: true }); if (history.state?.viewer) history.back(); };
    const back = () => { if (d?.open && !history.state?.viewer) d.close(); };
    d?.addEventListener("close", closed);
    addEventListener("popstate", back);
    return () => { d?.removeEventListener("close", closed); removeEventListener("popstate", back); };
  }, []);
  // Only the sample in the middle plays.
  useEffect(() => {
    if (at === null || !rail.current) return;
    const io = new IntersectionObserver((es) => { for (const e of es) { const v = e.target.querySelector("video"); if (e.isIntersecting) { setAt(Number((e.target as HTMLElement).dataset.i)); void v?.play().catch(() => {}); } else v?.pause(); } }, { root: rail.current, threshold: 0.7 });
    for (const c of rail.current.children) io.observe(c);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- opened or closed, not every slide
  }, [at === null]);

  return (
    <>
      <div className="sp-thumbs" data-n={Math.min(items.length, 3)}>
        {items.slice(0, 3).map((g, i) => (
          <button type="button" key={g.id} className="sp-thumb" data-shape={shape(g)} onClick={(e) => open(i, e.currentTarget)} aria-label={`${g.kind === "video" ? t("play") : t("next")}: ${g.caption || g.alt}`.replace(`${t("next")}: `, "")}>
            <Image src={g.poster || g.src} alt="" fill sizes={g.kind === "video" ? "(max-width: 1023px) 31vw, 250px" : "(max-width: 1023px) 56vw, 640px"} />
            {g.kind === "video" && <span className="sp-play sp-play-s"><Play size={17} /></span>}
          </button>
        ))}
      </div>
      <dialog ref={dialog} className="sp-viewer" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }} onKeyDown={(e) => { const dir = locale === "ar" ? -1 : 1; if (e.key === "ArrowRight") move(dir); if (e.key === "ArrowLeft") move(-dir); }}>
        <button type="button" className="sp-round sp-viewer-x" onClick={() => dialog.current?.close()} aria-label={t("close")}><Icon name="close" /></button>
        {at !== null && (
          <>
            <div className="sp-rail" ref={rail}>
              {items.map((g, i) => (
                <figure key={g.id} data-i={i} data-shape={shape(g)}>
                  {g.kind === "video" ? <video src={g.src} poster={g.poster || undefined} controls playsInline loop onTimeUpdate={(e) => { const v = e.currentTarget; if (!v.dataset.seen && v.duration && v.currentTime / v.duration > 0.95) { v.dataset.seen = "1"; track("proof_complete", { detail: g.id }); } }} preload={Math.abs(i - at) < 2 ? "metadata" : "none"} aria-label={g.alt} /> : <div><Image src={g.src} alt={g.alt} fill sizes="94vw" /></div>}
                  <figcaption>{g.caption}</figcaption>
                </figure>
              ))}
            </div>
            <div className="sp-viewer-nav">
              <button type="button" className="sp-round" onClick={() => move(-1)} disabled={at === 0} aria-label={t("previous")}><Icon name="chevron" className="sp-back" /></button>
              <span><bdi dir="ltr">{at + 1} / {items.length}</bdi></span>
              <button type="button" className="sp-round" onClick={() => move(1)} disabled={at === items.length - 1} aria-label={t("next")}><Icon name="chevron" className="sp-fwd" /></button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}

/** The consultation page leads with real times: one tap and only the contact details are left. */
export function NextTimes({ locale }: { locale: SpLocale }) {
  const t = spText(locale);
  const { page, open, preview, choice } = useFlow();
  const alias = page.offers[0]?.alias;
  const [slots, setSlots] = useState<Slot[] | null>(null);
  useEffect(() => {
    if (!alias) return;
    const abort = new AbortController();
    const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const q = new URLSearchParams({ package: alias, from: day(0), to: day(14), extras: "", ...(preview ? { preview } : {}) });
    fetch(`/api/sp/availability/${page.slug}?${q}`, { signal: abort.signal, cache: "no-store" })
      .then((r) => r.json() as Promise<SlotAnswer>)
      .then((r) => {
        const all = r.slots?.length ? r.slots : (r.alternatives ?? []);
        // The earliest time of three different days reads better than three half hours in a row.
        const days = new Map<string, Slot>();
        for (const s of all) if (!days.has(dayLong(s.start, "de"))) days.set(dayLong(s.start, "de"), s);
        setSlots([...days.values()].slice(0, 3));
      })
      .catch(() => { if (!abort.signal.aborted) setSlots([]); });
    return () => abort.abort();
  }, [alias, page.slug, preview]);
  if (slots?.length === 0) return null;
  return (
    <div className="sp-next">
      <p>{t("nearest")} <small>({t("berlinTime")})</small></p>
      <div className="sp-near">{slots ? slots.map((s) => <button type="button" key={s.start} className="sp-nearest" aria-pressed={choice.start === s.start} onClick={() => open({ alias, start: s.start })}>{dayLong(s.start, locale)}<bdi dir="ltr">{timeOf(s.start)}</bdi></button>) : [0, 1, 2].map((n) => <span key={n} className="sp-nearest sp-wait" aria-hidden="true" />)}</div>
    </div>
  );
}

/** The next free time of the consultation, as plain text. Nothing is shown while there is none. */
export function HostTime({ slug, alias, locale }: { slug: string; alias: string; locale: SpLocale }) {
  const t = spText(locale);
  const [start, setStart] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    fetch(`/api/sp/availability/${slug}?${new URLSearchParams({ package: alias, from: day(0), to: day(14), extras: "" })}`, { signal: abort.signal, cache: "no-store" })
      .then((r) => r.json() as Promise<SlotAnswer>)
      .then((r) => setStart((r.slots?.[0] ?? r.alternatives?.[0])?.start ?? null), () => {});
    return () => abort.abort();
  }, [slug, alias]);
  return <p className="sp-host-next" data-ready={start ? true : undefined}>{start && <><Icon name="calendar" size={20} /><span>{t("hostNext")}: <b>{dayLong(start, locale)}</b> <bdi dir="ltr">{timeOf(start)}</bdi></span></>}</p>;
}

export function WhatsAppButton({ href, label }: { href: string; label: string }) {
  const [wait, setWait] = useState(true);
  useEffect(() => {
    const look = () => setWait(scrollY < 160);
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, []);
  return <a className="sp-wa" data-wait={wait || undefined} href={href} target="_blank" rel="noopener" aria-label={label} onClick={() => track("whatsapp_click")}><WhatsApp /></a>;
}
