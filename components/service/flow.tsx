"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LEAVE_BOOKING } from "@/components/Header";
import type { Offer, Place, ServicePageData } from "@/lib/service-pages";
import { isCalendar } from "@/lib/service-text";
import { adStep } from "./consent";
import { Icon } from "./icons";
import { readStore, writeStore } from "./store";
import { startVisit, track } from "./track";

const FlowView = dynamic(() => import("./booking").then((m) => m.FlowView), { ssr: false, loading: () => <div className="bk bk-wait" aria-busy="true"><span /><span /><span /></div> });

/** What the interactive parts need. No texts that only the server-rendered page shows. */
export type FlowPage = Pick<ServicePageData, "slug" | "family" | "flow" | "locale" | "industry" | "version" | "name" | "groups" | "offers" | "extras" | "scope" | "callAfterOrder" | "booking" | "cta" | "locations" | "sameBudget"> & { /** A small picture of the service for the booking summary. */ thumb: string | null };
/** The page, then the steps of the booking. A step that does not apply to an offer is never shown. */
export type Mode = "page" | "choose" | "time" | "details" | "review" | "callback";
type Choice = { alias: string | null; start: string | null };
/** The offers of one path at one place. Offers without a place belong to both. */
const shownAt = (page: FlowPage, group: string | null, place: Place | null) => page.offers.filter((o) => (!group || o.group === group || o.group === null) && (!place || !o.location || o.location === "ONLINE" || o.location === place));
type Ctx = {
  page: FlowPage;
  preview: string;
  mode: Mode;
  choice: Choice;
  setChoice: (c: Partial<Choice>) => void;
  group: string | null;
  setGroup: (g: string) => void;
  /** Studio or at the customer. Null when the service has only one place. */
  place: Place | null;
  setPlace: (p: Place) => void;
  placeNotice: boolean;
  open: (o?: { alias?: string; start?: string; scope?: Record<string, string[]> }) => void;
  go: (m: Mode) => void;
  back: () => void;
  extras: string[];
  setExtras: (x: string[]) => void;
  scope: Record<string, string[]>;
  setScope: (s: Record<string, string[]>) => void;
  linkNotice: "gone" | "no_monthly" | null;
};
const FlowContext = createContext<Ctx | null>(null);
export const useFlow = () => {
  const c = useContext(FlowContext);
  if (!c) throw new Error("flow");
  return c;
};

const HASH: Record<Exclude<Mode, "page">, string> = { choose: "#package", time: "#time", details: "#details", review: "#review", callback: "#callback" };
/** Links from ads, the Hub and other pages say #book. Where that leads depends on what the link already decided. */
export const ENTRY = "#book";
const modeOf = (hash: string, entry: Mode): Mode => (hash === ENTRY ? entry : ((Object.entries(HASH).find(([, h]) => h === hash)?.[0] as Mode | undefined) ?? "page"));
/** Nothing left to choose: the link names the package, or there is only one. Then the booking begins with the calendar. */
const firstStep = (page: FlowPage, alias: string | null, sure: boolean): Mode => {
  const o = page.offers.find((x) => x.alias === alias);
  if (!o || !isCalendar(o)) return "choose";
  return sure || page.offers.length === 1 || o.flow === "FREE_CONSULTATION" ? "time" : "choose";
};

type Props = { page: FlowPage; preview: string; linkPackage: string | null; initialAlias: string | null; linkNotice: "gone" | "no_monthly" | null; initialPlace: Place | null; experiment: { key: string; variant: string } | null; children: ReactNode };

/**
 * The page and the choosing step share one address. Each step is an entry in the
 * browser's own history, so Back always leads to where the visitor just was, with
 * the choice, the scroll position and the focus as they left them.
 */
export function ServiceFlow({ page, preview, linkPackage, initialAlias, linkNotice, initialPlace, experiment, children }: Props) {
  const [mode, setMode] = useState<Mode>("page");
  const [choice, set] = useState<Choice>({ alias: initialAlias, start: null });
  const [scope, setScope] = useState<Record<string, string[]>>({});
  const [extras, setExtras] = useState<string[]>([]);
  const [group, setGroupState] = useState<string | null>(page.offers.find((o) => o.alias === initialAlias)?.group ?? page.groups[0]?.key ?? null);
  const [placeState, setPlaceState] = useState<Place | null>(initialPlace);
  const [placeNotice, setPlaceNotice] = useState(false);
  const [opened, setOpened] = useState(false);
  const begun = useRef(false);
  const place = useRef<{ y: number; focus: HTMLElement | null }>({ y: 0, focus: null });
  const modeRef = useRef<Mode>("page");

  const live = useRef<{ package: string | null; location: string | null }>({ package: null, location: null });
  live.current = { package: choice.alias, location: page.offers.find((o) => o.alias === choice.alias)?.location ?? placeState };

  const show = useCallback((m: Mode) => {
    if (modeRef.current === m) return;
    modeRef.current = m;
    if (m !== "page") {
      setOpened(true);
      if (!begun.current) { begun.current = true; adStep("booking_started", live.current); track("booking_started", { packageAlias: live.current.package, location: live.current.location as Place | null }); }
    }
    setMode(m);
    document.documentElement.dataset.spMode = m;
    requestAnimationFrame(() => {
      scrollTo({ top: m === "page" ? place.current.y : 0, behavior: "instant" });
      if (m === "page") place.current.focus?.focus({ preventScroll: true });
    });
  }, []);

  const entry = firstStep(page, linkPackage ?? initialAlias, linkPackage !== null && linkNotice === null);
  useEffect(() => {
    startVisit({ slug: page.slug, locale: page.locale, industry: page.industry, linkPackage, version: page.version, preview, experiment });
    // After a reload, or in another language, the booking continues with what was chosen. A link that names a package wins.
    const kept = begun.current || location.hash === "" ? null : readStore(page.slug);
    const offer = page.offers.find((o) => o.alias === kept?.alias);
    if (kept && offer && (location.hash !== ENTRY || !linkPackage || linkPackage === kept.alias)) {
      set({ alias: offer.alias, start: kept.start });
      setExtras(kept.extras);
      setScope(kept.scope);
      if (offer.group) setGroupState(offer.group);
      if (offer.location && page.locations.includes(offer.location)) setPlaceState(offer.location);
      live.current = { package: offer.alias, location: offer.location };
    }
    show(modeOf(location.hash, entry));
    document.documentElement.dataset.spMode = modeRef.current; // also after the page brought new prices
    const pop = () => { const m = modeOf(location.hash, entry); if (m !== document.documentElement.dataset.spMode) show(m); };
    const leave = () => { history.pushState(null, "", `${location.pathname}${location.search}`); show("page"); };
    addEventListener("popstate", pop);
    addEventListener(LEAVE_BOOKING, leave);
    return () => {
      removeEventListener("popstate", pop);
      removeEventListener(LEAVE_BOOKING, leave);
      delete document.documentElement.dataset.spMode;
    };
  }, [page, preview, linkPackage, experiment, show, entry]);
  useEffect(() => { if (begun.current) writeStore(page.slug, { alias: choice.alias, start: choice.start, extras, scope }); }, [page.slug, choice, extras, scope]);

  const go = useCallback(
    (m: Mode) => {
      if (m !== "page") history.pushState(null, "", `${location.pathname}${location.search}${HASH[m]}`);
      show(m);
    },
    [show],
  );

  const value = useMemo<Ctx>(
    () => ({
      page, preview, mode, choice, extras, setExtras, scope, setScope, group, linkNotice, go,
      back: () => history.back(),
      setChoice: (c) => { if (c.start) setPlaceNotice(false); set((x) => ({ ...x, ...c })); },
      setGroup: (g) => {
        setGroupState(g);
        set((x) => (page.offers.find((o) => o.alias === x.alias)?.group === g ? x : { alias: shownAt(page, g, placeState)[0]?.alias ?? null, start: null }));
      },
      place: placeState, placeNotice,
      setPlace: (p) => {
        if (p === placeState) return;
        setPlaceState(p);
        track("place_selected", { location: p });
        const now = page.offers.find((o) => o.alias === choice.alias);
        const there = shownAt(page, page.groups.length ? group : null, p);
        // The same scope at the other place, otherwise its first offer. Price and times are never carried over.
        const next = there.find((o) => o.scope && o.scope === now?.scope) ?? there.find((o) => o.location === p) ?? null;
        setPlaceNotice(Boolean(choice.start));
        set({ alias: next?.alias ?? null, start: null });
        if (next) track("package_selected", { packageAlias: next.alias, location: p });
      },
      open: (o) => {
        place.current = { y: scrollY, focus: document.activeElement as HTMLElement | null };
        if (o?.alias) {
          const offer = page.offers.find((x) => x.alias === o.alias);
          if (offer?.group) setGroupState(offer.group);
          if (offer?.location && page.locations.includes(offer.location)) setPlaceState(offer.location);
          set((x) => ({ alias: o.alias!, start: o.start ?? (x.alias === o.alias ? x.start : null) }));
          track("package_selected", { packageAlias: o.alias, location: offer?.location });
        }
        if (o?.scope) setScope(o.scope);
        const chosen = o?.alias ?? choice.alias;
        go(o?.start ? "details" : firstStep(page, chosen, Boolean(o?.alias) || (linkPackage !== null && chosen === linkPackage)));
      },
    }),
    [page, preview, mode, choice, extras, scope, group, linkNotice, linkPackage, go, placeState, placeNotice],
  );

  return (
    <FlowContext.Provider value={value}>
      <div className="sp-page-wrap" hidden={mode !== "page"}>{children}</div>
      {opened && (
        <div hidden={mode === "page"}>
          <FlowView />
        </div>
      )}
    </FlowContext.Provider>
  );
}

/** A real link, so keyboard, long press and "open in new tab" behave as people expect. */
export function OpenButton({ alias, children, className = "sp-cta", arrow = true }: { alias?: string; children: ReactNode; className?: string; arrow?: boolean }) {
  const { open } = useFlow();
  return (
    <a
      href="#book"
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        open(alias ? { alias } : undefined);
      }}
    >
      <span>{children}</span>
      {arrow && <Icon name="chevron" size={22} className="sp-fwd" />}
    </a>
  );
}

/** The main button of a page with two paths follows the chosen path. */
export function GroupCta() {
  const { page, group } = useFlow();
  return <OpenButton>{page.groups.find((g) => g.key === group)?.cta || page.cta}</OpenButton>;
}

export function GroupSwitch({ label, name = "sp-group" }: { label: string; name?: string }) {
  const { page, group, setGroup } = useFlow();
  return (
    <fieldset className="sp-switch">
      <legend className="sr">{label}</legend>
      {page.groups.map((g) => (
        <label key={g.key}>
          <input type="radio" name={name} checked={group === g.key} onChange={() => setGroup(g.key)} />
          <span>{g.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Studio or at the customer: the first decision, above every price. Only where both really have offers. */
export function PlaceSwitch({ legend, labels, name = "sp-place", quiet }: { legend: string; labels: Record<string, string>; name?: string; quiet?: boolean }) {
  const { page, place, setPlace } = useFlow();
  if (page.locations.length < 2) return null;
  return (
    <fieldset className="sp-switch sp-place" data-testid={name}>
      <legend className={quiet ? "sr" : "sp-place-q"}>{legend}</legend>
      {page.locations.map((p) => (
        <label key={p}>
          <input type="radio" name={name} checked={place === p} onChange={() => setPlace(p)} />
          <span>{labels[p]}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Both places are in the page; only the chosen one is shown. */
export function PlaceOnly({ when, children }: { when: string | null; children: ReactNode }) {
  const { place } = useFlow();
  return <div hidden={when !== null && place !== null && when !== place}>{children}</div>;
}

/** Shows what belongs to the chosen path and hides the rest (both are in the page for search engines). */
export function GroupOnly({ when, children, className }: { when: string | null; children: ReactNode; className?: string }) {
  const { group } = useFlow();
  return (
    <div className={className} hidden={when !== null && group !== null && when !== group}>
      {children}
    </div>
  );
}

/** Repeats the main action once the first one has left the screen, and steps aside for the closing one. */
export function StickyCta({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      setOn(seen.size === 0 && scrollY > 200);
    });
    document.querySelectorAll("[data-sp-hero-action],[data-sp-closing]").forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-sp-sticky", on);
    return () => document.documentElement.removeAttribute("data-sp-sticky");
  }, [on]);
  return (
    <div className="sp-sticky" data-on={on || undefined} inert={!on}>
      {children}
    </div>
  );
}

export function OfferSeen({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        track("offer_view", { once: true });
        io.disconnect();
      },
      { threshold: 0.15 },
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} className={className} id={id}>
      {children}
    </section>
  );
}

export const offersFor = (page: FlowPage, group: string | null, place: Place | null): Offer[] => shownAt(page, group, place);
