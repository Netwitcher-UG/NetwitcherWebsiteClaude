import { NextRequest, NextResponse } from "next/server";
import { INQUIRY_TOPICS, INQUIRY_TIMINGS } from "@/lib/inquiry-options";
import { sendGraphMail, getGraphToken, verifyMailboxExists } from "@/lib/graph-mailer";
import { internalInquiryEmailHtml } from "@/lib/inquiry-email";
import { logContact, logContactError } from "@/lib/contact-logger";
import { hubBookingCall, hubConfigured } from "@/lib/hub";
import { adConsent } from "@/lib/ad-consent";
import { sanitizeAttribution } from "@/lib/attribution";
import { createHash } from "node:crypto";
import { SUBMISSION_ID, createContactDesk, type Reason } from "@/lib/contact-submission";

/**
 * Kontaktformular-Endpunkt: nimmt die Angaben des 3-Schritte-Formulars
 * (components/contact/InquiryFlow.tsx) entgegen, validiert sie serverseitig
 * erneut und speichert die Anfrage im Hub. Erfolg gibt es nur mit der
 * Referenz, mit der der Hub die gespeicherte Nachricht bestätigt.
 *
 * Wer benachrichtigt wen: der Hub das Team und den Kunden, einmal je
 * Nachricht. Diese Seite schreibt dem Team nur selbst, wenn
 * - kein Hub eingerichtet ist oder der Hub die Nachricht ablehnt (belegt:
 *   nicht gespeichert), oder
 * - der Hub auch nach den Nachfragen im Hintergrund nichts bestätigt hat
 *   (unbelegt: die Mail sagt genau das), oder
 * - der Hub gespeichert hat, aber keine Team-Adresse kennt.
 * Jeweils einmal je `submissionId`, nie je Versuch. Bleibt eine Antwort aus,
 * wird nachgefragt und dieselbe Anfrage mit derselben Id wiederholt; der Hub
 * legt sie damit nur einmal an.
 *
 * Node-Runtime (nicht Edge): läuft hinter Plesk als normaler Next-Server.
 * Rate-Limit, offene Nachfragen und "Team schon informiert" liegen im
 * Speicher dieses einen, langlebigen Prozesses. Ein Neustart vergisst sie:
 * eine dann noch unbestätigte Anfrage wird nicht weiter nachgefragt (der
 * Besucher hat den Fehler gesehen und seine Angaben behalten).
 */
export const runtime = "nodejs";

type Locale = "de" | "ar";

const MAX_LENGTHS = { name: 200, email: 200, company: 200, phone: 50, message: 5000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------------------------------------------------------------------------
// Leichte, prozessinterne Schutzmaßnahmen (kein sichtbares CAPTCHA gefordert).
// ---------------------------------------------------------------------------

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateLimitBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateLimitBuckets.set(ip, timestamps);
  if (rateLimitBuckets.size > 1000) {
    for (const [key, times] of rateLimitBuckets) {
      if (times.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) rateLimitBuckets.delete(key);
    }
  }
  return false;
}

const desk = createContactDesk({
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  later: (job, ms) => {
    setTimeout(job, ms).unref?.();
  },
  log: logContactError,
});

/** Betreff-Marke und Hinweis der Team-Mail von dieser Seite. Nur was belegt ist. */
const TEAM_NOTE: Record<Reason, { tag: string; text: string }> = {
  not_configured: { tag: "Nicht im Hub gespeichert", text: "Auf der Website ist kein Hub eingerichtet. Diese Anfrage steht nur in dieser E-Mail." },
  refused: { tag: "Nicht im Hub gespeichert", text: "Der Hub hat diese Anfrage abgelehnt. Sie steht nur in dieser E-Mail." },
  unconfirmed: { tag: "Hub-Speicherung unbestätigt", text: "Der Hub hat die Speicherung dieser Anfrage nicht bestätigt. Sie kann dort trotzdem angekommen sein: bitte im Hub nachsehen, bevor du sie anlegst. Der Besucher hat eine Fehlermeldung gesehen und keine Eingangsbestätigung bekommen." },
  no_team_mail: { tag: "Im Hub gespeichert", text: "Die Anfrage ist im Hub gespeichert, dort ist aber keine Team-E-Mail für Anfragen eingetragen. Deshalb kommt diese Mail von der Website." },
};

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

// ---------------------------------------------------------------------------
// Validierung
// ---------------------------------------------------------------------------

type ContactBody = {
  locale?: unknown;
  topicId?: unknown;
  timingId?: unknown;
  message?: unknown;
  name?: unknown;
  email?: unknown;
  company?: unknown;
  phone?: unknown;
  sourcePage?: unknown;
  attribution?: unknown;
  submissionId?: unknown;
  hp?: unknown; // Honeypot — muss leer bleiben
};

function isNonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength;
}

function validate(body: ContactBody, locale: Locale): boolean {
  if (!isNonEmptyString(body.name, MAX_LENGTHS.name)) return false;
  if (typeof body.email !== "string") return false;
  const email = body.email.trim();
  if (!EMAIL_RE.test(email) || email.length > MAX_LENGTHS.email) return false;
  if (typeof body.topicId !== "string" || !INQUIRY_TOPICS[locale].some((t) => t.id === body.topicId)) return false;
  if (!isNonEmptyString(body.message, MAX_LENGTHS.message)) return false;
  if (typeof body.company === "string" && body.company.length > MAX_LENGTHS.company) return false;
  if (typeof body.phone === "string" && body.phone.length > MAX_LENGTHS.phone) return false;
  return true;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  logContact("[contact] request received");
  logContact(
    `[contact] env check: AZURE_TENANT_ID=${Boolean(process.env.AZURE_TENANT_ID)} ` +
      `AZURE_CLIENT_ID=${Boolean(process.env.AZURE_CLIENT_ID)} ` +
      `AZURE_CLIENT_SECRET=${Boolean(process.env.AZURE_CLIENT_SECRET)} ` +
      `MAIL_FROM=${Boolean(process.env.MAIL_FROM)} ` +
      `CONTACT_RECIPIENT_EMAIL=${Boolean(process.env.CONTACT_RECIPIENT_EMAIL)}`
  );

  try {
    if (isRateLimited(ip)) {
      return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
    }

    const body = (await request.json().catch(() => null)) as ContactBody | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
    }

    // Honeypot: sichtbar nur für Bots (im Formular per CSS unsichtbar).
    // Ausgefüllt -> so tun, als sei alles gut, aber nichts verschicken.
    if (typeof body.hp === "string" && body.hp.trim() !== "") {
      return NextResponse.json({ ok: true });
    }

    const locale: Locale = body.locale === "ar" ? "ar" : "de";

    if (!validate(body, locale)) {
      return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });
    }

    const name = (body.name as string).trim();
    const email = (body.email as string).trim();
    const company = typeof body.company === "string" ? body.company.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const message = (body.message as string).trim();
    const topicId = body.topicId as string;

    // Eine Id je gemeinter Nachricht. Eine alte, noch offene Seite schickt keine: dann gilt derselbe Inhalt
    // desselben Besuchers am selben Tag als dieselbe Nachricht. Der Hub bekommt immer eine Id – nur so
    // übernimmt er die Benachrichtigungen (siehe lib/contact-submission.ts).
    const dedupeKey = [ip, email, topicId, message].join("|");
    const submissionId =
      typeof body.submissionId === "string" && SUBMISSION_ID.test(body.submissionId)
        ? body.submissionId
        : createHash("sha256").update(`${dedupeKey}|${new Date().toISOString().slice(0, 10)}`).digest("hex").slice(0, 32);

    const recipient = process.env.CONTACT_RECIPIENT_EMAIL;

    const topic = INQUIRY_TOPICS[locale].find((t) => t.id === topicId)!;
    const timing = INQUIRY_TIMINGS[locale].find((t) => t.id === body.timingId);
    const timingLabel = timing?.label ?? (locale === "ar" ? "غير محدد" : "offen");
    const preferredContact = phone
      ? locale === "ar"
        ? "الهاتف"
        : "Telefon"
      : locale === "ar"
        ? "البريد الإلكتروني"
        : "E-Mail";

    const mailFrom = process.env.MAIL_FROM;
    if (mailFrom) {
      // Diagnostisch, nie blockierend: holt das Token einmal explizit (damit
      // Token-Stufe und Postfach-Check sauber vor dem eigentlichen Versand
      // im Log auftauchen) und loggt, ob MAIL_FROM als Graph-Nutzer auflösbar
      // ist. sendGraphMail() nutzt danach denselben gecachten Token.
      try {
        const token = await getGraphToken();
        await verifyMailboxExists(token, mailFrom);
      } catch {
        // Fehler ist bereits in getGraphToken() geloggt; der eigentliche
        // Sendeversuch unten holt das Token erneut und wirft/loggt dann.
      }
    }

    // Erst speichern, dann "gesendet" sagen. Team und Kunde benachrichtigt der Hub (eigene Versandaufträge,
    // zusammen mit der Nachricht gespeichert). Von hier geht keine Kundenmail mehr und eine Team-Mail nur in
    // den Fällen aus `Reason`, einmal je Anfrage und mit einem Betreff, der nur sagt, was belegt ist.
    const sourcePage = typeof body.sourcePage === "string" && body.sourcePage.startsWith("/") ? body.sourcePage.slice(0, 300) : undefined;
    const hubBody = { name, email, company: company || undefined, phone: phone || undefined, topic: topic.label, timing: timing?.label, message, language: locale, sourcePage, submissionId, attribution: sanitizeAttribution(body.attribution), adConsent: adConsent(request, body as Record<string, unknown>) ?? undefined };
    const result = await desk.submit({
      id: submissionId,
      hub: hubConfigured()
        ? {
            post: () => hubBookingCall("inquiries", { method: "POST", ip, body: hubBody }),
            ask: () => hubBookingCall("inquiries", { method: "GET", ip, query: new URLSearchParams({ submissionId }) }),
          }
        : null,
      tellTeam: recipient
        ? async (reason: Reason, code?: string) => {
            const label = locale === "ar" ? `طلب جديد: ${topic.label}` : `Neue Anfrage: ${topic.label}`;
            const note = TEAM_NOTE[reason];
            const html = internalInquiryEmailHtml({ locale, serviceLabel: topic.label, timingLabel, message, name, company, email, phone, preferredContact });
            const block = `<p style="margin:0;padding:12px 16px;background:#fff4d6;color:#111;font-family:Arial,Helvetica,sans-serif;font-size:14px">${note.text} ${code ? `Referenz: ${code}. ` : ""}Übermittlung: ${submissionId}</p>`;
            await sendGraphMail({ subject: `[${note.tag}${code ? ` · ${code}` : ""}] ${label}`, html: html.replace(/<body[^>]*>/i, (tag) => `${tag}${block}`), to: [{ address: recipient }], replyTo: [{ address: email, name }], logLabel: "internal" });
          }
        : null,
    });
    if (!result.ok) {
      const error = { conflict: "submission_conflict", limited: "rate_limited", not_stored: "not_saved", unconfirmed: "unconfirmed" }[result.state];
      return NextResponse.json({ ok: false, error }, { status: result.state === "conflict" ? 409 : result.state === "limited" ? 429 : 503 });
    }
    // `reference` ist der Beleg: ohne ihn zeigt das Formular keinen Erfolg.
    return NextResponse.json({ ok: true, reference: result.code, conversion: result.conversion });
  } catch (error) {
    logContactError(`[contact] submission failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
  }
}
