import { Cairo, Tajawal } from "next/font/google";
import localFont from "next/font/local";

/** Only the cuts the service pages use, so a phone on mobile data loads two small files.
 *  The "SP …" stand-ins (service.css) have the same width, so headlines keep their line breaks when the real font arrives. */
const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["800"], variable: "--sp-head", display: "swap", adjustFontFallback: false, fallback: ["SP Head AR", "system-ui", "sans-serif"] });
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--sp-body", display: "swap", adjustFontFallback: false, fallback: ["SP Body AR", "system-ui", "sans-serif"] });
const oxanium = localFont({ src: "../app/fonts/oxanium.woff2", variable: "--sp-head", weight: "400 800", display: "swap", adjustFontFallback: false, fallback: ["SP Head", "system-ui", "sans-serif"] });
const nunito = localFont({ src: "../app/fonts/nunito-sans.woff2", variable: "--sp-body", weight: "300 800", display: "swap", adjustFontFallback: false, fallback: ["SP Body", "system-ui", "sans-serif"] });

export const arabicFonts = `${cairo.variable} ${tajawal.variable}`;
export const latinFonts = `${oxanium.variable} ${nunito.variable}`;
