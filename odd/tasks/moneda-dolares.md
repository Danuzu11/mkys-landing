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

> **L9 (cambio):** "los accedos diretos actuales son una mierda mira como deberian ser [Image #1] y mira como estan puestos aqui [Image #2] horribles , acomodalos para que sepas de donde viene"

- Los chips van **DEBAJO del campo de cantidad** que llenan (`.monto-fila`),
  entre el campo y la ayuda — son el atajo del campo, no una fila suelta
  entre las pestañas y el campo. Sólo cuando hay pestañas (flexible).
- **Un solo renglón por chip y sólo la cantidad**: sin la segunda línea de
  precio; el precio vive en el TOTAL.
  - **Por peso**: `250 g`, `500 g`, `1 kg`, `2 kg` — fijan `valor` en kg
    (0.25 / 0.5 / 1 / 2).
  - **Por monto**: `US$ 1.00`, `US$ 2.00`, `US$ 5.00`, `US$ 10.00` — fijan
    `valor = n × CONFIG.tasaUsd` en Bs. Etiqueta con `enUsd`.
- Cuatro de **igual ancho** (`flex: 1 1 0`, sin `flex-wrap`) que reparten el
  ancho del cuerpo de la modal, en una sola fila.
- Chip activo resaltado cuando `valor` coincide (tolerancia 0,01 kg / 1 Bs),
  con el mismo lenguaje visual de las pestañas (`aria-pressed`).
- **NO** se añade la sección «¿Cómo lo quieres?» (Entera / Fileteada /
  Picada) ni «Nota para el carnicero».

### S14 · Número de contacto de WhatsApp
> "y pon el numero +584124058285 de contacto en whatsapp"

- `CONFIG.whatsapp` → `584124058285` y `CONFIG.whatsappVisible` →
  `+58 412 4058285`: sale en «Dónde estamos», en el pie y en todos los
  `wa.me` / `web.whatsapp.com` del checkout y de la factura.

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

### S7 · Precios realistas (Q&A: «Objetivos en $ con tasa 932»)
> "pon precios mas realistas pollo esta a 10, la carne hay varios tipos solomo y lomito a 15$ son tipos de productos no hace falta categoria extra solo ponlas como otro tipo de carne bisteck a 10$"
> "harinas arroces etc estan sobre el dolar , buscar precios de mercados gringos o de zuraki https://gruposuraki.com/SURAKIENLINEA/ClassDpto.php?dpto=1"

- `CONFIG.tasaUsd` **no cambia (932)**; `precio_bs = $ × 932`.
- Pollo → **US$ 10.00/kg** (Bs. 9.320). Solomo → **US$ 15.00** (Bs. 13.980). Lomito → **US$ 15.00** (Bs. 13.980). Bisteck → **US$ 10.00** (Bs. 9.320).
- Solomo, lomito y bisteck se **agregan como productos** dentro de CARNES (sin categoría nueva), ids nuevos sin tocar los existentes.
- Abarrotes (harina, arroz, etc.): precio objetivo en **$ de mercado gringo** (web search; si no hay red, línea base: arroz 1,60 · harina 1,20 · azúcar 1,40 · aceite 4,00 · fideos 1,80 · sal 1,00 US$/kg) → `Bs = $ × 932`. Suraki sólo como referencia de surtido.
- El resto de carnes existentes (molida, costilla, chuleta, jamón) también pasa a precios coherentes de mercado; **se lista cada precio al entregar para revisión**.

### S8 · Quitar «por kilo» de la tarjeta (Q&A: «Sólo de la tarjeta»)
> "quita esa joda de por kilo de aqui [Image #2]"

- La **tarjeta** no muestra «por kilo» en ningún sitio: sin el `small` del precio ni en la línea `.et-unitario` (con monto se ve sólo la cifra). Modal, talonario y factura **lo conservan**.
- El check S6 de la suite se sustituye por: la tarjeta no contiene «por kilo» y el precio se ve completo.

### S9 · Imágenes por link (Q&A: «Usa links de internet»)
> "no podemos ponerle imagenes ya nosotros no importa que sean links de internet"

- Campo `img` en el catálogo con URLs de fuentes libres y estables (Wikimedia Commons u otra); `.ph` renderiza `<img>` con `onerror` → vuelve el placeholder «Foto del producto».

### S10 · UI checkout paso 1
> "arreglemos esta UI esta feita [Image #1] nombre y direccion a la izquierda y deja nota a la derecha"

- Izquierda: Delivery/Retiro + «Tu nombre» + «Dirección» (con su ayuda de Google Maps). Derecha: «Nota para el local».

### S11 · UI checkout paso 2
> "total a pagar ponlo mas grande que ocupe todo el recuadro y los datos de pago los pasaremos a la derecha ponlos en negritas para que resalte mas"

- El monto de «TOTAL A PAGAR» más grande, **ocupando todo el recuadro**. «Medios de pago» a la derecha (junto al total), en **negrita**.

### S12 · Mensaje de WhatsApp
> "el mensaje que enviamos a whatsapp ordemoslo todo por categoria y alineado a la izquierda"
> "actualmente se ve como todo muy pegado y desordenado"

- Ítems **agrupados por categoría** del catálogo, secciones con línea en blanco entre ellas, etiquetas y cifras **alineadas a la izquierda** en columnas fijas. Sigue en Bs. (contrato transaccional).

### S13 · Link de factura que falló (+ 404/502)
> "OJO mira que la creacion del luink de factura fallo algo paso ahi" (Q4: «Sí, arréglalo»)

- Investigar por qué el mensaje enviado **no incluye el link de factura** (el cliente arma el mensaje sin link / el insert devolvió 502) y arreglarlo, junto con `catálogo no disponible, upstream: 404` y `502 POST /api/pedido`.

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

- T5 · S7–S9 · src+styles+tests: precios en $ (pollo/solomo/lomito/bisteck + abarrotes + resto), productos nuevos en CARNES, imágenes por link, «por kilo» fuera de la tarjeta — commit: pendiente
- T6 · S10–S11 · checkout: paso 1 (nombre+dirección izq., nota der.) y paso 2 (total grande, medios de pago a la derecha en negrita) + tests — commit: pendiente
- T7 · S12–S13 · mensaje de WhatsApp por categoría y alineado, link de factura, 404 upstream y 502 + tests — commit: pendiente
- T8 · Review nativa (hy4-flash en pausa) + re-assess del rango completo + push a main — bloqueada

## Log
- L1 · **Petición (verbatim):** "bien vamos mejorando pero hagamos algo, pongamos todo en dolares y solo vera el precio el bs en el talonario de la factura , osea vamos a invertir las cosas nuestra moneda principal sera el $ , osea aqui [Image #1] saldra el total en $ y el equivalente en BS como subtitulo debajo y aun falta porque recuerda que el tipo de carne puede ser molida , guisar , etc va por gramos pero falta el panel de acceso directo [Image #3] [Image #4] el 'como lo quieres' no lo pongas pero el acceso directo a los precios los precios si van directos / ojo seguimos con las pestañas de solo peso y monto , para cueantos no lo pongas , / y pon encima de esas pestañas 'Como quieres ordenar?' para que el cliente sepa / y porque aqui salen 2 precios? [Image #2] / [Image #5] aqui alinea el tamaño de esto por kilo debe tener el mismo tamaño del precio aqui" + 5 imágenes de referencia.
- L2 · **Q&A del usuario:** modo monto → "Todo en $, también el monto" (chips $1/$2/$5/$10); tamaño de «por kilo» → "Tarjeta, en la misma línea".
- L3 · **Decisión técnica:** tasa estática `CONFIG.tasaUsd` (932) en toda la UI; se retira el fetch en vivo de Pago para que UI, factura y WhatsApp digan lo mismo (la factura ya usa CONFIG en el servidor). `Linea.valor` en modo monto sigue en Bs: sin migración de carritos ni cambios en API.
- L4 · **Verificación visual del padre (T5):** el worker entregó 217/217, pero la captura a 1440px mostró «por kilo» envuelto a la 2ª línea — el check S6 pasaba en falso porque el `<small>` abarca ambas líneas y su `rect.top` sigue siendo el de la 1ª. Sonda con `document.fonts.ready`: línea = 88px = 2×44 con Barlow cargada; ancho útil 240px < 274px necesarios. **Fix:** `container-type: inline-size` en `.etiqueta` + `font-size: min(clamp(...), (100cqw − 36px)/6.6)` (6,6 = ancho medido por px de font-size con margen), y el check S6 ahora exige `precioAlto ≤ fontSize × 1,4` (detecta wrap de verdad). `coherencia-carrito.js` (fuera de `npm test`) — 2 aserciones pasadas a $ por el padre: 500 Bs → `US$ 0.54`, total → `US$ 2.36`; 8/8.
- L5 · **Revisión nativa (RDD):** commit `648bdc0` → ASSESS `reviewDue: high` (signal `dangerous_sink` en `test/verificar.js`: el patrón de fixtures/rutas de la suite) → consentimiento concedido por el usuario (bind `c1c72ced…`) → línea `review-254d5395d34ac0f5` (tier high, lentes risk/readability/reliability, corrección 200). Pronóstico relay: 3 corridas, transporte `pi_host_relay`. **Bloqueada en provider-unavailable:** `opencode-go/hy4-flash` devuelve 403 «Model access is disabled» (consola `opencode.ai/console/org_01M597DGMMA23007XNKBB77KB0/go`), sin reintento automático. Tres intentos: los dos primeros «Model access is disabled», el tercero (por «continua» del usuario) cambió a «**for hy4-flash in this workspace**» → acceso de ORG activo, falta el de WORKSPACE. **Push pendiente:** el guard RDD exige la revisión debida resuelta. Nota: los bindings de capture son byte-exactos y la transcripción manual falla; `gentle_review_run` (coordenador) los maneja internamente — usar sólo esa vía para reanudar.
- L6 · **Q&A del usuario (4 preguntas):** base de precios → "Objetivos en $ con tasa 932" (tasa intacta, `precio_bs = $ × 932`); «por kilo» → "Sólo de la tarjeta"; imágenes → "Usa links de internet"; error del terminal (404 upstream / 502 POST) → "Sí, arréglalo".
- L7 · **Petición (verbatim):** "y arreglemos esta UI esta feita [Image #1] nombre y direccion a la izquierda y deja nota a la derecha / [Image #2] total a pagar ponlo mas grande que ocupe todo el recuadro y los datos de pago los pasaremos a la derecha ponlos en negritas para que resalte mas / y el mensaje que enviamos a whatsapp ordemoslo todo por categoria y alineado a la izquierda / [Image #3] actualemtn se ve como todo muy pegado y desordenado y OJO mira que la creacion del luink de factura fallo algo paso ahi" + 3 imágenes (checkout paso 1, checkout paso 2, mensaje de WhatsApp).
- L9 · **Petición (verbatim):** "los accedos diretos actuales son una mierda mira como deberian ser [Image #1] y mira como estan puestos aqui [Image #2] horribles , acomodalos para que sepas de donde viene / y pon el numero +584124058285 de contacto en whatsapp / tambien hay un error con la factura no se crean no se si es por crearla de lcoalhost [Image #1]" + 2 imágenes (modal de referencia con los chips bajo el campo; aviso «Se abrió WhatsApp» con «Esta vez no pudimos crear tu factura en línea»). **S2 reescrito** (chips debajo del campo, un renglón, sólo la cantidad) + **S14** (WhatsApp `584124058285`). `npm test` 226/226, `test:api` 33/33, `test:coherencia` 8/8; `test:home` 48/51 — las 3 fallas son **previas** (reproducidas en worktree limpio de `7d433b9`: cargador del home, navbar de cristal y vídeo con movimiento reducido).
- L8 · **T5–T7 completados y commiteados (`7d433b9`, 13 archivos, +560/−175):** precios $ (pollo US$10 → Bs. 9.320; solomo/lomito US$15 → Bs. 13.980 nuevos c5/c6; bisteck US$10 → Bs. 9.320; abarrotes a precio de mercado gringo), 19 fotos (6 curadas + 3 links del usuario l1/v3/b1 verificados 200 y cargando), tarjeta sin «por kilo», checkout S10/S11, WhatsApp por categoría (S12) y diagnóstico S13: URL Supabase viva (401 PostgREST sin key) → **404 = tabla `productos` no expuesta**, 502 = mismo fallo antes del insert; el mensaje sin link venía del fallback por el 502 (el del servidor sí lo trae). Suites del padre: **224/224 + api 33/33 + coherencia 8/8**. **Pendiente del usuario:** (1) ejecutar `C:/Users/AMD/AppData/Local/Temp/seed-productos.sql` (19 filas, ON CONFLICT) en el SQL Editor de Supabase; (2) activar `hy4-flash` a nivel workspace en opencode.ai. Luego T8: re-assess + review + push de `648bdc0` y `7d433b9`.
- L10 · **Diagnóstico y fix de la factura (S13/L9):** el fallo NO era por localhost — sonda contra `localhost:4321`: `POST /api/factura` con uuid inválido → `400 motivo:id` (hay config: no es `sin-config`) y con uuid válido → `404 no_existe` (la Edge Function `factura` está desplegada y lee `transacciones`). Ya no aplica el paso pendiente de L8 (`seed-productos.sql`): el usuario quitó la tabla `productos` a propósito — «la validación del precio se hará contra el front … la factura agarra POR AHORA los productos del front como si fuera data quemada … no elimines lo otro». Causa raíz: `POST /api/pedido` devolvía `502 motivo:'catalogo'` al no poder leer la tabla → sin `link` → «Esta vez no pudimos crear tu factura en línea». **Fix:** el handler consulta el upstream PRIMERO (cuando vuelva la tabla manda la tabla) y, si no devuelve productos, valida contra el JSON embebido `src/data/catalogo.json` — el mismo que pinta el front, pero leído por el servidor, así que el cliente sigue sin poder falsear precios; el 502 queda sólo como caso defensivo. Test nuevo `5b` en `test/api-servidor.js` (mock con `estado.catalogoCaido`), que estaba en RED (`status=502 motivo=catalogo`) antes del fix. **Evidencia real:** pedido de prueba `5c7bd8e1-7b6f-42dc-aa02-a155853210f3` → `200 {ok:true}` con link, `/api/factura` → `200` con la fila, `/factura/?i=…` → 200 (queda en Supabase como prueba: «Prueba manual»). Nota de entorno: `node_modules` quedó incompleto (faltaban `.bin` y `@astrojs/compiler-binding`) y se reparó con `npm install` — `package-lock.json` sin cambios.
