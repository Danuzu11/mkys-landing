---
name: Bodegón MYKS
description: Rótulo de almacén — papel de ticket crema, verdes de la referencia, y un rojo de alerta reservado para semántica, en la página de pedidos por WhatsApp de una tienda de barrio.
colors:
  blanco: "#FFFFFF"
  papel-ticket: "#FFF8E6"
  verde-suave: "#F1F8F3"
  verde-alto: "#E8F3EA"
  verde-bajo: "#D3E6D8"
  tinta: "#24302A"
  tinta-media: "#526257"
  negro: "#134A28"
  verde: "#1F6B3A"
  verde-accion: "#1F6B3A"
  verde-hondo: "#134A28"
  verde-luz: "#E8F3EA"
  oro: "#E3B23C"
  alerta: "#A8382A"
  alerta-hondo: "#8A2C22"
  exito: "#1F6B3A"
  exito-fondo: "#E8F3EA"
  linea: "#D3E6D8"
  linea-suave: "rgba(31,107,58,.14)"
  error-tint: "#FBEEEB"
typography:
  display:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(42px, 8vw, 68px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.6vw, 2.9rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.01em"
  panel-title:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1
  modal-title:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 4vw, 1.875rem)"
    fontWeight: 600
    lineHeight: 1.1
  price:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 4vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0em"
  total:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1
  name:
    fontFamily: "Barlow Condensed, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.01em"
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    letterSpacing: "0.14em"
  meta:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  body-strong:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  lead:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  ticket: "6px"
  dialog: "10px"
  field: "12px"
  button: "10px"
  pill: "999px"
  stamp: "4px"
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
    backgroundColor: "{colors.verde}"
    textColor: "#ffffff"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    padding: "0 30px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.verde-hondo}"
    textColor: "#ffffff"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    padding: "0 30px"
    height: "46px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.verde}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    padding: "0 30px"
    height: "46px"
  button-disabled:
    backgroundColor: "#ECEEEC"
    textColor: "{colors.tinta-media}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    height: "46px"
  chip-filter:
    backgroundColor: "{colors.verde-alto}"
    textColor: "{colors.verde-hondo}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  chip-filter-active:
    backgroundColor: "{colors.verde}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  input-text:
    backgroundColor: "{colors.verde-alto}"
    textColor: "{colors.tinta}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
    height: "54px"
  card-tag:
    backgroundColor: "{colors.papel-ticket}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.ticket}"
    padding: "14px 18px 18px"
---

# Design System: Bodegón MYKS

## Overview

**Creative North Star: "Precios del día"** — el HTML autónomo de referencia (`Bodegón MYKS – Precios del día.html`, copia de trabajo en `temp/referencia-precios.html`) es la única fuente de estilo del sitio. Donde el código actual y la referencia difieren, gana la referencia.

Lo que el vecino ve: la cabecera blanca con el nombre en monoespaciada, una línea de oferta, los precios del día en Barlow Condensed verde colgados de un **riel de madera**, y una sola acción verde. La página es el mostrador del almacén: papel crema (`--papel-ticket` #FFF8E6) sobre fondo verde pálido (`--verde-suave` #F1F8F3), bandas oscuras en verde hondo (`--negro` #134A28), y el verde de acción (`--verde` #1F6B3A) gastado sólo en precios, acciones y confirmaciones. El grano procedural se retiró: la referencia es plana.

La paleta mapea los nombres del proyecto a los valores de la referencia: `--verde-suave`→`#F1F8F3` (ref `--bg`), `--verde-alto`→`#E8F3EA` (ref `--m`), `--verde-bajo`/`--linea`→`#D3E6D8` (ref `--pl`/`--ln`), `--papel-ticket`→`#FFF8E6` (ref `--pa`), `--tinta`→`#24302A` (ref `--ink`), `--tinta-media`→`#526257` (ref `--mu`), `--verde`/`--verde-accion`→`#1F6B3A` (ref `--g`), `--verde-hondo`/`--negro`→`#134A28` (ref `--gd`), `--alerta`→`#A8382A` (ref `--rd`), `--oro`→`#E3B23C` (ref `--au`).

Todo par clave verificado AA en el header de `tokens.css`: tinta/verde-suave 15.4 · tinta/papel 13.7 · tinta/blanco 14.6 · verde/blanco 5.4 · verde/papel 4.9 · verde-bajo sobre negro 7.5 · blanco sobre --verde 5.4 · oro sobre --verde-hondo 6.4 · alerta/blanco 5.6.

**La transición de apertura.** El cargador de puertas de contenedor se monta en **ambas rutas** (`Base.astro` lo renderiza cuando la prop `cargador` está puesta; `/` y `/tienda` la pasan): navegar hacia cualquiera de las dos reproduce la apertura, como si se abriera el local. El script de precarga vive en el `<head>` de `Base.astro` (antes del primer pintado, con temporizador de rescate de 8 s), de modo que no hay destello de página.

**La moneda de la pantalla.** El **$ es la moneda principal de toda la UI de compra** — tarjeta, cabecera y total de la modal, chips, renglones y total del talonario, y las tres fases del checkout — con la **tasa estática** `CONFIG.tasaUsd` (932). No hay fetch en vivo de `open.er-api.com`: la tasa tiene que ser la del negocio para que pantalla, factura y WhatsApp digan lo mismo. `Bs.` queda como equivalente/transaccional: el subtítulo bajo el total del talonario, el «≈ Bs. X» del checkout (el monto que se transfiere), la factura, el mensaje de WhatsApp y la API. En el código, `money()` y `textoMonto()` **no cambian** (contrato transaccional en Bs.) y se añaden los helpers de pantalla `enUsd(bs)` = `moneyUsd(bs / CONFIG.tasaUsd)` y `textoMontoUI(p, l)` (en modo monto la cantidad va en $; kg y unidades no llevan moneda). `Linea.valor` en modo monto sigue guardando **Bs.**: sólo se convierte en la capa de display (texto del input, `step` y etiqueta `US$`; el stepper ± sigue en Bs.).

**Los precios del catálogo.** El precio vive en `src/data/catalogo.json` en **Bs. = $ × 932** (tasa de CONFIG, sin cambios): cortes a precio de mercado — pollo y bisteck $10, solomo y lomito $15, molida $9, costilla $8, chuleta $7,50, jamón $10 por kilo — y abarrotes al precio de mercado gringo por su unidad de venta (arroz $2,43/kg, aceite $4,90 por botella de 1 L, espagueti $1,38 por paquete de 454 g, harina de maíz $1,20 por paquete de 1 kg). Cada cifra se lista en $ y en Bs. al entregar para su revisión. La UI muestra `moneyUsd(precio / tasa)`; `money()` y la factura siguen en Bs. (contrato transaccional).

**Key Characteristics:**
- Fondo verde pálido plano, tickets de papel crema colgados de un riel de madera con clip dorado y muescas laterales.
- Cuatro tipografías por rol de lectura: Anton (display), Barlow Condensed (dinero y títulos), IBM Plex Mono (etiquetas y datos), Inter (cuerpo).
- Controles píldora (`999px`), campos con radio `12px`, diálogos en papel con radio `10px`, tickets con radio `6px`.
- Sellos de goma (borde + outline, rotación -10°, `mix-blend-mode: multiply`), píldora dorada de stock bajo con pulso.
- Movimiento con curvas de la referencia: tickets `.4s cubic-bezier(.2,.8,.2,1)`, drawer `.45s`, diálogos `.35s cubic-bezier(.2,.9,.3,1.1)`.

## Colors

La referencia define la paleta; los nombres del proyecto son alias estables. El beige se retiró como superficie de página en su momento y el papel `#FFF8E6` vuelve como **papel de ticket**: tarjetas, modal, drawer y hoja de factura. El oro `#E3B23C` entra como badge del pedido y píldora de stock bajo.

### Primary
- **Action Green** (`--verde` / `--verde-accion`, #1F6B3A): precios, botones primarios, foco, selección, reglas y el sello PEDIDO. Mismo valor para ambos nombres, como en la referencia (`--g`).
- **Deep Green** (`--verde-hondo` / `--negro`, #134A28): hover de toda acción verde (ref `--gd`) y el suelo de las bandas oscuras a sangre («Cómo funciona», el pie, la portada).
- **Gold** (`--oro`, #E3B23C): badge del pedido (texto `#3D2E00`, ref `.bd`) y — en `#FBF2D8` con texto `#6B4E00` — la píldora de «Quedan N» con su pulso `pu` (2.4 s).
- **Success** (`--exito` #1F6B3A con `--exito-fondo` #E8F3EA): confirmación sólo — el sello de estado de la factura y el aviso informativo.

### Neutral
- **White** (`--blanco` #FFFFFF): cabecera, botón de cierre, campos de texto sobre papel.
- **Paper** (`--papel-ticket` #FFF8E6): tickets, panel lateral, diálogos y hoja de factura. Todo lo que flota es papel, nunca verde sobre verde.
- **Page** (`--verde-suave` #F1F8F3): fondo de página y — a través de las muescas — lo que se ve «detrás» del ticket.
- **Mint** (`--verde-alto` #E8F3EA): campos, chips inactivos, cajas de resultado y bloques de contenido (ref `--m`).
- **Pale** (`--verde-bajo` / `--linea`, #D3E6D8): bordes, reglas punteadas, textos secundarios sobre banda oscura (ref `--pl`/`--ln`).
- **Ink** (`--tinta` #24302A): texto y reglas sólidas de tinta (el lomo del libro de pago, la cabecera del recibo).
- **Ink Media** (`--tinta-media` #526257): la segunda voz — intros, unidades, meta (ref `--mu`).
- **Alert** (`--alerta` #A8382A) y **Alert Deep** (`--alerta-hondo` #A82C22): sólo semántica — sello AGOTADO, campos inválidos, «Quitar», errores.
- **Disabled** (#ECEEEC con `--tinta-media`): botones deshabilitados (ref `.bt:disabled`).

### Named Rules
**The Accent Reserve Rule.** Verde sólo en tres cosas: un precio, una acción, una confirmación. Todos los números de dinero del sitio son verdes (ticket, renglón, total, factura); las líneas debajo (expresión del monto, unidad, equivalente en Bs. del checkout) quedan en `--tinta-media`. El rojo es más estricto todavía: aparece sólo cuando algo está mal o ya no existe.

**The Floating Surface Rule.** Todo lo que flota sobre la página — panel, modal de pago, diálogo de aviso, modal de cantidad — es papel (`--papel-ticket`), nunca blanco ni verde. El scrim es `rgba(10,30,18,.5)` (ref `.sc`/`.ov`). Verde dentro de esas hojas sólo en bloques de contenido (`--verde-alto`).

**The 60-30-10 Rule.** ~60% de suelo claro (página + tickets), ~30% de bandas y cabecera, ~10% de acento verde en precios, botones, reglas y foco. La elevación en superficies claras sube `--blanco` → `--verde-alto` → `--verde-bajo` sin inventar tintes nuevos.

## Typography

**Display:** Anton (self-hosted, instancia única, `font-weight: 100 900`, `font-synthesis: none`)
**Titles & Money:** Barlow Condensed 600/700 (self-hosted)
**Labels & Data:** IBM Plex Mono 400/500/600 (self-hosted)
**Body:** Inter 400/500/600/700 (self-hosted)

**Character:** cuatro caras repartidas por **distancia de lectura y rol**, como la referencia: Anton grita el titular, Barlow Condensed lleva el dinero y los títulos de modal, IBM Plex Mono imprime etiquetas y datos como en un recibo, Inter es el cuerpo.

### Hierarchy
- **Display — Anton** (`400`, `clamp(42px,8vw,68px)`, 1, `.01em`, `--verde-hondo`): el `h1` de página (ref h1). En `/` la portada lo pisa en blanco sobre el vídeo.
- **Headline — Barlow Condensed 600** (`clamp(1.9rem,3.6vw,2.9rem)`, 1.1, `.01em`): los `h2` de sección («Precios del día», «Cómo funciona», «Dónde estamos»).
- **Panel title — Anton** (`400`, `2.25rem`, 1): el «Tu pedido» del drawer (ref inline `font:400 36px/1 Anton`).
- **Modal title — Barlow Condensed 600** (`clamp(1.5rem,4vw,1.875rem)`, 1.1): títulos de los tres diálogos (ref `.mh h2` 30px).
- **Price — Barlow Condensed 700** (`min(clamp(2.5rem,4vw,2.75rem), (100cqw − 36px)/6.6)`, 1, tabular, `--verde`): el número del ticket (ref `.pr` 44px). El tope por container query (`container-type: inline-size` en `.etiqueta`) garantiza que cifra + cantidad («1.5 kg») quepan **en una sola línea** a cualquier ancho de tarjeta (S6/S8: la tarjeta ya no imprime «por kilo»).
- **Total — Barlow Condensed 700** (`2.5rem`–`3rem`, tabular, `--verde`): total del pedido, total de la modal de cantidad (ref `.tot b`/`.rs b` 40–48px) y total de la factura. El total del checkout va aparte (S11): `min(clamp(4rem,9vw,6rem), 100cqw/4.4)` sobre `container-type: inline-size` en `.pago-monto`, para que el número llene su recuadro.
- **Name — Barlow Condensed 600** (`1.5rem`, 1.1, `.01em`): el nombre del producto en el ticket (ref `.t h3` 24px).
- **Label — IBM Plex Mono 500** (`.6875rem`, `.14em`, uppercase, `--tinta-media`): categoría del ticket, etiquetas de caja TOTAL, cabeceras de fase (ref `.sb`/`.rs small`).
- **Meta — IBM Plex Mono 400** (`.75rem`): sub-línea de renglón (cantidad · precio unitario en $), fecha del recibo y el equivalente en Bs. del checkout.
- **Body — Inter 400** (`15px`/1.5): todo el cuerpo (ref body). Sin override en móvil: un solo tamaño.
- **Body-strong — Inter 600** (`.875rem`): botones, enlaces de nav, filtros.

### Named Rules
**The Distance Rule.** Anton sólo en el titular de página y en el título del drawer; todo lo demás que «grita» (precios, totales) es Barlow Condensed 700, que es como resuelve la referencia el dinero. Nada por debajo de 24px en Anton nunca.

**The Receipt Rule.** Todo dato que en la referencia va en monoespaciada — categoría, etiquetas, fechas, unidades, fases — va en IBM Plex Mono con su tracking `.12–.16em`. Si es un dato impreso, es mono.

**The Four-Face Rule.** Cuatro caras y ninguna más: Anton (display), Barlow Condensed (dinero/títulos), IBM Plex Mono (datos), Inter (cuerpo). Sin serif de sistema, sin quinta cara.

## Layout

Columna centrada `min(1180px, 100%)`, margen `20px`, ritmo de sección `clamp(56px,8vw,96px)` (`48px` ≤640px). Cabecera de `76px` (`--barra`) — que la referencia comparte literalmente — con regla inferior `1px --linea` (`--rotulo-regla`). `scroll-padding-top: calc(var(--barra) + 16px)`.

- **Precio grid:** `repeat(auto-fill, minmax(min(235px,100%), 1fr))`, `gap: 30px 26px` (ref `.gr`), `grid-auto-rows: 1fr` + `align-items: stretch` para que todo ticket mida lo mismo; el sobrante lo absorbe `margin-top: auto` del botón. El riel se dibuja por ticket (`::before`, `left/right: -13px`) y cierra exactamente el gap de 26px: la fila queda como un riel continuo.
- **Cuerpos a dos columnas:** sólo «Dónde estamos» (`1fr / 1.15fr`, gap `44px`, una columna ≤900px). El libro de pago vive en su diálogo.
- **Pasos:** tres columnas iguales sin gap bajo regla `2px --verde-bajo`; se apilan ≤820px con reglas `1px rgba(245,251,247,.3)`.
- **Densidad de cabecera:** nav y sub-línea caen ≤860px (en `/` la píldora entera); el botón de pedido nunca se va y se compacta ≤860px y ≤460px. El logo baja a `34px` ≤460px.
- **Trigger flotante:** fijo `16px` abajo-derecha (`12px` ≤520px), colapsa a icono + contador; oculto en `/` y en `/factura/`.
- **Breakpoints:** 900, 860, 820, 760/761, 640, 520, 480, 460, 420.

## Elevation & Depth

Profundidad de papel, no de luz. Ninguna sombra dura: todo par offset+blur, y la única sombra corta es el `inset` del clip. La referencia define dos familias — verde sobre la página, negra sobre los diálogos:

### Shadow Vocabulary
- **Ticket en reposo** (`0 2px 3px rgba(20,60,35,.14), 0 10px 16px rgba(20,60,35,.1)`): la sombra del ticket de la referencia (ref `.t`).
- **Ticket hover** (`0 4px 5px rgba(20,60,35,.16), 0 18px 24px rgba(20,60,35,.16)`): con `translateY(-4px) rotate(-.8deg)` en `.4s cubic-bezier(.2,.8,.2,1)`, origen `50% 0`.
- **Diálogo** (`0 30px 60px rgba(0,0,0,.35)`): los tres diálogos y la hoja de factura (ref `.md`).
- **Botón de pedido** (`0 8px 20px rgba(31,107,58,.28)`): el CTA píldora de la cabecera y del gatillo (ref `.cb`).
- **Riel** (`0 3px 4px rgba(60,35,15,.3)` + `inset 0 1px 0 rgba(255,255,255,.3)`): la pieza de madera de cada ticket (ref `.rl`).
- **Clip** (`0 1px 2px rgba(60,35,15,.35)`): el clip dorado del borde superior (ref `.cp`).

### Named Rules
**The Soft-Shadow Rule.** Sombra sin blur no existe. Si la profundidad deja de leerse como papel sobre mostrador, sobra offset o blur — no cambia el color.

**No Grain Rule.** La referencia es plana: `--grano` está en `none` y ninguna superficie lleva ruido. No se reintroduce textura sin que lo pida la referencia.

## Shapes

El papel es redondeado suave, los controles son píldora, los sellos son rectángulos girados. Tickets `6px`; diálogos, botones y hoja de factura `10px`; campos, toggles y cajas de resultado `12px`; chips, buscador, badge y toggle de modos `999px`; sellos `4px`; el clip del ticket `4px`. Reglas recurrentes: `2px dashed --linea` como línea de perforación (bajo la cabecera del ticket, entre cabecera y cuerpo de los diálogos, cabecera del recibo con `2px solid --tinta`), el lomo de `2px solid --tinta` del libro de pago, y el `outline: 1px` a `2px` de offset que duplica el borde de cada sello. Foco global: `3px solid --verde-accion` a `3px` de offset; los campos suman el anillo `0 0 0 4px rgba(31,107,58,.15)` de la referencia.

## Components

### Sign Band Header
Una barra de `76px` (`.rotulo`), sticky, en dos variantes:

- **`/tienda` — blanco sólido (ref `.hd`).** `background: var(--blanco)` con `border-bottom: 1px solid --linea` — sin cristal: la referencia define fondo `--hd` y regla de 1px. Contenido: el logo PNG (44px, sin chip ni recorte — el PNG trae sus esquinas), el nombre en **IBM Plex Mono 600 `.875rem` `.14em`** (ref `.br b`) con la dirección en Inter `.75rem` `--tinta-media` (ref `.br small`), enlaces de nav en Inter 600 `.9375rem` píldora con hover `--verde-alto`, y el botón de pedido (`.pedido-btn`: **píldora `999px`**, `--verde`, sombra `0 8px 20px rgba(31,107,58,.28)`, `46px`, `padding: 0 20px`, peso 600, con **badge dorado** `--oro`/`#3D2E00`, `22px` de alto, radio `999px` que pulsa `scale(1.55)` al agregar — ref `.bd` + `bp`).
- **`/` — variante film (`rotulo--film`).** Transparente, sin regla, texto `--verde-suave`, para que el vídeo corra borde a borde. Los enlaces van en una píldora de cristal oscuro centrada con bordes `rgba(211,230,216,.3)`. Al salir la portada (`.rodando`) gana `rgba(0,0,0,.86)` + `blur(12px)`. Sin botón de pedido — el CTA vive en la oferta. **Es la única excepción al blanco sólido: el vídeo lo exige.**

≤860px caen nav y sub-línea (en `/` la píldora entera); ≤460px el logo baja a `34px`.

### Container-Door Loader — ambas rutas
Full-viewport que sólo existe mientras `<html>` lleva `.cargando`, activado por el script inline del `<head>` de **`Base.astro` antes del primer pintado** — `index.astro` y `tienda.astro` pasan la prop `cargando`, así que **navegar a `/` y a `/tienda` reproduce la apertura**: es la transición entre rutas. Dos puertas de acero (50vw cada una: corrugación `repeating-linear-gradient` de 48px sobre `#272119 → #15130F → #0C0B09`, rieles de 44/70px, tres bisagras y dos trabas por puerta) cubren la página; el logo **se parte por la costura** (círculo de 176px por puerta) y las puertas abren en 3D (`translateX(±4vw) rotateY(±95deg)`, `.7s cubic-bezier(.77,0,.175,1)`, perspectiva `1400px`) con luz blanca saliendo de la grieta.

La barra de progreso es `--verde-luz` sobre pista clara (no `--verde`, que daría 1.4:1) y sigue la lectura: DOM parseado + `document.fonts.ready`, suelo de 600 ms y tope duro de 1100 ms, con microcopy en la voz meta (`.prog-txt`: mono 700 `.9375rem`, `.16em`, uppercase). No espera `window.load` (el iframe de Maps lo dominaba: 3–6 s de oscilación).

Timing ≈2 s: 600 ms de dwell → 320 ms de rampa → 180 ms de latido → 300 ms `f-destrabar` (manijas a `-90°`, stagger `.06/.14/.20s`) → 700 ms `f-abriendo` → retiro. Congela sólo lo que no estaba congelado (el panel nace `inert`) y devuelve el estado exacto; rescate de 8 s en `<head>`, `pageshow` desde caché sin repetir la secuencia, nada sin JavaScript, `display:none` bajo `prefers-reduced-motion` e impreso. Cubierto por 8 checks en `test/verificar.js` (sección 0, reduced-motion y fuentes lentas) más los dos checks de navegación de `test/t4-verificar.mjs` (home→tienda y tienda→home, ambos <4 s).

**Excepción a la regla de sin-gradientes:** la corrugación es la estructura de la puerta, no decoración de página; sólo vive en este overlay.

### Buttons
- **Primary** (`--verde` sobre blanco, `10px`, `0 30px`, `46px`, Inter 600 `.875rem`): CTA del home, «Pagar pedido» (`64px`), «Entendido». Hover → `--verde-hondo` (`.2s`).
- **Outline** (transparente, `1.5px solid --verde`, texto `--verde`, `10px`, `46px`): acciones secundarias. Hover → fondo `--verde-alto`.
- **Danger** (`--alerta`, blanco, `10px`): el botón rojo de confirmación del diálogo de aviso.
- **Ticket** (`1.5px solid --verde`, `10px`, `46px`, Inter 600 `.875rem`): «Agregar al pedido» viene **relleno verde** (ref `.bt.f`); con el producto en el pedido (detectado con `:has(.sello-pedido)`) pasa a **contorno** y dice «Editar cantidad»; deshabilitado → `#ECEEEC` con `--tinta-media` (ref `.bt:disabled`). La modal de cantidad es la única editora: el ticket no lleva controles.
- **Order trigger** (`.panel-gatillo`): píldora `999px` verde con sombra verde y badge dorado, `58px`; ≤520px colapsa a icono + contador. Oculto en `/` y `/factura/`.

### Chips / Toggles
- **Filtros de categoría** (ref `.chip`): píldora `999px`, `44px`, fondo `--verde-alto`, texto `--verde-hondo`, peso 500; hover `--verde-bajo`; `aria-pressed="true"` → fondo `--verde`, texto blanco (ref `.chip.on`).
- **Modos de monto** (ref `.tb`): contenedor píldora `--verde-alto` con `4px` de padding; botones `40px` transparentes en `--verde-hondo`, el activo en `--verde` blanco. Exactamente dos, **«Por peso»** y **«Por monto»** (`data-modo="peso"|"monto"`); no existe «Para cuántos». Encima, el rótulo **«¿Cómo quieres ordenar?»** (`.monto-orden`, Inter 600 `.8125rem`, sin `text-transform`), sólo cuando hay pestañas.
- **Acceso directo a los precios** (`.acceso`, S2/L9): píldora de **un sólo renglón**, debajo del **campo de cantidad** que llena (entre el campo y la ayuda), sólo con pestañas — en «Por peso» `250 g / 500 g / 1 kg / 2 kg`; en «Por monto» `US$ 1.00 / 2.00 / 5.00 / 10.00` (= 932 / 1864 / 4660 / 9320 Bs.). **Sólo la cantidad**, sin línea de precio (el precio vive en el TOTAL): son el atajo del campo, no una segunda tabla de precios. Cuatro de **igual ancho** (`flex: 1 1 0`, sin `flex-wrap`) que reparten el ancho del cuerpo de la modal. Mismo lenguaje que los filtros: fondo `--verde-alto`, hover `--verde-bajo`, `aria-pressed="true"` → `--verde` con texto blanco, con tolerancia de activación de 0,01 kg / 1 Bs. Fija `valor` directamente (kg en peso, Bs. en monto).
- **Toggle de entrega** (ref `.tg`): dos celdas de `64px`, `1.5px solid --linea`, radio `12px`, fondo blanco; la seleccionada se llena de `--verde` con la leyenda en `inherit` al 80%. Se apila ≤420px.

### Price Tag (signature — ref `.t` + `.rl` + `.cp` + `.sb` + `.ph` + `.bc`)
Ticket de papel `--papel-ticket`, **radio `6px` y sin borde** (lo define la sombra), `padding: 0` — cada bloque trae sus insets como en la referencia —, `height: 100%`, origen de transformación `50% 0`. Tres piezas físicas:
- **Riel** (`::before`): `top: -14px; left/right: -13px`, `11px` de alto, madera `repeating-linear-gradient` + `linear-gradient(#C69C6D,#9C6F43 50%,#7A5230)` con su sombra — une con el gap de 26px y la fila queda como riel continuo.
- **Clip** (`.troquel`, reutilizado): `32×16px`, `linear-gradient(#EAD9A6,#B39A55)`, montado en `top: -12px` centrado (ref `.cp`).
- **Muescas** (`::after`): dos semicírculos del color de la página con centro a `54px` del borde, a la altura de la línea punteada de la tira (ref `.t:before/:after` a `top:46px`).

Contenido de arriba abajo, cada bloque con su propio inset:
1. **Tira** (`.et-cat`, ref `.sb`): `height: 54px; padding: 8px 18px 0` con `border-bottom: 2px dashed --linea`, el número de serie **`N.º 003 ·`** (posición en el catálogo completo, no en la lista filtrada) + categoría, en **mono 500 `.6875rem` `.14em`**.
2. **Foto** (`.ph`, ref `.ph`): `height: 130px; margin: 12px 14px 0`, radio `4px`, fondo rayado `repeating-linear-gradient(135deg,#F3EACB 0 10px,#EEE3C2 10px 20px)`. Con el campo `img` del catálogo, la tarjeta renderiza `<img class="ph-img">` a **`object-fit: cover`** con las medidas exactas del hueco (S9: URLs directas de fuentes libres, preferentemente `upload.wikimedia.org`); si no hay `img` — o si la URL falla (`onerror`) — vuelve el placeholder **«Foto del producto»** en mono `.6875rem` centrado. La foto se desatura en agotados (mismo `grayscale` de siempre).
3. **Cuerpo** (`.tb2`, ref `.tb2`): `flex:1; padding: 14px 18px 0`. Nombre en **Barlow Condensed 600 `1.5rem`**, y el precio en uno de dos estados. **Sin monto elegido el número es el precio unitario** — Barlow Condensed 700 `min(clamp(2.5rem,4vw,2.75rem), (100cqw − 36px)/6.6)` verde tabular en $ (`enUsd`), **sin ninguna unidad al lado**: la tarjeta no imprime «por kilo» en ningún sitio (S8, Q&A «Sólo de la tarjeta») porque es la cifra que compara el cliente y el ticket nunca imprime una cantidad que nadie eligió. **Con monto** el héroe pasa a ser el total en $ con la cantidad como renglón chico («1.5 kg» / «≈ 0.56 kg», en la MISMA línea y al mismo `font-size` — S6), y la línea de precio unitario en mono `.75rem` va debajo, **sólo con la cifra** (ref `.un`, sin la unidad), nunca encima (nunca la misma cifra dos veces). Modal, talonario y factura sí conservan «por kilo». Después **la línea de stock, siempre presente**: icono + texto «Disponible» en `--verde`, la píldora dorada «Quedan N» con pulso `pu`, o — en agotados — el texto **«Sin existencias hoy»** en `--tinta-media` sin icono (ref `.st`); y el botón verde (contorno con `:has(.sello-pedido)`).
4. **Barcode** (`.bc`, ref `.bc`): `height: 20px; margin: 14px 18px 16px`, `opacity: .5`, `repeating-linear-gradient` de barras en `--tinta`.

**Sellos (ref `.stp`): ambos en la MISMA posición absoluta** `top: 150px; right: 10px`, montados sobre la foto — sólo cambia el color. Mono 600 `1rem` `.16em`, `2px` de borde + `1px` de outline a `2px`, radio `4px`, `rotate(-10deg)`, `mix-blend-mode: multiply` a `.92`: **AGOTADO** en `--alerta` (ref `.stp.ag`) y **PEDIDO** en `--verde`, estampado una vez (`sellar .6s cubic-bezier(.3,1.4,.5,1)`, `scale(2.4)→1`, estático con movimiento reducido).

**Agotado (ref `.out`):** el papel **se conserva**, el texto se apaga a `--tinta-media` y **la foto se desatura** (`grayscale(1)` a `.7`, ref `.out .ph`). La línea «Sin existencias hoy» sigue presente (el sello no la sustituye: sólo la palabra AGOTADO vive en el sello) y el botón queda `#ECEEEC` «Sin existencias». El hover sigue activo, como en la referencia. La baja se hace sólo desde «Quitar» del panel.

### Amount Dialog (`dialog.monto-modal`)
`<dialog>` nativo en el top layer, `min(430px, 100% - 32px)` (ref `.md`): **papel, radio `10px`, sin borde**, sombra `0 30px 60px rgba(0,0,0,.35)`, backdrop `rgba(10,30,18,.5)`, entrando con `modal-entra` (`.35s cubic-bezier(.2,.9,.3,1.1)`, desde `translateY(18px) scale(.97)`). Cabecera con borde `2px dashed --linea` (ref `.mh`): categoría en mono 500 `.6875rem` `.14em` (ref `.mh small`), nombre del producto en **Barlow Condensed 600 `1.5rem`** (ref `.mh h2`), el precio unitario **en $** (`enUsd`) en **Barlow Condensed 700 `1.75rem`** con «por kilo» en **mono `.75rem`** al lado (ref `.pr s` + `.pr em`), y el ✕ de `44px` con borde `1px --linea` y radio `10px` (ref `.x`). Cuerpo: rótulo **«¿Cómo quieres ordenar?»**, las dos pestañas en píldora `--verde-alto`, después el control de monto — campo en Barlow Condensed 600 `1.875rem` (ref `.in input`) — en «Por monto» el campo muestra **$** con 2 decimales (`inputMode="decimal"`, `step` = `pasoDe(Bs.) / tasa`, etiqueta `US$`) y al escribir convierte `$ × tasa → Bs.` (entero), mientras el stepper de `48px` (borde `1.5px --verde`, radio `12px`, ref `.sp button`) sigue moviendo los **Bs.**; en «Por peso» el campo sigue en kg con `step 0.1`; **debajo del campo** van los chips de acceso directo (ver *Acceso directo a los precios*) y, después, la ayuda en `.75rem` que se pone roja en error. **Total en vivo** en caja `--verde-alto` radio `12px` con etiqueta mono (ref `.rs`) y la cifra en Barlow Condensed 700 `3rem` **en $** — el número más grande del diálogo; en modo monto el `small` **no repite el monto**: pasa a la equivalencia `≈ {fmtKg(kilosDe)} kg` (S5). Pie: Primary «Agregar al pedido» (deshabilitado en `#ECEEEC` mientras `estadoMonto` falla) + «Seguir mirando» subrayado. Escape, backdrop, ✕ y «Seguir mirando» cancelan sin tocar el borrador; confirmar escribe la línea una sola vez.

### Order Pad (`talonario` — ref `.rcp`)
Recibo **en blanco** (`--blanco`, decisión del usuario: el fondo de la app es crema y así el recibo resalta) con `border: 1px dashed --linea`, radio `8px`, sin sombra. Al pie, el **mismo código de barras** que los tickets (`.bc`, `repeating-linear-gradient` en `--tinta` a `.5` de opacidad) para que el talonario se lea como un ticket. Cabecera en **mono 500 `1rem` `.12em`** con `border-bottom: 2px solid --tinta` y la fecha en mono `.75rem` (ref `.rh`). Renglones con `1px solid --linea`: nombre en Inter 700 con sub-línea en mono `.75rem` — cantidad (`textoMontoUI`) y precio unitario en $ — (ref `.ln small`), total de línea en **Barlow Condensed 700 `1.625rem`** verde **en $** (ref `.ln .pr.s`), y «Quitar» como link rojo subrayado de `44px` (ref `.lk.r`). **Sin steppers en el panel**: la cantidad se decide en la modal. Pie del panel con regla `2px dashed --linea` (ref `.df`): TOTAL en mono 500 `.75rem` `.14em` + cifra en **Barlow Condensed 700 `2.5rem` en $** (`enUsd`, ref `.tot`) con el **equivalente en Bs. como subtítulo HERMANO de `#totalPedido`** (`.total-bs`, mono `.8125rem` `--tinta-media`: `Bs. 12.720` debajo de `US$ 13.65` — nunca dentro del span: los tests leen `#totalPedido.innerText` y lo comparan con el total del checkout), y «Limpiar pedido» como **link subrayado** (ref `.lk`), no como botón con borde.

### Alert Dialog (`dialog.aviso-modal`)
Una sola modal centrada para todo aviso (validación, WhatsApp, envío, «Limpiar»), `<dialog>` nativo con backdrop `rgba(10,30,18,.5)`, papel radio `10px` sin borde, sombra `0 30px 60px rgba(0,0,0,.35)`. Título en **Barlow Condensed 600** (ref `.mh h2`); mensaje en caja con radio `8px` — `#FBEEEB` + borde `--alerta` para errores, `--exito-fondo` + borde `--exito` para confirmaciones —; pie de botones. Escape cierra una capa a la vez; al nombrar un campo, cerrar devuelve el foco ahí.

### Payment Dialog (`.pago-modal`) — tres fases, un libro abierto
Abierto desde «Pagar pedido» (`64px`): `min(960px, 100% - 32px)`, **papel radio `10px` sin borde**, sombra de diálogo, scrim `rgba(10,30,18,.5)`. Tres fases en una sola modal que **deslizan como página** (`diapositiva-der/izq`, `.28s`, `36px` + fade, estático con movimiento reducido): `Paso 1 de 3 · Tus datos` / `Paso 2 de 3 · Forma de pago` / `Paso 3 de 3 · Revisa antes de enviar` — la línea de fase en **mono 500 `.6875rem` `.14em`** (ref `.mh small`), sin `text-transform` (el texto ya llega en su caso y los tests lo leen literal).

**El pliego.** Desde `761px` el cuerpo son dos páginas partidas por el **lomo de `2px solid --tinta`** (medido por los tests: `borderRightWidth === '2px'` en la hoja izquierda y en la primera celda del pie) — `minmax(0,1fr) minmax(0,1.15fr)`, `20px` de padding por página y sin padding en el cuerpo para que el lomo llegue al borde. El pie repite las dos columnas: «Volver…» a la izquierda (con el mismo `border-right` que el lomo) y la acción a la derecha, con `20px` de margen (`width:auto` + `margin:0 20px`) para que **no se pegue al borde de la modal**. Debajo de `760px` las páginas se apilan con **`2px dashed --linea`** entre ellas, la modal mide `100% - 16px` y el pie se vuelve columna. En teléfono la fase 1 entra completa sin scroll interno y la fase 2 muestra total, medios y foto a la vista; «Continuar» de las fases 1–2 es `.btn-chico` **`48px`** (fijado por test) mientras el envío conserva sus `64px`.

**Fase 1 (S10 → S1 de `checkout-datos-telefono`):** dos columnas — a la izquierda el toggle Delivery/Retiro (dos celdas, `64px`, radio `12px`) y, debajo, la **nota para el local**; a la derecha, el titular **«Escribe tus datos»** (`.talon-tit`) con el nombre obligatorio, la dirección **sólo manual** con su ayuda de Google Maps debajo (chip de Maps cuando el campo contiene un enlace) y el **teléfono obligatorio** (`campoTelefono`, `type="tel"`, `autocomplete="tel"`, mínimo 7 dígitos). Los campos son `--verde-alto` con borde `1px --linea` y radio `12px` (ref `.f1`), con el anillo `0 0 0 4px rgba(31,107,58,.15)` al foco. «Continuar» valida nombre, dirección (si hay delivery) y teléfono — el servidor también lo exige (`400 motivo:'telefono'`) y lo guarda en la fila — y sólo entonces pasa a la fase 2; los fallos salen en el diálogo de aviso con el foco volviendo al campo. Los datos viven en la isla padre: cerrar sin enviar los conserva.

**Fase 2 (S11):** izquierda el recuadro del total, centrado en su hoja — el **número manda sobre la caja**: Barlow Condensed 700 **en $** (`enUsd`) con `font-size:min(clamp(4rem,9vw,6rem), 100cqw/4.4)` sobre `container-type: inline-size` en `.pago-monto` (medido: «US$ 36.09» = 3,78 × font-size → 86% del recuadro a 1440px, sin desbordes a ningún ancho); debajo, el equivalente **en Bs.** (`≈ Bs. …`: es el monto que el cliente transfiere) y la tasa de `CONFIG` como meta (`Tasa: 932 Bs./US$` — **sin fetch en vivo**). Derecha, **a la altura del total**, la lista `Medios de pago` **en negrita** (un dato por línea, valores de `CONFIG`) en caja `--verde-alto` con regla izquierda `4px --verde` y radio `8px` (ref `.pm`), su `<ol>` en mono `.8125rem`; debajo, la **foto obligatoria** — input `2px dashed --verde` sobre `--verde-alto` con radio `12px` (ref `.up`) y su botón-selector verde sólido — con previsualización y «Quitar foto». En teléfono las dos hojas se apilan y total, medios y foto siguen a la vista sin scrollear. «Continuar» deshabilitado hasta que exista el archivo.

**Fase 3:** resumen de productos en **$** (caja `--verde-alto` radio `12px`, cabecera mono 600 `.875rem` `.12em`, líneas con cantidad `textoMontoUI`, precio unitario en $ y total en Barlow; el total del resumen en $ con `≈ Bs. … · tasa 932 Bs./US$` debajo) y tus datos, **sin foto**. Primary «Enviar pedido y captura» con «Volver al pago» a la izquierda.

**Envío.** `window.open('about:blank')` síncrono dentro del gesto (el popup blocker mata el `window.open` posterior al `await`), placeholder «Preparando tu pedido…» con enlace de respaldo, salto a `whatsapp://send?…` y, si no hay app, 1.4 s después a `web.whatsapp.com`/`wa.me` — con tres cortapisas (foco perdido, ya estar en WhatsApp, URL ilegible). El pedido se registra en Supabase (`capturas-pago` + `transacciones`, RLS insert-only, uuid como token de idempotencia); si falla, el mensaje sale igual **sin link**, porque WhatsApp es el canal. Nunca se usa la share sheet del sistema.

**Mensaje de WhatsApp (S12).** El texto lo arma **el servidor** (`armarMensaje` con los precios de `productos`) y el navegador lo manda **verbatim** — sólo si la API falla se arma el mensaje local, que sale sin link (S13). Estructura, de arriba abajo: cabecera `*Bodegón MYKS — Pedido*`, **una sección por categoría del catálogo** (`*CARNES*`, `*VÍVERES*`, `*BEBIDAS*`… en mayúsculas, en el orden en que entra la primera compra de cada una y sin repetir la categoría), **línea en blanco entre secciones**, y después `*Total: Bs. …*`, la equivalencia con la tasa, medios de pago, entrega/cliente/teléfono/nota, el link de la factura y el cierre. Cada renglón es `• <etiqueta><relleno><cifra>` con la cifra en la **columna fija 34** (2 de «• » + 32 de etiqueta = `ANCHO_ETIQUETA`); el relleno es **espacio duro `U+00A0`**, porque WhatsApp colapsa los espacios seguidos y la columna se caería. La etiqueta tiene tres formas — `X × producto` (unidades), `X kg de producto` (peso) y, **en modo monto, el equivalente en kg con el monto como cifra**: el dinero se escribe una sola vez (antes salía «Bs. 500 en X (0.05 kg) — Bs. 500», cifra repetida y fuera de columna). Una etiqueta más larga que la columna empuja la cifra con un solo espacio (nunca la pega); la más larga del catálogo mide 27, así que hoy todo cabe. Todo sigue en **Bs.** — `money()` y `textoMonto()` no cambian (contrato transaccional) — y la categoría sale de `p.cat`, que ya viaja en el producto (JSON en el navegador, tabla `productos` en el servidor), así que `itemsParaGuardar` no gana campos. Pin: `test/api-servidor.js` (secciones, columna y link) y `test/verificar.js` (agrupación, líneas en blanco, columna 34 y mensaje verbatim del servidor).

### Factura (`/factura/`)
Hoja de **papel `--papel-ticket` radio `10px`** con la sombra de diálogo, partida por `2px solid --tinta` en escritorio y apilada ≤760px. Cabecera con borde `2px dashed --linea`, título en Anton 400, nombre del local en **mono 600 `.875rem` `.14em`** (ref `.br b`), y el sello de estado en mono 600 `.8125rem` `.1em` (ref `.stp`). Reglas internas en tinta: los títulos de bloque en **mono 600 `1rem` `.12em`** (ref `.rh b`), cada total de línea en **Barlow Condensed 700** verde, el total en **Barlow Condensed 700 `2.5rem`** con la etiqueta en mono `.75rem` `.14em` (ref `.tot`). La banda de datos se queda **gris tenue** (`rgba(26,24,21,.05)`) y la captura sobre **blanco puro** — decisiones explícitas del usuario que la referencia no contradice. Estados: carga, 404, 410 (entregado), error de red; el uuid nunca aparece en pantalla. El gatillo del carrito está oculto en esta ruta.

API: `POST /api/factura` → Edge Function (service role, `verify_jwt`) que valida el uuid, 404 sin fila, 410 entregada/rechazada, y devuelve la fila con URL firmada de 10 minutos.

### Address Field (manual only)
Sin botón de geolocalización. Cuando el campo contiene un enlace de Maps pegado a mano aparece el chip sólido verde «Enlace de Google Maps»; una línea meta explica el camino. El enlace viaja en el mensaje de WhatsApp. Escribir una dirección simple no muestra el chip.

### Inputs / Fields
Fondo `--verde-alto`, borde `1px --linea`, radio `12px`, `12px 14px`, `54px` mínimos, Inter `1rem`, placeholder `--tinta-media`, caret `--verde-accion`. Labels en Inter 600 `.8125rem` con el hint en Inter 400 `.8125rem` `--tinta-media`. Inválido → borde `--alerta` sobre `#FBEEEB` **y** el diálogo de aviso nombrando el campo; escribir limpia la marca y cerrar devuelve el foco.

### Catalog Search
`.buscador-campo` **píldora** (`999px`): fondo `--verde-alto`, borde transparente `1px`, `16px 108px 16px 50px` de padding, `56px` mínimos; al enfocar borde `--verde` + anillo `0 0 0 4px rgba(31,107,58,.15)` (ref `.sr input:focus`), con el foco global de `3px` encima. Filtra en vivo por nombre **o** categoría combinado con el chip activo; el contador va en **mono 500 `.75rem`** (ref `#cnt`) dentro de un `aria-live="polite"`. «Limpiar» dentro del campo, píldora blanca con borde `--linea`.

### Steps & Footer Bands
Bandas a sangre en **verde hondo** (`--negro` #134A28): «Cómo funciona» con título en `--verde-suave`, intro y copia en `--verde-bajo` (7.5:1), tres pasos separados por `1px rgba(245,251,247,.3)` bajo regla `2px --verde-bajo`, cada uno con su círculo de `52px` **anillo e icono en `--verde-bajo`** (el verde de acción daría 1.6:1 sobre la banda; el pálido da 7.5:1 y los gráficos exigen 3:1). El pie repite la banda en ambas rutas con regla superior `3px --verde-accion`, logo de `46px`, copia en `--verde-bajo` y divisor `1px rgba(245,251,247,.22)`.

### Icons
Sprites `<symbol>` únicos: `stroke-width: 1.75`, puntas y uniones redondas, `currentColor`, `1.25em` (26px en círculos de paso, 38px en el fallback del mapa). Sin librerías, sin emoji.

## Do's and Don'ts

### Do:
- **Do** mantener el verde (`--verde`) en precios y acciones — botones, enlaces, totales, reglas, foco — y el rojo (`--alerta`) sólo en semántica: errores, stock bajo, «Quitar», el sello AGOTADO.
- **Do** setear el cuerpo en Inter a `15px/1.5` con objetivos de toque ≥44px y el anillo de foco visible en todo control.
- **Do** renderizar precios y totales en Barlow Condensed 700 con `font-variant-numeric: tabular-nums`, y las etiquetas impresas en IBM Plex Mono con su tracking.
- **Do** colgar cada ticket de su pieza de riel (`::before` a `-13px`) y cerrar el clip dorado sobre el borde superior: el riel es la metáfora, no un adorno.
- **Do** montar el cargador de puertas en **ambas rutas** y con su script de precarga en el `<head>`, para que navegar sea «como si se abriera».
- **Do** enmarcar los momentos impresos con reglas punteadas `--linea` y reservar `2px solid --tinta` para cabeceras de recibo y el lomo del libro.
- **Do** mostrar el stock como texto más icono o píldora — nunca color solo.

### Don't:
- **Don't** reintroducir grano ni textura: la referencia es plana (`--grano: none`).
- **Don't** volver al cristal en la cabecera ni poner la navbar en verde: en `/tienda` es blanco sólido con regla de 1px; sólo la variante film sobre el vídeo es transparente.
- **Don't** usar una quinta tipografía ni una serif de sistema — cuatro caras y ninguna más.
- **Don't** poner Anton por debajo de 24px ni en el dinero: el dinero es Barlow Condensed.
- **Don't** añadir un kicker ni una línea de ojo sobre los títulos; la categoría existe sólo dentro del ticket como dato impreso.
- **Don't** inventar sombras duras (sin blur) ni glows cromáticos sin offset.
- **Don't** usar glifos Unicode ni emoji como iconos: SVG de trazo a 1.75 con puntas redondas.
- **Don't** decorar con rayas de repeating-gradient fuera de la puerta del cargador (su corrugación es la única excepción documentada).
- **Don't** imprimir una cantidad que nadie eligió en el ticket, ni duplicar la misma cifra dos veces.
- **Don't** inventar horarios, medios de pago ni testimonios: el build imprime lo que la tienda ofrece de verdad.
