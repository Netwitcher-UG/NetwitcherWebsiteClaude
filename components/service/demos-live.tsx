"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import type { SpLocale } from "@/lib/service-pages";
import { price } from "@/lib/service-text";
import { Icon } from "./icons";

const sayIn = (l: SpLocale) => (ar: string, de: string, en: string) => (l === "ar" ? ar : l === "de" ? de : en);

function Choice<V extends string>({ legend, value, onChange, options, hide }: { legend: string; value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; hide?: boolean }) {
  const name = useId();
  return (
    <fieldset className="sp-switch">
      <legend className={hide ? "sr" : undefined}>{legend}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** How long the reels of a package last. The counts are the packages' own. */
export function SessionDemo({ locale, offers }: { locale: SpLocale; offers: { alias: string; name: string; count: number }[] }) {
  const L = sayIn(locale);
  const [alias, setAlias] = useState(offers[0]?.alias ?? "");
  const [pace, setPace] = useState<"1" | "2" | "3">("2");
  const count = offers.find((o) => o.alias === alias)?.count ?? 0;
  if (!count) return null;
  const per = Number(pace);
  const weeks = Math.ceil(count / per);
  return (
    <div className="sp-session">
      <div className="sp-session-set">
        <Choice legend={L("الباقة", "Paket", "Package")} value={alias} onChange={setAlias} options={offers.map((o) => ({ value: o.alias, label: L(`${o.count} ريلز`, `${o.count} Reels`, `${o.count} reels`) }))} />
        <Choice legend={L("كم مرة تريد أن تنشر في الأسبوع؟", "Wie oft möchtest du pro Woche posten?", "How often do you want to post per week?")} value={pace} onChange={setPace} options={[{ value: "1", label: L("مرة", "1 ×", "Once") }, { value: "2", label: L("مرتين", "2 ×", "Twice") }, { value: "3", label: L("3 مرات", "3 ×", "3 times") }]} />
      </div>
      <div className="sp-weeks">
        <p aria-live="polite">{L("جلسة واحدة تكفيك حتى", "Ein Dreh reicht bis", "One shoot lasts until")} <b>{L(`الأسبوع ${weeks}`, `Woche ${weeks}`, `week ${weeks}`)}</b></p>
        <ol aria-hidden="true">
          {Array.from({ length: weeks }, (_, w) => (
            <li key={w}>
              <small>{w + 1}</small>
              {Array.from({ length: per }, (_, i) => <i key={i} data-on={w * per + i < count || undefined} />)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Raw files against a finished film: what lands in the customer's folder. */
export function ShotsDemo({ locale }: { locale: SpLocale }) {
  const L = sayIn(locale);
  const [mode, setMode] = useState<"raw" | "film">("raw");
  const film = mode === "film";
  const shots: [string, string][] = [
    ["/media/real/studio-wide.webp", L("المكان", "Der Raum", "The room")],
    ["/media/real/studio-session-wide.webp", L("الشخص", "Der Mensch", "The person")],
    ["/media/real/studio-talk-wide.webp", L("الجو", "Die Stimmung", "The mood")],
  ];
  return (
    <div className="sp-shots" data-film={film || undefined}>
      <Choice hide legend={L("ماذا تستلم", "Was du bekommst", "What you receive")} value={mode} onChange={setMode} options={[{ value: "raw", label: L("ملفات خام", "Rohmaterial", "Raw footage") }, { value: "film", label: L("فيلم ممنتج", "Fertiger Film", "Finished film") }]} />
      <div className="sp-shot-row">
        {shots.map(([src, label], i) => (
          <figure key={src}>
            <div><Image src={src} alt="" fill sizes="(max-width: 1024px) 31vw, 380px" /></div>
            <figcaption>{film ? label : <bdi dir="ltr">{`C000${i + 1}.MP4`}</bdi>}</figcaption>
          </figure>
        ))}
      </div>
      <div className="sp-lanes" aria-hidden="true"><i /><i /><i /></div>
      <p aria-live="polite">{film ? L("لقطات مرتبة ومقصوصة مع موسيقى ونصوص، في ملف واحد جاهز للنشر.", "Geordnet, geschnitten, mit Musik und Text. Eine Datei, bereit zum Veröffentlichen.", "Sorted, cut, with music and text. One file, ready to publish.") : L("كل اللقطات كما صُوّرت. إذا كان لديك من يقوم بالمونتاج، فهي تكفيك.", "Alle Aufnahmen, wie sie gedreht wurden. Richtig, wenn du selbst schneidest.", "Every shot as it was filmed. Right for you if you edit yourself.")}</p>
    </div>
  );
}

/** One frame, two states. The slider is a normal range input: mouse, touch and arrow keys. */
export function BeforeAfter({ locale, src }: { locale: SpLocale; src: string }) {
  const L = sayIn(locale);
  const [at, setAt] = useState(50);
  const frame = (after: boolean) => (
    <div className={after ? "sp-ba-after" : "sp-ba-before"} style={after ? { clipPath: `inset(0 0 0 ${at}%)` } : undefined} aria-hidden="true">
      <Image src={src} alt="" fill sizes="(max-width: 1024px) 80vw, 340px" />
      {after ? <span className="sp-ba-text">{L("3 أشياء يجب أن تعرفها", "3 Dinge, die du wissen solltest", "3 things you should know")}</span> : <bdi className="sp-ba-rec" dir="ltr">● REC 00:00:07</bdi>}
    </div>
  );
  return (
    <div className="sp-ba">
      <div className="sp-ba-stage" dir="ltr">
        {frame(false)}
        {frame(true)}
        <i className="sp-ba-line" style={{ left: `${at}%` }} aria-hidden="true" />
        <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label={L("قارن قبل وبعد المونتاج", "Vor und nach dem Schnitt vergleichen", "Compare before and after the edit")} />
        <span className="sp-ba-l">{L("قبل", "Vorher", "Before")}</span>
        <span className="sp-ba-r">{L("بعد", "Nachher", "After")}</span>
      </div>
      <ul className="sp-ticks">
        {[L("نحذف الوقفات والكلام الزائد", "Pausen und Versprecher fallen weg", "Pauses and slips are removed"), L("نضيف نصوصاً على الشاشة", "Texte erscheinen im Bild", "Text appears on screen"), L("نضبط الألوان والصوت", "Farben und Ton werden angepasst", "Colour and sound are adjusted"), L("يخرج بالمقاس الصحيح للنشر", "Das Format passt zum Kanal", "The format fits the channel")].map((x) => <li key={x}><Icon name="check" size={20} />{x}</li>)}
      </ul>
    </div>
  );
}

export function WeekDemo({ locale, posters }: { locale: SpLocale; posters: { src: string; alt: string }[] }) {
  const L = sayIn(locale);
  const days = locale === "ar" ? ["إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد"] : locale === "de" ? ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const posts = [
    { day: 0, time: "18:00", kind: "Reel", text: L("سؤال يطرحه عملاؤك كل يوم، وجوابه في 20 ثانية.", "Eine Frage, die deine Kunden täglich stellen, in 20 Sekunden beantwortet.", "A question your customers ask every day, answered in 20 seconds.") },
    { day: 2, time: "12:30", kind: "Reel", text: L("من خلف الكواليس: كيف يسير عملك.", "Hinter den Kulissen: So arbeitest du.", "Behind the scenes: how you work.") },
    { day: 4, time: "17:00", kind: "Reel", text: L("تذكير قبل عطلة نهاية الأسبوع مع دعوة لحجز موعد.", "Erinnerung fürs Wochenende mit Einladung zum Termin.", "A weekend reminder with an invitation to book.") },
  ];
  const [at, setAt] = useState(0);
  const name = useId();
  const post = posts[at];
  const poster = posters[at % Math.max(1, posters.length)];
  return (
    <div className="sp-week">
      <fieldset className="sp-week-days">
        <legend className="sr">{L("اختر منشوراً", "Beitrag wählen", "Choose a post")}</legend>
        {days.map((d, i) => {
          const n = posts.findIndex((p) => p.day === i);
          return n < 0 ? <span key={d} aria-hidden="true"><small>{d}</small></span> : (
            <label key={d}>
              <input type="radio" name={name} checked={at === n} onChange={() => setAt(n)} />
              <span><small>{d}</small><b>{posts[n].kind}</b><bdi dir="ltr">{posts[n].time}</bdi></span>
            </label>
          );
        })}
      </fieldset>
      <div className="sp-post" aria-live="polite">
        {poster && <div><Image src={poster.src} alt={poster.alt} fill sizes="130px" /></div>}
        <div>
          <p><b>{post.kind}</b> {days[post.day]} <bdi dir="ltr">{post.time}</bdi></p>
          <p>{post.text}</p>
          <ul className="sp-ticks">{[L("النص مكتوب", "Text geschrieben", "Caption written"), L("وافقتَ عليه", "Von dir freigegeben", "Approved by you"), L("مجدول", "Eingeplant", "Scheduled")].map((x) => <li key={x}><Icon name="check" size={18} />{x}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

/** Adds up costs. Deliberately no reach, clicks or return. */
export function BudgetDemo({ locale, offers }: { locale: SpLocale; offers: { alias: string; name: string; net: number; rate: string; currency: string }[] }) {
  const L = sayIn(locale);
  const id = useId();
  const [alias, setAlias] = useState(offers[0]?.alias ?? "");
  const [spend, setSpend] = useState("500");
  const offer = offers.find((o) => o.alias === alias);
  if (!offer) return null;
  const ads = Math.min(1_000_000, Math.max(0, Number(spend.replace(",", ".")) || 0));
  const all = ads + offer.net;
  const p = (n: number) => <bdi dir="ltr">{price(n, offer.currency, locale)}</bdi>;
  return (
    <div className="sp-budget">
      <Choice legend={L("خطة الإدارة", "Betreuungspaket", "Management plan")} value={alias} onChange={setAlias} options={offers.map((o) => ({ value: o.alias, label: o.name }))} />
      <div className="sp-field">
        <label htmlFor={id}>{L("ميزانية الإعلان في الشهر", "Werbebudget pro Monat", "Ad budget per month")}<small>{L("تُدفع مباشرة للمنصة", "zahlst du direkt an die Plattform", "paid directly to the platform")}</small></label>
        <div className="sp-euro"><input id={id} inputMode="decimal" dir="ltr" value={spend} onChange={(e) => setSpend(e.target.value.replace(/[^\d.,]/g, "").slice(0, 8))} /><span aria-hidden="true">€</span></div>
      </div>
      <div className="sp-bar" aria-hidden="true"><i style={{ flexGrow: offer.net }} /><i style={{ flexGrow: Math.max(ads, 0.01) }} /></div>
      <dl aria-live="polite">
        <div><dt><i />{L("أتعابنا", "Unser Honorar", "Our fee")}</dt><dd>{p(offer.net)}</dd></div>
        <div><dt><i />{L("للمنصات", "An die Plattformen", "To the platforms")}</dt><dd>{p(ads)}</dd></div>
        <div><dt>{L("المجموع في الشهر، قبل الضريبة", "Zusammen pro Monat, netto", "Together per month, net")}</dt><dd>{p(all)}</dd></div>
      </dl>
      <p className="sp-fine sp-start">{L(`الأسعار قبل الضريبة. تُضاف ضريبة القيمة المضافة (${offer.rate}%) على أتعابنا في الخطوة الأخيرة.`, `Preise zzgl. ${offer.rate} % MwSt. Auf unser Honorar kommt sie im letzten Schritt dazu.`, `Prices before VAT. ${offer.rate}% VAT is added to our fee in the last step.`)}</p>
    </div>
  );
}

/** One photo of the real project, moved to the screen somebody wants to see. */
export function DeviceDemo({ locale, src, alt }: { locale: SpLocale; src: string; alt: string }) {
  const L = sayIn(locale);
  const [on, setOn] = useState<"all" | "desktop" | "tablet" | "phone">("all");
  return (
    <div className="sp-device">
      <Choice hide legend={L("حجم الشاشة", "Bildschirm", "Screen")} value={on} onChange={setOn} options={[{ value: "all", label: L("الكل", "Alle", "All") }, { value: "desktop", label: L("كمبيوتر", "Desktop", "Desktop") }, { value: "tablet", label: L("جهاز لوحي", "Tablet", "Tablet") }, { value: "phone", label: L("هاتف", "Handy", "Phone") }]} />
      <div className="sp-device-stage" data-on={on}><Image src={src} alt={alt} fill sizes="(max-width: 1024px) 94vw, 1100px" quality={90} /></div>
    </div>
  );
}

/** Nothing is sent or stored: names and messages are invented and stay in this component. */
export function AutomationDemo({ locale }: { locale: SpLocale }) {
  const L = sayIn(locale);
  const tasks = [
    { value: "booking", label: L("رسالة لموعد", "Anfrage zu Termin", "Message to booking"), steps: [L("رسالة جديدة: «أريد موعداً يوم الثلاثاء»", "Neue Nachricht: „Ich hätte gern einen Termin am Dienstag“", "New message: “I would like an appointment on Tuesday”"), L("المساعد يتحقق من المواعيد المتاحة", "Der Assistent prüft freie Zeiten", "The assistant checks free times"), L("يقترح 10:00 أو 14:30", "Er schlägt 10:00 oder 14:30 vor", "It suggests 10:00 or 14:30"), L("الموعد في التقويم، والتأكيد أُرسل", "Termin im Kalender, Bestätigung verschickt", "Appointment in the calendar, confirmation sent")] },
    { value: "invoice", label: L("فاتورة للمحاسبة", "Rechnung zur Ablage", "Invoice to filing"), steps: [L("وصلت فاتورة بالبريد الإلكتروني", "Eine Rechnung kommt per E-Mail", "An invoice arrives by email"), L("يُقرأ المبلغ والتاريخ", "Betrag und Datum werden gelesen", "Amount and date are read"), L("تُحفظ في المجلد الصحيح", "Sie landet im richtigen Ordner", "It goes to the right folder"), L("توافق بنقرة واحدة", "Du gibst mit einem Klick frei", "You approve with one click")] },
    { value: "follow", label: L("متابعة عرض سعر", "Angebot nachfassen", "Follow up a quote"), steps: [L("أُرسل عرض سعر ولم يصل رد", "Ein Angebot bleibt ohne Antwort", "A quote gets no reply"), L("بعد 3 أيام يُجهَّز تذكير", "Nach 3 Tagen entsteht eine Erinnerung", "After 3 days a reminder is prepared"), L("تقرأ النص وتوافق عليه", "Du liest den Text und gibst ihn frei", "You read the text and approve it"), L("الرد يُحفظ في ملف العميل", "Die Antwort landet beim Kunden im System", "The reply is filed with the customer")] },
  ];
  const [task, setTask] = useState(tasks[0].value);
  const [step, setStep] = useState(4);
  const [running, setRunning] = useState(false);
  const steps = tasks.find((x) => x.value === task)!.steps;
  useEffect(() => {
    if (!running) return;
    const wait = matchMedia("(prefers-reduced-motion: reduce)").matches ? 250 : 900;
    const timer = setTimeout(() => (step < 4 ? setStep(step + 1) : setRunning(false)), wait);
    return () => clearTimeout(timer);
  }, [running, step]);
  const run = () => { setStep(1); setRunning(true); };
  return (
    <div className="sp-auto">
      <Choice legend={L("أي مهمة تتكرر لديك؟", "Welche Aufgabe wiederholt sich bei dir?", "Which task keeps coming back?")} value={task} onChange={(v) => { setTask(v); setStep(4); setRunning(false); }} options={tasks} />
      <ol aria-live="polite">{steps.map((s, i) => <li key={s} data-on={i < step || undefined}><i aria-hidden="true">{i < step ? <Icon name="check" size={16} /> : i + 1}</i>{s}</li>)}</ol>
      <button type="button" className="sp-second" onClick={run} disabled={running}>{L("شاهدها خطوة بخطوة", "Schritt für Schritt ansehen", "Watch it step by step")}</button>
    </div>
  );
}
