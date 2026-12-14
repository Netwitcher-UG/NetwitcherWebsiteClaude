"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Mobile booking button pinned to the bottom, shown only once the hero's own
 * button has scrolled away (never two identical buttons on screen). It keeps
 * the corner of the floating WhatsApp button free.
 */
export function StickyCta({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const hero = document.querySelector("[data-testid=hero-cta]");
    if (!hero) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <div
      data-sticky-cta
      data-testid="sticky-cta"
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[var(--lp-bg-to)] from-60% to-transparent px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-5 pe-[76px] transition duration-300 lg:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"}`}
    >
      {children}
    </div>
  );
}
