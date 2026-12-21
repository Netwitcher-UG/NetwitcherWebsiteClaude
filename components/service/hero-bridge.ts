"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DEVICES, deviceOf, dragTo, readFrames, type Device, type Frames } from "./frame";

/**
 * Only in a draft preview inside Witcher Hub: the Hub sends the picture frames
 * while the owner edits, and may switch on editing right here. Messages come
 * only from the Hub's origin and go only to it; a public page never listens.
 */
export function useHeroBridge(initial: Frames, hubOrigin: string | null, poster: React.RefObject<HTMLElement | null>) {
  const [frames, setFrames] = useState(initial);
  const [live, setLive] = useState(false);
  const inFrame = useSyncExternalStore(noop, () => window.parent !== window, () => false);
  const on = Boolean(hubOrigin) && inFrame;
  const latest = useRef(frames);
  useEffect(() => { latest.current = frames; });

  const send = (message: Record<string, unknown>) => { if (on && hubOrigin) window.parent.postMessage({ source: "nw-site", ...message }, hubOrigin); };
  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; });

  useEffect(() => {
    if (!on) return;
    const listen = (e: MessageEvent) => {
      if (e.origin !== hubOrigin || e.source !== window.parent) return;
      const d = e.data as { source?: string; type?: string; frames?: unknown; on?: unknown } | null;
      if (d?.source !== "nw-hub") return;
      if (d.type === "hero-frames" && d.frames && typeof d.frames === "object") {
        const f = d.frames as Record<Device, { image?: string }>;
        setFrames(readFrames({ image: f.mobile?.image ?? latest.current.mobile.image, focus: null, frames: d.frames }));
      }
      if (d.type === "hero-live") setLive(d.on === true);
    };
    window.addEventListener("message", listen);
    sendRef.current({ type: "hero-ready" });
    return () => window.removeEventListener("message", listen);
  }, [on, hubOrigin]);

  // Dragging and zooming in the preview itself, while the Hub has switched it on.
  useEffect(() => {
    const el = poster.current;
    if (!on || !live || !el) return;
    let start: { px: number; py: number; x: number; y: number } | null = null;
    const device = () => deviceOf(window.innerWidth);
    const img = () => el.querySelector("img");
    const report = (done: boolean) => { const f = latest.current[device()]; sendRef.current({ type: "hero-drag", device: device(), x: f.x, y: f.y, zoom: f.zoom, done }); };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const f = latest.current[device()];
      start = { px: e.clientX, py: e.clientY, x: f.x, y: f.y };
    };
    const move = (e: PointerEvent) => {
      const i = img();
      if (!start || !i?.naturalWidth) return;
      const d = device();
      const f = latest.current[d];
      const next = dragTo(f, start, { dx: e.clientX - start.px, dy: e.clientY - start.py }, { w: el.clientWidth, h: el.clientHeight }, { w: i.naturalWidth, h: i.naturalHeight });
      setFrames((all) => ({ ...all, [d]: { ...all[d], ...next } }));
      latest.current = { ...latest.current, [d]: { ...f, ...next } };
      report(false);
    };
    const up = () => { if (start) report(true); start = null; };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = device();
      const f = latest.current[d];
      const zoom = Math.min(4, Math.max(1, f.zoom * Math.exp(-e.deltaY / 500)));
      setFrames((all) => ({ ...all, [d]: { ...all[d], zoom } }));
      latest.current = { ...latest.current, [d]: { ...f, zoom } };
      report(true);
    };
    // A click on the poster (a video's play button) does nothing while editing.
    const click = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("click", click, true);
    };
  }, [on, live, poster]);

  return { frames, bridge: on, live, ask: () => send({ type: "hero-edit", device: deviceOf(window.innerWidth) }) };
}

const noop = () => () => {};

export const sameImage = (f: Frames) => DEVICES.every((d) => f[d].image === f.mobile.image);
