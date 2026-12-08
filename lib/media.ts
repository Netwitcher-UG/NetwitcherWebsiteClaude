/**
 * Medien-Manifest — alle Assets liegen lokal im Projekt (keine Remote-Abhängigkeit).
 * Bilder in AVIF + WebP (aus den Higgsfield-Originalen komprimiert, ~99 % kleiner).
 *
 * Herkunft & Zweck siehe docs/05-media-manifest.md
 */

export type ImageAsset = {
  avif: string;
  webp: string;
  width: number;
  height: number;
  alt: string;
};

export const media = {
  /** Studio-Totale: Produktionsumgebung, Hero + Studio-Kapitel. */
  studio: {
    avif: "/media/studio.avif",
    webp: "/media/studio.webp",
    width: 1800,
    height: 1013,
    alt: "Produktfotografie-Setup im Berliner Content-Studio: Softboxen, Kamera auf Stativ, Produkttisch",
  },
  /** Makro-Produktaufnahme: Foto-Kapitel, Hochformat. */
  product: {
    avif: "/media/product.avif",
    webp: "/media/product.webp",
    width: 1100,
    height: 1467,
    alt: "Produktfotografie im Studio: Kosmetikflasche auf reflektierender Fläche mit farbigem Lichtakzent",
  },
  /** Reel-/Videoproduktion hinter den Kulissen. */
  reels: {
    avif: "/media/reels.avif",
    webp: "/media/reels.webp",
    width: 1600,
    height: 900,
    alt: "Reel-Produktion im Studio: vertikales Video wird mit Gimbal und Licht-Setup gefilmt",
  },
  /** Kamera-Nahaufnahme am Produkttisch, Hochformat. */
  studioClose: {
    avif: "/media/studio-close.avif",
    webp: "/media/studio-close.webp",
    width: 1100,
    height: 1467,
    alt: "Cinema-Kamera auf Stativ vor dem Produkttisch im Studio Berlin",
  },
  /** Abstrakte Kampagnen-/Distributionsfläche. */
  performance: {
    avif: "/media/performance.avif",
    webp: "/media/performance.webp",
    width: 1600,
    height: 893,
    alt: "Abstrakte Kampagnenflächen mit Lichtspuren auf dunklem Hintergrund",
  },
  /* -------- Echte Aufnahmen aus dem Netwitcher-Studio --------
     Standbilder aus eigenen Drehs (Original Videos/NETWITCHER).
     realSet/realWide: nur Licht & Belichtung nachbearbeitet, Raum und
     Einrichtung unverändert. Alle anderen: reine Farbkorrektur. */
  realSet: {
    avif: "/media/real/studio-set.avif",
    webp: "/media/real/studio-set.webp",
    width: 1100,
    height: 1580,
    alt: "Set im Netwitcher-Studio: gelber Ohrensessel vor der Holzlamellenwand, grosse Softbox und Stehlampe",
  },
  /** Podcast-Set am Abend (Google-Fotos-Album), nur Farbkorrektur. */
  realNeon: {
    avif: "/media/real/studio-neon.avif",
    webp: "/media/real/studio-neon.webp",
    width: 1100,
    height: 1468,
    alt: "Podcast-Set im Netwitcher-Studio am Abend: Sessel, Mikrofon und Netwitcher-Neonschrift vor der Holzlamellenwand",
  },
  realLantern: {
    avif: "/media/real/studio-lantern.avif",
    webp: "/media/real/studio-lantern.webp",
    width: 1100,
    height: 1414,
    alt: "Netwitcher-Studio am Abend: Laternen-Softbox über dem Podcast-Set mit Neonschrift und Lichtleisten",
  },
  realDesk: {
    avif: "/media/real/studio-desk.avif",
    webp: "/media/real/studio-desk.webp",
    width: 1100,
    height: 1956,
    alt: "Empfang im Netwitcher-Studio mit dem Stern-Logo am Tresen",
  },
  /** Querformat-Ausschnitt aus realSet (gleiche Aufnahme). */
  realWide: {
    avif: "/media/real/studio-wide.avif",
    webp: "/media/real/studio-wide.webp",
    width: 1600,
    height: 900,
    alt: "Set im Netwitcher-Studio: gelber Ohrensessel, Softbox und Holzlamellenwand",
  },
  realBts: {
    avif: "/media/real/studio-bts.avif",
    webp: "/media/real/studio-bts.webp",
    width: 1100,
    height: 1956,
    alt: "Dreh im Netwitcher-Studio: Kamera auf Stativ, Softbox und Produkt-Set",
  },
} as const satisfies Record<string, ImageAsset>;

