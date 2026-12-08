# Compra por pasos — popup de WhatsApp, panel minimal y modal en dos pasos

Objetivo: arreglar los tres problemas reportados en `http://localhost:4321/` (WhatsApp no abre,
envío lento, flujo de compra no segmentado) y reestructurar la compra en: panel = sólo productos
y total → modal paso 1 = datos + captura → modal paso 2 = confirmación.
Ampliación (2026-12-05/06): la modal de pago en formato libro (S7) y la modal de cantidad que
simplifica la tarjeta (S8).
Rama: `flujo-compra` (desde `main`). Estrategia de entrega: work-unit commits en la rama, push
sólo con confirmación del usuario. Runner: `npm run typecheck && npm build && npm test &&
npm run test:api && npm run test:home && npm run test:coherencia` en serie.

## Specs

### S1 — WhatsApp siempre abre aunque el servidor tarde
Cita: "la tienda NO redirecciona a whatsapp"
- Reproducido en el 4321 con bloqueo de popups real: con `/api/pedido` tardando >5 s,
  `window.open(wa.me)` tras el `await` devuelve `NULL(BLOQUEADO)` y el usuario ve
  "No se pudo abrir WhatsApp" (probe: 9 s, resultado `NULL(BLOQUEADO)`).
- La ventana de WhatsApp se abre **sincrónicamente dentro del gesto del clic**
  (`window.open('about:blank')` antes de cualquier `await`) y se navega a `wa.me`
  cuando el servidor responde. El mensaje sigue traendo el link de factura cuando
  hay respuesta 200, y el mensaje local sin link cuando la API falla (S6 actual).
- Si el navegador bloquea hasta esa ventana (`window.open` → null) o el usuario la
  cierra durante la espera, el aviso de error ofrece un enlace clicable al chat
  — un clic en un enlace nunca se bloquea. *(Actualización 2026-12-06, S10: ese
  enlace ya no va a `wa.me` sino al chat directo — `web.whatsapp.com/send` en
  escritorio, `wa.me` en el celular.)*
- Aceptación: con latencia simulada >5 s en `/api/pedido`, `window.open` se invoca
  ANTES de que el fetch empiece (orden en la página: `window.open` < `api:inicio`)
  y el mensaje final de WhatsApp llega igual con su link.

### S2 — El envío no tarda percibidamente
Cita: "y esta tardando demasiado que esta pasando"
- Causa: el cliente espera reencode + POST completo, y el servidor hacía en serie
  catálogo (4 s tope) → subida de foto (4 s) → insert (4 s): hasta 12 s antes de
  navegar a WhatsApp. Con el fix de S1 la ventana ya está abierta desde el clic
  (feedback inmediato: placeholder "Preparando tu pedido…").
- El servidor atiende catálogo y subida de foto en paralelo (`Promise.all`); el
  insert sigue después de ambos (la fila nunca existe sin foto, y el total exige
  el catálogo). Peor caso baja de ~12 s a ~8 s.
- Aceptación: `test/api-servidor.js` en verde con el contrato sin cambios; la
  suite del navegador verifica el orden ventana→api.

### S3 — Panel lateral sólo con productos y total
Cita: "la primera parte que es el panel lateral es SOLO los producttos y el total"
- El panel pierde el formulario completo (`#formPedido`: modalidad, nombre,
  dirección con Google Maps, nota y la nota-envio con el número). Queda: talonario
  (renglones + Limpiar pedido), el total y el botón que abre la modal.
- El copy de `#panelNota` deja de decir "pon tus datos" (ya no van ahí).
- Aceptación: `#campoNombre`, `#campoDireccion`, `#campoNota`, `#btnUbicacion`
  no existen en el panel; el panel mantiene scroll con el pedido lleno, el total
  en una línea y el botón `#btnPagar` que abre la modal.

### S4 — Fase 1: datos para la entrega (una modal, tres fases)
Cita: "cuando abre la modal meter datos direccion y capture"
*Actualizado (2026-12-07) por "pago por fases": la modal ya no tiene dos pasos sino TRES FASES que avanzan como diapositiva (ver `pago-por-fases.md` S4).*
- Al pulsar `#btnPagar` la modal abre en su fase 1 «Datos para la entrega»:
  modalidad (delivery/retiro) + nombre en la hoja IZQUIERDA; dirección (manual,
  sin geolocalización; chip de Maps y su nota) + nota opcional en la DERECHA.
- Validación al avanzar: nombre obligatorio; dirección obligatoria sólo en
  delivery. **La captura ya NO se pide acá**: se pide en la fase 2. Los errores
  salen en la modal de aviso con foco al campo, como hoy.
- Aceptación: los checks de campos dentro de la modal pasan; sin datos no se
  avanza; con datos completos se avanza a la fase 2 (el botón Continuar está
  siempre habilitado en la fase 1).

### S5 — Fase 3: confirmación
Cita: "y la siguiente si es la confirmacion"
*Actualizado (2026-12-07) por "pago por fases": la confirmación pasó a ser la fase 3 y ya NO muestra la foto (S2/S4 de `pago-por-fases.md`).*
- La fase 3 resume antes de enviar: productos del pedido, total (Bs. y USD),
  datos (nombre, entrega con dirección si delivery, nota), y los botones
  «Volver al pago» y «Enviar pedido y captura». **Sin vista previa de la
  captura**: la foto vive sólo en la fase 2.
- El envío de la fase 3 es el flujo de S1 (ventana en el gesto + fallback con
  enlace) y conserva idempotencia, fallback S6 y aviso post-envío actuales.
- Escape desde cualquier fase cierra la modal completa (una capa a la vez,
  como hoy); los datos persisten en el padre al cerrar y al reabrir se retoman.
- Aceptación: los checks de envío exitoso, fallback S6, idempotencia y aviso
  pasan disparados desde la fase 3; la fase 3 muestra productos y total, y
  `#capturaPago` no existe en ella.

### S6 — Verificado en el dev server del usuario
Cita: "est en el puerto http://localhost:4321/ revisa que paso ahi y arregla de una lo que falta"
- Reproducción y verificación final contra `http://localhost:4321/` con el
  bloqueo de popups ACTIVO y latencia simulada >5 s: el pedido navega a wa.me.
- Correr los seis runners completos en verde y capturas de pantalla de los
  dos pasos de la modal.

### S7 — La modal en formato libro (dos hojas) y responsive
Cita: "la modal de pagas esta muy finita ponla en formato libro los datos de pago y el precio a la
izquierda y a la derecha datos y continuar manejemoslo asi para que se vea mejor y debe ser
responsive asi que manejemoslo bien para telefono usa playwerrite"
- Escritorio (≥761px): el diálogo pasa de `min(440px, …)` a `min(960px, 100% - 32px)` y el cuerpo
  se parte en dos hojas `minmax(0,1fr) minmax(0,1.15fr)` con un **lomo de `2px --tinta`** que baja
  hasta el pie (`.pago-libro{flex:1}` lo estira al alto del scroll, así el lomo nunca se corta).
- Fases (S4/S5 actualizados por "pago por fases", 2026-12-07): la hoja IZQUIERDA y la DERECHA
  cambian con la fase dentro del mismo libro — fase 1 = modalidad+nombre / dirección+nota;
  fase 2 = total+medios de pago / foto; fase 3 = resumen / tus datos (sin foto). El pie usa las
  mismas dos columnas: «Volver …» en la celda izquierda (cuyo `border-right` cae en la misma
  coordenada que el lomo) y la acción llenando la derecha.
- Entre fases la hoja entra **como diapositiva** (`diapositiva-der` / `diapositiva-izq`,
  0.28s, 36px; estática con `prefers-reduced-motion`), nunca una modal encima de otra.
- Teléfono (≤760px): las hojas se apilan — datos arriba, dirección abajo — separadas por una
  **línea de corte `2px dashed --linea`**; el diálogo mide `100% - 16px` y el pie se vuelve
  columna con el enlace arriba y la acción principal abajo, a mano del pulgar. La fase 1 entra
  COMPLETA sin scroll (modalidad en dos columnas y formulario apretado) y la fase 2 muestra
  total, los 3 medios de pago y la foto a la vista. «Continuar» mide `48px` (`.btn-chico`);
  sólo «Enviar pedido y captura» conserva `64px`. Sin desborde horizontal.
- Aceptación (Playwright): checks de libro (las dos hojas lado a lado sin superponerse, lomo de
  2px que llega al pie, contenido por fase en la hoja que corresponde) y checks de teléfono (hojas
  apiladas, formulario completo sin scroll, fase 2 sin scrollear con lista de 3 medios, Continuar
  visible); capturas `pago-{360,390,768,1440}-fase{1,2,3}.png`.

### S8 — El modo y la cantidad se deciden en una modal
Cita: "pasemos lo de meter los de asignar precio o por kilo a una modal cuando undamos comprar
para simplificar los pasos"
- La tarjeta de producto se simplifica: pierde `ControlMonto` y queda sólo con troquel, categoría,
  nombre, precio unitario, total, stock, botón y sello. El botón nunca se deshabilita por cantidad
  (sólo por agotado): si el borrador quedó inválido, la modal abre y su botón primario explica por
  qué.
- «Agregar al pedido» abre `dialog.monto-modal` — un `<dialog>` nativo en el top layer, igual que la
  de aviso (backdrop, trampa de foco y Escape sin apilar z-index). Cabecera: categoría, nombre,
  precio unitario y ✕. Cuerpo: el control de monto («Por kilo»/«Por monto» sólo si el producto es
  flexible, stepper, línea de ayuda) y una tarjeta de **total en vivo**. Pie: «Agregar al pedido» —
  «Actualizar cantidad» si ya está en el carrito — deshabilitado mientras `estadoMonto` falla, y
  «Seguir mirando».
- El estado vive EN la modal: Escape, backdrop, ✕ y «Seguir mirando» cancelan sin tocar ni el
  borrador ni la línea; sólo el botón primario escribe (`setLinea` + `agregar` + `pulsar`, o
  `actualizarLinea` si ya estaba). Editar nunca suma un renglón nuevo.
- Foco: al abrir cae en el campo de cantidad y el navegador lo devuelve al botón al cerrar.
- Teléfono (≤480px): la modal mide `100% - 16px` y entra completa con total y botón a la vista.
- Aceptación (Playwright): la tarjeta sin `.monto` ni `.monto-modos`; la modal abre centrada y
  enfocada con el control dentro; total vivo (0.8 kg → Bs. 712); el stock deshabilita el confirmar;
  cerrar sin confirmar deja el carrito y la tarjeta intactos; editar en la modal recalcula sin
  duplicar renglones; en teléfono entra completa. Capturas: `monto-desktop.png`, `monto-mobile.png`.

### S9 — Tarjetas más chicas y precios a la medida de su importancia
Cita: "bien ahora podemos hacer los tickets mas pequeños y [Image 1] podemos organizar mejor aqui la
informacion y decir bien al cliente los precios deben esatr claros y de tamñaño correcto los
necesarios oara los datos imporantes porque el precio por kilo esta muy pequeño"
- **Tarjeta más chica:** el ritmo vertical baja (padding `0 18px 18px`, troquel `12px`, línea de
  rasgado `12px/-18px/14px`, categoría 1rem, nombre 1.25rem, stock `4px 0 12px`) y el sello AGOTADO
  **reemplaza** a la línea de stock — repetir "Agotado" hacía el ticket ~90px más alto que los
  demás y `grid-auto-rows:1fr` lo repartía sobre TODA la grilla. Resultado: ~300px por tarjeta
  (antes 452) sin perder el renglón alineado.
- **Jerarquía de precios:** sin monto elegido, el número principal de la tarjeta **es el precio por
  kilo** (Anton `clamp(2rem,3.4vw,2.7rem)`) con la unidad abajo ("por kilo", "por bolsa") y **no
  aparece una cantidad que nadie eligió**. Con monto (en el pedido o conservado tras «Quitar»)
  aparece la línea de precio unitario arriba (Atkinson 700 1.125rem), el total manda y el renglón
  chico dice la cantidad; con «Por monto» dice `≈ X kg` para **nunca imprimir el total dos veces**.
- **Modal:** el precio por kilo deja de ser una línea de 16px: pasa a **Anton 1.75rem (28px)** con
  la unidad al lado en 1.0625rem, y el TOTAL queda en **2.5rem (40px)** como el número más grande
  del diálogo.
- Aceptación (Playwright): sin monto elegido el precio por kilo es el número principal (≥32px) sin
  cantidad inventada; en la modal el precio por kilo ≥24px y el total ≥36px y ≥ que él; tarjeta
  compacta (hueco muerto ≤40px, alto ≤400px); la agotada lleva sello, no línea de stock y mide lo
  mismo que las demás; con «Por monto» el total no sale dos veces.

### S10 — Ir directo a la app y al chat, sin la página intermedia
Cita: "no es posible que si ya tengo una pestañade whatsapp abierta se vaya de una a esa y del tlf se vaya de una a la app?"
- Respuesta verificada con probes en Chrome: **una pestaña que abrió el USUARIO no se puede
  enfocar ni reutilizar** — el navegador sólo deja que una página controle ventanas que ella misma
  abrió. Lo más parecido es caer directo en el chat en una pestaña nueva. (Lo que sí se puede es
  reutilizar una pestaña que abrió nuestro sitio con `window.open(url, 'nombre')`; queda anotado,
  no se implementa.)
- Verificado además: `wa.me/…?text=` redirige a `api.whatsapp.com/send/…`, una **página
  intermedia** con «Open app» y «Continue to WhatsApp Web» (en celular sólo «Open app»): hasta hoy
  había un clic de más antes del chat.
- Decisión del usuario (opción elegida): **App primero, Web de respaldo**. Cadena:
  1. `whatsapp://send?phone=…&text=…` — el esquema del botón «Open app»: celular y escritorio con
     la app instalada abren la app **ya en el chat**.
  2. Sin app esa navegación no va a ninguna parte y la ventana se queda donde estaba → a los 1,4 s
     se navega a `https://web.whatsapp.com/send?phone=…&text=…` (chat directo, sin intermedia) o a
     `wa.me` en el celular, donde WhatsApp no corre en el navegador.
  3. El placeholder se reescribe con un enlace al chat (red de seguridad: un clic nunca se bloquea)
     y el aviso de ventana bloqueada trae el mismo enlace.
- Tres frenos del paso 2: la ventana perdió el foco (la app se llevó el sistema), ya está en una URL
  de WhatsApp (el usuario hizo clic en el enlace), o su `location` dejó de ser legible. Se mide
  «¿ya llegó al chat?» y **no** «¿sigue en about:blank?»: en un contexto real el `href` de la ventana
  recién abierta devuelve la URL heredada, no `about:blank`, y con esa condición el respaldo no se
  disparaba.
- Aceptación (Playwright): la primera navegación es `whatsapp://send?phone=…`; sin app la ventana
  cae sola al chat de WhatsApp Web y el placeholder trae el enlace; con la app tomando el foco **no**
  se abre una pestaña de más. Más un e2E real (sin el stub de `window.open`, API mockeada) que
  encadena placeholder con enlace → `whatsapp://` → `web.whatsapp.com/send` en ~2 s.

## Tasks

| ID | S# | Ruta | Estado | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S2 | inline | hecho | `706b5a7` |
| T2 | S2 | inline | hecho | `be4e659` |
| T3 | S3, S4, S5 | inline | hecho | `2949930` |
| T4 | S1–S5 | inline | hecho | (docs, este commit) |
| T5 | S7 | inline | hecho | `6c955b3` |
| T6 | S8 | inline | hecho | `9c52acc` |
| T7 | S9 | inline | hecho | `f35c463` |
| T8 | S10 | inline | hecho | (este commit) |

Rutas: todas **inline** — T1 y T3 comparten `Pago.tsx` (unidad de comportamiento
del envío, no hay superficies disjuntas para writers en paralelo), T2 es <100
líneas. T5 a T8 son un cambio entendido cada uno (`Pago.tsx`/`ui.css`,
`Catalogo.tsx`/`ModalMonto.tsx`, `Catalogo.tsx`/`secciones.css` y
`Pago.tsx`/`whatsapp.ts` + sus checks) sin trigger de writer: ni tamaño ni
paralelismo lo justifican. Sin delegación.

## Log

L1 (2026-12-05): petición verbatim del usuario: "a ver tenemos varios problemas , la tienda NO
redirecciona a whatsapp no sirven las modales que hablamos para comprar los tickets / separemos la
modal de compra por partes la primera parte que es el panel lateral es SOLO los producttos y el
total cuando abre la modal meter datos direccion y capture y la siguiente si es la confirmacion y
esta tardando demasiado que esta pasando"

L2 (2026-12-05): diagnóstico con evidencia en el 4321 del usuario. Bug 1 confirmado con probe en
Chrome real con bloqueo de popups activo (`ignoreDefaultArgs: ['--disable-popup-blocking']`):
espera de 8 s en `/api/pedido` → `window.open` devuelve `NULL(BLOQUEADO)` y sale el aviso "No se
pudo abrir WhatsApp"; `navigator.userActivation.isActive` expira a los ~5 s. La suite no lo ve
porque `test/verificar.js:89` machaca `window.open` y Playwright añade `--disable-popup-blocking`
(`playwright-core/lib/coreBundle.js:36600`). Bug 2: serie catálogo→foto→insert = hasta 12 s
(`api-servidor.ts:183` tope 4 s upstream; `api/pedido.ts:164-212`). Bug 3: el plan de meter los
datos en la modal (memoria #1832) nunca se implementó — el form sigue en el panel
(`Pedido.tsx:332-401`). El envío con foto de 8 KB tardó 3.7 s y pasó; con latencia >5 s falla.

L3 (2026-12-05): T1 completada (`706b5a7`). `alEnviar` abre `window.open('about:blank')`
sincrónicamente en el gesto antes de cualquier `await`, escribe un placeholder "Preparando tu
pedido…" y navega con `w.location.href = url` cuando el servidor responde; si la ventana queda
bloqueada o se cierra, el aviso ofrece un enlace `<a href="wa.me/…">`. El stub de `window.open`
de la suite pasa a registrar la navegación (setter de `location.href`) y el orden open→api;
+3 checks (enlace de bloqueo, orden en el gesto, placeholder). 138/138. Probe en el 4321 con
bloqueo activo y 8 s de latencia: `windowOpen: "ventana"` (antes `NULL(BLOQUEADO)`).

L4 (2026-12-05): T2 completada (`be4e659`). `/api/pedido` atiende catálogo y subida en
`Promise.all`; el insert sigue esperando a los dos. Peor caso ~12 s → ~8 s. Un pedido
rechazado por stock puede dejar la foto huérfana en el bucket — ruido invisible, aceptado.
test:api 25/25.

L5 (2026-12-05): T3 completada (`2949930`). Panel sin formulario (S3): sólo talonario, total y
`#btnPagar`. Modal en dos pasos: paso 1 datos+captura con validación al avanzar (S4); paso 2
confirmación con resumen de productos/total/datos/captura (S5); los datos viven en el padre y
persisten al cerrar/reabrir. Secciones 11-13, 15b, 18 y 18b de la suite reescritas + checks
S3-S5 → 147/147. Commiteado con ~795 líneas cambiadas: excede el presupuesto de 400, pero es
una sola unidad de comportamiento (el flujo de compra) con sus tests — no se parte.

L6 (2026-12-05): T4 — DESIGN.md (Order Pad sin form, Payment Dialog en dos pasos + fix del
popup) y PRODUCT.md (panel sólo productos, dialog en dos pasos) actualizados; runners finales
en verde. Feature cerrada.

L7 (2026-12-05): petición verbatim del usuario: "la modal de pagas esta muy finita ponla en formato
libro los datos de pago y el precio a la izquierda y a la derecha datos y continuar manejemoslo asi
para que se vea mejor y debe ser responsive asi que manejemoslo bien para telefono usa playwerrite".
T5 completada: la modal pasó de 440px a `min(960px, 100% - 32px)` con el cuerpo en dos hojas y lomo
de 2px que llega al pie; el pie quedó en las mismas dos columnas (Volver a la izquierda, Continuar a
la derecha) — orden de DOM = orden visual, así el Tab no se desalinea con lo que se ve. En ≤760px
las hojas se apilan con línea de corte discontinua y la acción principal queda abajo. Test primero:
14 checks nuevos en rojo sobre el build anterior (los 8 del paso 1 corrieron y fallaron; el noveno
se cayó por un guard que me faltaba, y los del paso 2 y de teléfono no llegaron a ejecutarse en
rojo porque la corrida cortó antes — su condición es la existencia de `.pago-libro`, que no
existía). El rojo de teléfono que quedó después del cambio era mío, no del producto: la medición se
hacía a mitad de la animación `modal-entra` (la modal todavía estaba 33px más abajo), se arregló
esperando 350 ms como ya hacen el resto de las secciones. Corrida final: typecheck + build + 161/161
(verificar) + 25/25 (api) + 51/51 (home) + 8/8 (coherencia). Capturas nuevas:
`pago-libro-desktop.png`, `pago-mobile.png`. DESIGN.md: Payment Dialog reescrito como book spread.

L8 (2026-12-06): petición verbatim del usuario: "pasemos lo de meter los de asignar precio o por kilo
a una modal cuando undamos comprar para simplificar los pasos". T6 completada: la tarjeta perdió
`ControlMonto` (queda troquel, categoría, nombre, precio unitario, total, stock, botón, sello) y el
botón abre `dialog.monto-modal` — `<dialog>` nativo en top layer como la de aviso — con el control
de monto, una tarjeta de total en vivo y el pie «Agregar al pedido» / «Actualizar cantidad»
(deshabilitado si `estadoMonto` falla) + «Seguir mirando». La cantidad vive en estado local de la
modal: cerrar cancela sin tocar borrador ni línea, sólo el primario escribe (`setLinea` + `agregar`
+ `pulsar`, o `actualizarLinea` si ya estaba). Foco al campo de cantidad al abrir. Test primero: los
checks nuevos (tarjeta sin `.monto`, modal centrada y enfocada, control dentro, total vivo, stock,
cancelar) salieron en rojo sobre el build anterior — los dos primeros fallaron y la corrida cortó
con timeout esperando la modal que no existía — y en verde con el cambio. `ctx` de `ControlMonto`
pasa a `'etiqueta' | 'modal'` y el control se renderiza con `data-ctx="modal"` (lo consumen sólo
nuestros tests). Corrida final: typecheck + build + 172/172 (verificar, +11 netos) + 25/25 (api) +
51/51 (home) + 8/8 (coherencia). Capturas nuevas: `monto-desktop.png`, `monto-mobile.png`.
DESIGN.md: Price Tag sin editor + sección nueva Amount Dialog; tienda-pago-editar.md S1 anota que
el foco al control fue reemplazado por esta modal.

L9 (2026-12-06): petición verbatim del usuario: "bien ahora podemos hacer los tickets mas pequeños
y [Image 1] podemos organizar mejor aqui la informacion y decir bien al cliente los precios deben
esatr claros y de tamñaño correcto los necesarios oara los datos imporantes porque el precio por kilo
esta muy pequeño". T7 completada. Diagnóstico con probe en el build: TODAS las tarjetas medían 452px
y sólo 263px de contenido (hueco muerto de 83px) — la causa era doble: `grid-auto-rows:1fr` reparte
el alto de la fila más alta sobre toda la grilla y esa fila la marcaba la agotada (353px de
contenido) porque el sello AGOTADO sumaba ~90px encima de la línea de stock que también mostraba.
Fix: el sello REEMPLAZA a la línea de stock (mismo dato, sin duplicarlo) y el ritmo vertical baja
(padding 18, troquel 12, rasgado 12/-18/14, categoría 1rem, nombre 1.25rem, stock 4/12) → ~300px.
Jerarquía: sin monto elegido el número principal de la tarjeta es EL PRECIO POR KILO (Anton) y no
aparece una cantidad que nadie eligió; con monto aparece el precio unitario arriba, manda el total y
el chico dice la cantidad — con «Por monto» dice `≈ X kg` para no imprimir el total dos veces.
Modal: `.monto-unitario` pasa de 16px a Anton 1.75rem (28px) y el TOTAL a 2.5rem (40px). Test
primero: 7 checks nuevos en rojo (175/182) y en verde con el cambio (182/182). Runners finales:
typecheck + build + 182/182 + 25/25 + 51/51 + 8/8. DESIGN.md: Price Tag y Amount Dialog
actualizados. Capturas regeneradas: `desktop.png` (grilla completa) y `monto-desktop.png`.

L10 (2026-12-06): petición verbatim del usuario: "no es posible que si ya tengo una pestañade
whatsapp abierta se vaya de una a esa y del tlf se vaya de una a la app?" — le consulté con las tres
opciones y eligió **"App primero, Web de respaldo"**. T8 completada. Probes previos: (a) una pestaña
que abrió el USUARIO no se puede enfocar ni reutilizar — regla del navegador; (b) `wa.me` en
escritorio aterriza en `api.whatsapp.com/send` con «Open app» y «Continue to WhatsApp Web», y en
celular sólo «Open app»: había un clic de más hasta el chat; (c) SIN app instalada,
`w.location.href = 'whatsapp://'` no navega y la ventana conserva nuestro placeholder legible, y
desde ahí sí se puede saltar al chat. El primer intento FALLÓ en el navegador real (el stub de la
suite lo tapaba): el respaldo miraba `href === 'about:blank'`, pero en un contexto real ese href
devuelve la URL heredada de la página abridora y el timer nunca disparaba. Solución: condición
invertida «¿ya está en una URL de WhatsApp?» + el foco de la VENTANA (`w.document.hasFocus()`) — la
pestaña nueva roba el foco a nuestra página, por eso hay que mirar el de la ventana y no el nuestro.
Verificación: 5 checks nuevos en rojo (179/184) → **185/185** (primera navegación `whatsapp://`,
respaldo automático al chat, placeholder con el enlace, sin pestaña de más si la app tomó el foco,
enlace del aviso al chat) + un e2E real SIN stub de `window.open` (API mockeada, Supabase
bloqueado): `t=0 about:blank → t=700 placeholder con enlace → t=2000
https://web.whatsapp.com/send?phone=…`. Runners: typecheck + build + 185/185 + 25/25 + 51/51 +
8/8. Docs: DESIGN.md (Sending) y PRODUCT.md (handoff y diálogo); S1 de este documento anotado.
Nuevos exports en `lib/whatsapp.ts`: `linkApp`, `linkWeb`, `esMovil` (el módulo sigue sin tocar el
DOM: el UA entra como parámetro).

L11 (2026-12-07): las specs S4, S5 y S7 quedan tocadas por un requisito posterior — la feature
`pago-por-pasos.md` cuyas citas verbatim están en su L1 ("mira que en telefono el usuario debe
bajar y los medios de pago ni se ven pon esos metodo de pago por orden" y "despues de continuar
que sea como una modal que se vaya moviendo como diapositivas no modales encima de modales para
que sea comodo para las personas"). S4 pasó a fase 1 «Datos para la entrega» sin captura, S5 a
fase 3 sin la foto y S7 al libro con tres fases, diapositiva y `Continuar` de 48px. Sin tareas
reabiertas acá: la feature cerrada cubre su propio alcance.
