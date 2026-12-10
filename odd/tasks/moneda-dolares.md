# Feature: Inversión de moneda a USD + acceso directo en la modal

Refactor de presentación: el $ pasa a ser la moneda principal de toda la UI de
compra; Bs. queda sólo como equivalente/transaccional. Además la modal gana el
panel de acceso directo (chips) y se corrigen cifra repetida y tamaños.

## Specs

### S1 · Moneda principal $
> "pongamos todo en dolares y solo vera el precio el bs en el talonario de la factura, osea vamos a invertir las cosas nuestra moneda principal sera el $, osea aqui [Image #1] saldra el total en $ y el equivalente en BS como subtitulo debajo"

- Toda superficie de compra muestra USD con `moneyUsd(n / CONFIG.tasaUsd)`
  (tasa **estática** de CONFIG, 932): tarjeta (precio principal, `chico`,
  `et-unitario`), cabecera y total de la modal, chips, renglones y total del
  talonario, y las tres fases del checkout (Pago).
- **Bs. permanece en**: (a) subtítulo bajo el total del talonario —
  `Bs. 12.720` debajo de `US$ 13.65`, como elemento **hermano** de
  `#totalPedido`, nunca dentro del span; (b) la factura, **sin cambios**
  (`money()` principal + `≈ moneyUsd`); (c) el mensaje de WhatsApp y la API
  (`armarMensaje`, `totalBs`, `expresion` de `itemsParaGuardar` — siguen con
  `money()`/`textoMonto()` en Bs); (d) el «≈ Bs. X» del checkout, porque el
  cliente necesita el monto a transferir.
- `money()` y `textoMonto()` **no cambian** (contrato transaccional). Se
  añaden helpers UI: `enUsd(bs)` = `moneyUsd(bs / CONFIG.tasaUsd)` y
  `textoMontoUI(p, l)` (sólo el modo monto cambia a `enUsd(l.valor)`; kg y
  unidades no llevan moneda).
- Se **elimina** el fetch en vivo de `open.er-api.com` en Pago: con la
  conversión extendida a toda la UI, la tasa debe ser la del negocio (CONFIG)
  para que UI, factura y WhatsApp digan lo mismo. La línea «Tasa: …» muestra
  CONFIG.
- Decisión del usuario (Q&A): el modo «Por monto» **también en $** — el input
  muestra $ (`valor / tasa`, 2 decimales, `inputMode="decimal"`), al escribir
  convierte `$ × tasa → valor Bs` (redondeo a entero), chips `US$ 1 / 2 / 5 /
  10` (= 932 / 1864 / 4660 / 9320 Bs). **`Linea.valor` sigue guardando Bs**
  (sin migración de carritos; API e `aModo` intactos). Estado interno en Bs,
  sólo se convierte en la capa de display (texto del input, `step` del input
  en $ = `pasoDe(Bs) / tasa`, stepper `+/−` en Bs como hoy).
- Etiqueta de unidad del input en monto: `US$` (antes `Bs.`).

### S2 · Panel de acceso directo (chips)
> "aun falta porque recuerda que el tipo de carne puede ser molida , guisar , etc va por gramos pero falta el panel de acceso directo [Image #3] [Image #4] el 'como lo quieres' no lo pongas pero el acceso directo a los precios los precios si van directos"

- Debajo de las pestañas, chips de acceso directo — sólo cuando hay
  pestañas (producto flexible):
  - **Por peso**: `250 g`, `500 g`, `1 kg`, `2 kg` — fijan `valor` en kg
    (0.25 / 0.5 / 1 / 2); cada chip muestra el peso y su precio en $
    (`enUsd(peso × p.precio)`), como la referencia.
  - **Por monto**: `US$ 1`, `US$ 2`, `US$ 5`, `US$ 10` — fijan
    `valor = n × CONFIG.tasaUsd` en Bs. Etiqueta con `moneyUsd`
    (2 decimales: `US$ 1.00` …).
- Chip activo resaltado cuando `valor` coincide (tolerancia 0,01 kg / 1 Bs),
  con el mismo lenguaje visual de las pestañas (`aria-pressed`).
- **NO** se añade la sección «¿Cómo lo quieres?» (Entera / Fileteada /
  Picada) ni «Nota para el carnicero».

### S3 · Pestañas
> "ojo seguimos con las pestañas de solo peso y monto , para cueantos no lo pongas"

- Exactamente dos pestañas: **«Por peso»** (renombre de «Por kilo») y
  **«Por monto»**. No existe «Para cuántos» y no se agrega. Los atributos
  `data-modo="peso" | "monto"` quedan intactos (los usan los tests).

### S4 · Rótulo sobre las pestañas
> "y pon encima de esas pestañas 'Como quieres ordenar?' para que el cliente sepa"

- Etiqueta visible **«¿Cómo quieres ordenar?»** encima de `.monto-modos`,
  sólo cuando hay pestañas. Se renderiza con ¿ y acento (ortografía del
  sitio); el usuario la escribió "Como quieres ordenar?".

### S5 · Total sin cifra repetida
> "y porque aqui salen 2 precios? [Image #2]"

- En modo «Por monto», `.monto-total` mostraba el monto dos veces (`strong`
  = total = monto y `small` = `textoMonto` = mismo monto). Corregido: en
  modo monto el `small` pasa a la equivalencia `≈ {fmtKg(kilosDe)} kg`.
  Peso y unidad no repeten (kg / unidades).

### S6 · Tarjeta: «por kilo» al mismo tamaño, misma línea
> "[Image #5] aqui alinea el tamaño de esto por kilo debe tener el mismo tamaño del precio aqui"
> Q&A del usuario: "Tarjeta, en la misma línea"

- `.et-precio`: el `small` (unidad, p. ej. «por kilo») fluye **en la misma
  línea** que la cifra y usa **el mismo `font-size` y familia (`--cond`)** que
  el precio; color `--tinta-media` para distinguirlo. Verificar en 1440px y
  390px que no desborde la tarjeta — `alto ≤ 500px` y `hueco ≤ 40px` siguen
  vigentes.

## Tasks
- T1 · S1 · src: helpers `enUsd`/`textoMontoUI` + conversión en Catalogo,
  ModalMonto, ControlMonto, Pedido (renglones/total + subtítulo Bs), Pago
  (totales/líneas, quitar fetch vivo, unidad `US$`, paso $) — commit: pendiente
- T2 · S2–S4 · src + styles: chips de acceso directo (peso/monto), rótulo
  «¿Cómo quieres ordenar?», rename pestaña «Por peso», sin «Para cuántos» ni
  «¿Cómo lo quieres?» — commit: pendiente
- T3 · S5–S6 · `small` del total en monto → `≈ kg`; `.et-precio` small inline
  al mismo tamaño — commit: pendiente
- T4 · tests + docs: actualizar aserciones de UI a $ (tasa 932; API /
  WhatsApp / factura siguen en Bs), tests nuevos (chips, rótulo, 2 pestañas,
  subtítulo Bs del talonario, sin cifra duplicada, tamaño de «por kilo»),
  DESIGN.md de las secciones afectadas, `npm run build` + `npm test` en
  verde — commit: pendiente

## Log
- L1 · **Petición (verbatim):** "bien vamos mejorando pero hagamos algo, pongamos todo en dolares y solo vera el precio el bs en el talonario de la factura , osea vamos a invertir las cosas nuestra moneda principal sera el $ , osea aqui [Image #1] saldra el total en $ y el equivalente en BS como subtitulo debajo y aun falta porque recuerda que el tipo de carne puede ser molida , guisar , etc va por gramos pero falta el panel de acceso directo [Image #3] [Image #4] el 'como lo quieres' no lo pongas pero el acceso directo a los precios los precios si van directos / ojo seguimos con las pestañas de solo peso y monto , para cueantos no lo pongas , / y pon encima de esas pestañas 'Como quieres ordenar?' para que el cliente sepa / y porque aqui salen 2 precios? [Image #2] / [Image #5] aqui alinea el tamaño de esto por kilo debe tener el mismo tamaño del precio aqui" + 5 imágenes de referencia.
- L2 · **Q&A del usuario:** modo monto → "Todo en $, también el monto" (chips $1/$2/$5/$10); tamaño de «por kilo» → "Tarjeta, en la misma línea".
- L3 · **Decisión técnica:** tasa estática `CONFIG.tasaUsd` (932) en toda la UI; se retira el fetch en vivo de Pago para que UI, factura y WhatsApp digan lo mismo (la factura ya usa CONFIG en el servidor). `Linea.valor` en modo monto sigue en Bs: sin migración de carritos ni cambios en API.
- L4 · **Verificación visual del padre (T5):** el worker entregó 217/217, pero la captura a 1440px mostró «por kilo» envuelto a la 2ª línea — el check S6 pasaba en falso porque el `<small>` abarca ambas líneas y su `rect.top` sigue siendo el de la 1ª. Sonda con `document.fonts.ready`: línea = 88px = 2×44 con Barlow cargada; ancho útil 240px < 274px necesarios. **Fix:** `container-type: inline-size` en `.etiqueta` + `font-size: min(clamp(...), (100cqw − 36px)/6.6)` (6,6 = ancho medido por px de font-size con margen), y el check S6 ahora exige `precioAlto ≤ fontSize × 1,4` (detecta wrap de verdad). `coherencia-carrito.js` (fuera de `npm test`) — 2 aserciones pasadas a $ por el padre: 500 Bs → `US$ 0.54`, total → `US$ 2.36`; 8/8.
