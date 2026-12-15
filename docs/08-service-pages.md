# Service-Seiten

15 Seiten je in Arabisch, Deutsch und Englisch: `/ar/<slug>`, `/<slug>`, `/en/<slug>`. Inhalt, Preise und Regeln kommen
aus dem Hub (dort `docs/service-pages.md`). Ohne veröffentlichte Seite antwortet die Adresse mit 404.

| Teil | Ort |
| --- | --- |
| Seiten | `app/(sp)/[service]`, `app/(sp-ar)/ar/[service]`, `app/(sp-en)/en/[service]` |
| Aussehen und Ablauf | `components/service/*` (`page.tsx` Aufbau, `flow.tsx` Schritte, `booking.tsx` Auswahl, `details.tsx` Daten) |
| Kundenseiten | `/termin/<link>`, `/auftrag/<link>`: signiert, befristet, noindex |
| Weg zum Hub | `app/api/sp/[...path]`, nur freigegebene Pfade; `app/api/hub-refresh` leert den Cache nach dem Veröffentlichen |
| Messung | `track.ts` zählt im Hub ohne Cookies; `consent.ts` lädt Meta, TikTok und GA4 nur nach Zustimmung |

- Das Banner erscheint nur, wenn im Hub eine Pixel-ID aktiv ist. Widerruf im Fuß der Seite unter „Cookie-Einstellungen“.
- `/buchen?service=erstgespraech` leitet auf `/beratung` weiter, sobald diese Seite online ist. Vorher bleibt alles wie es war.
- Schriften: Arabisch Cairo und Tajawal, sonst Oxanium und Nunito Sans. Die Ersatzschriften in `service.css` haben dieselbe Breite,
  damit beim Laden nichts springt.
- **Vor dem Einschalten der Pixel:** Datenschutzerklärung um Meta, TikTok, Google Analytics, Stripe und die Online-Buchung ergänzen.
- `next dev` scheitert an `app/not-found.tsx` (mehrere Root-Layouts). Lokal mit `next build` und `next start` prüfen.
