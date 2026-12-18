# Netwitcher website

Next.js 15 (App Router), React 19, Tailwind 4. The site presents; the Witcher Hub decides content, services, prices, offers,
free times and bookings. Read [DESIGN.md](DESIGN.md) before changing anything visible and [PRODUCT.md](PRODUCT.md) for the audience.

## Structure
- Root layouts: `app/(de)`, `app/ar` (official site, Tailwind) and `app/(sp)`, `app/(sp-ar)`, `app/(sp-en)` (service pages, booking,
  personal pages; plain CSS, no Tailwind). Anything used by both must work without Tailwind.
- `components/site`, `Header.tsx`, `Footer.tsx`: shared frame. `components/landing`: campaign pages. `components/service`: service
  pages, booking, personal pages, consent and measurement.
- `lib/service-text.ts`: every booking text in ar, de, en. `lib/site.ts`: the only place for address, phone and links.

## Rules
1. Never write a price, deadline, discount or free time into a component. Show what the Hub sent; send the seen total along and
   let the Hub check it.
2. Never call a request confirmed. Money and confirmation come from the Hub, never from the address bar.
3. Nothing is sent to Meta, TikTok or Google before consent, and never a name, address, email, phone or time.
   Personal pages (`/termin`, `/auftrag`), payment returns and previews load no third-party code. IDs come from the Hub.
4. Arabic, German and English change together. Logical CSS properties only.
5. `lib/hub-cache.ts` and `lib/service-pages.ts` stay on the server; browser code takes `lib/service-path.ts`.
6. Colours, radii and durations come from `app/tokens.css`.

## Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. `next dev` cannot render `app/not-found.tsx`; use build and start.
The Hub is released before the website whenever both change.
