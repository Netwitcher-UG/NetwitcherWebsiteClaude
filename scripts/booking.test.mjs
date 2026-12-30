import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { billingOf, billingToSend, billingZipOk, failureOf, moneyOf, unpaidFallback } from "../lib/booking-rules.ts";
import { offerNote, payWindowOf, spText } from "../lib/service-text.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const LOCALES = ["ar", "de", "en"];

// ---- W939: the choice "request without payment" -------------------------------------------------------------

test("request without payment: sent only after the customer chose it", () => {
  assert.deepEqual(unpaidFallback("pay", true), { addressFallback: "request" });
  assert.deepEqual(unpaidFallback("pay", false), {});
  // Nothing to choose where no money is taken online.
  for (const sale of ["free", "quote"]) assert.deepEqual(unpaidFallback(sale, true), {}, sale);
  // A package the page showed as a request: the button the customer pressed says "request", and the Hub keeps it one.
  for (const chosen of [true, false]) assert.deepEqual(unpaidFallback("request", chosen), { addressFallback: "request" });
  const details = read("components/service/details.tsx");
  // The only place the choice is made is the button the customer taps.
  assert.equal([...details.matchAll(/run\(true\)/g)].length, 1);
  assert.match(details, /onClick=\{\(\) => void run\(true\)\}>\{t\("sendUnpaid"\)\}/);
  assert.equal([...details.matchAll(/addressFallback/g)].length, 0, "written in one place: unpaidFallback");
  assert.match(details, /\.\.\.unpaidFallback\(sale, unpaid\)/);
  // The proxy passes the choice on as the browser sent it and never writes one itself.
  const route = read("app/api/sp/[...path]/route.ts");
  assert.equal([...route.matchAll(/addressFallback: "request"/g)].length, 1);
  assert.match(route, /c\.addressFallback === "request" \? \{ addressFallback: "request" \} : \{\}/);
});

test("a payment page that did not open keeps the customer on the review, never on a silent request", () => {
  const details = read("components/service/details.tsx");
  // No path from a failed "pay" to the personal page without the customer doing something.
  assert.doesNotMatch(details, /saved while the payment page did not open/);
  assert.match(details, /return fail\(pay, personal\);/);
  // Whatever follows a failed "pay" answer, it is not a jump to the personal page.
  const after = details.slice(details.indexOf("const pay = await send("), details.indexOf("return fail(pay, personal);"));
  assert.equal([...after.matchAll(/location\.assign\(/g)].length, 1, "only the payment page itself");
  assert.match(after, /location\.assign\(pay\.url\)/);
});

test("errors: provider trouble keeps the input and offers a retry; unknown codes get the safe retry text", () => {
  for (const code of ["calendar_unavailable", "payments_unavailable", "address_unavailable"]) {
    const f = failureOf(code);
    assert.equal(f.retry, true, code);
    assert.notEqual(f.text, "eFailed", code);
  }
  // Where a provider is down or the address cannot be checked the customer may choose a request without payment. An offer, never done for them.
  for (const code of ["calendar_unavailable", "payments_unavailable", "address_unavailable", "address_unverified"]) assert.equal(failureOf(code).unpaid, true, code);
  for (const code of ["outside_area", "address_required", "billing_required", "billing_invalid", "offer_ended", "price_changed", "request_only", "nope"]) assert.equal(failureOf(code).unpaid, false, code);
  assert.equal(failureOf("outside_area").retry, false);
  for (const code of ["something_new_from_the_hub", "failed", undefined, ""]) assert.deepEqual(failureOf(code), { text: "eFailed", retry: true, fix: null, unpaid: false, refresh: false }, String(code));
  // The Hub may mark any code as "try again".
  assert.equal(failureOf("something_new_from_the_hub", { retryable: true }).retry, true);
  // Stored already, only the payment page is missing: said so, with a retry.
  assert.deepEqual(failureOf("payments_unavailable", { stored: true }), { text: "ePayOpen", retry: true, fix: null, unpaid: false, refresh: false });
  for (const code of ["calendar_unavailable", "payments_unavailable", "address_unavailable", "address_unverified", "outside_area", "billing_required", "billing_invalid", "request_only", "pay_start_closed", "offer_ended", "nope"]) {
    for (const l of LOCALES) assert.ok(spText(l)(failureOf(code).text).length > 10, `${code} ${l}`);
  }
});

// ---- W173: billing address -----------------------------------------------------------------------------------

test("billing: asked before every direct payment, never for a free call or a request", () => {
  const pay = { payNow: true, area: null };
  assert.deepEqual(billingOf("pay", pay, false, { billSame: false }), { same: false, ask: true }, "studio");
  assert.deepEqual(billingOf("pay", { payNow: true, area: "BERLIN" }, true, { billSame: false }), { same: false, ask: true }, "on site");
  assert.deepEqual(billingOf("pay", { payNow: true, area: "BERLIN" }, true, { billSame: true }), { same: true, ask: false }, "ticked");
  // The tick means nothing where there is no shoot address to copy.
  assert.deepEqual(billingOf("pay", pay, false, { billSame: true }), { same: false, ask: true });
  for (const sale of ["free", "quote", "request"]) assert.equal(billingOf(sale, { payNow: true, area: "BERLIN" }, true, { billSame: true }), null, sale);
  assert.equal(billingOf("pay", { payNow: false, area: null }, false, { billSame: false }), null);
});

test("billing: 'same as the shoot address' starts unticked", () => {
  assert.match(read("components/service/store.ts"), /export const EMPTY: Form = \{[^}]*billSame: false/);
});

test("billing: the country is the one the customer typed, never filled in for them", () => {
  const shoot = { street: "Musterstr.", houseNumber: "1", zip: "10115", city: "Berlin" };
  const own = { bStreet: "Weg", bHouseNo: "2", bZip: "20095", bCity: "Hamburg", bCountry: "Deutschland" };
  assert.deepEqual(billingToSend({ same: false, ask: true }, own, null, "ACME"), { company: "ACME", street: "Weg", houseNumber: "2", zip: "20095", city: "Hamburg", country: "Deutschland" });
  assert.equal(billingToSend({ same: false, ask: true }, { ...own, bCountry: "" }, null, "").country, "");
  // Same as the shoot address: the tick alone. The Hub copies the address it checked.
  assert.deepEqual(billingToSend({ same: true, ask: false }, own, shoot, "ACME"), { company: "ACME", sameAsShoot: true });
  assert.deepEqual(billingToSend({ same: true, ask: false }, own, shoot, ""), { sameAsShoot: true });
  assert.equal(billingToSend(null, own, shoot, "ACME"), null);
  assert.equal(billingZipOk("10115", "Deutschland"), true);
  assert.equal(billingZipOk("1011", "DE"), false);
  assert.equal(billingZipOk("1010", "Österreich"), true);
  assert.equal(billingZipOk("SW1A 1AA", "United Kingdom"), true);
  assert.equal(billingZipOk("", "France"), false);
  // No country in the code: not in the empty form, not in the browser's request, not in the proxy.
  assert.match(read("components/service/store.ts"), /bCountry: ""/);
  for (const f of ["components/service/details.tsx", "components/service/store.ts", "app/api/sp/[...path]/route.ts", "lib/booking-rules.ts"]) assert.doesNotMatch(read(f), /country: "DE"|"DE" as const/, f);
  assert.match(read("components/service/details.tsx"), /input\("bCountry"/);
  for (const l of LOCALES) for (const key of ["country", "eCountry", "billHint", "eBilling"]) assert.ok(spText(l)(key).length > 2, `${key} ${l}`);
});

// ---- W1181 / W1196: money on the personal page ---------------------------------------------------------------

const eur = (amount) => ({ amount, currency: "EUR" });

test("money: collected, refunded and kept are shown as the Hub sends them", () => {
  const m = moneyOf({ collected: eur("474.81"), refunded: eur("100.00"), net: eur("374.81"), due: eur("0.00"), dueKnown: true, paid: "374.81", currency: "EUR", remaining: "0.00" }, "PARTIALLY_REFUNDED");
  assert.deepEqual(m, { collected: eur("474.81"), refunded: eur("100.00"), net: eur("374.81"), due: null });
  // Plain strings with one currency beside them are read too.
  assert.deepEqual(moneyOf({ collected: "474.81", refunded: "0.00", net: "474.81", due: "0.00", currency: "EUR" }, "PAID"), { collected: eur("474.81"), refunded: null, net: eur("474.81"), due: null });
});

test("money: a refund never becomes a debt", () => {
  // An older Hub: `paid` is what was kept, `remaining` was total minus that. With a refund it is not shown.
  assert.equal(moneyOf({ paid: "0.00", currency: "EUR", remaining: "474.81", refunded: eur("474.81") }, "REFUNDED")?.due ?? null, null);
  assert.equal(moneyOf({ paid: "374.81", currency: "EUR", remaining: "100.00" }, "PARTIALLY_REFUNDED").due, null);
  assert.equal(moneyOf({ paid: "374.81", currency: "EUR", remaining: "100.00" }, "REFUND_REQUESTED").due, null);
  // No figure from the Hub, no figure on the page: nothing is computed from the total here.
  assert.equal(moneyOf({ paid: "100.00", currency: "EUR" }, "DEPOSIT_PAID").due, null);
  assert.equal(moneyOf({ paid: "100.00", currency: "EUR", remaining: null }, "DEPOSIT_PAID").due, null);
  const manage = read("components/service/manage.tsx");
  assert.doesNotMatch(manage, /price\.gross\) \* 100\) - Math\.round/);
  assert.doesNotMatch(manage, /\bremaining\b/);
});

test("money: only an amount the Hub states as due is shown as open", () => {
  assert.deepEqual(moneyOf({ collected: eur("100.00"), refunded: eur("0.00"), net: eur("100.00"), due: eur("374.81"), dueKnown: true }, "DEPOSIT_PAID").due, eur("374.81"));
  assert.equal(moneyOf({ collected: eur("100.00"), refunded: eur("0.00"), net: eur("100.00"), due: eur("374.81"), dueKnown: false }, "DEPOSIT_PAID").due, null);
  // An older Hub, a deposit, nothing refunded: its figure still counts.
  assert.deepEqual(moneyOf({ paid: "100.00", currency: "EUR", remaining: "374.81" }, "DEPOSIT_PAID"), { collected: null, refunded: null, net: eur("100.00"), due: eur("374.81") });
  assert.equal(moneyOf(null, "PAID"), null);
  assert.equal(moneyOf(undefined, "UNPAID"), null);
  assert.equal(moneyOf({ paid: "0.00", currency: "EUR" }, "UNPAID"), null);
  for (const key of ["collectedRow", "refundedRow", "keptRow", "openRow"]) for (const l of LOCALES) assert.ok(spText(l)(key).length > 2, `${key} ${l}`);
});

// ---- W2062 / W2081: the two last moments of an offer price ---------------------------------------------------

const offer = (promotion) => ({ payNow: true, sale: { endsAt: "2026-12-31T23:00:00.000Z", regular: {} }, promotion });

test("offer price: last start and last completion come from the Hub, in Berlin time, in three languages", () => {
  // 31.12. 23:29:30 and 24:00 in Berlin.
  const promotion = { endsAt: "2026-12-31T23:00:00.000Z", confirmBy: null, payStartBy: "2026-12-31T22:29:30.000Z", payBy: "2026-12-31T23:00:00.000Z" };
  assert.deepEqual(payWindowOf(promotion), { startBy: "2026-12-31T22:29:30.000Z", completeBy: "2026-12-31T23:00:00.000Z" });
  for (const l of LOCALES) {
    const note = offerNote(offer(promotion), l);
    assert.match(note, /23:29/, l);
    assert.match(note, /23:59/, l);
    assert.match(note, /31\.12\.2026/, l);
  }
  assert.match(offerNote(offer(promotion), "de"), /Berliner Zeit/);
  assert.match(offerNote(offer(promotion), "en"), /Berlin time/);
  assert.match(offerNote(offer(promotion), "ar"), /برلين/);
});

test("offer price: an older Hub without the two moments still gets the one sentence about the day", () => {
  assert.deepEqual(payWindowOf({ endsAt: "2026-12-31T23:00:00.000Z" }), { startBy: null, completeBy: null });
  assert.deepEqual(payWindowOf(null), { startBy: null, completeBy: null });
  assert.deepEqual(payWindowOf({ payStartBy: "nonsense", payBy: 5 }), { startBy: null, completeBy: null });
  for (const l of LOCALES) assert.match(offerNote(offer({ endsAt: "2026-12-31T23:00:00.000Z", confirmBy: null }), l), /31\.12\.2026/);
});

test("offer price: 'ended' is never said while a started payment can still be completed", () => {
  const at = Date.parse("2026-12-31T22:45:00.000Z");
  const window = { completeBy: "2026-12-31T23:00:00.000Z" };
  assert.equal(failureOf("pay_start_closed").text, "ePayStartClosed");
  assert.equal(failureOf("pay_start_closed", { ...window, now: at }).text, "ePayStartClosedUntil");
  // A Hub that still answers "ended" inside the window is not repeated word for word.
  assert.equal(failureOf("offer_ended", { ...window, now: at }).text, "ePayStartClosedUntil");
  assert.equal(failureOf("offer_ended", { ...window, now: Date.parse("2026-12-31T23:00:01.000Z") }).text, "eOfferEnded");
  assert.equal(failureOf("offer_ended").text, "eOfferEnded");
  for (const l of LOCALES) {
    // The Hub's "offer_ended" now means: no new payment can be started in time. The page says that, not "ended".
    for (const key of ["ePayStartClosed", "eOfferEnded"]) assert.doesNotMatch(spText(l)(key), /beendet|has ended|انتهى العرض/, `${key} ${l}`);
    assert.match(spText(l)("ePayStartClosedUntil", { time: "23:59", date: "31.12.2026" }), /23:59/, l);
  }
});

test("no deadline is written into the booking components", () => {
  for (const f of ["details.tsx", "manage.tsx", "booking.tsx", "price.tsx"]) assert.doesNotMatch(read(`components/service/${f}`), /\b20\d\d-\d\d-\d\d|\b\d{1,2}\.\d{1,2}\.20\d\d|\b\d{1,2}:\d{2}\b/, f);
});

test("the count of a package is never called videos when it is about something else", async () => {
  const { offerFacts } = await import("../lib/service-text.ts");
  const o = { count: 2, name: "متجرين", summary: "إدارة متجرين", deliverables: ["متجرين", "تحديث المنتجات"], flow: "SUBSCRIBE", durationMinutes: null, location: null };
  assert.deepEqual(offerFacts(o, "ar"), []);
  assert.deepEqual(offerFacts({ ...o, name: "Multi", summary: "Betreuung von 2 Shops", deliverables: ["2 Shops"] }, "de"), ["2 Shops"]);
  assert.deepEqual(offerFacts({ ...o, count: 1, name: "فيديو واحد", summary: "مونتاج فيديو واحد", deliverables: ["فيديو ممنتج"] }, "ar"), ["1 فيديو"]);
});

test("every price stands before VAT and says where the final price follows; VAT and the total come in the last step", async () => {
  const { vatNoteOf } = await import("../lib/service-text.ts");
  const pricing = { net: "500.00", tax: "95.00", gross: "595.00", dueNow: "595.00", taxRatePercent: "19.00", currency: "EUR" };
  const o = { payNow: true, flow: "BUY_THEN_INTAKE", priceMode: "FIXED", pricing };
  assert.match(vatNoteOf(o, "ar"), /قبل الضريبة.*19%.*عند الدفع/);
  assert.match(vatNoteOf(o, "de"), /zzgl\. 19 % MwSt\..*beim Bezahlen/);
  assert.match(vatNoteOf(o, "en"), /before VAT.*19%.*at payment/);
  // Nothing is paid in a request, and a quote has no last step with a price.
  assert.doesNotMatch(vatNoteOf({ ...o, payNow: false }, "de"), /Bezahlen/);
  assert.match(vatNoteOf({ ...o, payNow: false, priceMode: "FROM" }, "de"), /Angebot/);
  assert.doesNotMatch(vatNoteOf(o, "ar", true), /الخطوة الأخيرة/);
  assert.equal(vatNoteOf({ ...o, pricing: { ...pricing, gross: "0.00" } }, "de"), null);
  const priceFile = read("components/service/price.tsx");
  assert.match(priceFile, /<b>\{free \? t\("free"\) : <bdi dir="ltr">\{price\(o\.pricing\.net/);
  assert.match(read("components/service/booking.tsx"), /final=\{step === "review"\}/);
  // An order without an appointment never speaks of one.
  assert.match(read("components/service/details.tsx"), /calendar \? "payAfter" : page\.callAfterOrder \? "payAfterCall" : "payAfterOrder"/);
  const { spText } = await import("../lib/service-text.ts");
  // A monthly package says above the paying button that it renews, with the amount incl. VAT.
  assert.match(read("components/service/details.tsx"), /pays && offer\.monthly .*monthlyTerms\(offer, price\(total\.gross[^\n]*\n\s*<Legal/);
  assert.doesNotMatch(spText("ar")("after3"), /موعد/);
  // A fixed number of payments says how many and that it ends; only an open-ended plan speaks of cancelling.
  const { monthlyTerms, termNote } = await import("../lib/service-text.ts");
  const fixed = { monthly: true, minTermMonths: 3, cancelNoticeDays: null, endsAfterTerm: true };
  assert.equal(monthlyTerms(fixed, "357 €", "de"), "Feste Laufzeit: 3 Monate. Du zahlst 357 € pro Monat, insgesamt 3 Zahlungen. Danach endet das Abo von selbst.");
  assert.match(monthlyTerms(fixed, "357 €", "ar"), /3 أشهر.*357 €.*3 دفعات.*ينتهي الاشتراك تلقائيًا/);
  assert.match(monthlyTerms(fixed, "€357", "en"), /3 months.*€357.*3 payments.*ends by itself/);
  for (const l of ["ar", "de", "en"]) assert.ok(termNote(fixed, l));
  const open = { ...fixed, endsAfterTerm: undefined, cancelNoticeDays: 14 };
  assert.equal(termNote(open, "de"), null);
  assert.equal(monthlyTerms(open, "357 €", "de"), "Danach 357 € jeden Monat, bis du kündigst. Mindestlaufzeit: 3 Monate. Kündigung bis 14 Tage vor Ende des bezahlten Monats.");
  assert.match(monthlyTerms({ ...open, minTermMonths: 1 }, "357 €", "de"), /Mindestlaufzeit: 1 Monat\./);
  assert.match(monthlyTerms({ ...open, minTermMonths: 12 }, "357 €", "ar"), /12 شهرًا.*14 يومًا/);
  // "Before you pay anything" stands only where nothing is paid online.
  for (const l of ["ar", "de", "en"]) for (const k of ["hostTextPay", "hostShortPay"]) assert.doesNotMatch(spText(l)(k), /قبل أن تدفع|bevor du etwas bezahlst|before you pay/);
  assert.equal([...read("components/service/page.tsx").matchAll(/paidOnline \? "host(Text|Short)Pay"/g)].length, 2);
  assert.match(read("components/service/details.tsx"), /price\(pays \? total\.dueNow : total\.gross/);
});

test("the old booking page says a priced request costs nothing now, and never calls it free", () => {
  const studio = readFileSync(new URL("../components/booking/BookingStudio.tsx", import.meta.url), "utf8");
  assert.match(studio, /dueNow > 0 \? ui\.requestNote : ui\.freeNote/);
  assert.equal([...studio.matchAll(/requestNote: "/g)].length, 2, "German and Arabic");
  assert.equal([...studio.matchAll(/payPage: "/g)].length, 2, "German and Arabic");
});
