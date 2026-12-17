"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (on: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", on);
  return () => m.removeEventListener("change", on);
};

/**
 * Whether the visitor asked for less motion. The first render in the browser
 * answers "no", exactly like the server did, so React never has to throw the
 * server's page away; the real answer follows before anything is painted again.
 * (framer-motion's own hook answers at once and broke the homepage's hydration.)
 */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
