import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SUBMISSION_ID, confirmedReference, createContactDesk, newSubmissionId, readHubAnswer, referenceCode, settleInquiry, submissionFor } from "../lib/contact-submission.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const REF = "019b2f3a-7c1e-7a55-9d10-3f2a1b4c5d6e";
const answer = (body, status = 200) => async () => Response.json(body, { status });
const down = async () => { throw new Error("down"); };
/** Calls answered one after the other; the last answer repeats. */
const sequence = (...steps) => { const s = { calls: 0, call: async () => steps[Math.min(s.calls++, steps.length - 1)]() }; return s; };
/** The mailbox stand-in: records every mail this site would send to the team. */
const mailbox = () => { const m = { sent: [], tell: async (reason, code) => { m.sent.push(code ? `${reason}:${code}` : reason); } }; return m; };
/** A desk whose clock is the test: background follow-ups run when the test says so. */
function desk(options = {}) {
  const jobs = [];
  const d = createContactDesk({ wait: async () => undefined, later: (job, ms) => jobs.push({ job, ms }), delays: [10, 20, 30], ...options });
  const tick = async () => { const next = jobs.shift(); if (!next) return false; next.job(); await new Promise((r) => setTimeout(r, 5)); return true; };
  return { ...d, jobs, tick, drain: async () => { while (await tick()); } };
}

test("an answer of the Hub is read for what it proves", async () => {
  assert.deepEqual(await readHubAnswer(answer({ ok: true, reference: REF, conversion: { kind: "lead", id: "x" } })), { kind: "stored", reference: REF, code: "WA-1B4C5D6E", replay: false, teamMail: true, conversion: { kind: "lead", id: "x" } });
  assert.equal((await readHubAnswer(answer({ ok: true, reference: REF, replay: true, teamMail: false }))).teamMail, false);
  assert.deepEqual(await readHubAnswer(answer({ ok: false, error: "submission_conflict" }, 409)), { kind: "conflict" });
  assert.deepEqual(await readHubAnswer(answer({ ok: false, error: "invalid" }, 400)), { kind: "refused", status: 400 });
  assert.deepEqual(await readHubAnswer(answer({ ok: false }, 401)), { kind: "refused", status: 401 });
  assert.deepEqual(await readHubAnswer(answer({ ok: false, error: "rate_limited" }, 429)), { kind: "limited" });
  // An older Hub: it stored a lead but gives no reference.
  assert.deepEqual(await readHubAnswer(answer({ ok: true, duplicate: false, conversion: null })), { kind: "no_reference" });
  assert.deepEqual(await readHubAnswer(answer({ ok: true, reference: "lead-1" })), { kind: "no_reference" }, "a reference that is not one proves nothing");
  for (const [name, call] of Object.entries({ down, "5xx": answer({ ok: false, error: "unavailable" }, 503), "no json": async () => new Response("<html>", { status: 200 }), "2xx not ok": answer({ ok: false, reference: REF }) })) {
    assert.equal((await readHubAnswer(call)).kind, "unknown", name);
  }
  assert.equal(referenceCode(REF), "WA-1B4C5D6E");
});

test("the browser calls a submission sent only with a reference", () => {
  assert.equal(confirmedReference(200, { ok: true, reference: "WA-1B4C5D6E" }), "WA-1B4C5D6E");
  assert.equal(confirmedReference(200, { ok: true }), null, "ok alone is not enough");
  assert.equal(confirmedReference(200, { ok: true, reference: "" }), null);
  assert.equal(confirmedReference(200, { ok: true, reference: "anything" }), null);
  assert.equal(confirmedReference(503, { ok: true, reference: "WA-1B4C5D6E" }), null);
  assert.equal(confirmedReference(200, null), null);
});

test("a lost answer: the Hub is asked, the reference comes back, nobody gets an extra mail", async () => {
  const m = mailbox();
  const d = desk();
  const post = sequence(down, answer({ ok: true, reference: REF, replay: true }));
  const ask = sequence(answer({ ok: true, stored: true, reference: REF }));
  const result = await d.submit({ id: "sub-lost-answer-0001", hub: { post: post.call, ask: ask.call }, tellTeam: m.tell });
  assert.deepEqual(result, { ok: true, reference: REF, code: "WA-1B4C5D6E", replay: true, conversion: null });
  assert.equal(post.calls, 1, "asked instead of sending again");
  assert.deepEqual(m.sent, []);
  assert.equal(d.jobs.length, 0);
});

test("a lost answer with a Hub that cannot be asked: the same submission is sent once more", async () => {
  const post = sequence(answer({ ok: false, error: "unavailable" }, 503), answer({ ok: true, reference: REF, replay: true }));
  for (const ask of [null, answer({ ok: false }, 405), answer({ ok: true, stored: false }), down]) {
    post.calls = 0;
    const a = await settleInquiry({ post: post.call, ask }, async () => undefined);
    assert.equal(a.kind, "stored");
    assert.equal(post.calls, 2);
  }
});

test("nobody could confirm: no success, no claim, no mail per attempt; one honest mail when it stays that way", async () => {
  const m = mailbox();
  const d = desk();
  const post = sequence(down);
  const s = { id: "sub-hub-is-down-0001", hub: { post: post.call, ask: down }, tellTeam: m.tell };
  for (let i = 0; i < 4; i += 1) assert.deepEqual(await d.submit(s), { ok: false, state: "unconfirmed" });
  assert.deepEqual(m.sent, [], "four attempts, no mail");
  assert.equal(d.jobs.length, 1, "one follow-up for the submission, not one per attempt");
  await d.drain();
  assert.deepEqual(m.sent, ["unconfirmed"], "told once, as unconfirmed, after the last follow-up");
  assert.equal(d.openCount(), 0);
  // The visitor tries again later: still down, a new follow-up, but the team is not told twice.
  await d.submit(s);
  await d.drain();
  assert.deepEqual(m.sent, ["unconfirmed"]);
});

test("the Hub comes back: the follow-up or the visitor's retry stores it, and this site sends no mail", async () => {
  // The follow-up stores it.
  let m = mailbox();
  let d = desk();
  let post = sequence(down, down, answer({ ok: true, reference: REF }));
  assert.equal((await d.submit({ id: "sub-hub-comes-back-1", hub: { post: post.call, ask: down }, tellTeam: m.tell })).ok, false);
  await d.drain();
  assert.deepEqual(m.sent, []);
  assert.equal(d.openCount(), 0);
  // The visitor's retry stores it; the follow-up that is still scheduled finds nothing left to do.
  m = mailbox();
  d = desk();
  post = sequence(down, down, answer({ ok: true, reference: REF }));
  const s = { id: "sub-hub-comes-back-2", hub: { post: post.call, ask: down }, tellTeam: m.tell };
  assert.equal((await d.submit(s)).ok, false);
  assert.equal((await d.submit(s)).ok, true);
  const calls = post.calls;
  await d.drain();
  assert.equal(post.calls, calls, "the follow-up did not call the Hub again");
  assert.deepEqual(m.sent, []);
});

test("proven not stored: the team is told once per submission, and that is what the mail says", async () => {
  let m = mailbox();
  let d = desk();
  const none = { id: "sub-no-hub-000000001", hub: null, tellTeam: m.tell };
  assert.deepEqual(await d.submit(none), { ok: false, state: "not_stored" });
  assert.deepEqual(await d.submit(none), { ok: false, state: "not_stored" });
  assert.deepEqual(m.sent, ["not_configured"]);
  m = mailbox();
  d = desk();
  const refused = { id: "sub-refused-00000001", hub: { post: answer({ ok: false, error: "invalid" }, 400), ask: null }, tellTeam: m.tell };
  assert.deepEqual(await d.submit(refused), { ok: false, state: "not_stored" });
  await d.submit(refused);
  assert.deepEqual(m.sent, ["refused"]);
  // Another submission is another message.
  await d.submit({ ...refused, id: "sub-refused-00000002" });
  assert.deepEqual(m.sent, ["refused", "refused"]);
  // A mail that fails, or no mailbox at all, never turns into a success, and the next attempt tries the mail again.
  let fail = true;
  const flaky = { id: "sub-no-hub-000000002", hub: null, tellTeam: async (reason) => { if (fail) throw new Error("graph"); m.sent.push(`late:${reason}`); } };
  assert.equal((await d.submit(flaky)).ok, false);
  fail = false;
  await d.submit(flaky);
  assert.equal(m.sent.at(-1), "late:not_configured");
  assert.deepEqual(await d.submit({ id: "sub-no-hub-000000003", hub: null, tellTeam: null }), { ok: false, state: "not_stored" });
});

test("turned away by the Hub's rate limit: no mail (it is the limit that keeps mail floods out)", async () => {
  const m = mailbox();
  const d = desk();
  assert.deepEqual(await d.submit({ id: "sub-limited-00000001", hub: { post: answer({ ok: false, error: "rate_limited" }, 429), ask: null }, tellTeam: m.tell }), { ok: false, state: "limited" });
  assert.deepEqual(m.sent, []);
  assert.equal(d.jobs.length, 0);
});

test("an older Hub (answers ok without a reference): no success, not asked again, one mail that says unconfirmed", async () => {
  const m = mailbox();
  const d = desk();
  const post = sequence(answer({ ok: true, duplicate: false, conversion: null }));
  const s = { id: "sub-old-hub-00000001", hub: { post: post.call, ask: answer({ ok: false }, 405) }, tellTeam: m.tell };
  assert.deepEqual(await d.submit(s), { ok: false, state: "unconfirmed" });
  assert.equal(post.calls, 1, "every further call would add a note to the lead in the old Hub");
  assert.deepEqual(await d.submit(s), { ok: false, state: "unconfirmed" });
  assert.equal(post.calls, 1, "the visitor's second attempt does not reach the old Hub either");
  assert.deepEqual(m.sent, ["unconfirmed"]);
  assert.equal(d.jobs.length, 0);
});

test("stored in a Hub that has no team address: the team is told from here, once, with the reference", async () => {
  const m = mailbox();
  const d = desk();
  const s = { id: "sub-no-team-00000001", hub: { post: answer({ ok: true, reference: REF, teamMail: false }), ask: null }, tellTeam: m.tell };
  assert.equal((await d.submit(s)).ok, true);
  assert.equal((await d.submit(s)).ok, true);
  assert.deepEqual(m.sent, ["no_team_mail:WA-1B4C5D6E"]);
});

test("an id the Hub holds with another message is not a stored message, and gets a new id", async () => {
  const m = mailbox();
  const d = desk();
  assert.deepEqual(await d.submit({ id: "sub-conflict-0000001", hub: { post: answer({ ok: false, error: "submission_conflict" }, 409), ask: null }, tellTeam: m.tell }), { ok: false, state: "conflict" });
  assert.deepEqual(m.sent, [], "the Hub is working; nothing is lost that a mail would save");
  assert.match(read("components/contact/InquiryFlow.tsx"), /if \(res\.status === 409\) pending\.current = null;/);
});

test("one id per intended message, kept across retries", () => {
  let n = 0;
  const make = () => `id-${++n}`;
  const first = submissionFor(null, "a", make);
  assert.equal(submissionFor(first, "a", make), first, "same content again keeps the id");
  assert.notEqual(submissionFor(first, "b", make).id, first.id, "changed content is a new message");
  assert.notEqual(submissionFor(null, "a", make).id, first.id, "after a success the next message is new");
  assert.match(newSubmissionId(), SUBMISSION_ID);
  assert.notEqual(newSubmissionId(), newSubmissionId());
});

test("route and form: the shared rule, a reference for success, no mail to the customer from this site", () => {
  const route = read("app/api/contact/route.ts");
  assert.match(route, /desk\.submit\(/);
  // The Hub always gets an id, also for a page that sent none: only then it takes over the notifications.
  assert.match(route, /SUBMISSION_ID\.test\(body\.submissionId\)\s*\? body\.submissionId\s*: createHash/);
  assert.match(route, /NextResponse\.json\(\{ ok: true, reference: result\.code/);
  // Exactly one success answer besides the honeypot's, and it is the one with the reference.
  assert.equal(route.match(/NextResponse\.json\(\{ ok: true/g).length, 2);
  assert.doesNotMatch(route, /customerConfirmationEmailHtml|logLabel: "confirmation"/, "the receipt is the Hub's mail");
  assert.equal(route.match(/await sendGraphMail\(/g).length, 1, "one mail path: the team mail of tellTeam");
  assert.doesNotMatch(route, /Nicht im Hub gespeichert[^\n]*unconfirmed/);
  const form = read("components/contact/InquiryFlow.tsx");
  assert.match(form, /submissionId: submission\.id/);
  assert.match(form, /const ok = confirmedReference\(res\.status, data\) !== null;/);
  assert.match(form, /catch \{\s*\/\/[^\n]*\n\s*setSent\("unconfirmed"\);/);
  // The success state replaces the form; no send button stays behind, disabled.
  assert.doesNotMatch(form, /disabled=\{[^}]*success/);
});
