# Netwitcher design system

One brand, one system, one journey: advert → campaign page → package → date → details → review → request → personal page.
Everything stays on netwitcher.de. Content, prices, offers and free times come from the Witcher Hub; nothing on this site
decides them.

- Tokens: [`app/tokens.css`](app/tokens.css), the only place for values. `@theme` in `app/globals.css` repeats the brand
  colours for Tailwind; `npm test` fails when they differ.
- Shared parts: [`app/chrome.css`](app/chrome.css) (header, footer, buttons, price, choice), plain CSS, because the service
  pages load without Tailwind.
- Booking: `components/service/service.css`. Homepage and campaign pages: Tailwind utilities on top of the tokens.

## Personality

A Berlin film crew that also writes the software: direct, warm, precise. The homepage sets the identity: light paper, deep
ink, large confident type, the arrow star in motion. The further someone gets towards booking, the quieter it becomes. The
work (real films, real clients) carries the colour; the interface does not compete with it.

## Colour

| Role | Token | Use |
| --- | --- | --- |
| Action | `--nw-action` (ink) | The one main button per view. Nothing else is a filled ink pill |
| Chosen | `--nw-chosen` (violet) | Selected place, date, time, finished step, focus ring |
| Offer | `--nw-offer` (sun) | Savings badge, offer band, deadline. Never an ordinary button |
| Surface | `--nw-paper`, `-2`, `-3`, `--nw-card` | Page, quiet section, tint, card |
| Text | `--nw-ink`, `-2`, `-3` | Headline, text, secondary. `ink-3` only from 14 px on paper or white |
| Coloured text | `--color-mint-ink`, `-sky-ink`, `-pink-ink`, `-sun-ink`, `-violet-ink` | The brand colours are too light for text; these are their readable versions |
| Brand | `--nw-violet`, `-mint`, `-sky`, `-pink`, `-sun` | Logo, homepage moments, the footer line. Exact values of `public/brand/star.svg` |

The brand gradient belongs to the logo, the homepage and the thin line above the footer. Campaign pages follow the tokens
too; the Hub can give one page its own colours only when somebody ticks "own colours" there.

## Type

| | Latin | Arabic |
| --- | --- | --- |
| Display (homepage) | EP Boxi | Cairo |
| Headings | Oxanium | Cairo |
| Text | Nunito Sans | Tajawal |

The brand's own Arabic fonts (MT-Halal, TheMixArab) and the Latin text font (Ballega) are not in the repository. Cairo, Tajawal and
Nunito Sans stand in until licensed files exist; then only the font loading in the root layouts changes.
Text is at least 16 px, small print 14 px. Form fields are at least 16 px, or iPhones zoom in. Arabic needs more line height
and never letter spacing.
All font files sit in `app/fonts` (Cairo, Tajawal, Oxanium and Nunito Sans under the SIL Open Font License). Do not go back to
`next/font/google`: Google hands out addresses it cannot read, and builds then fail at random.

## Layout and space

Width 1240 px for content, 1500 px for header and footer; side gap `--nw-gut`. Sections are separated by space and a change of
surface, not by boxes. A card is for something you can choose or a summary of a choice; never a card inside a card.
Radii: card 28, inner 18, field 14, button pill.

## Parts

| Part | File | Rule |
| --- | --- | --- |
| Header | `components/Header.tsx` | Full menu on ordinary pages. While booking and on personal pages: logo, way back, language |
| Compact header / footer | `components/site/CompactHeader.tsx`, `CompactFooter` in `Footer.tsx` | Campaign pages. The footer always carries the legal links |
| Languages | `components/site/Languages.tsx` | Keeps package, place and campaign. Links only to languages that exist |
| Button | `.nw-btn`, `.sp-cta`, `components/Button.tsx` | Ink pill, at least 44 px high, says what happens ("Drehtermin anfragen") |
| Choice | `.nw-choice`, `PlaceSwitch` | Radios that look like pills. Changing one changes package, price and dates together |
| Price | `components/service/price.tsx` | Order: price now, struck regular price, net, saving, total with VAT, deadline |
| Steps, calendar, summary | `components/service/booking.tsx`, `slots.tsx` | One question per step; choice and price always in view |
| Offer band | `PromotionBand` in `campaign/Linked.tsx` | Only with a running offer in the Hub. Disappears by itself |

## Conversion

1. First screen of a campaign: what, for whom, what you get, price, button, what happens next.
2. One main action. WhatsApp is the second way, a free call the third.
3. A request is called a request until the Hub has confirmed it.
4. Deadlines only from the Hub, with the sentence that the *confirmation* must fall before the date.
5. No invented reviews, numbers, logos or scarcity. Samples are real client films.

## Motion

Press 140 ms, controls 180 ms, components 260 ms, sections 450 ms, with `--nw-out`. Only `transform` and `opacity`. Motion answers an
action or shows where something came from. No scroll hijacking, no waiting for an animation, nothing that hides text until
script has run. With `prefers-reduced-motion` the content simply is there. In components use
`lib/use-reduced-motion.ts`; framer-motion's own hook breaks the first render.

Sections that appear while scrolling use `components/Reveal.tsx`: the server sends them visible, only what is still below the
screen waits.

Films: portrait stays portrait, poster first, the file loads on request, one plays at a time, sound only after a tap.

## Phones and direction

Designed at 360–430 px first. Targets at least 44 px, no sideways scrolling, fixed bars respect
`env(safe-area-inset-bottom)`, and only one fixed thing sits at the lower edge. Use logical properties (`margin-inline`,
`start`/`end`) so Arabic needs no second stylesheet. Prices, times and numbers sit in `<bdi dir="ltr">`.

The question about measuring sits in the lower corner without price or button. On a phone it waits for the first scroll or ten
seconds. Pictures chosen in the Hub go through `components/landing/campaign/Pic.tsx`, which picks the size for the screen.

## Accessibility

WCAG 2.2 AA. Real radios, buttons, links and labels; visible focus; errors next to the field, announced and focused; after each
step the focus moves to the new heading. Colour never carries a meaning alone: a chosen date is also `aria-pressed`, a step
has a tick.

## Not here

Gradient buttons, glass panels, blobs, glow behind cards, rows of identical icon cards, stock illustrations, a second button
colour per page, countdowns without a Hub deadline, text in images, Hub names or wording in front of customers.

## Booking and offer details (December 2026 review)
- Service, booking and campaign pages carry the homepage's light as three soft glows behind the first screen (`body.sp::before`, `.nw-campaign::before` in `app/chrome.css`). Colours come from the tokens; a campaign's own accent replaces the violet.
- The savings badge leads with the amount saved; the percentage follows, lighter.
- On a phone the booking names the step in words above the dots ("Step 2 of 4, Date"). From 640px the labels under the dots do that.
- The form asks business or private first, then the fields. Optional fields keep the same border (contrast) and get a regular-weight label.
- The review ends with the total in large type on a phone; on a wide screen the summary beside it shows it.
- A request that arrived shows a quiet violet calendar mark. The green tick is for confirmed appointments only.
- With several packages a phone shows a short overview (name, facts, net price) before the full cards.
