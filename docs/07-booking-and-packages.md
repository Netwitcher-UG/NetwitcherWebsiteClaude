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
| `/lp/<slug>`, `/ar/lp/<slug>` | Kampagnenseiten aus dem Hub (Landing Pages, Ziel „Website“) | nur veröffentlicht und ohne Noindex |

## Kampagnenseiten (Phase 5)
- Inhalt und Blockreihenfolge pflegt der Hub; die Website rendert sie mit ihren eigenen Komponenten.
  Pakete, Preise und Buchung kommen live aus dem Katalog der Leistung der Seite, das Portfolio aus
  den echten Projekten der Website. Kundenstimmen erscheinen nur, wenn sie im Hub als geprüft markiert sind.
- Speichern im Hub erzeugt eine neue Version; öffentlich ist nur die veröffentlichte. Rollback =
  ältere Version erneut veröffentlichen. Änderungen sind nach spätestens 60 s live, ohne Deployment.
- Vorschau: der Link aus dem Hub (`?preview=<token>`) zeigt die zuletzt gespeicherte Version, immer noindex.
  Den Link erneuern sperrt den alten.
- Duplizierte Seiten (z. B. pro Kanal) starten als Entwurf mit Noindex.
- Unbekannte Seiten antworten mit 404; die Sitemap listet nur veröffentlichte, indexierbare Seiten.

## Attribution und Messung
- UTM-Werte, Klick-IDs (gclid, fbclid, ttclid, msclkid) und `lp` werden aus der Adresse gelesen und nur
  über Links und die Buchungsanfrage weitergereicht. Keine Cookies, kein Speicher auf dem Gerät.
- Seitenaufrufe: ein Zähler pro Aufruf an den Hub (zufällige ID je Aufruf, nur die Herkunftsdomain,
  kein Aufruf bei Global Privacy Control oder Do Not Track). **In der Datenschutzerklärung zu ergänzen.**
- Funnel-Ereignisse (`lib/track.ts`) sind nur Browser-Ereignisse; es ist kein Pixel und kein
  Consent-Banner installiert, also verlässt nichts den Browser. Käufe zählt allein der Hub aus dem
  geprüften Stripe-Webhook.
- Kontaktformular: nach dem E-Mail-Versand legt der Hub einen Lead an (best effort, Duplikate werden zusammengeführt).

## Ohne Hub
Ist der Hub nicht konfiguriert oder nicht erreichbar, verschwinden Paketbereiche, und die
Buchungsseite bietet Erstgespräch, Kontaktformular und WhatsApp an. Nichts wird erfunden.
