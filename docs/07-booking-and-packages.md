# Buchung, Pakete & Kampagnenseiten

Witcher Hub ist die Quelle für Leistungen, Pakete, Preise, Verfügbarkeit und Zahlung.
Die Website zeigt an und leitet weiter – sie rechnet nie selbst.

## Datenfluss
- `lib/hub.ts` liest den veröffentlichten Katalog serverseitig (`HUB_API_URL`, `HUB_WEBSITE_TOKEN`).
  Inhaltsseiten: 5-Minuten-Cache. Buchungsseite: immer frisch (kein veralteter Preis).
- Der Browser spricht nur mit `/api/booking/{availability,reserve,checkout}`. Diese Routen prüfen
  Eingaben, begrenzen Anfragen pro IP, verwerfen alles außer den erlaubten Feldern und reichen die
  Besucher-IP an den Hub weiter. Ein Preis wird nie übertragen; der Hub nimmt den Paketstand bei der
  Reservierung als Snapshot und berechnet den Betrag selbst.
- Rückkehr-URLs zu Stripe baut der Server (`WEBSITE_PUBLIC_URL`), nicht der Browser.

## Seiten
| Pfad | Inhalt | Index |
| --- | --- | --- |
| `/buchen?service=&package=` (+ `/ar`) | ein Buchungsablauf für alle buchbaren Leistungen | noindex |
| `/buchen/danke`, `/buchen/abgebrochen` | Stripe-Rückkehr; „danke“ behauptet keine Bestätigung – die kommt per E-Mail nach dem Webhook | noindex |
| `/leistungen/foto-videoproduktion` (+ `/ar`) | eigene Conversion-Seite, gleiche URL wie vorher | index |
| `/leistungen/<slug>` | Pakete aus dem Hub, falls veröffentlicht; Hero-CTA führt zur Buchung, wenn buchbar | index |
| `/lp/<slug>` | Kampagnenseiten aus `lib/landing-pages.ts` (Phase 5: aus dem Hub) | nur veröffentlicht + `index: true` |

Entwürfe von Kampagnenseiten: in Produktion 404, außer mit `?preview=<LANDING_PREVIEW_TOKEN>`.

## Ohne Hub
Ist der Hub nicht konfiguriert oder nicht erreichbar, verschwinden Paketbereiche, und die
Buchungsseite bietet Erstgespräch, Kontaktformular und WhatsApp an. Nichts wird erfunden.
