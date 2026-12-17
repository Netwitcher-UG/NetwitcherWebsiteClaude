import localFont from "next/font/local";

/* Arabische Pendants zu EP Boxi/Oxanium (Überschriften) und Nunito Sans
 * (Fliesstext) — siehe app/globals.css [dir="rtl"] für die Zuordnung.
 * Die Dateien liegen im Projekt: Google liefert Font-Adressen inzwischen teils
 * ohne Dateiendung, daran scheitert next/font/google zufällig beim Build. Je eine
 * Datei für arabische und lateinische Zeichen, der Browser nimmt, was er braucht. */
const cairoArabic = localFont({
  src: [
    { path: "../../app/fonts/cairo-arabic.woff2", weight: "600 900" },
  ],
  variable: "--font-cairo-ar",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "u+06??,u+0750-077f,u+0870-0891,u+0897-08e1,u+08e3-08ff,u+200c-200e,u+2010-2011,u+204f,u+2e41,u+fb50-fdff,u+fe70-fe74,u+fe76-fefc,u+102e0-102fb,u+10e60-10e7e,u+10ec2-10ec7,u+10ec9-10eee,u+10ef?,u+1ee00-1ee03,u+1ee05-1ee1f,u+1ee21-1ee22,u+1ee24,u+1ee27,u+1ee29-1ee32,u+1ee34-1ee37,u+1ee39,u+1ee3b,u+1ee42,u+1ee47,u+1ee49,u+1ee4b,u+1ee4d-1ee4f,u+1ee51-1ee52,u+1ee54,u+1ee57,u+1ee59,u+1ee5b,u+1ee5d,u+1ee5f,u+1ee61-1ee62,u+1ee64,u+1ee67-1ee6a,u+1ee6c-1ee72,u+1ee74-1ee77,u+1ee79-1ee7c,u+1ee7e,u+1ee80-1ee89,u+1ee8b-1ee9b,u+1eea1-1eea3,u+1eea5-1eea9,u+1eeab-1eebb,u+1eef0-1eef1" }],
});
const cairoLatin = localFont({
  src: [
    { path: "../../app/fonts/cairo-latin.woff2", weight: "600 900" },
  ],
  variable: "--font-cairo-latin",
  display: "swap",
  adjustFontFallback: "Arial",
  declarations: [{ prop: "unicode-range", value: "u+00??,u+0131,u+0152-0153,u+02bb-02bc,u+02c6,u+02da,u+02dc,u+0304,u+0308,u+0329,u+2000-206f,u+20ac,u+2122,u+2191,u+2193,u+2212,u+2215,u+feff,u+fffd" }],
});
const tajawalArabic = localFont({
  src: [
    { path: "../../app/fonts/tajawal-300-arabic.woff2", weight: "300" },
    { path: "../../app/fonts/tajawal-400-arabic.woff2", weight: "400" },
    { path: "../../app/fonts/tajawal-500-arabic.woff2", weight: "500" },
    { path: "../../app/fonts/tajawal-700-arabic.woff2", weight: "700" },
    { path: "../../app/fonts/tajawal-800-arabic.woff2", weight: "800" },
  ],
  variable: "--font-tajawal-ar",
  display: "swap",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "u+06??,u+0750-077f,u+0870-0891,u+0897-08e1,u+08e3-08ff,u+200c-200e,u+2010-2011,u+204f,u+2e41,u+fb50-fdff,u+fe70-fe74,u+fe76-fefc,u+102e0-102fb,u+10e60-10e7e,u+10ec2-10ec7,u+10ec9-10eee,u+10ef?,u+1ee00-1ee03,u+1ee05-1ee1f,u+1ee21-1ee22,u+1ee24,u+1ee27,u+1ee29-1ee32,u+1ee34-1ee37,u+1ee39,u+1ee3b,u+1ee42,u+1ee47,u+1ee49,u+1ee4b,u+1ee4d-1ee4f,u+1ee51-1ee52,u+1ee54,u+1ee57,u+1ee59,u+1ee5b,u+1ee5d,u+1ee5f,u+1ee61-1ee62,u+1ee64,u+1ee67-1ee6a,u+1ee6c-1ee72,u+1ee74-1ee77,u+1ee79-1ee7c,u+1ee7e,u+1ee80-1ee89,u+1ee8b-1ee9b,u+1eea1-1eea3,u+1eea5-1eea9,u+1eeab-1eebb,u+1eef0-1eef1" }],
});
const tajawalLatin = localFont({
  src: [
    { path: "../../app/fonts/tajawal-300-latin.woff2", weight: "300" },
    { path: "../../app/fonts/tajawal-400-latin.woff2", weight: "400" },
    { path: "../../app/fonts/tajawal-500-latin.woff2", weight: "500" },
    { path: "../../app/fonts/tajawal-700-latin.woff2", weight: "700" },
    { path: "../../app/fonts/tajawal-800-latin.woff2", weight: "800" },
  ],
  variable: "--font-tajawal-latin",
  display: "swap",
  adjustFontFallback: "Arial",
  declarations: [{ prop: "unicode-range", value: "u+00??,u+0131,u+0152-0153,u+02bb-02bc,u+02c6,u+02da,u+02dc,u+0304,u+0308,u+0329,u+2000-206f,u+20ac,u+2122,u+2191,u+2193,u+2212,u+2215,u+feff,u+fffd" }],
});

export const arabicSiteFonts = [cairoArabic, cairoLatin, tajawalArabic, tajawalLatin].map((f) => f.variable).join(" ");
