"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Lets content arrive softly when it comes into view. The server sends it
 * visible; only what still lies below the screen is put aside once the page
 * runs. So text never waits for a script, the first screen never fades in, and
 * whoever jumps past an element finds it already there. Styles: app/chrome.css.
 */
export function Reveal({ children, delay = 0, className, as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" | "article" }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"wait" | "in" | undefined>();

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight) return;
    setState("wait");
    // Open to the top: an element somebody jumped past counts as seen.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState("in"); io.disconnect(); } }, { rootMargin: "100000px 0px -60px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <Tag ref={ref as never} data-reveal={state} style={delay ? ({ "--reveal-delay": `${delay}s` } as CSSProperties) : undefined} className={className}>{children}</Tag>;
}
