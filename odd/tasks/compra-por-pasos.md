# Compra por pasos — popup de WhatsApp, panel minimal y modal en dos pasos

Objetivo: arreglar los tres problemas reportados en `http://localhost:4321/` (WhatsApp no abre,
envío lento, flujo de compra no segmentado) y reestructurar la compra en: panel = sólo productos
y total → modal paso 1 = datos + captura → modal paso 2 = confirmación.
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
  cierra durante la espera, el aviso de error ofrece un enlace `<a href="wa.me/…">`
  clicable — un clic en un enlace nunca se bloquea.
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

### S4 — Modal paso 1: datos de entrega y captura
Cita: "cuando abre la modal meter datos direccion y capture"
- Al pulsar `#btnPagar` la modal abre en su paso 1: total en Bs./USD + tasa,
  medios de pago, modalidad (delivery/retiro), nombre, dirección (con "Usar mi
  ubicación" y el chip de Maps), nota opcional y la captura obligatoria.
- Validación al avanzar: nombre obligatorio; dirección obligatoria sólo en
  delivery; sin captura el botón de avanzar queda deshabilitado (candado
  actual). Los errores salen en la modal de aviso con foco al campo, como hoy.
- Aceptación: los checks actuales de Maps/chip/ubicación pasan apuntando a los
  campos dentro de la modal; sin captura no se avanza; con datos completos se
  avanza al paso 2.

### S5 — Modal paso 2: confirmación
Cita: "y la siguiente si es la confirmacion"
- El paso 2 resume antes de enviar: productos del pedido, total (Bs. y USD),
  datos (nombre, entrega con dirección si delivery, nota), vista previa de la
  captura, y los botones "Volver a mis datos" y "Enviar pedido y captura".
- El envío del paso 2 es el flujo de S1 (ventana en el gesto + fallback con
  enlace) y conserva idempotencia, fallback S6 y aviso post-envío actuales.
- Escape desde cualquier paso cierra la modal completa (una capa a la vez,
  como hoy); los datos persisten en el padre al cerrar y al reabrir se retoman.
- Aceptación: los checks de envío exitoso, fallback S6, idempotencia y aviso
  pasan disparados desde el paso 2; el paso 2 muestra al menos productos,
  total y la captura.

### S6 — Verificado en el dev server del usuario
Cita: "est en el puerto http://localhost:4321/ revisa que paso ahi y arregla de una lo que falta"
- Reproducción y verificación final contra `http://localhost:4321/` con el
  bloqueo de popups ACTIVO y latencia simulada >5 s: el pedido navega a wa.me.
- Correr los seis runners completos en verde y capturas de pantalla de los
  dos pasos de la modal.

## Tasks

| ID | S# | Ruta | Estado | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S2 | inline | pendiente | — |
| T2 | S2 | inline | pendiente | — |
| T3 | S3, S4, S5 | inline | pendiente | — |
| T4 | S1–S5 | inline | pendiente | — |

Rutas: todas **inline** — T1 y T3 comparten `Pago.tsx` (unidad de comportamiento
del envío, no hay superficies disjuntas para writers en paralelo), T2 es <100
líneas. Sin delegación: no se dispara ningún trigger de writer.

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
