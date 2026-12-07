# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Neighbors of Urbanización Don Perucho (Venezuela) buying groceries and staples for home delivery or pickup. The audience explicitly includes elderly users, so the ordering path must be completable without familiarity with online shopping.

## Product Purpose

A single landing page for Bodegón MYKS that lets a neighbor choose products, see price and availability, pay in advance by uploading the payment capture, and hand the complete order to the store through WhatsApp in one action. Success is a paid order handed off without the customer needing an account, an app, or a support call.

## Positioning

The order is composed for the customer and delivered as a ready-to-send WhatsApp message together with the payment capture. There is no cart checkout and no registration; payment happens beforehand by the store's own means (bank transfer or mobile payment), and the customer uploads the photo of the payment as proof. The store confirms the order conversationally.

## Operating Context

- Static Astro build (no server-side rendering, no app server): the pages ship as HTML and the browser talks to Supabase directly with the publishable key. There is no user account anywhere.
- Catalog, prices, and stock are mock data for this first pass; the structure must allow swapping the in-page array for a fetched data source later. Supabase is already stitched for that swap (`src/lib/catalogo.ts`).
- Sales are limited to the urbanización where the store is located; the page does not serve a wider delivery region.
- Order handoff uses WhatsApp deep links (the app first via `whatsapp://send`, with `web.whatsapp.com/send` — or `wa.me` on the phone — as the automatic fallback); the order itself is also stored in Supabase (a row plus the payment capture in a private bucket). Map sharing uses Google Maps links and an embedded map.
- Currency is Venezuelan bolívars; the store identifies itself with a RIF.

## Capabilities and Constraints

- Product catalog with category filters, price per unit, and a stock state (available / low / sold out) shown through text and icon, not color alone.
- Cart with quantity adjustment and a running total; a product is added once and its amount is edited in place afterwards. Adding to cart requires no personal data. The order panel shows only the products and the total — no form. «Limpiar pedido» empties the whole order — products, delivery data and mode — behind a confirmation.
- Two fulfillment modes: delivery within the urbanización, and pickup at the store.
- The address can be typed by hand or filled from the device's location as a Google Maps link (both paths are offered; the link travels in the order message).
- One primary action: «Pagar pedido» opens a two-step dialog. Step 1 collects the delivery data (mode, name, address, note) and the mandatory payment capture, with the total in Bs. and USD and the payment methods on top; the continue button stays disabled until a capture is attached. Step 2 confirms — products, total, data, capture — before sending. Sending always opens WhatsApp with the order written out: the **app first** (`whatsapp://send`, so a phone or a desktop with the app installed lands straight in the chat) and, when the browser has no app, the chat itself (`web.whatsapp.com/send` on desktop — no interstitial page — and `wa.me` on the phone), a hop the page takes on its own 1.4 s after the attempt if the window still has focus; the capture is attached in the chat. The WhatsApp window is opened inside the click itself so a slow save can never get it blocked, and the placeholder it shows carries a link to the chat as a safety net. A tab the customer opened themselves can never be focused by a page, so the chat opens in a new tab. Once the order goes out the cart is emptied for the next one; if WhatsApp cannot be opened, an alert carries a direct link to the chat and nothing is cleared.
- Every warning and confirmation — validation, geolocation, the send result, clearing the order — appears as one centered modal dialog, never as an inline banner, so a message cannot be missed behind the order panel.
- Every order is saved in Supabase: a row in `transacciones` plus the payment capture in the private `capturas-pago` bucket, both insert-only under RLS. The WhatsApp message carries a link to the online invoice at `/factura/?i=<uuid>` — capture on the left, what they bought on the right, and a live status (received → in preparation → ready) the customer can refresh whenever they want. Once delivered the link returns 410 and stops working. No PDF, no account, and no way for a stranger to list invoices or open the bucket.
- Address, RIF, and store identity visible on the page and shareable.
- Opening hours are 8:30 a.m. to 7:30 p.m. Payment details are currently fictitious placeholders supplied by the owner for testing and must be replaced with the real ones before the page is shared.

## Brand Commitments

- Name: Bodegón MYKS.
- Logo asset: `myks-logo.png` (transparent background). `myks-logo.webp` is the earlier variant.
- Language: Spanish (Venezuela).
- Binding quality bar stated by the owner: elegant and professional, "looks like a $10,000 page".
- Binding usability bar: an elderly person must be able to complete an order.
- Binding constraint: the page must not read as AI-generated — no default AI typography pairing, no multi-color gradient headings.

## Evidence on Hand

- `mkys.html` — retired legacy page, removed after the Astro migration. It was the visual anti-reference for this redesign, not a system to extend.
- `myks-logo.png`, `myks-logo.webp` — logo assets.
- No real product list, no prices, no photographs of the store or its goods. Testimonials, reviews, and claims of nationwide shipping must not be fabricated.

## Product Principles

1. One action completes the order; everything else is optional.
2. Price and availability are visible before the customer commits to anything.
3. The page must remain honest about what it is — a local store taking orders, not a national brand.
4. Structure first: data lives in one place so a real catalog can replace the mock one without touching layout.
5. Nothing on the page may require the customer to understand how it works.

## Accessibility & Inclusion

Elderly users are a stated primary audience. Minimum body text of 17px, WCAG AA contrast, touch targets of at least 48px, visible keyboard focus, and respect for `prefers-reduced-motion`.
