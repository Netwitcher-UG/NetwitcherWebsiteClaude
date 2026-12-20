/**
 * The contact form's promise: "sent" is said only when the Hub holds the
 * message and answered with its reference.
 * No imports here, so the browser, the route and the tests share one copy.
 *
 * Who tells whom (contract 2, marked by a `submissionId` in the request):
 * - The Hub tells the team (one mail per team address) and the customer (the
 *   receipt). Both are stored together with the message, so they exist once
 *   per message however often the request is repeated.
 * - This site sends no customer mail at all, and a team mail only in the
 *   cases named in `Reason` below, once per submission.
 * A request without `submissionId` is the earlier website, which mailed the
 * team and the customer itself before it called the Hub; the Hub stores such
 * a message and queues no mail for it.
 */

/** One id per message somebody meant to send. */
export const SUBMISSION_ID = /^[A-Za-z0-9_-]{16,64}$/;
/** The Hub's reference of a stored message. */
const REFERENCE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Pending = { content: string; id: string } | null;

/**
 * The id for what is about to be sent. The same content again (a second tap,
 * a retry after an error or a lost answer) keeps its id, so the Hub stores it
 * once. Changed content is a new message and gets a new id.
 */
export function submissionFor(pending: Pending, content: string, make: () => string): { content: string; id: string } {
  return pending && pending.content === content ? pending : { content, id: make() };
}

export function newSubmissionId(): string {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === "function") return c.randomUUID();
  const bytes = c.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** The short form of a reference, the one the Hub prints in its mails. */
export function referenceCode(reference: string): string {
  return `WA-${reference.replace(/-/g, "").slice(-8).toUpperCase()}`;
}

/** What the browser needs to call a submission sent: ok, and a reference in the Hub's short form. */
export function confirmedReference(status: number, data: unknown): string | null {
  const d = data as { ok?: unknown; reference?: unknown } | null;
  return status >= 200 && status < 300 && d?.ok === true && typeof d.reference === "string" && /^WA-[0-9A-F]{8}$/.test(d.reference) ? d.reference : null;
}

export type Stored = {
  kind: "stored";
  /** The message's own reference in the Hub. */
  reference: string;
  code: string;
  replay: boolean;
  /** The Hub queued a mail for at least one team address. False: it holds the message but has nobody to mail. */
  teamMail: boolean;
  conversion: unknown;
};

/**
 * One answer of the Hub, read for what it proves.
 * - stored: 2xx, ok, a well-formed reference. The only proof of storage.
 * - conflict: the Hub holds another message under this id (409).
 * - refused: the Hub answered that it did not take the message (4xx). Proven not stored by this attempt.
 * - limited: 429. Not stored by this attempt; says nothing about an earlier one.
 * - no_reference: 2xx and ok, but no reference: a Hub from before the contract. It speaks, so asking again does not help.
 * - unknown: no answer, a server error, or something unreadable. Stored or not, nobody knows.
 */
export type HubAnswer = Stored | { kind: "conflict" } | { kind: "refused"; status: number } | { kind: "limited" } | { kind: "no_reference" } | { kind: "unknown"; why: string };

type Body = { ok?: unknown; error?: unknown; stored?: unknown; reference?: unknown; replay?: unknown; teamMail?: unknown; conversion?: unknown } | null;

function stored(data: Body, replay: boolean): Stored | null {
  if (data?.ok !== true || typeof data.reference !== "string" || !REFERENCE.test(data.reference)) return null;
  return { kind: "stored", reference: data.reference, code: referenceCode(data.reference), replay, teamMail: data.teamMail !== false, conversion: data.conversion ?? null };
}

export async function readHubAnswer(call: () => Promise<Response>): Promise<HubAnswer> {
  let res: Response;
  try {
    res = await call();
  } catch {
    return { kind: "unknown", why: "hub not reachable" };
  }
  const data = (await res.json().catch(() => null)) as Body;
  if (res.ok) {
    const proof = stored(data, data?.replay === true);
    if (proof) return proof;
    return data?.ok === true ? { kind: "no_reference" } : { kind: "unknown", why: "hub answered 2xx without a readable result" };
  }
  if (res.status === 409 && data?.error === "submission_conflict") return { kind: "conflict" };
  if (res.status === 429) return { kind: "limited" };
  if (res.status >= 400 && res.status < 500) return { kind: "refused", status: res.status };
  return { kind: "unknown", why: `hub answered HTTP ${res.status}` };
}

/** Asks the Hub whether it holds this submission. Null: it could not say (or it does not hold it). */
async function askHub(ask: () => Promise<Response>): Promise<Stored | null> {
  try {
    const res = await ask();
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as Body;
    return data?.stored === true ? stored(data, true) : null;
  } catch {
    return null;
  }
}

export type HubCalls = {
  /** Stores the submission. Always with the same id, so repeating it is harmless. */
  post: () => Promise<Response>;
  /** Asks whether the submission is stored. Null when there is no such call. */
  ask: (() => Promise<Response>) | null;
};

/**
 * One attempt to get a proven result. An answer that proves nothing is
 * followed by a question and, when that proves nothing either, by the same
 * submission once more: a lost answer then turns into the stored message's
 * reference instead of an error.
 */
export async function settleInquiry(hub: HubCalls, wait: (ms: number) => Promise<void>, pause = 1000): Promise<HubAnswer> {
  const first = await readHubAnswer(hub.post);
  if (first.kind !== "unknown") return first;
  await wait(pause);
  const known = hub.ask ? await askHub(hub.ask) : null;
  if (known) return known;
  const second = await readHubAnswer(hub.post);
  // Turned away now says nothing about the attempt before, which may have been stored.
  return second.kind === "limited" ? first : second;
}

/**
 * Why this site writes to the team itself. Once per submission, never per attempt.
 * - not_configured: there is no Hub to store in. Proven.
 * - refused: the Hub answered that it did not take the message. Proven.
 * - unconfirmed: the Hub never confirmed, also not when asked again later. The message may be there or not; the mail says exactly that.
 * - no_team_mail: the Hub stored the message but has no team address to mail.
 */
export type Reason = "not_configured" | "refused" | "unconfirmed" | "no_team_mail";

export type Result =
  | { ok: true; reference: string; code: string; replay: boolean; conversion: unknown }
  /** conflict: the next attempt needs a new id. limited: later. not_stored: proven. unconfirmed: nobody knows yet; the same id again is safe. */
  | { ok: false; state: "conflict" | "limited" | "not_stored" | "unconfirmed" };

export type Submission = {
  id: string;
  /** Null: no Hub configured. */
  hub: HubCalls | null;
  /** Null: no mailbox to write to. `code` only with no_team_mail. */
  tellTeam: ((reason: Reason, code?: string) => Promise<void>) | null;
};

export type DeskOptions = {
  wait: (ms: number) => Promise<void>;
  /** Runs `job` after `ms`, outside the request. */
  later: (job: () => void, ms: number) => void;
  log?: (line: string) => void;
  /** When to ask again in the background for a submission nobody could confirm. After the last one the team is told. */
  delays?: number[];
  pause?: number;
  /** How many unconfirmed submissions are followed up at once. */
  maxOpen?: number;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * Keeps what this process knows about submissions: which ones are still
 * unconfirmed and followed up, and which ones the team was already told about.
 * In memory, like the route's rate limit: a restart forgets it (see the route).
 */
export function createContactDesk(options: DeskOptions) {
  const delays = options.delays ?? [20_000, 60_000, 180_000, 600_000];
  const maxOpen = options.maxOpen ?? 200;
  const log = options.log ?? (() => undefined);
  /** Submission id → when the team was told, or "telling" while the mail is on its way. */
  const told = new Map<string, number | "telling">();
  /** Unconfirmed submissions with a follow-up running. */
  const open = new Map<string, Submission>();
  /** Submissions an older Hub took without a reference: calling it again would only add a note to its lead. */
  const unanswerable = new Map<string, number>();

  async function tell(s: Submission, reason: Reason, code?: string): Promise<boolean> {
    const before = told.get(s.id);
    if (before === "telling" || (typeof before === "number" && Date.now() - before < DAY)) return true;
    if (!s.tellTeam) return false;
    told.set(s.id, "telling");
    try {
      await s.tellTeam(reason, code);
      told.set(s.id, Date.now());
      if (told.size > 2000) for (const [id, at] of told) if (typeof at === "number" && Date.now() - at >= DAY) told.delete(id);
      return true;
    } catch (error) {
      told.delete(s.id);
      log(`[contact] team mail (${reason}) failed: ${error instanceof Error ? error.message : "unknown error"}`);
      return false;
    }
  }

  async function success(s: Submission, a: Stored): Promise<Result> {
    open.delete(s.id);
    if (!a.teamMail) await tell(s, "no_team_mail", a.code);
    return { ok: true, reference: a.reference, code: a.code, replay: a.replay, conversion: a.conversion };
  }

  function followUp(s: Submission, step: number): void {
    options.later(() => {
      void (async () => {
        if (!open.has(s.id) || !s.hub) return;
        const a = await settleInquiry(s.hub, options.wait, options.pause).catch((): HubAnswer => ({ kind: "unknown", why: "follow-up failed" }));
        if (!open.has(s.id)) return;
        if (a.kind === "stored") return void (await success(s, a));
        const last = step + 1 >= delays.length;
        // "No reference" and "refused" are answers: asking again changes nothing.
        if (a.kind === "unknown" || a.kind === "limited") {
          if (!last) return followUp(s, step + 1);
        }
        open.delete(s.id);
        if (a.kind === "conflict") return;
        log(`[contact] submission ${s.id} not confirmed by the hub: ${a.kind}`);
        await tell(s, a.kind === "refused" ? "refused" : "unconfirmed");
      })();
    }, delays[step]);
  }

  /** One request of the visitor for one submission. */
  async function submit(s: Submission): Promise<Result> {
    if (!s.hub) {
      log("[contact] lead not stored: hub not configured");
      await tell(s, "not_configured");
      return { ok: false, state: "not_stored" };
    }
    if (Date.now() - (unanswerable.get(s.id) ?? -DAY) < DAY) return { ok: false, state: "unconfirmed" };
    const a = await settleInquiry(s.hub, options.wait, options.pause);
    if (a.kind === "stored") return success(s, a);
    if (a.kind === "conflict") {
      log("[contact] lead not stored: the id belongs to another message");
      return { ok: false, state: "conflict" };
    }
    // An earlier attempt for this submission is still unconfirmed: only a reference settles it.
    if (open.has(s.id)) return { ok: false, state: "unconfirmed" };
    if (a.kind === "limited") return { ok: false, state: "limited" };
    if (a.kind === "refused") {
      log(`[contact] lead not stored: hub answered HTTP ${a.status}`);
      await tell(s, "refused");
      return { ok: false, state: "not_stored" };
    }
    if (a.kind === "no_reference") {
      log("[contact] hub answered without a reference");
      unanswerable.set(s.id, Date.now());
      if (unanswerable.size > 2000) for (const [id, at] of unanswerable) if (Date.now() - at >= DAY) unanswerable.delete(id);
      await tell(s, "unconfirmed");
      return { ok: false, state: "unconfirmed" };
    }
    log(`[contact] hub did not confirm: ${a.why}`);
    if (open.size >= maxOpen || !delays.length) {
      await tell(s, "unconfirmed");
    } else {
      open.set(s.id, s);
      followUp(s, 0);
    }
    return { ok: false, state: "unconfirmed" };
  }

  return { submit, openCount: () => open.size };
}
