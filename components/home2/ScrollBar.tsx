"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** Lesefortschritt als Marken-Verlauf am oberen Bildschirmrand. */
export function ScrollBar() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  if (reduce) return null;
  return (
    <motion.div
      aria-hidden="true"
      className="brand-sweep fixed inset-x-0 top-0 z-[60] h-[3px] origin-left rtl:origin-right"
      style={{ scaleX }}
    />
  );
}
