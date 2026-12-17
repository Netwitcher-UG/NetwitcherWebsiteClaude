export const site = {
  name: "Netwitcher",
  legalName: "Netwitcher UG (haftungsbeschränkt)",
  slogan: "Magic in Every Click",
  claim: "Digital Agency & Content-Studio in Berlin",
  // Verifizierte Unternehmensdaten (Impressum/Handelsregister)
  // Hauptadresse: netwitcher.com leitet dauerhaft hierher um. Muss zu WEBSITE_PUBLIC_URL im Hub passen (Stripe-Rücksprung).
  url: "https://netwitcher.de",
  email: "info@netwitcher.com",
  phone: "017673247186",
  phoneHref: "tel:017673247186",
  whatsappNumber: "4917673247186",
  city: "Berlin",
  country: "Deutschland",
  // Registered address. Only for Impressum, AGB and Datenschutz: it has to match
  // the commercial register, so it changes there first and here afterwards.
  street: "Kochhannstraße 6",
  zip: "10249",
  // Where customers come to: studio and office. Footer, booking, contact, maps.
  visit: { street: "Landsberger Allee 394", zip: "12681", city: "Berlin" },
  hrb: "HRB 256419 B",
  registerCourt: "Amtsgericht Charlottenburg",
  representative: "Mhd Anas Sadek",
  vatId: "DE364219286",
  // Retired: the old Google appointment page. Free consultations are booked on
  // the site itself (consultationHref); keep this only as a record for the cutover.
  legacyGoogleBookingUrl: "https://calendar.app.google/wuaBBFtxvHvxJSga6",
  facebook: "https://www.facebook.com/netwitcher.de",
  instagram: "https://www.instagram.com/netwitcher",
  linkedin: "https://www.linkedin.com/company/netwitcher",
  tiktok: "https://www.tiktok.com/@netwitcher",
} as const;

/** The address customers see everywhere outside the legal pages. */
export const visitAddress = `${site.visit.street}, ${site.visit.zip} ${site.visit.city}`;
/** The same address for search engines (schema.org). */
export const postalAddress = { "@type": "PostalAddress", streetAddress: site.visit.street, postalCode: site.visit.zip, addressLocality: site.visit.city, addressCountry: "DE" } as const;

export const whatsappHref = (text?: string) =>
  `https://wa.me/${site.whatsappNumber}${
    text ? `?text=${encodeURIComponent(text)}` : ""
  }`;

export const defaultWhatsappText =
  "Hallo Netwitcher! Ich interessiere mich für Content & Marketing und hätte gern ein kostenloses Erstgespräch.";

/** Vier offizielle Social-Links für Header/Footer (beide nutzen dieselbe
 *  Liste statt sie zu duplizieren, siehe SocialIcon in components/icons.tsx).
 *  Labels bewusst nicht lokalisiert — Plattformnamen bleiben in beiden
 *  Sprachen gleich. */
export const socialLinks = [
  { id: "facebook", href: site.facebook, ariaLabel: "Netwitcher auf Facebook" },
  { id: "tiktok", href: site.tiktok, ariaLabel: "Netwitcher auf TikTok" },
  { id: "instagram", href: site.instagram, ariaLabel: "Netwitcher auf Instagram" },
  { id: "whatsapp", href: whatsappHref(), ariaLabel: "Netwitcher auf WhatsApp" },
] as const;
