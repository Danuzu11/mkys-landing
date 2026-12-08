# Tienda: editar cantidad, pago con captura y ubicación Maps

Objetivo: simplificar el pedido (agregar una vez, luego editar), hacer el pago obligatorio con captura de pago, y permitir la dirección manual o compartida desde Google Maps.
Rama: main · Runner: `npm run build && npm run typecheck && npm test && npm run test:home && npm run test:coherencia`
Estrategia de entrega: commits por fase en main (workflow acordado con el usuario), sin push hasta su confirmación.

## Specs

### S1 — Editar cantidad en vez de sumar
Cita del usuario: "la gente generalmente pide kilos o cantidades de una sola cosa no pide 1kilo de pollo y luego otra ves 1.5 mas".
Cita: "pon el boton de Editar cantidad para cambiar la cantidad en ves de volverla a sumar".
Cita: "usemos un verde o amarrillo no se que se vea mejor para indicar que ya se pidio ese producto y el boton pasaria a ser modificar cantidad o algo asi y simplificamos el pedido y nos ahorramos confusiones".
Cita: "agregamos al carrito una sola ves y el resto es editar, y si quiere eliminar es del carrito o del pedido en tal caso".
- `agregar()` nunca suma: si el producto ya está en el carrito, lo deja como está.
- Con producto en el carrito, el control de cantidad de la tarjeta edita la línea del carrito en vivo (nueva `actualizarLinea`).
- Botón de la tarjeta: "Agregar al pedido" → "Editar cantidad" (hace foco en el control, no duplica).
- **Actualización (2026-12-06 — S8 de `compra-por-pasos.md`):** el control salió de la tarjeta: el botón ahora abre `dialog.monto-modal` (modo, cantidad y total en vivo) y el foco cae en el campo de cantidad. Confirmar actualiza la línea; cancelar no toca ni el borrador ni la línea. Esta regla reemplaza el "hace foco en el control" de la línea anterior.
- Sello permanente estilo goma (rotado, borde grueso, versalitas) con el texto "En tu pedido", en verde `--verde` #166B33. *Asunción:* verde y no amarillo — el usuario rechazó el amarillo en una sesión previa ("parece curtido").
- Eliminar sólo desde el panel ("Quitar"); al quitar, la tarjeta conserva la cantidad que tenía (la línea pasa al borrador).

### S2 — Pago obligatorio con captura
Cita: "OJO si debe cancelar si debe subir foto del capture auqi debemos poner es un boton de pagar o lo que sea que se vea elegantoso y eso abre una modal de pago con la cantidad en bs y dolares ... y ahi debe subir capture y ahi si se envia directo a whatsapp".
Respuesta del usuario a la pregunta de flujo: "el pago es obligatorio si no sube el capture no podra hacer el pago".
- El pie del panel cambia "Enviar pedido por WhatsApp" → botón "Pagar pedido" (verde de acción) que valida el formulario y abre una modal de pago.
- La modal muestra: total en Bs., equivalente en USD (tasa: fetch en vivo de `open.er-api.com` con respaldo `CONFIG.tasaUsd`), medios de pago (lista `mediosPago` desde `CONFIG.pago`, ver S1 de `pago-por-fases.md`), y campo obligatorio para subir la captura (imagen) con vista previa.
- El botón de envío de la modal está deshabilitado hasta que exista archivo de captura.
- Envío: `navigator.share({files, text})` cuando `canShare({files})` (móvil → share sheet → WhatsApp con el pedido como pie); fallback desktop: `wa.me` con el pedido escrito + aviso de adjuntar la captura. *Limitación técnica:* `wa.me?text=` no admite adjuntos de imagen.
- El mensaje de WhatsApp incluye el total, el equivalente USD, los medios de pago y el estado de la captura.
- Sin envío directo sin pago: no se conserva un botón de "enviar sin pagar".

### S3 — Dirección manual o desde Google Maps
Cita: "que pudiera compartir directo la direccion desde google maps, la mayoria comparte la direccion ejemplo por whatsapp osea asi como hace whatsapp cuando dice compartir ubicacion entonces estaria la opcion de manual y la de compartir directo la de google maps"
*Actualizado (2026-12-07) por "pago-por-fases" S5, cita verbatim: "usar mi ubicacion esta fallando asi que mejor poner que pongan la direcioon manual".*
- ~~Bajo el campo de dirección: botón "Usar mi ubicación"~~ **eliminado** junto con toda su lógica (geolocalización, estado `ubicando`, avisos de permiso): fallaba en el campo. La dirección se escribe **manualmente**.
- Si el valor del campo es un enlace de Google Maps (`google.com/maps`, `maps.app.goo.gl`, `goo.gl/maps`, `maps.google.`), se muestra un chip verde "Enlace de Google Maps".
- El modo manual (escribir la dirección) sigue siendo válido; validación existente de dirección obligatoria intacta.
- La nota de ayuda "También puedes abrir Google Maps, compartir tu ubicación y pegar el enlace acá." se conserva (flujo manual con el chip).
- El enlace viaja en el mensaje de WhatsApp dentro de "Entrega: Delivery — <link>" (clicable para el repartidor).

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|----|-------|------|--------|--------|
| T0 | — | inline | hecho | f2541b8 chore previo: copia de Como.astro ("sin pagar por adelantado") |
| T1 | S1 | inline | hecho | 737b980 feat(tienda): editar cantidad en la tarjeta (52/52, 8/8, 51/51) |
| T2 | S2 | inline | hecho | feat(pago): modal de pago obligatoria con captura (67/67) |
| T3 | S3 | inline | hecho | feat(ubicacion): dirección desde Google Maps (73/73) |
| T4 | S1-S3 | inline | hecho | docs(design): DESIGN.md y PRODUCT.md al flujo nuevo |

## Log

L1 (2026-12-02): petición original verbatim en la sesión: "esta quedando bello solo dos cosas, la gente generalmente pide kilos o cantidades de una sola cosa no pide 1kilo de pollo y luego otra ves 1.5 mas / pon el boton de Editar cantidad para cambiar la cantidad en ves de volverla a sumar y ponlo tipo [Image 1] asi cuando agrego al carrito para que vea la marca de agrrgado al carrito u otra cosa usemos un verde o amarrillo no se que se vea mejor para indicar que ya se pidio ese producto y el boton pasaria a ser modificar cantidad o algo asi y simplificamos el pedido y nos ahorramos confusiones / entonces practicamente agregamos al carrito una sola ves y el resto es editar, y si quiere eliminar es del carrito o del pedido en tal caso / y OJO si debe cancelar si debe subir foto del capture auqi debemos poner es un boton de pagar o lo que sea que se vea elegantoso y eso abre una modal de pago con la cantidad en bs y dolares [Image 2] y ahi debe subir capture y ahi si se envia directo a whatsapp / pero sabes que seria mostro? que pudiera compartir directo la direccion desde google maps, la mayoria comparte la direccion ejemplo por whatsapp osea asi como hace whatsapp cuando dice compartir ubicacion entonces estaria la opcion de manual y la de compartir directo la de google maps no crees que seria mostro?"
L2 (2026-12-02): pregunta de flujo de cobro respondida por el usuario: "el pago es obligatorio si no sube el capture no podra hacer el pago".
L3 (2026-12-02): verificación de API de tasa: `open.er-api.com/v6/latest/USD` responde 200 con CORS `*` (VES 932,09 al 2026-12-02); `api.dolarapi.com` y `pydolarve.org` no resuelven DNS desde este entorno. Fuente elegida: fetch en vivo de open.er-api con respaldo `CONFIG.tasaUsd`.
L4 (2026-12-02): T1 completado — 737b980. Verificación: npm run typecheck OK, build OK, npm test 52/52 (7 nuevas: sello PEDIDO, botón Editar cantidad, no-suma, foco, recalculo en vivo, no-duplicado), test:coherencia 8/8, test:home 51/51. Riesgo: item 3 (compartido) mitigado — `agregar()` conserva firma; suma eliminada es el cambio pedido.
L5 (2026-12-03): T2 completado. Durante el desarrollo el archivo Pedido.tsx se corrompió (162 bytes nulos por reinicio del servidor) — reparado truncando la cola y reescribiéndola. El usuario commiteó 21763ed en paralelo trayendo config.tasaUsd/pedido.moneyUsd. Verificación: typecheck OK, build OK, npm test 67/67 (15 nuevas de pago: modal, total Bs/USD, candado de captura, preview, inert, share con archivo, respaldo wa.me, aviso de adjuntar, Escape en capas), 8/8, 51/51. La tasa en vivo funcionó en test (934 Bs./US$ vía open.er-api). Riesgo: item 3 — `armarMensaje` gana parámetro opcional `pago` (compat atrás), id de botón `btnEnviar`→`btnPagar` es cambio pedido.
L6 (2026-12-03): T3 completado. Botón "Usar mi ubicación" bajo el campo de dirección (geolocalización → enlace `google.com/maps?q=lat,lng`), chip verde al detectar enlaces de Maps pegados a mano (google.com/maps, maps.app.goo.gl, goo.gl/maps), con nota de ayuda para el flujo manual. Playwright: `context.setGeolocation` + `grantPermissions` (¡`page.setGeolocation` no existe!). Verificación: typecheck OK, build OK, npm test 73/73 (6 nuevas de Maps), 8/8, 51/51. Riesgo: none — cambio aditivo en el campo de dirección, validación existente intacta.
L7 (2026-12-03): T4 completado — FEATURE CERRADA. Copia: Como.astro paso 2 → "Pagas y nos envías el pedido"; panel-nota → "paga… el pedido y la foto del pago llegan". Docs: DESIGN.md (sello PEDIDO permanente, botones Editar cantidad/Pagar pedido, secciones nuevas Payment Dialog y Address Field) y PRODUCT.md (posicionamiento con pago por captura, capacidades actualizadas). Verificación final: typecheck OK, build OK, 73/73 + 8/8 + 51/51. Commits: f2541b8 (T0), 737b980 (T1), 5e156d6 (T2), e465d5a (T3), ee7e4b5 (T4 docs). Pendiente único: push a origin — decisión del usuario.

L8 (2026-12-06): S1 toca por un requisito posterior — S8 de `compra-por-pasos.md` ("pasemos lo de meter los de asignar precio o por kilo a una modal cuando undamos comprar para simplificar los pasos"): el control de cantidad salió de la tarjeta y vive ahora en `dialog.monto-modal`. "Editar cantidad" abre esa modal con la línea actual y confirmar la actualiza; la regla central de S1 — **agregar() nunca suma y la edición no duplica renglones** — queda intacta y sigue cubierta por sus checks. S1 actualizado arriba sin reabrir ninguna tarea de esta feature.

L9 (2026-12-07): S3 toca por un requisito posterior de la feature `pago-por-fases.md` (S5, cita verbatim: "usar mi ubicacion esta fallando asi que mejor poner que pongan la direcioon manual"): el botón "Usar mi ubicación" se eliminó junto con su lógica de geolocalización; el chip de Maps y la nota de ayuda se conservan. S2 actualizado también: `CONFIG.mediosPago` (string) fue reemplazado por la lista `mediosPago`/`mediosPagoTexto` desde `CONFIG.pago`. Sin tareas reabiertas: el alcance vive en la feature nueva.
