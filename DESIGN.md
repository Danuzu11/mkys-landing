---
name: Bodegón MYKS
description: Rótulo de almacén — white paper, greens sampled from the logo, and one alert red reserved for semantics on a neighborhood store's WhatsApp ordering page.
colors:
  blanco: "#FFFFFF"
  papel-ticket: "#F0E9C9"
  verde-suave: "#EAF6EF"
  verde-alto: "#F5FBF7"
  verde-bajo: "#D6ECDF"
  tinta: "#1A1815"
  tinta-media: "#4A453D"
  negro: "#000000"
  verde: "#166B33"
  verde-accion: "#17803F"
  verde-luz: "#9CE8AE"
  alerta: "#C2321F"
  alerta-hondo: "#A82A19"
  linea: "rgba(22,107,51,.22)"
  linea-suave: "rgba(22,107,51,.12)"
  error-tint: "#FBEEEB"
typography:
  display:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 5.4vw, 4.2rem)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.6vw, 2.9rem)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  panel-title:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 3vw, 2.1rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  price:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.4vw, 2.7rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  total:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.4vw, 2.5rem)"
    fontWeight: 800
    letterSpacing: "-0.03em"
  lead:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1.6vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.6
  title:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  name:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    letterSpacing: "0.14em"
  callout:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  button-lg:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
  body:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  body-strong:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0em"
  meta:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
  micro:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  caption:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
rounded:
  sm: "3px"
  md: "4px"
  lg: "6px"
  focus: "2px"
  round: "50%"
spacing:
  xs: "8px"
  row: "16px"
  gutter: "20px"
  card: "26px"
  stack: "30px"
  columns: "44px"
  section: "clamp(56px, 8vw, 96px)"
components:
  button-primary:
    backgroundColor: "{colors.verde-accion}"
    textColor: "#ffffff"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.verde}"
    textColor: "#ffffff"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "56px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "56px"
  button-ink:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.verde-suave}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "52px"
  chip-filter:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "48px"
  chip-filter-active:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.verde-suave}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "48px"
  input-text:
    backgroundColor: "{colors.verde-alto}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
    height: "54px"
  card-tag:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta}"
    rounded: "0px"
    padding: "0 22px 22px"
---

# Design System: Bodegón MYKS

## Overview

**Creative North Star: "The Painted Rótulo"**

The page is the storefront sign and its paper price tickets, not a marketing site. Depth comes from material — the pale-green page (`--verde-suave`), white tickets (`--blanco`), stamp-ink bands (`--tinta`), and a procedural `feTurbulence` grain laid over all of them — so surfaces read as printed ticket and painted band rather than as cards on a canvas. The build refuses the category default outright: no serif display headline over a gradient, no row of equal marketing cards, no raw hero photograph. What a neighbor sees is the glass sign band, one line of offer, the day's real prices, and one green action.

The site ships two routes. `/` is the home: a full-bleed cover over the footage with **no CSS filter on the video at all** plus a **pure-black** veil in a gradient (never warm-tinted — the tint is what used to read as sepia). The veil is evaluated where the text lives, not on average: the nav band sits at `.70`, the cover copy at `.66`–`.90`, and the middle drops to `.36`, where there is no text and the video shows through. Worst case (a pure-white frame, the brightest the footage can deliver) still clears 4.5:1 — 5.62:1 for the header address, 6.17:1 for the offer, 8.41:1 for the cover copy — composed like a film title card: a transparent nav whose links float in a dark glass pill, the offer set huge at the bottom-left and underscored by a 3px `--verde-luz` rule, and at the bottom-right the short copy plus the single «Ir a la tienda» action. There is no address block in the cover — the address lives in «Dónde estamos» (the header still carries it as a sub-line). The home then runs the informational sections «Cómo funciona» and «Dónde estamos» and closes with the footer; it carries no category strip, no order island and no floating cart trigger, because nothing can be added there, and the beige never enters: the split holds 60-30-10 (dark video ground, white and cream type, green spent only on the action). The video is decorative: it is `aria-hidden`, it never autoplays under `prefers-reduced-motion`, and it pauses when the tab is hidden. `/tienda` opens straight on the day's prices under a light glass navbar (a `.78→.58` white wash over a `blur(18px) saturate(1.6)` backdrop, a 3px `--verde-accion` rule beneath it), and the container-door loader is trimmed to about two seconds (600 ms floor, 1100 ms hard cap, 300 ms to unhook the handles, 700 ms door swing).

The palette is deliberately starved. Three light values carry every light surface (`--blanco`, `--verde-suave`, `--verde-alto`/`--verde-bajo`), the ink values carry text, borders and solid fills while every full-bleed dark band is pure black (`--negro`), and the action green (`--verde-accion`, with `--verde` wherever green must carry text weight) is the only chroma that acts on the page — spent on prices and on the action that completes an order. Red survives only as semantics: errors, "Quedan N", «Quitar» and the AGOTADO stamp. Type is exactly two faces, split by **reading distance** rather than by rank: **Anton** is the sign voice — `h1`, `h2`, the order panel's title, the product price and the cart total, every one of them at 30px and above, where a sign is read from across the street; **Atkinson Hyperlegible** is the label and reading voice — every display role below 24px (wordmark, category, product name, pad and form headings, step titles, total label, stamp) plus all body copy, at 17px minimum because the stated audience includes elderly shoppers.

Components are physical objects from the shop: a perforated price ticket with a punched hole and a dashed tear rule, a ruled `talonario` order pad with a green total, ink instruction and footer bands, a permanent rotated "PEDIDO" rubber stamp on tickets already in the order, and a payment dialog with the capture gate. Interactions are large (48–64px targets), high-contrast, and honest about stock in text plus icon, never color alone.

**Key Characteristics:**
- White-and-green ground with procedural grain: `--verde-suave` body, white tickets popping on it, ink bands for steps and footer. The home is a full-bleed video hero.
- One action green (`--verde-accion` / `--verde`), used only for price and action; red is reserved for alert semantics.
- Two self-hosted faces: Anton for the five large sign roles, Atkinson Hyperlegible for every label, title and body role.
- Paper-object components: punched tickets, ruled pads, dashed tear rules.
- Flat, printed depth: shadows always offset + blur; hierarchy carried by rules and tone.

## Colors

The palette is a 60-30-10 split sampled from the logo: light ground carries the page, ink and glass carry the dark bands, and the action green is spent on prices, buttons and rules. The beige/kraft paper was retired from every surface — it existed nowhere in the logo — and returns only as ticket paper (`--papel-ticket`, #F0E9C9) on the punched tag. The three surface greens come from the same hue family as the logo PNG (emerald `#108040`, chartreuse `#90C020`, gold `#F0D030`); the gold is excluded from the system because it measures 1.53:1 on white and lives only inside the PNG. Every pair below is verified AA in the `tokens.css` header: tinta/blanco 17.7 · tinta/suave 16.0 · tinta/bajo 14.3 · verde/suave 5.9 · verde/blanco 6.6 · verde/bajo 5.3 · white on `--verde-accion` 5.0 · `--verde-luz` on tinta 12.3 · tinta/`--exito-fondo` 14.6 · `--exito`/`--exito-fondo` 3.3 (graphics) · `--exito`/blanco 4.0.

### Primary
- **Action Green** (`--verde-accion`, #17803F): the action color. Primary buttons, the 3px rule under the navbar and above the footer, the focus ring, text selection, the step-icon circle, the caret in every field, and the invalid-field banner's left rule.
- **Deep Green** (`--verde`, #166B33): the readable green. Prices, cart total, in-text action links, the "PEDIDO" stamp, the «Limpiar» search button, and the hover state of every action button. The build uses this value wherever green must carry text weight.
- **Light Green** (`--verde-luz`, #9CE8AE): the accent on dark. The loader's progress fill (it runs on a light track, where `--verde-accion` would give 1.4:1), the home offer's underline rule, and the hairline borders of the dark glass nav pill. Never a text color on white.
- **Success Green** (`--exito`, #12924A, with `--exito-fondo` #BBF7D0): confirmation only — the invoice status stamp when the order is received, and the icon/border of an informational alert. The fill is deliberately **light and bright** (not the old muted `--verde-suave`) so a check reads as a check. Text on the fill stays `--tinta` (14.6:1); the icon on the fill is 3.3:1, which clears the 3:1 bar for graphics. Never a page ground, never a modal ground, never a price.

### Neutral
- **White** (`--blanco`, #FFFFFF): the tickets, the catalog search field, and **every surface that floats above the page** — the order side panel, the payment dialog and the alert dialog. A modal must not share the page's green or it disappears into the background.
- **Soft Green** (`--verde-suave`, #EAF6EF): the page ground (with grain), the order-pad and form-panel ground, active chip text on ink fills, and the light-on-ink button text. Inside a white modal it is the *content block* tint (order pad, form panel, amount box, payment methods, capture field).
- **High Green** (`--verde-alto`, #F5FBF7): form fields — subtle tints, never a floating surface. The home cover's long-copy color.
- **Low Green** (`--verde-bajo`, #D6ECDF): recessed surfaces — the map ground and its fallback, the notice box — and the secondary text on ink bands (step copy, footer legal, the header sub-line over video).
- **Stamp Ink** (`--tinta`, #1A1815): body text, solid borders, the "Agregar" button, selected chip/toggle fills — ink on light surfaces only; its warm cast reads brown on a full-bleed band, so those use `--negro`.
- **Pure Black** (`--negro`, #000000): the full-bleed dark bands — «Cómo funciona», the footer, the home cover ground and the film navbar once it scrolls — always with `--grano` over it.
- **Ink Media** (`--tinta-media`, #4A453D): intros, units, placeholders, sold-out text — the secondary voice.
- **Rule** (`--linea`, rgba(22,107,51,.22)): tag borders, dashed tear rules, list separators — now tinted green, never grey. **Fine Rule** (`--linea-suave`, rgba(22,107,51,.12)): row separators inside the order pad and the address list.
- **Alert** (`--alerta`, #C2321F) and **Alert Deep** (`--alerta-hondo`, #A82A19): semantics only — the AGOTADO stamp, invalid field borders and help text, the error banner, "Quedan N", and «Quitar». Never a brand color, never a price.
- **Error Tint** (#FBEEEB): invalid-field fill and error banner ground, always paired with an alert rule or border.

### Named Rules
**The Accent Reserve Rule.** Green is spent on exactly three things: a price, an action, and a confirmation. Nothing decorative, no body copy in green. Its scarcity is what makes a price legible from across the street — which is why **every price figure on the site is green**, from the catalog ticket to the cart row to the invoice line, while the sub-lines under them (the amount expression, the unit, the USD equivalent) stay `--tinta-media` and never compete. Red is stricter still: it appears only when something is wrong or gone.

**The Floating Surface Rule.** Anything that sits *above* the page — the side panel, the payment dialog, the alert dialog — is paper (`--blanco` + grain), never green. Green on green is invisible; a white sheet over a dimmed backdrop reads as raised. Green inside those sheets is reserved for content blocks (`--verde-suave`) so the block still reads as a block.

**The 60-30-10 Rule.** The split sampled from the logo: ~60% light ground (the `--verde-suave` page and the cream tickets on it), ~30% ink and glass (the `--tinta` bands, the navbar), ~10% accent — `--verde-accion`/`--verde` on prices, buttons, rules and focus. Elevation on light surfaces steps `--blanco` → `--verde-alto` → `--verde-bajo` instead of adding a new tint; if a surface starts taking the accent, the ratio is broken.

## Typography

**Display Font:** Anton (self-hosted `assets/fonts/anton-400-*.woff2`, single instance, `font-weight: 100 900`, `font-synthesis: none`)
**Body Font:** Atkinson Hyperlegible (self-hosted, 400 and 700)

**Character:** A condensed bold sign face arguing with a hyperlegible humanist sans. Anton is the shopkeeper calling out prices; Atkinson is the receipt you read at arm's length.

### Hierarchy

The ramp splits by **reading distance**, not by rank. Anton is the sign voice; Atkinson Hyperlegible is the label and reading voice.

- **Display — Anton** (800, `clamp(2.3rem, 5.4vw, 4.2rem)`, 1.04, `-0.03em`): the base `h1` role, `text-wrap: balance`. The home offer line overrides it to `clamp(2.6rem, 6vw, 5.2rem)` in white, `max-width: 15ch` (20ch ≤860px), with the 3px `--verde-luz` rule beneath. `/tienda` renders its `h1` `sr-only`, so on that route the sign voice starts at the `h2`.
- **Headline — Anton** (800, `clamp(1.9rem, 3.6vw, 2.9rem)`, 1.08, `-0.025em`): every section `h2`, including the order panel's heading.
- **Panel title — Anton** (800, `clamp(1.875rem, 3vw, 2.1rem)`, 1.05, `-0.02em`): the order panel's «Tu pedido» heading.
- **Price — Anton** (800, `clamp(2rem, 3.4vw, 2.7rem)`, 1, `-0.03em`, tabular numerals, `--verde`): the line total on the ticket.
- **Total — Anton** (800, `clamp(1.9rem, 3.4vw, 2.5rem)`, `-0.03em`, tabular, `--verde`): the cart total figure.
- **Title — Atkinson 700** (1.375rem, 1.15): step titles, order-pad heading, form heading — uppercase with `.04em` tracking on pad/form headings, untracked on steps.
- **Name — Atkinson 700** (1.3125rem, 1.2): the product name inside a ticket.
- **Label — Atkinson 700** (1.0625rem, `.14em`, uppercase, `--tinta-media`): the category printed inside the ticket — data on the object, not a heading eyebrow.
- **Callout — Atkinson 700** (1.25rem): the empty-cart line and the map-fallback place name.
- **Button-lg — Atkinson 700** (1.1875rem): the payment submit.
- **Lead — Atkinson 400** (`clamp(1.0625rem, 1.6vw, 1.3125rem)`): the section sub-line role.
- **Body — Atkinson 400** (1.125rem / 18px, 1.6): all running copy; 17px floor at ≤640px. Intros cap at `64ch`.
- **Body-strong — Atkinson 700** (1rem): buttons, nav links, filters, stock lines, list emphasis.
- **Meta — Atkinson 400** (0.9375rem): unit sub-lines, notices, the search counter, the loader microcopy, the stamp.
- **Micro — Atkinson 400** (0.875rem): the fulfillment toggle caption.
- **Caption — Atkinson 400** (0.8125rem): the address sub-line under the wordmark and the loader's door silkscreen.

### Named Rules
**The Sign-Voice Rule.** Anton appears on exactly five roles — `h1`, `h2`, the order panel title, product price, cart total — every one at 30px and above. Anything smaller is a label, and labels are Atkinson. Never set a 13–22px string in Anton: at that size it reads as miniature poster caps and is the weakest legibility point for an elderly reader.

**The Single-Cut Rule.** Anton ships one instance, so 700 and 800 are nominal — hierarchy inside the sign voice comes from size, tracking, and case, never from weight. Never request a bolder Anton; it will not render differently.

**The Two-Face Rule.** No third typeface, ever. If something must be read, it is Atkinson; if it must be shouted across the street, it is Anton at 30px or larger.

## Layout

A single centered column, `min(1180px, 100%)`, with a uniform `20px` page gutter and a vertical rhythm of `clamp(56px, 8vw, 96px)` per section (`48px` below 640px). The header is `76px` tall (`--barra`) — `76px + 3px` on `/tienda`, where the glass bar carries the `--rotulo-regla` rule, and exactly `76px` on `/`, whose cover pulls itself under the bar with `margin-top: -76px`. `scroll-padding-top` is `calc(var(--barra) + 16px)` so anchors never hide under it.

- **Price grid:** `repeat(auto-fill, minmax(min(268px, 100%), 1fr))`, `gap: 26px` (`24px` below 640px), `grid-auto-rows: 1fr` with `align-items: stretch` so every ticket measures the same — no staggered offset; the leftover row height is absorbed by the button's `margin-top: auto`. Single column below 640px.
- **Two-column bodies:** only «Dónde estamos» — `1fr / 1.15fr`, gap `44px`, collapsing to one column ≤900px. The order form no longer owns a column nor the panel: it lives inside the two-step payment dialog over a `rgba(26,24,21,.55)` backdrop, and the fixed side panel (`min(460px, 100%)`) carries only the pad and the total.
- **Steps:** three equal columns with no gap, under a `2px --verde-bajo` top rule, separated by `1px rgba(245,251,247,.3)` rules; collapses to stacked rows with horizontal rules ≤820px.
- **Header density:** nav links and the address sub-line drop ≤860px (on `/` the whole glass pill goes); the order button never leaves — it compacts (padding `0 14px`, `.9375rem`) at ≤860px and again at ≤460px. The logo shrinks to `34px` and the wordmark truncates ≤460px — except on the home film variant, where nothing competes for width and the wordmark runs long.
- **Floating trigger:** fixed `16px` from the bottom-right (`12px` ≤520px), where it collapses to icon + count; hidden entirely on `/`.
- **Breakpoints observed:** 900, 860, 820, 640, 520, 460, 420.

## Elevation & Depth

Depth is printed, not lit. There are no hard offset shadows anywhere: every drop shadow pairs an offset with a blur of 10px or more, and the only tight shadow in the system is the `inset` inside the punched hole, which sells the ticket's thickness. Most separation is done with material instead — the white/green surface steps, hairline rules, and the `--grano` noise texture on the body, the ink bands, the tickets, the side panel and the home cover.

### Shadow Vocabulary
- **Tag at rest** (`box-shadow: 0 3px 14px rgba(22,107,51,.10)`): every price ticket lift — tinted green because the ticket sits on the green page.
- **Tag hover** (`box-shadow: 0 10px 26px rgba(22,107,51,.16)`): paired with `translateY(-3px)` on hover only.
- **Pad** (`box-shadow: 0 3px 12px rgba(26,24,21,.13)`): order pad and form panel.
- **Panel** (`box-shadow: -14px 0 40px rgba(26,24,21,.3)`): the fixed order panel; its footer adds `0 -10px 24px rgba(26,24,21,.12)`.
- **Trigger** (`box-shadow: 0 10px 26px rgba(26,24,21,.34)`): the floating `Tu pedido` button.
- **Map** (`box-shadow: 0 4px 16px rgba(26,24,21,.16)`): the map frame.
- **Punched hole** (`box-shadow: inset 0 2px 4px rgba(22,107,51,.35)`): the 22px troquel, the only inset in the system.
- **Logo** (`filter: drop-shadow(0 1px 2px rgba(26,24,21,.25))`): the header mark — a drop-shadow on a transparent PNG, not a chip and not a ring.

### Named Rules
**The Soft-Shadow Rule.** A shadow without blur does not exist here. If the depth stops reading as paper on a counter, the offset or blur is wrong — not the color.

**The Grain Rule.** Any large flat surface (page, ink band, ticket, side panel, home cover) carries `--grano` before it carries another decoration.

## Shapes

Paper is sharp; controls are gently rounded; holes and seals are circles. Price tickets, the order pad, the form panel, the side panel and the map frame all sit at `0px` radius — they are cut paper. Buttons, inputs, and toggles take `4px`; filter chips, the count badge and both stamps take `3px`; the floating order trigger takes `6px`; the home's nav links take a `999px` pill. Recurring geometry: the `3px solid --verde-accion` band rules (under the navbar, above the footer), `2px dashed` tear rules (`--linea`) across the tickets and under the price rail, and full circles for the punched hole (22px) and step icons (52px). Focus is `3px solid --verde-accion` at `3px` offset with `2px` radius.

## Components

### Sign Band Header
One `76px` bar (`.rotulo`), sticky at `top: 0` with `z-index: 60`, in two variants:

- **`/tienda` — clear glass.** A `linear-gradient(rgba(255,255,255,.78) → .58)` wash over `backdrop-filter: blur(18px) saturate(1.6)` plus an inset white hairline and a long drop shadow, ink text, and a `3px solid --verde-accion` bottom rule (`--rotulo-regla`). Contents: the bare logo (44px PNG, no chip and no circular clip — the PNG brings its own transparent corners — with `drop-shadow(0 1px 2px rgba(26,24,21,.25))`), the Atkinson 700 uppercase wordmark (`1.15rem`, `.06em`) with the address as an `0.8125rem` `--tinta-media` sub-line, text nav links (Atkinson 700 `1rem`, `48px` min target, `rgba(26,24,21,.08)` hover), and the order button (`.pedido-btn`: `--verde-accion`, white, `4px` radius, `52px` min-height, `0 20px` padding, with a `26px`/`3px` white-on-green count badge that drops to 30% white when empty and pulses `scale(1.28)` on add).
- **`/` — film variant (`rotulo--film`).** Transparent, no rule, `--verde-suave` text, so the video runs edge to edge behind it. The section links sit in a centered dark-glass pill: `rgba(26,24,21,.45)` + `blur(10px)`, `1px solid rgba(156,232,174,.28)`, `999px` radius, links `--verde-suave` at `10px 16px` / `44px` with `rgba(156,232,174,.16)` hover. There is no order button here — the CTA lives in the cover's offer. Once the cover leaves the screen (`scrollY > 40` → `.rodando`) the bar gains `rgba(0,0,0,.86)` + `blur(12px)` and a `1px` `rgba(156,232,174,.28)` bottom border, so content cannot slide behind the logo.

≤860px: nav links and the address sub-line hide (on `/` the pill itself goes), and the wordmark stops truncating on the film variant; ≤460px the logo drops to `34px` and the wordmark to `.9375rem`.

### Container-Door Loader
A full-viewport entrance that exists only while `<html>` carries `.cargando`, set by an inline `<head>` script before first paint on `/tienda` (the only route that mounts it). Two steel doors (50vw each: `--tinta` ground, `--grano`, a 48px-period `repeating-linear-gradient` corrugation over a `#272119 → #15130F → #0C0B09` vertical gradient, `inset 0 0 90px rgba(0,0,0,.72)` shading, solid 44px/70px top and bottom rails, three hinges and two locking rods with handles per door) cover the page. The logo is **split by the center seam — a 176px circle-clipped half on each door, no chip and no ring — so it tears apart** as the doors swing open in 3D (`translateX(±4vw) rotateY(±95deg)`, `.7s cubic-bezier(.77,0,.175,1)` on a `1400px` perspective), with white light (`rgba(255,255,255,.75)` across `16vw`) leaking from the gap. The progress rule at the seam is `--verde-luz` — not `--verde-accion`, which gives 1.4:1 on the light track this bar runs over — tracking readiness: parsed DOM plus `document.fonts.ready`, a 600 ms floor and a 1100 ms hard cap, under microcopy in the meta role (`.prog-txt`: Atkinson 700 `.9375rem`, `.16em`, uppercase, `rgba(245,251,247,.55)`, with the percentage in `--verde-suave` tabular). It deliberately does **not** wait for `window.load`: on this page that event is dominated by the below-the-fold Google Maps iframe, and gating on it made the total duration swing between 3 s and 6 s.

Timing is now ≈2 s end to end: 600 ms minimum dwell → 320 ms finish ramp → 180 ms beat → 300 ms `f-destrabar` (handles rotate `-90deg`, staggered `.06/.14/.20s`) → 700 ms `f-abriendo` (doors swing, overlay background goes transparent) → removal. That is ≈2.1 s best case and ≈2.6 s when the hard cap has to force readiness — against the old `1200/2000/420/1200` ms sequence (≈3.3 s). The sign-board staggered entrance was retired with the board: nothing staggers in after the doors. The logo halves fade and scale in (`.95s`) and take a white sheen every 2.6s; door silkscreen sits at `rgba(245,251,247,.55)` on ink to clear AA. It freezes only what was not already frozen (the order panel is born `inert`) and returns the exact initial `inert` state; an 8s fail-safe in `<head>` opens the page if any script throws, and a `pageshow` from the back-forward cache removes it without replaying the sequence. It renders nothing without JavaScript, is removed outright under `prefers-reduced-motion`, and is hidden in print. Covered by 8 checks in `test/verificar.js` — six in section 0, plus the reduced-motion and the slow-font cases.

**Exception to the no-repeating-gradient rule:** the corrugation is the door's structure, not page decoration. It exists only inside this overlay and never on a content surface.

### Buttons
- **Primary** (`--verde-accion` on white, `4px`, `0 30px`, `56px` min-height, Atkinson 700 1.0625rem): the home CTA "Ir a la tienda", "Abrir en Google Maps", payment submit "Pagar pedido" (`64px`, 1.1875rem). Hover → `--verde` (`.18s ease`).
- **Outline** (transparent, `2px solid --tinta`, ink text, `4px`, `56px`): secondary actions ("Compartir dirección"), the Alert Dialog's «Cancelar», and the Order Pad's «Limpiar pedido» (`48px`). Hover → solid ink fill, `--verde-suave` text.
- **Danger** (`--alerta` fill, white text, `4px`, `56px`, hover `--alerta-hondo`): the confirm button of the Alert Dialog. The page's only solid red — red is otherwise text and border only (errors, «Quitar», the AGOTADO stamp).
- **Ink** (`--tinta` fill, `--verde-suave` text, `4px`, `52px`): the per-ticket "Agregar al pedido" / "Editar cantidad". Hover → `--verde-accion`, so sixteen green buttons in the grid do not blow the accent ratio. Disabled → `#5A615C` fill with `#F1F3F2` text and the label "Sin existencias" (same height and shape, no dashed border). The ticket adds once: with the product in the order the button becomes "Editar cantidad" and reopens the amount dialog with the current amount — confirming updates the line, never summed again.
- **Order trigger** (`.panel-gatillo`, fixed bottom-right): `--verde-accion` on white, `58px`, `6px` radius, `0 10px 26px rgba(26,24,21,.34)`; hover → `--verde` + `translateY(-2px)`, count badge as the header's. ≤520px it collapses to icon + count. Hidden entirely on `/`.

### Chips / Toggles
- **Category filters** (`3px`, `2px solid --tinta`, `48px`): transparent at rest, `rgba(26,24,21,.09)` hover, solid ink + `--verde-suave` text when `aria-pressed="true"`.
- **Amount modes** ("Por kilo" / "Por monto", `48px`, `2px` ink, `4px`): same inversion when pressed. They live in the amount dialog, not on the ticket.
- **Fulfillment toggle** (two `64px` cells, `4px`, `2px` ink border, icon over label over a `--tinta-media` caption): selected inverts to ink; the caption turns `--verde-bajo`. Stacks to one column ≤420px.

### Price Tag (signature)
Punched ticket: `--papel-ticket` (#F0E9C9) + grain on the green page, `1px solid --linea`, `0px` radius, `0 18px 18px` padding, `height: 100%` so the row stays even. Top-down: a 22px punched hole (`--verde-suave` fill — what shows through is the counter — with `inset 0 2px 4px rgba(22,107,51,.35)` and a `1px --linea` border, `12px auto 0`), a `2px dashed` tear rule bleeding to both edges (`12px -18px 14px`), the category label (Atkinson 700, 1rem, `.14em`), the product name (Atkinson 700, 1.25rem), and then the price in one of two states. **With no amount chosen the number is the unit price** — Anton 800 `--verde` tabular `clamp(2rem,3.4vw,2.7rem)` with the unit word ("por kilo", "por bolsa") in Atkinson 400 1rem `--tinta-media` beneath — because that is the figure a shopper compares across tickets, and a ticket must never print a quantity nobody picked. **With an amount** (in the order, or kept after «Quitar») an extra line appears above it with the unit price (Atkinson 700 1.125rem `--verde`), the hero becomes the line total and the sub-line carries the amount ("1.5 kg", "3 unidades", or "≈ 4.65 kg" when the mode is «Por monto», so the total is never printed twice). Then the stock line (icon + text: check "Disponible" in `--tinta-media`, alert "Quedan N" in `--alerta-hondo`) and the full-width Ink button. **The ticket carries no editor**: the mode and the amount live in the amount dialog (below) — that is what keeps a card readable at a glance, and what let the rhythm tighten to a ~300px ticket.

Sold-out tickets: the in-flow **AGOTADO stamp** — `--alerta` text and 3px border, `3px` radius, `4px 14px` padding, `8px auto` margins, Atkinson 700 1.125rem, rotated `-13deg` on a 72% white ground — sits where the stock line would be and **replaces it**: the stamp already reads AGOTADO, and repeating it in the stock line made the sold-out ticket ~90px taller than its neighbours, which `grid-auto-rows:1fr` then spread over every row. The ground drops to `#F1F3F2`, every text color steps down to `#5A615C`/`#616863`, the shadow disappears, and the button becomes `#5A615C`/`#F1F3F2` "Sin existencias" (and never opens the dialog). Nothing relies on opacity: the stamp has to escape the grey. Hover lifts `7px` with a `-.5deg` tilt and the softer, larger shadow; holding the press keeps lifting it to `14px`/`-.9deg` — both static under reduced motion, and a sold-out ticket never lifts. Tickets already in the order carry a permanent rotated **PEDIDO stamp** (same rubber-stamp language as AGOTADO — `--verde` text and 3px border on an 82% white ground, `-13deg`, absolute at the top right so the card keeps its height) — green because it is a confirmation, not an alert (6.6:1 on the white ticket), stamped in once (`.6s`, `cubic-bezier(.2,.9,.3,1)`, static under reduced motion). Removal only happens from the panel's «Quitar»; the amount it leaves behind stays on the ticket.

### Amount Dialog (`dialog.monto-modal`)
The ticket carries no editor: pressing «Agregar al pedido» opens a `min(430px, 100% - 32px)` **native `<dialog>`** — same recipe as the alert dialog, so the top layer supplies the backdrop, focus trap and Escape with no `z-index` stacking: `--blanco` + grain, `2px solid --tinta`, `6px` radius, `0 26px 70px rgba(26,24,21,.5)`, entering on the shared `modal-entra` motion (static under reduced motion), and `100% - 16px` wide below `480px` so it fits a phone with a `16px` margin. Header: the category as an Atkinson 700 `.9375rem` uppercase meta line, the product name in Atkinson 700 `1.375rem` — **not Anton**, the Panel title role only starts at 30px — the **unit price in Anton 800 `--verde` tabular `1.75rem`** with the unit word beside it in Atkinson 700 `1.0625rem` `--tinta-media` (the figure a shopper compares earns display size; it used to sit at body size and read as a footnote), and the outline `48px` ✕. Body: the amount control (`48px` «Por kilo»/«Por monto» cells for flexible goods, `−/+` steppers around the `--verde-suave` field with its ink unit chip, help line in `--tinta-media` that turns `--alerta-hondo` on error) over a **live total card** — `--verde-suave`, Anton 800 `--verde` tabular `2.5rem`, the largest number in the dialog — with the amount expression beneath, so the number being decided is always on screen. Focus lands on the amount field when the dialog opens and the browser returns it to the button on close. Footer: a Primary «Agregar al pedido» — «Actualizar cantidad» when the product is already in the order — disabled while `estadoMonto` fails (zero, or more than the stock holds), plus an underlined «Seguir mirando». Escape, the backdrop, ✕ and «Seguir mirando» all cancel **without touching the draft or the line**: the amount is written only on confirm, and a confirmed amount never sums a second row. Covered in `test/verificar.js` by the dialog's own checks (it opens centered with focus in the amount field, the control and its toggle live inside it, the total updates live, the stock gate disables confirm, cancel leaves both the cart and the ticket untouched, editing in place keeps six rows, and the phone fit) with `monto-desktop.png` and `monto-mobile.png` screenshots.

### Order Pad (`talonario`)
`--verde-suave` ground inside the **white** panel, `1px solid --linea`, pad shadow. Atkinson 700 uppercase heading (`1.375rem`, `.04em`) with a `2px` ink underline and the date as an Atkinson 400 `.9375rem` `--tinta-media` sub-line; rows separated by `1px --linea-suave`. A row is **read-only**: the product name (Atkinson 700 `1.0625rem`) with the amount · unit-price sub-line (Atkinson 400 `.9375rem` `--tinta-media`), the line total (Atkinson 700 `1.125rem` tabular, `--verde`), and a single control — an underlined `--alerta-hondo` «Quitar» (`48px` min-height, pushed right). There are no `−/+` steppers or quantity editors in the panel: the amount is set in the amount dialog opened from the product card, and two editors for the same number were what made the panel messy. **The panel carries no form** — it is only the pad, the total and the «Pagar pedido» button; the delivery data and the capture live in the payment dialog (see below). At the foot of the list, only while it is not empty, an Outline **«Limpiar pedido»** (`48px`, `2px` ink, pushed right) empties the whole order — products, delivery data and mode — behind the confirm alert. Empty state: a centered `--tinta-media` line under an Atkinson 700 `1.25rem` `--tinta` heading. Total box: Atkinson 700 uppercase label left, Anton 800 `--verde` tabular figure right.

### Alert Dialog (`dialog.aviso-modal`)
Every warning on the page — form validation, the WhatsApp launch failure, the post-send instruction and the «Limpiar pedido» confirmation — is **one centered dialog**, never a banner inside the panel. It is a native `<dialog>` opened with `showModal()`, so it lives in the top layer: it paints above the panel (`z-index` 90) and the payment dialog (110) without stacking layers by hand, and the browser supplies the backdrop (`rgba(26,24,21,.66)`), the focus trap, Escape and focus restoration. `min(420px, 100% - 32px)`, `--blanco` + grain — **paper, not green**, so it separates from the green page behind the backdrop — `2px solid --tinta`, `6px` radius, `0 26px 70px rgba(26,24,21,.5)`, entering on the shared `modal-entra` motion (static under reduced motion). Contents: the title in the **Panel title** role (Anton 800 `clamp(1.875rem,3vw,2.1rem)`); the message in a bordered tint box led by its icon — `#FBEEEB` on `2px --alerta` with `--alerta-hondo` bold text and `#i-alerta` for errors, `--exito-fondo` on `2px --exito` with `#i-check` in `--exito` for instructions and confirmations; and a footer of buttons that fill the row. A single alert gets one Primary «Entendido»; a confirmation gets an Outline «Cancelar» — focused first, the safe choice — beside a Danger button (`.btn-peligro`, `--alerta` fill on white text, the page's only solid red); and an alert that carries a link (the invoice just created) gets an Outline «Entendido» beside a Primary «Ver mi factura» that opens in a new tab. Clicking the backdrop dismisses. Escape closes one layer at a time: the alert first, then the payment dialog, then the panel. The amount dialog is a `<dialog>` too and closes natively; it can only be open while the panel is closed, so it never races this order. When the alert names a field (`#campoNombre`, `#campoDireccion`) closing it returns focus there; otherwise focus goes back to whatever opened it.

### Payment Dialog (`.pago-modal`) — three phases, a book spread
The panel footer's submit is «Pagar pedido» (Primary, `64px`): it validates only the cart (items present, amounts within stock) and opens a centered dialog (`min(960px, 100% - 32px)` — an **open book**, same `max-width` family as the invoice sheet — `--blanco` + grain — paper, same rule as the alert dialog — `2px solid --tinta`, `6px` radius, `z-index` above the panel — the panel goes `inert` while the dialog owns focus, with a Tab trap and layered Escape). One dialog holds **three phases that slide like a page turn — never a modal stacked on another**: `Paso 1 de 3 · Tus datos` / `Paso 2 de 3 · Forma de pago` / `Paso 3 de 3 · Revisa antes de enviar`, and focus moves to the title on every phase change. Each phase change re-keys `.pago-libro` so the incoming page runs `diapositiva-der` (forward) or `diapositiva-izq` (back) — `0.28s`, `36px` + fade, static under `prefers-reduced-motion`; the first open only runs `modal-entra`, since there is no direction yet.

**The spread.** From `761px` the body is two pages split by a **`2px --tinta` spine**: `minmax(0,1fr) minmax(0,1.15fr)`, `20px` page padding, no body padding so the spine reaches the dialog's edge, and `.pago-libro` grows to fill the scroll box (`flex:1`) so the rule always runs down to the footer. The footer is the same two columns: «Volver al pedido» / «Volver a mis datos» / «Volver al pago» sits in the left cell (whose `border-right` falls on the same coordinate as the spine) and the Primary action fills the right cell — back reads left, forward reads right, and DOM order matches visual order. Below `760px` the pages stack — the phase's left page first, its right page second, with a **`2px dashed --linea` tear rule** between them — the dialog goes `100% - 16px` wide with `14px` body padding, and the footer becomes a column with the link on top and the Primary at the bottom, in the thumb's reach. The phone layout is compressed so **phase 1 fits complete with zero inner scroll** (two-column mode toggle, tighter field rhythm) and phase 2 shows total, the three payment methods and the capture at once; the «Continuar» of phases 1–2 is a **`.btn-chico` 48px / `1rem`** while «Enviar pedido y captura» keeps the `64px` it earns as the committing action.

**Phase 1 — «Datos para la entrega»: left page the mode and the name; right page the address and the note.** Left page: the Delivery/Retiro toggle (two cells side by side at every width — on a phone the stacked version alone cost the phase its fit) over the required name, inside a `--verde-suave` content block. Right page: the required address — **manual only, the geolocation button is gone** — whose Maps chip appears only when the field holds a Maps link, the help line under it explaining the paste-a-link path, and the optional «Nota para el local». The footer's Primary «Continuar» is **always enabled here**: it validates the name (and the address, when delivery is selected) and only then slides to phase 2; validation failures surface in the alert dialog with focus returning to the offending field. Delivery data lives in the parent island, so closing the dialog without sending keeps what was typed — reopening restores it.

**Phase 2 — «Pagar pedido»: left page the money; right page the photo.** Left page top-down: the total in Anton 800 `--verde` with the USD equivalent beneath (`≈ US$ …`, Atkinson 700, also `--verde` — every price figure is green) and the rate as a meta line in `--tinta-media`; then the **`Medios de pago` list** — a numbered `<ol>`, one fact per line, each value read from `CONFIG` (`Cuenta 500000 · Banco Provincial`, `Cédula/RIF: V-19144828-2`, `Número de teléfono: 0412558995`), because a tight paragraph was unreadable on a phone. Right page: the **required capture field** — a dashed `2px` file input on `--verde-suave` (on a white modal `--verde-alto` would vanish) whose selector button is ink, and once a file is picked a thumbnail preview on `--verde-suave` with an underlined «Quitar foto». The footer's «Continuar» (`.btn-chico`, 48px) is **disabled until a file exists**, so the payment cannot be skipped; on click it slides to phase 3.

**Phase 3 — «Confirma tu pedido»: left page what you buy; right page your data, no photo.** Before anything is sent, the dialog confirms: the left page carries a `--verde-suave` summary block listing every product line with its `--verde` total and the Anton total beneath (`≈ US$ … · tasa …`); the right page carries a `--verde-suave` band with a `3px --verde` left rule holding the name, the delivery mode with address and the note, plus the instruction line reminding that the photo is attached **by hand in the chat** — the capture preview does **not** render here, the photo belongs to the payment view only. The footer's Primary is «Enviar pedido y captura» — still gated on the capture — with «Volver al pago» in the left cell sliding back to phase 2.

**Sending.** The WhatsApp window is opened **synchronously inside the click gesture** (`window.open('about:blank')` before any `await`) and only navigated once the server answers: browsers gate `window.open` on the user activation that expires after ~5 s, and the save (image re-encode plus upload) routinely takes longer, so opening the window after the wait got it killed by the popup blocker. The freshly opened window shows a «Preparando tu pedido…» placeholder while the server works, and once the message exists that placeholder is rewritten carrying an **«Abrir el chat de WhatsApp» link** — a click on a link is never blocked. The window then goes to its destination in a chain: **first `whatsapp://send?phone=…&text=…`** — the same scheme as WhatsApp's own «Open app» button, so on a phone (and on a desktop with the app installed) the app opens already on the chat — and **if the browser has no app that navigation goes nowhere and the window stays put**, so 1.4 s later it is navigated to **`https://web.whatsapp.com/send?phone=…&text=…`** (the chat directly, no `wa.me` interstitial) or to `wa.me` on a phone, where WhatsApp does not run in the browser. Three things hold that second hop back: the window losing focus (the app took over — an extra tab would be worse than the fallback), the window already being on a WhatsApp URL (the user clicked the placeholder link), and its location becoming unreadable. A tab **the user** opened themselves can never be focused or reused by a page — browsers only let a page control windows it opened — so the chat always lands in a new tab. If the window is blocked anyway or the user closes it during the wait, the alert dialog offers a **direct link to the chat**. Before navigation, the order is **registered in Supabase**: the capture goes to the `capturas-pago` bucket and the row to `transacciones`, both under insert-only RLS, keyed by a uuid that doubles as the idempotency token — a retry with the same cart and the same photo reuses it, so no second row and no second object. On success the link joins the message; on failure or a 15 s timeout the order still goes out by WhatsApp **without** a link, because WhatsApp is the channel and the invoice is an extra. Sending **never** uses the system share sheet. The link carries text only (`whatsapp://send?text=` accepts no attachments), so the capture is attached by hand in the chat: on success the dialog closes, the cart and the form are emptied, and the alert dialog reports it with that instruction plus a «Ver mi factura» button. The WhatsApp message carries the total, the USD equivalent and rate, the payment methods, the capture status and the invoice link.

### Factura (`/factura/`)
The WhatsApp message carries a link to `/factura/?i=<uuid v4>`: the customer's own invoice, **no PDF**. The route is static Astro with one Preact island that POSTs to `/api/factura`, the server-side door in front of the `factura` Edge Function — the **only** read path, because `anon` has no `SELECT` grant on `transacciones` and no `SELECT` policy on `storage.objects`. The function (service role, `verify_jwt: true`) validates the uuid, refuses with **404** when there is no row and **410** when the state is `entregado`/`rechazado` — the link closes on delivery — and otherwise returns the row plus a **10-minute signed URL** for the capture, so the bucket stays shut.

The sheet is a **book spread**: a `960px` card on the green page, `2px` ink border, split by a `2px` rule into two white pages holding the capture and the product lines; below `760px` it stacks with the capture first. Header: Anton «Tu factura», the date and time beneath it, and the status stamp at the right — «Recibido» (`pendiente`) on `--exito-fondo` with a `2px --exito` border, `#i-check` in `--exito` and `--tinta` text: **bright green with a check, because it is a confirmation**, not the old muted outline; «En preparación» (`en_proceso`) solid ink with `#i-reloj`, because it is not a yes yet; «Listo para entrega» (`listo`) solid `--verde` with `#i-check`, the closing state. Then the ruled lines — **every line total in `--verde`**, with the amount expression as a `--tinta-media` sub-line that never competes — the Anton total in `--verde` with `≈ US$ …` beneath it and **no rate**: the invoice is the customer's copy and the Bs./US$ tasa is internal, it stays in the payment dialog and the WhatsApp message. A faint-grey band (`rgba(26,24,21,.05)`, which used to be `--verde-suave` and disappeared into the page behind it) with Local + RIF, Cliente, Entrega and Nota, and a white footer with an Outline «Actualizar estado» and the store's WhatsApp link. The floating cart trigger is hidden on this route — nothing is ordered from an invoice.

States: loading; «Enlace incompleto» (no `i`, or an id that is not a uuid — never queried at all); «No encontramos esa factura» (404); «Esta factura ya no está disponible» (410); and a retryable network error. If the signed URL fails to load, the image falls back to the "ya no está disponible" copy instead of a broken-image icon. The uuid never appears in the page text.

### Address Field (manual or Google Maps)
### Address Field (manual only)
Under the address input (delivery only): **no geolocation button** — the «Usar mi ubicación» outline control was removed with all of its logic (permission prompts, `ubicando` state, failure alerts) because it failed in the field; the address is typed by hand. Whenever the field holds a Maps link (`google.com/maps`, `maps.app.goo.gl`, `goo.gl\/maps` — pasted by hand from the Maps share sheet) a solid `--verde` chip «Enlace de Google Maps» appears under the input. A meta line under it explains the manual path: open Maps, share, paste the link. The link travels in the WhatsApp message, where tapping it opens the pin. Typing a plain address never shows the chip, and the required-address validation is unchanged.

### Inputs / Fields
`--verde-alto` fill, `2px solid --tinta`, `4px`, `12px 14px`, `54px` min-height, Atkinson 1.0625rem, `--tinta-media` placeholders, `--verde-accion` caret. Labels are Atkinson 700 `1rem` with the `(obligatorio)` / `(opcional)` hint in Atkinson 400 `.9375rem` `--tinta-media`. Invalid → `--alerta` border on `#FBEEEB` plus the **Alert Dialog** naming the missing field (there is no inline banner anymore); typing in the field clears the mark immediately, and closing the dialog returns focus to it.

### Catalog Search
`.buscador` wraps a `type="search"` field (`.buscador-campo`: `--blanco`, `2px solid --tinta`, `4px`, `56px` min-height, `12px 108px 12px 48px` so it clears the 20px magnifier pinned at `left: 16px` and the clear button; the native WebKit cancel button is hidden) that filters the catalog live as you type — matching product name **or** category, combined with the active category chip — with no submit button. The result count sits underneath in `.resultado-n` (Atkinson 700 `.9375rem`, `--tinta-media`) inside an `aria-live="polite"` region: "N productos" / "1 producto", or «No encontramos nada con ese nombre.». While a query exists, a «Limpiar» button appears inside the field (absolute `right: 8px`, `40px` min-height, `3px` radius, `--verde-suave` on `1px --linea`, `--verde` text, `--verde-bajo` hover) and clears it.

### Steps & Footer Bands
Full-bleed **pure-black** (`--negro`) + grain sections: «Cómo funciona» sets its heading in `--verde-suave` and its intro and step copy in `--verde-bajo`, and divides three equal steps with `1px rgba(245,251,247,.3)` rules under a `2px --verde-bajo` top rule; each step opens with a 52px circle ringed in `2px --verde-accion` holding a stroke icon in the same green — `--verde` would give 2.69:1 against ink, and the circle and icon are graphics that need 3:1. The footer repeats the black band on **both** routes, with a `3px --verde-accion` top rule, a bare 46px logo beside its `--verde-suave` wordmark, `--verde-bajo` copy, and a `1px rgba(245,251,247,.22)` legal divider. `--tinta` stays for ink on light surfaces (text, borders, solid fills): on a full-bleed band its warm cast reads brown, so the dark bands are `--negro`.

### Icons
Authored `<symbol>` sprites only: `stroke-width: 1.75`, round caps and joins, `currentColor`, sized `1.25em` (26px in step circles, 38px in the map fallback). No icon library, no emoji, no glyph substitutes.

## Do's and Don'ts

### Do:
- **Do** keep green (`--verde-accion` / `--verde`) on prices and actions only — buttons, links, totals, rules, focus — and red (`--alerta` / `--alerta-hondo`) strictly on semantics: errors, low stock, «Quitar», the AGOTADO stamp.
- **Do** set body copy in Atkinson at ≥17px with ≥48px touch targets and a visible `3px` `--verde-accion` focus ring on every control.
- **Do** render prices and totals in Anton with `font-variant-numeric: tabular-nums`, and quantities in Atkinson 700 with the same tabular figures.
- **Do** give every large flat surface the `--grano` grain, and express elevation by stepping the white/green surface tones or by a blur-paired shadow.
- **Do** frame printed moments with ink rules (`2px` borders, `3px --verde-accion` bands) and use dashed `--linea` rules for tear/perforation lines.
- **Do** show stock as text plus icon (`Disponible` / `Quedan N` / `Agotado`) — never color alone.

### Don't:
- **Don't** add a kicker or eyebrow line above headings; a category label exists only inside the ticket as printed data, and the home offer's green rule carries no text — it is a rule, not a kicker.
- **Don't** use gradient text, multi-color headings, or a third typeface — no default AI serif-over-gradient pairing, no system display faces.
- **Don't** introduce a hard offset shadow (zero blur) anywhere; shadows always carry offset + blur.
- **Don't** add a zero-offset chromatic glow either — the loader's progress bar carries none; it reads purely as fill against its track.
- **Don't** use glyph/Unicode characters or emoji as icons; draw stroke SVG at 1.75 with round caps.
- **Don't** decorate with repeating-gradient stripes (the container-door loader's corrugation is the one scoped exception, documented under Components), drop `--verde-accion` onto a background wash, or set body copy in Anton.
- **Don't** invent hours, payment methods, testimonials, or a wider delivery area — the build prints what the store actually offers and leaves the rest empty.
