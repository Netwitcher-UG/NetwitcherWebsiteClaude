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
    const root = document.documentElement;
    const io = new IntersectionObserver(([e]) => {
      setShow(!e.isIntersecting && e.boundingClientRect.top < 0);
      // The floating WhatsApp button must not sit on top of the hero's button.
      if (e.isIntersecting) root.dataset.lpHeroCta = "visible";
      else delete root.dataset.lpHeroCta;
    });
    io.observe(hero);
    return () => {
      io.disconnect();
      delete root.dataset.lpHeroCta;
    };
  }, []);
  return (
    <div
      data-sticky-cta
      data-testid="sticky-cta"
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--lp-line)] bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 pe-[76px] transition duration-300 lg:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"}`}
    >
      {children}
    </div>
  );
}
