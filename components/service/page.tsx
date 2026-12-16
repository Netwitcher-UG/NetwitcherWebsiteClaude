import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getServiceList, getServicePage, spPath, spPrefix, SLUG, type Offer, type Place, type ServicePageData, type SpLocale } from "@/lib/service-pages";
import { dateLong, duration, isCalendar, isQuote, offerLine, price, rate, spText, type T } from "@/lib/service-text";
import { site, whatsappHref } from "@/lib/site";
import { Demo } from "./demos";
import { GroupCta, GroupOnly, GroupSwitch, OfferSeen, OpenButton, PlaceOnly, PlaceSwitch, ServiceFlow, StickyCta, type FlowPage } from "./flow";
import { Icon, Pin } from "./icons";
import { Gallery, HeroMedia, NextTimes, WhatsAppButton } from "./media";

type Search = Record<string, string | string[] | undefined>;
export type PageProps = { params: Promise<{ service: string }>; searchParams: Promise<Search> };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const ALIAS = /^[a-z0-9-]{1,60}$/;
const PLACE: Record<string, Place> = { studio: "STUDIO", onsite: "CUSTOMER_SITE" };
const INDUSTRY = /^[a-z]{2,20}$/;

async function load(locale: SpLocale, props: PageProps) {
  const slug = (await props.params).service;
  const sp = await props.searchParams;
  const preview = one(sp.preview).slice(0, 400);
  if (!SLUG.test(slug)) return null;
  // Addresses that are no service never reach the Hub one by one.
  const list = await getServiceList();
  if (!preview && list && !list.pages.some((p) => p.slug === slug && p.locales.includes(locale))) return null;
  const industry = INDUSTRY.test(one(sp.industry)) ? one(sp.industry) : "";
  let page = await getServicePage(slug, locale, industry, preview);
  // A dated campaign offer is only there for whoever asks for it by name.
  const wanted = one(sp.package);
  if (page && ALIAS.test(wanted) && !page.offers.some((o) => o.alias === wanted)) page = (await getServicePage(slug, locale, industry, preview, wanted)) ?? page;
  return page ? { page, sp, preview } : null;
}

export async function serviceMetadata(locale: SpLocale, props: PageProps): Promise<Metadata> {
  const r = await load(locale, props);
  if (!r) return { robots: { index: false } };
  const { page, preview } = r;
  const image = page.shareImage && `${site.url}${page.shareImage}`;
  return {
    title: { absolute: `${page.seoTitle || page.name} | Netwitcher` },
    description: page.seoDescription,
    // Campaign parameters and industry links all point to the one permanent address.
    alternates: { canonical: spPath(locale, page.slug), languages: { ...Object.fromEntries(page.locales.map((l) => [l, spPath(l, page.slug)])), "x-default": spPath("de", page.slug) } },
    robots: preview ? { index: false, follow: false } : undefined,
    openGraph: { type: "website", siteName: site.name, locale: { ar: "ar_AR", de: "de_DE", en: "en_GB" }[locale], url: spPath(locale, page.slug), title: page.seoTitle || page.name, description: page.seoDescription, ...(image ? { images: [image] } : {}) },
  };
}

/** The cheapest offer of the same kind, or the one the link names. The link never selects something else in silence. */
function firstOffer(page: ServicePageData, sp: Search): { offer: Offer | undefined; alias: string | null; linked: string | null; notice: "gone" | "no_monthly" | null } {
  const wanted = one(sp.package);
  const monthly = one(sp.billing) === "monthly";
  const at = PLACE[one(sp.location)];
  const there = at && page.locations.includes(at) ? page.offers.filter((o) => o.location === at) : page.offers.filter((o) => page.locations.length < 2 || o.location === page.locations[0] || !page.locations.includes(o.location ?? "ONLINE"));
  const pool = monthly && there.some((o) => o.monthly) ? there.filter((o) => o.monthly) : there.length ? there : page.offers;
  const byPrice = [...pool].filter((o) => o.pricing).sort((a, b) => Number(a.pricing!.net) - Number(b.pricing!.net));
  const cheapest = (page.groups.length ? pool[0] : byPrice[0]) ?? pool[0];
  const found = page.offers.find((o) => o.alias === wanted);
  if (found) return { offer: found, alias: found.alias, linked: wanted, notice: null };
  if (wanted && /^[a-z0-9-]{1,60}$/.test(wanted) && page.flow !== "FREE_CONSULTATION") return { offer: cheapest, alias: null, linked: wanted, notice: "gone" };
  return { offer: cheapest, alias: cheapest?.alias ?? null, linked: null, notice: monthly && !page.offers.some((o) => o.monthly) ? "no_monthly" : null };
}

const cheapestOf = (list: Offer[]) => [...list].filter((o) => o.pricing).sort((a, b) => Number(a.pricing!.net) - Number(b.pricing!.net))[0] ?? list[0];

function pickExperiment(page: ServicePageData) {
  const e = page.experiments[0];
  if (!e?.variants.length) return null;
  return { key: e.key, variant: e.variants[Math.floor(Math.random() * e.variants.length)] };
}

export async function ServicePage({ locale, ...props }: PageProps & { locale: SpLocale }) {
  const r = await load(locale, props);
  if (!r) notFound();
  const { page, sp, preview } = r;
  const t = spText(locale);
  const { offer, alias, linked, notice } = firstOffer(page, sp);
  const test = pickExperiment(page);
  const copy = { headline: test?.variant.headline || page.headline, highlight: test?.variant.headline ? test.variant.highlight || "" : page.highlight, subhead: test?.variant.subhead || page.subhead };
  const consult = page.family === "E";
  // The review of a running campaign is a conversation, so this one button leads to the calendar of the consultation.
  const reviewHref = page.slug === "paid-ads" ? `${spPath(locale, "beratung")}?from=${page.slug}` : null;
  const flowPage: FlowPage = { slug: page.slug, family: page.family, flow: page.flow, locale, industry: page.industry, version: page.version, name: page.name, groups: page.groups, offers: page.offers, extras: page.extras, scope: page.scope, booking: page.booking, cta: page.cta, locations: page.locations, sameBudget: page.sameBudget };
  const initialPlace: Place | null = page.locations.length > 1 ? (offer?.location && page.locations.includes(offer.location) ? offer.location : page.locations[0]) : null;
  const places = { STUDIO: t("placeSTUDIO"), CUSTOMER_SITE: t("placeCUSTOMER_SITE") };
  const ended = notice === "gone" ? page.endedOffer : null;
  const cta = reviewHref ? <a className="sp-cta" href={reviewHref}><span>{page.cta}</span><Icon name="chevron" size={22} className="sp-fwd" /></a> : page.groups.length ? <GroupCta /> : <OpenButton>{page.cta}</OpenButton>;
  const demo = page.demo !== "none" && page.demo !== "agenda" ? <Demo page={page} /> : null;
  const leadDemo = !page.hero && Boolean(demo);

  const demoBlock = demo && (
    <section className="sp-section" key="demo">
      <h2 className="sp-h2">{page.demoTitle}</h2>
      {demo}
      {page.demoNote && <p className="sp-fine sp-start">{page.demoNote}</p>}
    </section>
  );
  const gallery = page.gallery.length > 0 && (
    <div className="sp-work">
      <h2 className="sp-ruled"><span>{page.galleryTitle}</span></h2>
      <Gallery items={page.gallery} locale={locale} title={page.galleryTitle} />
    </div>
  );
  const steps = page.steps.length > 0 && (
    <section className="sp-section" key="steps">
      <h2 className="sp-h2">{consult ? page.demoTitle || t("steps") : t("steps")}</h2>
      <ol className="sp-steps">{page.steps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      {consult && page.demoNote && <p className="sp-fine sp-start">{page.demoNote}</p>}
    </section>
  );
  const blocks: Record<string, ReactNode> = {
    demo: leadDemo ? null : demoBlock,
    offers: consult ? null : <Offers key="offers" page={page} t={t} />,
    included: (page.included.length > 0 || page.excluded.length > 0) && (
      <section className="sp-section sp-two" key="included">
        {page.included.length > 0 && <div><h2 className="sp-h2">{t("included")}</h2><ul className="sp-ticks">{page.included.map((x) => <li key={x}><Icon name="check" size={20} />{x}</li>)}</ul></div>}
        {page.excluded.length > 0 && <div><h2 className="sp-h3">{t("notIncluded")}</h2><ul className="sp-ticks sp-not">{page.excluded.map((x) => <li key={x}><Icon name="minus" size={20} />{x}</li>)}</ul></div>}
      </section>
    ),
    steps: consult ? null : steps,
    fit: page.fit.length > 0 && <section className="sp-section sp-fit" key="fit"><h2 className="sp-h2">{t("fit")}</h2><ul>{page.fit.map((x) => <li key={x}>{x}</li>)}</ul></section>,
    reviews: page.reviews.length > 0 && <section className="sp-section" key="reviews"><h2 className="sp-h2">{t("reviews")}</h2><div className="sp-reviews">{page.reviews.map((x) => <blockquote key={x.name + x.text}><p>{x.text}</p><footer>{x.name}</footer></blockquote>)}</div></section>,
    faq: page.faqs.length > 0 && <section className="sp-section sp-faq" key="faq"><h2 className="sp-h2">{t("faq")}</h2><div>{page.faqs.map((f) => <details key={f.id}><summary>{f.q}<Icon name="plus" size={22} /></summary><p>{f.a}</p></details>)}</div></section>,
    closing: page.closingTitle && <section className="sp-closing" key="closing" data-sp-closing><h2 className="sp-h2">{page.closingTitle}</h2><p>{page.closingText}</p>{cta}</section>,
  };
  const agendaFirst = consult && test?.variant.agendaFirst;

  return (
    <ServiceFlow page={flowPage} preview={preview} linkPackage={linked} initialAlias={alias} linkNotice={ended ? null : notice} initialPlace={initialPlace} experiment={test ? { key: test.key, variant: test.variant.key } : null}>
      <article className="sp-page" data-family={page.family}>
        <header className="sp-hero" data-lead={page.hero ? "photo" : "demo"}>
          <div className="sp-intro">
            <p className="sp-kicker"><Pin />{page.kicker}</p>
            <h1 className="sp-h1"><Headline text={copy.headline} mark={copy.highlight} /></h1>
            <p className="sp-sub">{copy.subhead}</p>
          </div>
          {page.hero && <div className="sp-hero-media"><HeroMedia hero={page.hero} locale={locale} /></div>}
          <div className="sp-action" data-sp-hero-action>
            {!consult && <PlaceSwitch legend={t("place")} labels={places} name="sp-hero-place" />}
            {page.groups.length > 0 && <GroupSwitch label={page.name} />}
            {ended ? <p className="sp-notice">{t("campaignEnded", { label: ended.label })}</p> : notice && <p className="sp-notice">{t(notice === "gone" ? "linkGone" : "noMonthly")}</p>}
            {consult ? (agendaFirst ? steps : null) : (page.locations.length > 1 ? page.locations : [null]).map((p) => {
              const here = page.offers.filter((x) => !p || x.location === p);
              return (
                <PlaceOnly key={p ?? "all"} when={p}>
                  {(page.groups.length > 0 ? page.groups.map((g) => g.key) : [null]).map((g) => {
                    const list = here.filter((x) => g === null || x.group === g);
                    const o = offer && list.includes(offer) ? offer : g === null ? cheapestOf(list) : list[0];
                    return o ? <GroupOnly key={g ?? "all"} when={g}><Summary o={o} page={page} t={t} many={list.length > 1 && linked !== o.alias} /></GroupOnly> : null;
                  })}
                </PlaceOnly>
              );
            })}
            {consult && <NextTimes locale={locale} />}
            {cta}
            {reviewHref && <a className="sp-link sp-center" href="#offers">{t("offersTitle")}</a>}
            {!consult && !reviewHref && (page.flow === "SUBSCRIBE" || page.flow === "SCOPE_AND_QUOTE") && <Unsure page={page} t={t} />}
            {page.note && <p className="sp-fine">{page.note}</p>}
          </div>
          {page.hero && page.sections.includes("work") && gallery}
        </header>
        {leadDemo && page.sections.includes("demo") && demoBlock}
        {!page.hero && page.sections.includes("work") && gallery}
        {consult && !agendaFirst && steps}
        {page.sections.map((s) => blocks[s] ?? null)}
        {consult && !page.sections.includes("closing") && blocks.closing}
      </article>
      <StickyCta>{cta}</StickyCta>
      <WhatsAppButton href={whatsappHref(`Netwitcher: ${page.name}`)} label={t("whatsapp")} />
    </ServiceFlow>
  );
}

/** The brush stroke sits under the words the Hub marks, wherever they stand in the sentence. */
function Headline({ text, mark }: { text: string; mark: string }) {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<span className="sp-mark">{mark}<svg viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true"><path d="M3 14C52 5 118 1 197 5c-62 1-124 4-194 11-2 0-2-1 0-2Z" fill="currentColor" /></svg></span>{text.slice(at + mark.length)}</>;
}

function Price({ o, t, locale, label }: { o: Offer; t: T; locale: SpLocale; label?: string }) {
  if (!o.pricing || o.priceMode === "QUOTE") return <div className="sp-price"><b>{t("onRequest")}</b></div>;
  const c = o.pricing.currency;
  return (
    <div className="sp-price">
      {label !== undefined && <span>{label}{o.monthly && <small>{t("perMonth")}</small>}</span>}
      <div>
        {o.sale && <s><span className="sr">{t("regular")} </span><bdi dir="ltr">{price(o.sale.regular.net, c, locale)}</bdi></s>}
        <b>{label === undefined && o.priceMode === "FROM" && <small>{t("from")} </small>}<bdi dir="ltr">{price(o.pricing.net, c, locale)}</bdi></b>
        <small>{t("net")}{label === undefined && ` ${t(o.monthly ? "perMonth" : "once")}`}</small>
        <small className="sp-gross">{t("inclVat", { gross: `⁦${price(o.pricing.gross, c, locale)}⁩`, rate: rate(o.pricing.taxRatePercent) })}</small>
      </div>
    </div>
  );
}

function Summary({ o, page, t, many }: { o: Offer; page: ServicePageData; t: T; many: boolean }) {
  return (
    <div className="sp-summary">
      <p className="sp-summary-t">{o.summary || o.name}</p>
      {offerLine(o, o.location ?? undefined, page.locale) && <p className="sp-summary-s">{offerLine(o, o.location ?? undefined, page.locale)}</p>}
      {o.campaign?.endsAt && <p className="sp-summary-s">{t("campaignUntil", { date: dateLong(new Date(Date.parse(o.campaign.endsAt) - 1000).toISOString(), page.locale) })}</p>}
      <Price o={o} t={t} locale={page.locale} label={many || o.priceMode === "FROM" ? t("from") : t("price")} />
    </div>
  );
}

/** The way out for somebody who cannot choose a package alone: the calendar of the free consultation. */
function Unsure({ page, t }: { page: ServicePageData; t: T }) {
  return <p className="sp-unsure">{t("unsure")} <a className="sp-link" href={`${spPath(page.locale, "beratung")}?from=${page.slug}`}>{t("talkFree")}</a></p>;
}

function Offers({ page, t }: { page: ServicePageData; t: T }) {
  const onRequest = page.extras.filter((e) => !e.pricing);
  const card = (o: Offer) => (
    <li key={o.alias} data-top={o.highlighted || undefined}>
      {o.highlighted && <span className="sp-top">{t("recommended")}</span>}
      <h3>{o.name}</h3>
      <p>{o.summary}</p>
      {o.location && page.locations.length > 0 && o.location !== "ONLINE" && <p className="sp-where">{offerLine({ ...o, flow: "BOOK_AND_PAY" }, o.location, page.locale) || t(`place${o.location}`)}</p>}
      <Price o={o} t={t} locale={page.locale} />
      <OpenButton alias={o.alias} className={o.highlighted ? "sp-cta" : "sp-second"} arrow={false}>{t(isQuote(o) && !isCalendar(o) ? "chooseQuote" : "choose")}</OpenButton>
      <ul className="sp-ticks">{o.deliverables.map((d) => <li key={d}><Icon name="check" size={19} />{d}</li>)}</ul>
      {o.exclusions.length > 0 && <details><summary>{t("notIncluded")}<Icon name="plus" size={18} /></summary><ul className="sp-ticks sp-not">{o.exclusions.map((d) => <li key={d}><Icon name="minus" size={19} />{d}</li>)}</ul></details>}
    </li>
  );
  return (
    <OfferSeen className="sp-section" id="offers">
      <h2 className="sp-h2">{t("offersTitle")}</h2>
      {page.offers.every((o) => o.priceMode !== "FIXED") && <p className="sp-sub">{t("offersQuote")}</p>}
      <PlaceSwitch legend={t("place")} labels={{ STUDIO: t("placeSTUDIO"), CUSTOMER_SITE: t("placeCUSTOMER_SITE") }} name="sp-offers-place" />
      {page.groups.length > 0 && <GroupSwitch label={t("offersTitle")} name="sp-offers-group" />}
      {(page.locations.length > 1 ? page.locations : [null]).map((p) => (
        <PlaceOnly key={p ?? "all"} when={p}>
          {(page.groups.length > 0 ? page.groups.map((g) => g.key) : [null]).map((g) => {
            const list = page.offers.filter((o) => (g === null || o.group === g) && (!p || o.location === p || !page.locations.includes(o.location ?? "ONLINE")));
            return <GroupOnly key={g ?? "all"} when={g}><ul className="sp-cards" data-n={list.length}>{list.map(card)}</ul></GroupOnly>;
          })}
        </PlaceOnly>
      ))}
      {page.sameBudget.length > 0 && <SameBudgetTable page={page} t={t} />}
      <Unsure page={page} t={t} />
      {onRequest.length > 0 && <p className="sp-extras"><b>{t("extrasRequest")}:</b> {onRequest.map((e) => e.name).join(page.locale === "ar" ? "، " : ", ")}</p>}
    </OfferSeen>
  );
}

/** Two published offers with exactly the same price. Nothing here is worked out by the page. */
function SameBudgetTable({ page, t }: { page: ServicePageData; t: T }) {
  const cell = (alias: string) => {
    const o = page.offers.find((x) => x.alias === alias);
    return o ? <td><b>{o.count ? t("pieces", { n: o.count }) : o.name}</b>{o.durationMinutes ? <small>{duration(o.durationMinutes, page.locale)}</small> : null}</td> : <td />;
  };
  return (
    <div className="sp-budget" data-testid="same-budget">
      <h3 className="sp-h3">{t("budgetTitle")}</h3>
      <p>{t("budgetText")}</p>
      <table>
        <thead><tr><th scope="col">{t("price")}</th><th scope="col">{t("placeSTUDIO")}</th><th scope="col">{t("placeCUSTOMER_SITE")}</th></tr></thead>
        <tbody>{page.sameBudget.map((x) => <tr key={x.studio + x.onSite}><th scope="row"><bdi dir="ltr">{price(x.net, "EUR", page.locale)}</bdi> <small>{t("net")}</small></th>{cell(x.studio)}{cell(x.onSite)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const homeOf = (locale: SpLocale) => spPrefix(locale === "en" ? "de" : locale) || "/";
