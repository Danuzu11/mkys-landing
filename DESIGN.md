---
name: Bodegón MYKS
description: Rótulo de almacén — kraft paper, stamp ink, and one oxide-red seal for a neighborhood store's WhatsApp ordering page.
colors:
  sello: "#C2321F"
  sello-hondo: "#A82A19"
  papel: "#E3D5B8"
  papel-alto: "#F2EAD6"
  papel-bajo: "#D2C09B"
  papel-luz: "#EDE5D6"
  tinta: "#1A1815"
  tinta-media: "#4A453D"
  linea: "rgba(26,24,21,.24)"
  linea-suave: "rgba(26,24,21,.13)"
  error-tint: "#FBEEEB"
  blanco: "#FFFFFF"
  print-ink: "#000000"
  print-rule: "#CCCCCC"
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
    backgroundColor: "{colors.sello}"
    textColor: "#ffffff"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.sello-hondo}"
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
    textColor: "{colors.papel}"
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
    textColor: "{colors.papel}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.sm}"
    padding: "0 20px"
    height: "48px"
  input-text:
    backgroundColor: "{colors.papel-alto}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
    height: "54px"
  card-tag:
    backgroundColor: "{colors.papel-alto}"
    textColor: "{colors.tinta}"
    rounded: "0px"
    padding: "0 22px 22px"
---

# Design System: Bodegón MYKS

## Overview

**Creative North Star: "The Painted Rótulo"**

The page is the storefront sign and its paper price tags, not a marketing site. Depth comes from material — kraft paper (`--papel`), a darker stamp-ink ground (`--tinta`), and a procedural `feTurbulence` grain laid over both — so surfaces read as painted board and printed tag rather than as cards on a canvas. The build refuses the category default outright: no serif display headline over a gradient, no row of equal cards, no raw hero photograph. What a neighbor sees is the sign band, one line of offer, the day's real prices, and one red action.

The site ships two routes. `/` is the home: a full-bleed hero over a muted video — `grayscale(.7) contrast(.95) brightness(.72)` on the video itself plus an ink veil that never drops below `rgba(26,24,21,.72)` where the text sits, so the worst case (a pure-white frame with the filter ignored) still clears 4.5:1 against `--papel` — and it closes on a kraft strip of the shop's categories that leads into `/tienda`, where the sign board, the day's prices and the container-door loader live unchanged. The video is decorative: it is `aria-hidden`, it never autoplays under `prefers-reduced-motion`, and the home carries no floating cart trigger because nothing can be added there.

The palette is deliberately starved. Three paper values carry every light surface, two ink values carry every dark one, and a single oxide red (`--sello`) is the only chroma on the page — reserved for prices and for the action that completes an order. Type is exactly two faces, split by **reading distance** rather than by rank: **Anton** is the sign voice — `h1`, `h2`, the product price and the cart total, every one of them at 30px and above, where a sign is read from across the street; **Atkinson Hyperlegible** is the label and reading voice — every display role below 24px (wordmark, category, product name, pad and form headings, step titles, total label, stamp) plus all body copy, at 17px minimum because the stated audience includes elderly shoppers.

Components are physical objects from the shop: a perforated price tag with a punched hole and a dashed tear rule, a double-ruled sign board, a ruled `talonario` order pad with a stamped total, an ink instruction band, and a rotated "Agregado" rubber stamp as the single authenticated moment of motion. Interactions are large (48–64px targets), high-contrast, and honest about stock in text plus icon, never color alone.

**Key Characteristics:**
- Kraft-paper ground with procedural grain; ink bands for header, steps, and footer.
- One oxide-red accent, used only for price and action.
- Two self-hosted faces: Anton for the four large sign roles, Atkinson Hyperlegible for every label, title and body role.
- Paper-object components: punched tags, ruled pads, double-ruled boards, dashed tear rules.
- Flat, printed depth: shadows always offset + blur; hierarchy carried by rules and tone.

## Colors

The palette reads as printed matter: warm unbleached paper, near-black stamp ink, and one oxidized red.

### Primary
- **Oxide Seal** (`--sello`, #C2321F): the action color. Primary buttons, the 3px rule under the sticky sign band and above the footer, the focus ring, text selection, the step-icon circle, the left rule of error/notice boxes, and the rotated stamp.
- **Oxide Seal Deep** (`--sello-hondo`, #A82A19): the readable red. Prices, cart total, in-text action links, low-stock warning, invalid field borders, hover state of every red button. The build uses the deeper red wherever red must carry text weight.

### Neutral
- **Kraft** (`--papel`, #E3D5B8): page ground, order-pad ground, punched-hole fill.
- **Kraft High** (`--papel-alto`, #F2EAD6): raised paper — sign board, price tags, form panel, logo chip ground.
- **Kraft Low** (`--papel-bajo`, #D2C09B): recessed paper — notice box ground, map ground; also the secondary text color on ink bands (addresses, step copy, footer).
- **Paper Light** (`--papel-luz`, #EDE5D6): never a fill. Only hairline rules on ink surfaces at 12–40% alpha (step dividers, footer legal rule, logo ring, nav hover).
- **Stamp Ink** (`--tinta`, #1A1815): body text, all ink bands, solid borders, the "Agregar" button, selected chip/toggle fills.
- **Ink Media** (`--tinta-media`, #4A453D): intros, units, placeholders, sold-out state — the secondary voice on paper.
- **Rule** (`--linea`, rgba(26,24,21,.24)): tag borders, dashed tear rules, list separators. **Fine Rule** (`--linea-suave`, rgba(26,24,21,.13)): row separators inside the order pad and address list.
- **Error Tint** (`--error-tint`, #FBEEEB): invalid-field fill and error banner ground, always paired with an oxide left rule or border.

### Named Rules
**The Seal Reserve Rule.** Red is spent on exactly two things: a price and an action. Nothing decorative, no background washes, no body copy in red. Its scarcity is what makes a price legible from across the street.

**The Two-Tone Paper Rule.** Every light surface is one of the three kraft values; elevation on paper is expressed by stepping papel → papel-alto → papel-bajo, not by adding a new tint.

## Typography

**Display Font:** Anton (self-hosted `assets/fonts/anton-400-*.woff2`, single instance, `font-weight: 100 900`, `font-synthesis: none`)
**Body Font:** Atkinson Hyperlegible (self-hosted, 400 and 700)

**Character:** A condensed bold sign face arguing with a hyperlegible humanist sans. Anton is the shopkeeper calling out prices; Atkinson is the receipt you read at arm's length.

### Hierarchy

The ramp splits by **reading distance**, not by rank. Anton is the sign voice; Atkinson Hyperlegible is the label and reading voice.

- **Display — Anton** (800, `clamp(2.3rem, 5.4vw, 4.2rem)`, 1.04, `-0.03em`): the single `h1` sign line, constrained by the board's own padding with `text-wrap: balance`.
- **Headline — Anton** (800, `clamp(1.9rem, 3.6vw, 2.9rem)`, 1.08, `-0.025em`): every section `h2`.
- **Price — Anton** (800, `clamp(2rem, 3.4vw, 2.7rem)`, 1, `-0.03em`, tabular numerals, `--sello-hondo`): the product price on the tag.
- **Total — Anton** (800, `clamp(1.9rem, 3.4vw, 2.5rem)`, `-0.03em`, tabular, `--sello-hondo`): the cart total figure.
- **Title — Atkinson 700** (1.375rem, 1.15): step titles, order-pad heading, form heading — uppercase with `.04em` tracking on pad/form headings, untracked on steps.
- **Name — Atkinson 700** (1.3125rem, 1.2): the product name inside a tag.
- **Label — Atkinson 700** (1.0625rem, `.14em`, uppercase, `--tinta-media`): the category printed inside the tag — data on the object, not a heading eyebrow.
- **Callout — Atkinson 700** (1.25rem): the empty-cart line and the map-fallback place name.
- **Button-lg — Atkinson 700** (1.1875rem): the WhatsApp submit.
- **Lead — Atkinson 400** (`clamp(1.0625rem, 1.6vw, 1.3125rem)`): the sign-board sub-line.
- **Body — Atkinson 400** (1.125rem / 18px, 1.6): all running copy; 17px floor at ≤640px. Intros cap at `64ch`, the sign-board sub at `56ch`.
- **Body-strong — Atkinson 700** (1rem): buttons, nav links, filters, stock lines, list emphasis.
- **Meta — Atkinson 400** (0.9375rem): unit sub-lines, notices, legal, the stamp.
- **Micro — Atkinson 400** (0.875rem): the fulfillment toggle caption.
- **Caption — Atkinson 400** (0.8125rem): the address sub-line under the wordmark.

### Named Rules
**The Sign-Voice Rule.** Anton appears on exactly four roles — `h1`, `h2`, product price, cart total — every one at 30px and above. Anything smaller is a label, and labels are Atkinson. Never set a 13–22px string in Anton: at that size it reads as miniature poster caps and is the weakest legibility point for an elderly reader.

**The Single-Cut Rule.** Anton ships one instance, so 700 and 800 are nominal — hierarchy inside the sign voice comes from size, tracking, and case, never from weight. Never request a bolder Anton; it will not render differently.

**The Two-Face Rule.** No third typeface, ever. If something must be read, it is Atkinson; if it must be shouted across the street, it is Anton at 30px or larger.

## Layout

A single centered column, `min(1180px, 100%)`, with a uniform `20px` page gutter and a vertical rhythm of `clamp(56px, 8vw, 96px)` per section (`48px` below 640px). The sticky ink sign band is `76px` tall (`--barra`), and `scroll-padding-top` is `barra + 16px` so anchors never hide under it.

- **Price grid:** `repeat(auto-fill, minmax(268px, 1fr))`, gaps `30px 26px`, with even items offset `margin-top: 30px` at ≥940px for a staggered hanging-tag rhythm; single column below 640px.
- **Two-column bodies:** order form `1.35fr / 1fr`, location `1fr / 1.15fr`, both gap `44px`, collapsing to one column ≤900px.
- **Steps:** three equal columns with no gap, separated by `1px` rules under a `2px` top rule; collapses to stacked rows with horizontal rules ≤820px.
- **Header density:** nav links and address drop ≤860px; logo shrinks and the wordmark truncates ≤460px. The order button never leaves.
- **Breakpoints observed:** 940px, 900px, 860px, 820px, 760px (board padding step), 640px (type + grid), 460px, 420px (fulfillment toggle stacks).

## Elevation & Depth

Depth is printed, not lit. There are no hard offset shadows anywhere: every drop shadow pairs an offset with a blur of 10px or more, and the only tight shadow in the system is the `inset` inside the punched hole, which sells the paper's thickness. Most separation is done with material instead — the three kraft tones, hairline rules, double rules, and the `--grano` noise texture on body, ink bands, tags, and board.

### Shadow Vocabulary
- **Tag at rest** (`box-shadow: 0 3px 10px rgba(26,24,21,.14)`): every price tag and order-pad-adjacent card lift.
- **Tag hover** (`box-shadow: 0 8px 20px rgba(26,24,21,.2)`): paired with `translateY(-3px)` on hover only.
- **Pad** (`box-shadow: 0 3px 12px rgba(26,24,21,.13)`): order pad and form panel.
- **Map** (`box-shadow: 0 4px 16px rgba(26,24,21,.16)`): the map frame.
- **Punched hole** (`box-shadow: inset 0 2px 4px rgba(26,24,21,.45)`): the 22px troquel, the only inset in the system.
- **Brand ring** (`box-shadow: 0 0 0 2px rgba(237,229,214,.4)`): flat 2px spread ring around the logo chip — a ring, not a shadow.

### Named Rules
**The Soft-Shadow Rule.** A shadow without blur does not exist here. If the depth stops reading as paper on a counter, the offset or blur is wrong — not the color.

**The Grain Rule.** Any large flat surface (page, ink band, tag, board) carries `--grano` before it carries another decoration.

## Shapes

Paper is sharp; controls are gently rounded; holes and seals are circles. Price tags, the sign board, the order pad, and the map frame all sit at `0px` radius — they are cut paper. Buttons, inputs, and toggles take `4px`; filter chips, the count badge, and the stamp take `3px`. Recurring geometry: the `2px` ink border plus a `1px` outline offset `5px` (the double-rule frame of the sign board), the `3px solid --sello` band rules, `2px dashed` tear rules (`--linea`) across tags and above the price rail, and full circles for the punched hole (22px), the logo chip (52px), and step icons (52px). Focus is `3px solid --sello` at `3px` offset with `2px` radius.

## Components

### Sign Band Header
Sticky, `--tinta` ground with grain, `--papel` text, `3px solid --sello` bottom rule, `76px` min-height. Logo chip (52px circle on `--papel-alto`), Atkinson 700 uppercase wordmark with the address as an Atkinson sub-line, text nav links (`700`, 48px min target, `rgba(237,229,214,.12)` hover), and the order button: `--sello`, white, `4px` radius, `52px` min-height, with a `--papel`-on-`--sello` count badge (`26px`, `3px` radius, Atkinson 700) that drops to 24% white when empty.

### Container-Door Loader
A full-viewport entrance that exists only while `<html>` carries `.cargando`, set by an inline `<head>` script before first paint. Two steel doors (50vw each: `--tinta` ground, `--grano`, a smooth 48px corrugation, solid top and bottom rails, three hinges and two locking rods per door) cover the page. The logo chip is **split by the center seam — half on each door — so it tears apart** as the doors swing open in 3D (`rotateY(±95deg)`, `1.15s cubic-bezier(.77,0,.175,1)`), with a warm `--papel-alto` light leaking from the gap. The only chroma is one oxide-red progress rule at the seam, tracking readiness — parsed DOM plus `document.fonts.ready`, a 1.2s floor and a 2s hard cap — under microcopy in the `Label` role. It deliberately does **not** wait for `window.load`: on this page that event is dominated by the below-the-fold Google Maps iframe, and gating on it made the total duration swing between 3.3s and 6s. Measured: **3.3s on a normal load, 4.1s worst case** when the cap has to force readiness. Sequence: readiness → handles rotate `-90deg` staggered → doors open → the sign board staggers in at 90ms intervals. It renders nothing without JavaScript, is removed outright under `prefers-reduced-motion`, and returns the exact initial `inert` state (the order panel keeps the `inert` it is authored with); an 8s fail-safe in `<head>` opens the page if any script throws. Covered by 7 checks in `test/verificar.js`.

**Exception to the no-repeating-gradient rule:** the corrugation is the door's structure, not page decoration. It exists only inside this overlay and never on a content surface.

### Buttons
- **Primary** (`--sello` on white, `4px`, `0 30px`, `56px` min-height, Atkinson 700 1.0625rem): hero CTA "Ver precios del día", WhatsApp submit (`64px`, 1.1875rem), Maps. Hover → `--sello-hondo` (`.18s ease`).
- **Outline** (transparent, `2px solid --tinta`, ink text, `4px`, `56px`): secondary actions. Hover → solid ink fill, paper text.
- **Ink** (`--tinta` fill, `--papel` text, `4px`, `52px`): the per-tag "Agregar al pedido". Hover → `--sello`. Disabled → transparent with `2px dashed --linea`, `--tinta-media` text, "Sin existencias".
- **Secondary** (transparent, `2px` ink border, full width, `56px`): copy/download row under the submit. Same hover inversion as Outline.

### Chips / Toggles
- **Category filters** (`3px`, `2px solid --tinta`, `48px`): transparent at rest, `rgba(26,24,21,.09)` hover, solid ink + paper text when `aria-pressed="true"`.
- **Fulfillment toggle** (two `64px` cells, `4px`, `2px` ink border, icon over label over a `--tinta-media` caption): selected inverts to ink; the caption turns `--papel-bajo`. Stacks to one column ≤420px.

### Price Tag (signature)
Punched paper tag: `--papel-alto` + grain, `1px solid --linea`, `0px` radius, `0 22px 22px` padding. Top-down: a 22px punched hole (`--papel` fill, inset shadow, centered), a `2px dashed` tear rule bleeding to both edges, the category label (Atkinson 700, 1.0625rem, `.14em`), the product name (Atkinson 700, 1.3125rem), the price (Anton 800, oxide deep, tabular) with its unit in Atkinson beneath, the stock line (icon + text: check "Disponible", alert "Quedan N" in `--sello-hondo`, alert "Agotado"), then the full-width Ink button. Sold-out tags drop to `opacity: .72` and their price goes `--tinta-media`. Hover lifts `3px` with the softer, larger shadow. Adding fires the rotated `--sello` "Agregado" stamp (`.75s`, `cubic-bezier(.2,.9,.3,1)`, in and out, static under reduced motion).

### Order Pad (`talonario`)
`--papel` ground on the `--papel-alto` section, `1px solid --linea`, pad shadow. Atkinson 700 uppercase heading with a `2px` ink underline; rows separated by `--linea-suave`, each row carrying an Atkinson 700 tabular quantity, an Atkinson name with unit/price sub-line, an Atkinson 700 tabular line total, and a control row: `48px` square `2px`-border `−/+` buttons (ink invert on hover, `+` disabled at stock) plus an underlined `--sello-hondo` "Quitar". Total box: Atkinson 700 uppercase label left, Anton 800 `--sello-hondo` tabular figure right.

### Inputs / Fields
`--papel-alto` fill, `2px solid --tinta`, `4px`, `12px 14px`, `54px` min-height, Atkinson 1.0625rem, `--tinta-media` placeholders, `--sello` caret. Invalid → `--sello` border on `#FBEEEB` plus a banner with `3px --sello` left rule, alert icon, and `--sello-hondo` bold text (`role="alert"`).

### Steps & Footer Bands
Full-bleed `--tinta` + grain sections with `--papel` headings and `--papel-bajo` copy; steps divided by `rgba(237,229,214,.3)` hairlines, each with a 52px circle ringed in `--sello` holding a stroke icon. Footer repeats the ink band with a `3px --sello` top rule and a `rgba(237,229,214,.22)` legal divider.

### Icons
Authored `<symbol>` sprites only: `stroke-width: 1.75`, round caps and joins, `currentColor`, sized `1.25em` (26px in step circles, 38px in the map fallback). No icon library, no emoji, no glyph substitutes.

### Loader — puertas de contenedor
A full-screen overlay that exists only while `<html>` carries `.cargando`, set by an inline script in the head before first paint; without JavaScript it never appears and the page stays usable. Two `--tinta` door halves carry `--grano` plus a `repeating-linear-gradient` corrugation — the container's chapa, the one repeating gradient the system allows and a deliberate texture rather than surface decoration — with hinges, locking bars and handles in `--papel-bajo` hardware tones, the logo split across the seam, and a progress bar in `--sello` on a `--papel`-tinted track. Phases run `f-destrabar` (handles rotate, seam lights) → `f-abriendo` (doors swing out on a 1400px perspective, overlay background goes transparent so the page shows through) → removal. An 8-second rescue timer in the head script always clears `.cargando` and every `inert`, so the page can never stay trapped behind the loader. Door silkscreen sits at `rgba(237,229,214,.55)` on ink to clear AA.

### Print Comprobante
A print-only receipt on white/black with Anton headings, tabular right-aligned figures, and an explicit "not a fiscal invoice" notice. It ignores the paper palette by design.

## Do's and Don'ts

### Do:
- **Do** keep red (`--sello` / `--sello-hondo`) on prices and actions only — buttons, links, totals, stock warnings, focus, error rules.
- **Do** set body copy in Atkinson at ≥17px with ≥48px touch targets and a visible `3px` oxide focus ring on every control.
- **Do** render prices and totals in Anton with `font-variant-numeric: tabular-nums`, and quantities in Atkinson 700 with the same tabular figures.
- **Do** give every large flat surface the `--grano` grain, and express elevation by stepping the three kraft tones or by a blur-paired shadow.
- **Do** frame hero and sign moments with the double rule (2px ink border + 1px outline offset 5px) and use dashed `--linea` rules for tear/perforation lines.
- **Do** show stock as text plus icon (`Disponible` / `Quedan N` / `Agotado`) — never color alone.

### Don't:
- **Don't** add a kicker or eyebrow line above headings; a category label exists only inside the tag as printed data.
- **Don't** use gradient text, multi-color headings, or a third typeface — no default AI serif-over-gradient pairing, no system display faces.
- **Don't** introduce a hard offset shadow (zero blur) anywhere; shadows always carry offset + blur.
- **Don't** add a zero-offset chromatic glow either — the progress bar's red halo was removed for exactly this reason.
- **Don't** use glyph/Unicode characters or emoji as icons; draw stroke SVG at 1.75 with round caps.
- **Don't** decorate with repeating-gradient stripes (the container-door loader's corrugation is the one scoped exception, documented under Components), drop `--sello` onto a background wash, or set body copy in Anton.
- **Don't** invent hours, payment methods, testimonials, or a wider delivery area — the build prints what the store actually offers and leaves the rest empty.
