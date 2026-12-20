import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import { BrandStar, BrandWordmark } from "@/components/brand/Logo";
import type { ServicePageData, SpLocale } from "@/lib/service-pages";
import { rate } from "@/lib/service-text";
import { GroupOnly, GroupSwitch, PlaceOnly } from "./flow";
import { Icon, Play } from "./icons";
import { AutomationDemo, BeforeAfter, BudgetDemo, DeviceDemo, SessionDemo, ShotsDemo, WeekDemo } from "./demos-live";

/**
 * One demonstration per service. They explain how something works with our own
 * photos and clearly labelled drawings. No customer data, no results, no numbers
 * other than the ones the Hub delivers with the page.
 */
export type Say = (ar: string, de: string, en: string) => string;
export const sayIn = (l: SpLocale): Say => (ar, de, en) => (l === "ar" ? ar : l === "de" ? de : en);

export function Demo({ page }: { page: ServicePageData }) {
  const L = sayIn(page.locale);
  const posters = page.gallery.filter((g) => g.kind === "video" && g.poster);
  switch (page.demo) {
    case "session": return perPlace(page, (offers) => <SessionDemo locale={page.locale} offers={offers.filter((o) => o.count).map((o) => ({ alias: o.alias, name: o.name, count: o.count! }))} />);
    case "shots": return <ShotsDemo locale={page.locale} />;
    case "before_after": return <BeforeAfter locale={page.locale} src={page.hero?.image ?? posters[0]?.poster ?? ""} />;
    case "week_plan": return <WeekDemo locale={page.locale} posters={posters.map((p) => ({ src: p.poster!, alt: p.alt }))} />;
    case "budget": return perPlace(page, (offers) => <BudgetDemo locale={page.locale} offers={offers.filter((o) => o.pricing && o.monthly).map((o) => ({ alias: o.alias, name: o.name, net: Number(o.pricing!.net), tax: Number(o.pricing!.tax), rate: rate(o.pricing!.taxRatePercent), currency: o.pricing!.currency }))} />);
    case "web_project": return page.hero ? <DeviceDemo locale={page.locale} src={page.hero.image} alt={page.hero.alt} /> : null;
    case "automation": return <AutomationDemo locale={page.locale} />;
    case "episode": return <Episode page={page} L={L} />;
    case "shop_path": return <ShopPath L={L} />;
    case "channels": return <Channels L={L} />;
    case "tiktok": return <TikTok page={page} L={L} />;
    case "identity": return <Identity L={L} />;
    case "search": return <Search L={L} />;
    case "month_plan": return <Month L={L} />;
    default: return null;
  }
}

/** A demonstration speaks about the packages of the chosen place, not about both lists at once. */
const perPlace = (page: ServicePageData, show: (offers: ServicePageData["offers"]) => ReactNode) =>
  page.locations.length < 2 ? show(page.offers) : <>{page.locations.map((p) => <Fragment key={p}><PlaceOnly when={p}>{show(page.offers.filter((o) => o.location === p))}</PlaceOnly></Fragment>)}</>;

function Episode({ page, L }: { page: ServicePageData; L: Say }) {
  const clips = page.offers.find((o) => o.highlighted && o.count)?.count ?? 0;
  const src = page.hero?.image;
  if (!src || !clips) return null;
  const spots = ["8% 50%", "48% 50%", "90% 50%", "30% 50%", "68% 50%"];
  return (
    <div className="sp-episode">
      <div className="sp-episode-main">
        <Image src={src} alt="" fill sizes="(max-width: 1024px) 94vw, 620px" />
        <span className="sp-tag">{L("الحلقة الكاملة", "Die ganze Folge", "The full episode")}</span>
        <i className="sp-track" aria-hidden="true">{Array.from({ length: clips }, (_, i) => <b key={i} style={{ insetInlineStart: `${10 + (i * 78) / Math.max(1, clips - 1)}%` }} />)}</i>
      </div>
      <ul className="sp-clips">
        {Array.from({ length: Math.min(clips, 5) }, (_, i) => (
          <li key={i}>
            <Image src={src} alt="" fill sizes="(max-width: 1024px) 30vw, 190px" style={{ objectPosition: spots[i % spots.length] }} />
            <span>{L(`مقطع ${i + 1}`, `Clip ${i + 1}`, `Clip ${i + 1}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Phone = ({ children, label }: { children: ReactNode; label: string }) => (
  <li className="sp-phone">
    <div aria-hidden="true">{children}</div>
    <p>{label}</p>
  </li>
);

function ShopPath({ L }: { L: Say }) {
  const item = L("عطر للبيت", "Raumduft", "Room scent");
  return (
    <ol className="sp-phones" tabIndex={0} aria-label={L("خطوات الطلب", "Schritte der Bestellung", "Steps of an order")}>
      <Phone label={L("يتصفح المتجر", "Shop entdecken", "Browse the shop")}>
        <span className="sp-ui-bar">Frida Home</span>
        <span className="sp-ui-img sp-ui-tall"><Image src="/portfolio/frida-eu/shop-01.webp" alt="" fill sizes="220px" /></span>
        <span className="sp-ui-line" /><span className="sp-ui-line sp-ui-short" />
      </Phone>
      <Phone label={L("يفتح المنتج", "Produkt ansehen", "Open a product")}>
        <span className="sp-ui-img sp-ui-tall"><Image src="/portfolio/frida-eu/shop-02.webp" alt="" fill sizes="220px" /></span>
        <b>{item}</b><span className="sp-ui-line" /><span className="sp-ui-btn">{L("أضف إلى السلة", "In den Warenkorb", "Add to cart")}</span>
      </Phone>
      <Phone label={L("يراجع السلة", "Warenkorb prüfen", "Check the cart")}>
        <span className="sp-ui-bar">{L("السلة", "Warenkorb", "Cart")}</span>
        <span className="sp-ui-row"><span className="sp-ui-img"><Image src="/portfolio/frida-eu/shop-02.webp" alt="" fill sizes="60px" /></span><span><b>{item}</b><small>1 ×</small></span></span>
        <span className="sp-ui-line" /><span className="sp-ui-line sp-ui-short" /><span className="sp-ui-btn">{L("للدفع", "Zur Kasse", "Checkout")}</span>
      </Phone>
      <Phone label={L("يدفع", "Bezahlen", "Pay")}>
        <span className="sp-ui-bar">{L("الدفع", "Kasse", "Checkout")}</span>
        <span className="sp-ui-field">{L("العنوان", "Adresse", "Address")}</span><span className="sp-ui-field">{L("الشحن", "Versand", "Shipping")}</span><span className="sp-ui-field">{L("طريقة الدفع", "Zahlungsart", "Payment method")}</span>
        <span className="sp-ui-btn sp-ui-done"><Icon name="check" size={16} />{L("تم الطلب", "Bestellt", "Ordered")}</span>
      </Phone>
    </ol>
  );
}

function Channels({ L }: { L: Say }) {
  const channels = ["Shopify", "Amazon", "eBay", "TikTok Shop"];
  const rows: [string, string, boolean[]][] = [
    [L("الإثنين", "Montag", "Monday"), L("نراجع الطلبات والمرتجعات", "Bestellungen und Retouren prüfen", "Check orders and returns"), [true, true, true, true]],
    [L("الثلاثاء", "Dienstag", "Tuesday"), L("نعدّل المخزون", "Bestände abgleichen", "Update stock"), [true, true, true, true]],
    [L("الأربعاء", "Mittwoch", "Wednesday"), L("نحسّن نصوص وصور المنتجات", "Texte und Bilder verbessern", "Improve texts and images"), [true, true, false, false]],
    [L("الخميس", "Donnerstag", "Thursday"), L("نراجع الأسعار", "Preise prüfen", "Review prices"), [true, true, true, false]],
    [L("الجمعة", "Freitag", "Friday"), L("ملخص الأسبوع لك", "Wochenübersicht an dich", "Weekly summary to you"), [true, true, true, true]],
  ];
  return (
    <div className="sp-table" tabIndex={0} role="region" aria-label={L("مهام الأسبوع حسب المتجر", "Wochenaufgaben je Kanal", "Weekly tasks per channel")}>
      <table>
        <thead><tr><th scope="col">{L("المهمة", "Aufgabe", "Task")}</th>{channels.map((c) => <th scope="col" key={c}><bdi>{c}</bdi></th>)}</tr></thead>
        <tbody>{rows.map(([day, task, on]) => <tr key={day}><th scope="row"><small>{day}</small>{task}</th>{on.map((x, i) => <td key={i}>{x ? <><Icon name="check" size={20} /><span className="sr">{L("نعم", "ja", "yes")}</span></> : <span className="sr">{L("لا", "nein", "no")}</span>}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function TikTok({ page, L }: { page: ServicePageData; L: Say }) {
  const setup = [L("نجهّز الحساب والمستندات معك", "Konto und Unterlagen mit dir vorbereiten", "Prepare the account and documents with you"), L("نربط المتجر", "Shop verbinden", "Connect the shop"), L("نضيف المنتجات المتفق عليها", "Vereinbarte Produkte anlegen", "Add the agreed products"), L("نسلّمك المتجر وهو جاهز للمراجعة من تيك توك", "Übergabe, sobald TikTok prüfen kann", "Hand over once TikTok can review it")];
  const manage = [L("نحدّث المنتجات والأسعار", "Produkte und Preise pflegen", "Keep products and prices up to date"), L("نتابع الطلبات", "Bestellungen im Blick behalten", "Keep an eye on orders"), L("نربط الفيديوهات بالمنتجات", "Videos mit Produkten verknüpfen", "Link videos to products"), L("تصلك نظرة شهرية", "Monatlicher Überblick für dich", "A monthly overview for you")];
  return (
    <div className="sp-tiktok">
      <div className="sp-vertical" aria-hidden="true">
        <Image src="/portfolio/frida-eu/duftwelten.webp" alt="" fill sizes="280px" />
        <span className="sp-play"><Play size={26} /></span>
        <span className="sp-ui-product"><span className="sp-ui-img"><Image src="/portfolio/frida-eu/shop-02.webp" alt="" fill sizes="60px" /></span><span><b>{L("عطر للبيت", "Raumduft", "Room scent")}</b><small>{L("اشترِ من الفيديو", "Direkt im Video kaufen", "Buy from the video")}</small></span></span>
      </div>
      <div>
        <GroupSwitch label={L("تجهيز أو إدارة", "Einrichten oder betreuen", "Set up or manage")} name="sp-demo-group" />
        {page.groups.map((g) => <GroupOnly key={g.key} when={g.key}><ol className="sp-numbered">{(g.key === "setup" ? setup : manage).map((x) => <li key={x}>{x}</li>)}</ol></GroupOnly>)}
      </div>
    </div>
  );
}

function Identity({ L }: { L: Say }) {
  return (
    <ul className="sp-identity">
      <li className="sp-id-wall"><Image src="/media/real/brand-desk-wide.webp" alt={L("شعار نتويتشر مضيء في مكتبنا", "Leuchtendes Netwitcher-Logo in unserem Büro", "The lit Netwitcher logo in our office")} fill sizes="(max-width: 1024px) 94vw, 600px" /><span className="sp-tag">{L("في المكتب", "Im Büro", "In the office")}</span></li>
      <li className="sp-id-card"><div aria-hidden="true"><BrandStar size={44} /><BrandWordmark height={12} /><small>Berlin</small></div><span>{L("بطاقة عمل", "Visitenkarte", "Business card")}</span></li>
      <li className="sp-id-post"><div aria-hidden="true"><BrandStar size={74} /></div><span>{L("وسائل التواصل", "Social Media", "Social media")}</span></li>
      <li className="sp-id-van">
        <svg viewBox="0 0 320 150" aria-hidden="true"><path d="M18 108V42a14 14 0 0 1 14-14h170c9 0 16 3 22 10l34 38 34 8c10 2 16 10 16 20v4a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10Z" fill="#fff" stroke="#d9cdf3" strokeWidth="2" /><path d="M206 42h-8v34h46l-26-30c-3-3-7-4-12-4Z" fill="#dcd3f2" /><path d="M18 96h290v12a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10Z" fill="#6d35dd" /><circle cx="76" cy="118" r="22" fill="#0e1136" /><circle cx="76" cy="118" r="9" fill="#fff" /><circle cx="250" cy="118" r="22" fill="#0e1136" /><circle cx="250" cy="118" r="9" fill="#fff" /></svg>
        <i aria-hidden="true"><BrandStar size={40} /><BrandWordmark height={11} /></i>
        <span>{L("السيارة", "Fahrzeug", "Vehicle")}</span>
      </li>
    </ul>
  );
}

function Search({ L }: { L: Say }) {
  const notes = [
    L("اسم واضح مع الخدمة والمدينة", "Klarer Name mit Leistung und Stadt", "A clear name with service and city"),
    L("ساعات العمل والعنوان صحيحة", "Richtige Öffnungszeiten und Adresse", "Correct opening hours and address"),
    L("وصف يجيب عن سؤال العميل", "Beschreibung, die die Frage beantwortet", "A description that answers the question"),
    L("صور حقيقية وروابط مباشرة", "Echte Fotos und direkte Links", "Real photos and direct links"),
  ];
  return (
    <div className="sp-search">
      <div className="sp-serp" aria-hidden="true">
        <span className="sp-serp-q">{L("تصليح دراجات في برلين", "Fahrradwerkstatt Berlin", "bike repair Berlin")}</span>
        <div><b><em>1</em>{L("ورشة مثال، تصليح دراجات", "Beispiel-Werkstatt, Fahrradreparatur", "Example Workshop, bike repair")}</b><small><em>2</em>{L("مفتوح حتى 18:00، شارع المثال 1", "Geöffnet bis 18:00, Musterstraße 1", "Open until 18:00, Musterstrasse 1")}</small>
          <p><em>3</em>{L("تصليح في اليوم نفسه لأغلب الأعطال. تُحضر الدراجة، ونخبرك بالسعر قبل أن نبدأ.", "Viele Reparaturen am selben Tag. Du erfährst den Preis, bevor wir anfangen.", "Most repairs on the same day. You hear the price before we start.")}</p>
          <span className="sp-serp-links"><em>4</em><i>{L("اتصال", "Anrufen", "Call")}</i><i>{L("الطريق", "Route", "Directions")}</i><i>{L("موعد", "Termin", "Book")}</i></span></div>
      </div>
      <ol className="sp-numbered">{notes.map((n) => <li key={n}>{n}</li>)}</ol>
    </div>
  );
}

function Month({ L }: { L: Say }) {
  const weeks: [string, string, string][] = [
    [L("الأسبوع 1", "Woche 1", "Week 1"), L("تصوير", "Dreh", "Shoot"), L("نتفق على الأفكار ونصوّر", "Ideen abstimmen und drehen", "Agree on ideas and film")],
    [L("الأسبوع 2", "Woche 2", "Week 2"), L("مونتاج", "Schnitt", "Editing"), L("ننجز المونتاج وتشاهد كل شيء قبل النشر", "Schneiden, du siehst alles vorab", "We edit, you see everything first")],
    [L("الأسبوع 3", "Woche 3", "Week 3"), L("نشر", "Veröffentlichen", "Publishing"), L("نجدول وننشر", "Planen und posten", "Schedule and post")],
    [L("الأسبوع 4", "Woche 4", "Week 4"), L("متابعة", "Auswerten", "Review"), L("نظرة على الشهر وخطة للشهر القادم", "Rückblick und Plan für den nächsten Monat", "A look back and a plan for next month")],
  ];
  return <ol className="sp-month-plan">{weeks.map(([w, title, text], i) => <li key={w} data-n={i}><small>{w}</small><b>{title}</b><p>{text}</p></li>)}</ol>;
}
