"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Offer, ServicePageData, Tracking } from "@/lib/service-pages";
import { startAds } from "./consent";
import { Icon } from "./icons";
import { startVisit, track } from "./track";

const FlowView = dynamic(() => import("./booking").then((m) => m.FlowView), { ssr: false, loading: () => <div className="sp-flow sp-flow-wait" /> });

/** What the interactive parts need. No texts that only the server-rendered page shows. */
export type FlowPage = Pick<ServicePageData, "slug" | "family" | "flow" | "locale" | "industry" | "version" | "name" | "groups" | "offers" | "extras" | "scope" | "booking" | "cta">;
export type Mode = "page" | "choose" | "details" | "callback";
type Choice = { alias: string | null; start: string | null };
type Ctx = {
  page: FlowPage;
  preview: string;
  mode: Mode;
  choice: Choice;
  setChoice: (c: Partial<Choice>) => void;
  group: string | null;
  setGroup: (g: string) => void;
  open: (o?: { alias?: string; start?: string; scope?: Record<string, string[]> }) => void;
  go: (m: Mode) => void;
  back: () => void;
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

const HASH: Record<Exclude<Mode, "page">, string> = { choose: "#book", details: "#details", callback: "#callback" };
const modeOf = (hash: string): Mode => (Object.entries(HASH).find(([, h]) => h === hash)?.[0] as Mode | undefined) ?? "page";

type Props = { page: FlowPage; preview: string; linkPackage: string | null; initialAlias: string | null; linkNotice: "gone" | "no_monthly" | null; tracking: Tracking; experiment: { key: string; variant: string } | null; children: ReactNode };

/**
 * The page and the choosing step share one address. Each step is an entry in the
 * browser's own history, so Back always leads to where the visitor just was, with
 * the choice, the scroll position and the focus as they left them.
 */
export function ServiceFlow({ page, preview, linkPackage, initialAlias, linkNotice, tracking, experiment, children }: Props) {
  const [mode, setMode] = useState<Mode>("page");
  const [choice, set] = useState<Choice>({ alias: initialAlias, start: null });
  const [scope, setScope] = useState<Record<string, string[]>>({});
  const [group, setGroupState] = useState<string | null>(page.offers.find((o) => o.alias === initialAlias)?.group ?? page.groups[0]?.key ?? null);
  const [opened, setOpened] = useState(false);
  const place = useRef<{ y: number; focus: HTMLElement | null }>({ y: 0, focus: null });
  const modeRef = useRef<Mode>("page");

  const show = useCallback((m: Mode) => {
    if (modeRef.current === m) return;
    modeRef.current = m;
    if (m !== "page") setOpened(true);
    setMode(m);
    document.documentElement.dataset.spMode = m;
    requestAnimationFrame(() => {
      scrollTo({ top: m === "page" ? place.current.y : 0, behavior: "instant" });
      if (m === "page") place.current.focus?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    startVisit({ slug: page.slug, locale: page.locale, industry: page.industry, linkPackage, version: page.version, preview, experiment });
    if (!preview) startAds(tracking);
    show(modeOf(location.hash));
    const pop = () => { const m = modeOf(location.hash); if (m !== document.documentElement.dataset.spMode) show(m); };
    addEventListener("popstate", pop);
    return () => {
      removeEventListener("popstate", pop);
      delete document.documentElement.dataset.spMode;
    };
  }, [page, preview, linkPackage, experiment, tracking, show]);

  const go = useCallback(
    (m: Mode) => {
      if (m !== "page") history.pushState(null, "", `${location.pathname}${location.search}${HASH[m]}`);
      show(m);
    },
    [show],
  );

  const value = useMemo<Ctx>(
    () => ({
      page, preview, mode, choice, scope, setScope, group, linkNotice, go,
      back: () => history.back(),
      setChoice: (c) => set((x) => ({ ...x, ...c })),
      setGroup: (g) => {
        setGroupState(g);
        set((x) => (page.offers.find((o) => o.alias === x.alias)?.group === g ? x : { alias: page.offers.find((o) => o.group === g)?.alias ?? null, start: null }));
      },
      open: (o) => {
        place.current = { y: scrollY, focus: document.activeElement as HTMLElement | null };
        if (o?.alias) {
          const offer = page.offers.find((x) => x.alias === o.alias);
          if (offer?.group) setGroupState(offer.group);
          set((x) => ({ alias: o.alias!, start: o.start ?? (x.alias === o.alias ? x.start : null) }));
          track("package_selected", { packageAlias: o.alias });
        }
        if (o?.scope) setScope(o.scope);
        go(o?.start ? "details" : "choose");
      },
    }),
    [page, preview, mode, choice, scope, group, linkNotice, go],
  );

  return (
    <FlowContext.Provider value={value}>
      <div hidden={mode !== "page"}>{children}</div>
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

export const offersFor = (page: FlowPage, group: string | null): Offer[] => (group ? page.offers.filter((o) => o.group === group || o.group === null) : page.offers);
