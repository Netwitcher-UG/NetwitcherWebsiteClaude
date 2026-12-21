/**
 * How the main picture sits in its frame on each device. The Hub decides the
 * values and resolves inheritance; this file only draws them. It mirrors the
 * Hub's `src/modules/service-pages/image-frame.ts`, so the editor and the
 * page use the same rules:
 *   object-fit: <fit>; object-position: <x>% <y>%;
 *   transform: scale(<zoom>); transform-origin: <x>% <y>%;
 * Devices follow the breakpoints of service.css: phone below 768 px, tablet
 * from 768 px, desktop from 1024 px.
 */
export type Device = "mobile" | "tablet" | "desktop";
export type Ratio = "auto" | "16/9" | "4/3" | "1/1" | "4/5";
export type Frame = { image: string; x: number; y: number; zoom: number; fit: "cover" | "contain"; ratio: Ratio };
export type Frames = Record<Device, Frame>;

export const DEVICES: Device[] = ["mobile", "tablet", "desktop"];
export const TABLET_MIN = 768;
export const DESKTOP_MIN = 1024;
export const deviceOf = (width: number): Device => (width >= DESKTOP_MIN ? "desktop" : width >= TABLET_MIN ? "tablet" : "mobile");

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const num = (v: unknown, min: number, max: number, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, min, max) : fallback);
const RATIOS: Ratio[] = ["auto", "16/9", "4/3", "1/1", "4/5"];
const FILE = /^\/(media|portfolio|brand)\/[A-Za-z0-9._\-/]+$/;

/** One device's frame as sent; anything odd falls back to the old single focus point. */
function readFrame(v: unknown, main: string, focus: { x: number; y: number }): Frame {
  const f = (v ?? {}) as Partial<Frame>;
  return {
    image: typeof f.image === "string" && FILE.test(f.image) ? f.image : main,
    x: num(f.x, 0, 100, focus.x),
    y: num(f.y, 0, 100, focus.y),
    zoom: num(f.zoom, 1, 4, 1),
    fit: f.fit === "contain" ? "contain" : "cover",
    ratio: RATIOS.includes(f.ratio as Ratio) ? (f.ratio as Ratio) : "auto",
  };
}

/** A Hub without frames sends only `focus`: every device then shows that, as before. */
export function readFrames(hero: { image: string; focus: string | null; frames?: unknown }): Frames {
  const m = /^(\d{1,3})% (\d{1,3})%$/.exec(hero.focus ?? "");
  const focus = m ? { x: clamp(Number(m[1]), 0, 100), y: clamp(Number(m[2]), 0, 100) } : { x: 50, y: 50 };
  const sent = (hero.frames ?? {}) as Partial<Record<Device, unknown>>;
  return { mobile: readFrame(sent.mobile, hero.image, focus), tablet: readFrame(sent.tablet, hero.image, focus), desktop: readFrame(sent.desktop, hero.image, focus) };
}

/** "auto" keeps the page's own shape: 16:9, and 4:3 beside the text on a desktop (website work stays 16:9). */
export function ratioOf(f: Frame, device: Device): string {
  if (f.ratio !== "auto") return f.ratio.replace("/", " / ");
  return device === "desktop" && !f.image.includes("portfolio") ? "4 / 3" : "16 / 9";
}

const round = (v: number, step = 0.1) => Math.round(v / step) * step;
const SHORT: Record<Device, string> = { mobile: "m", tablet: "t", desktop: "d" };

/** Custom properties the stylesheet turns into each device's frame (see .sp-poster[data-framed]). */
export function frameVars(frames: Frames): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of DEVICES) {
    const f = frames[d];
    const k = SHORT[d];
    const pos = `${round(f.x)}% ${round(f.y)}%`;
    out[`--fr-pos-${k}`] = pos;
    out[`--fr-fit-${k}`] = f.fit;
    out[`--fr-zoom-${k}`] = String(round(f.zoom, 0.01));
    out[`--fr-ar-${k}`] = ratioOf(f, d);
  }
  return out;
}

/** Same arithmetic as the Hub editor: a drag of dx pixels moves the picture dx pixels, as far as the box allows. */
export function dragTo(f: Frame, start: { x: number; y: number }, d: { dx: number; dy: number }, box: { w: number; h: number }, natural: { w: number; h: number }) {
  const s = (f.fit === "cover" ? Math.max(box.w / natural.w, box.h / natural.h) : Math.min(box.w / natural.w, box.h / natural.h)) * f.zoom;
  const move = (from: number, delta: number, b: number, size: number) => (Math.abs(b - size) < 0.5 ? from : clamp(from + (delta / (b - size)) * 100, 0, 100));
  return { x: round(move(start.x, d.dx, box.w, natural.w * s)), y: round(move(start.y, d.dy, box.h, natural.h * s)) };
}
