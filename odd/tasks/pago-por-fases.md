# Pago por fases — responsive, medios de pago ordenados y diapositivas

Objetivo: que el pago sea cómodo en teléfono — una sola modal que avanza por FASES
como diapositivas (datos → pago → confirmación), con los medios de pago ordenados y
visibles sin scrollear, la foto del pago sólo en su vista, dirección manual y un
Continuar más pequeño.
Rama: `main` (workflow acordado: commits por fase en main, push sólo con confirmación
del usuario). Runner: `npm run typecheck && npm run build && npm test &&
npm run test:api && npm run test:home && npm run test:coherencia` en serie.
Estrategia de entrega: work-unit commits sobre main; verificación visual con Playwright
en varios viewports contra el build y `http://localhost:4321/tienda/`.

## Specs

### S1 — Medios de pago visibles, en orden y etiquetados
Cita: "mira que en telefono el usuario debe bajar y los medios de pago ni se ven pon esos metodo de pago por orden"
Cita: "Cedula/RIF: X"
Cita: "numero de telefono; X"
- Los medios de pago dejan de ser un párrafo apretado: se muestran como **lista
  ordenada numerada**, un dato por renglón con su etiqueta:
  1. Cuenta 500000 · Banco Provincial
  2. Cédula/RIF: V-19144828-2
  3. Número de teléfono: 0412558995
- Valores desde `CONFIG` (fuente única): `rif` existente y nuevo
  `pago: { banco, cuenta, telefono }`. Se exportan `mediosPago` (array ordenado) y
  `mediosPagoTexto` (unión `" · "`) para el mensaje de WhatsApp y «Dónde estamos».
  `CONFIG.mediosPago` (string) se elimina y sus 3 consumidores se actualizan
  (`Pago.tsx`, `whatsapp.ts`, `Donde.astro`).
- *Asunción:* "Cedula/RIF: X" y "numero de telefono: X" son líneas de los MEDIOS DE
  PAGO (datos del negocio para transferencia/pago móvil), no campos del cliente: el
  usuario las dicta justo después de "pon esos metodo de pago por orden". Los valores
  salen de `CONFIG.rif` y del teléfono del pago móvil actual.
- Aceptación (Playwright): en la fase de pago la lista tiene 3 renglones numerados
  que contienen "Cuenta", "Cédula/RIF" y "Número de teléfono"; en 390×844 los medios
  de pago se ven **sin scrollear**.

### S2 — La foto del pago sólo en su vista
Cita: "y que carge la foto del pago SOLO EN ESTA VISTA"
- El campo de captura y su vista previa viven **exclusivamente** en la fase de pago
  (fase 2). La fase de confirmación ya no renderiza la imagen de la captura (se
  elimina el bloque `.pago-preview` de esa fase; el pie conserva el aviso de envío).

### S3 — Continuar más pequeño
Cita: "y pon un boton de continuar mas pequño"
- Los botones «Continuar» (fases 1 y 2) bajan de `min-height:64px` /
  `font-size:1.1875rem` a **48px / 1rem**. «Enviar pedido y captura» conserva 64px:
  es la acción de compromiso del flujo.

### S4 — Pago por fases: una modal, tres diapositivas (nunca modales apiladas)
Cita: "luedo de continuar la idea es que sea una modal que vaya mostrando pasos luego mostrara [Image 1] en otra modal NO ENCIMA sino como si fuera una diaposotiva pasando , osea que sea un pago por fases para que sea comodo para las personas"
- **UNA sola modal**, tres fases en secuencia (diapositivas, no modales apiladas):
  - **Fase 1 «Datos para la entrega»** — `Paso 1 de 3 · Tus datos`. Hoja IZQ:
    modalidad Delivery/Retiro + «Tu nombre»; hoja DER: «Dirección» (+ chip de
    enlace de Maps) + «Nota para el local». El `h2` del encabezado dice
    «Datos para la entrega» (desaparece el `h3` interno duplicado).
  - **Fase 2 «Pagar pedido»** — `Paso 2 de 3 · Forma de pago`. Hoja IZQ: total en
    Bs./USD/tasa + medios de pago ordenados (S1); hoja DER: foto del pago
    obligatoria (S2) + nota de ayuda.
  - **Fase 3 «Confirma tu pedido»** — `Paso 3 de 3 · Revisa antes de enviar`. Hoja
    IZQ: «Lo que compras» + total; hoja DER: «Tus datos» + nota de envío, **sin la
    foto** (S2).
- Al avanzar o volver, la fase nueva **entra con animación de diapositiva**
  (deslizamiento horizontal + fade: desde la derecha al avanzar, desde la
  izquierda al volver), respetando `prefers-reduced-motion`. El encabezado cambia
  con la fase y el foco cae en su título (comportamiento actual de `irAPaso`).
- Navegación: fase 1 «Volver al pedido» cierra la modal; fase 2 «Volver a mis
  datos» → fase 1; fase 3 «Volver al pago» → fase 2 (cada atrás = la diapositiva
  anterior).
- Validación: fase 1 → 2 exige nombre y (sólo en delivery) dirección, con el aviso
  y foco actuales; fase 2 → 3 exige la foto (botón deshabilitado sin ella). Los
  datos siguen viviendo en el padre (persisten al cerrar) y la captura vive en la
  modal.
- Ids: `#btnAvanzar` (Continuar de la fase 1), `#btnAvanzarPago` (Continuar de la
  fase 2), `#btnEnviarPago` (fase 3, sin cambios).
- Aceptación (Playwright): la secuencia 1→2→3 avanza con esos ids y sus
  subtítulos; el cambio de fase dispara la animación `diapositiva`; en 390×844 la
  fase 2 cabe sin scrollear con total, medios de pago y foto a la vista.

### S5 — Dirección manual: se va la geolocalización
Cita: "usar mi ubicacion esta fallando asi que mejor poner que pongan la direcioon manual"
Cita: "bueno la nota sigue estando"
- Se elimina el botón «Usar mi ubicación» (`#btnUbicacion`) y toda su lógica
  (geolocalización, estado `ubicando`, avisos de permiso). La dirección se escribe
  a mano. Se conserva el chip «Enlace de Google Maps» al pegar un enlace y la nota
  de ayuda de pegado (flujo manual).
- El campo «Nota para el local» se conserva intacto.

### S6 — Responsive verificado con Playwright en cualquier dispositivo
Cita: "revisa que se vea bien el cualquier dispositivo"
Cita: "usa playwrite para revisar lo que haces"
- Corrida completa en verde: `typecheck + build + test + test:api + test:home +
  test:coherencia`.
- Capturas de las tres fases en 360×740, 390×844, 768×1024 y 1440×900; sin scroll
  horizontal en ningún viewport; revisión visual de cada fase (corrige lo que se
  vea mal).
- La suite cubre además: sin `#btnUbicacion`, chip de Maps al pegar, lista ordenada
  de medios, foto sólo en la fase 2, Continuar de 48px, fases y animación.

## Tasks

| ID | S# | Ruta | Estado | Commit |
| --- | --- | --- | --- | --- |
| T0 | — | inline | hecho | en este commit de docs |
| T1 | S1 | inline | hecho | 309805c |
| T2 | S2, S3, S5 | inline | hecho | 309805c |
| T3 | S4 | inline | hecho | 309805c |
| T4 | S6 (tests, RED primero) | inline | hecho | 309805c — RED observado, 197/197 en verde |
| T5 | S6 (capturas + docs) | inline | hecho | en este commit de docs |

Rutas: todas **inline** — T1–T4 comparten `Pago.tsx`/`ui.css`/`verificar.js`
(unidades dependientes, sin superficies disjuntas: no hay trigger de writer; ni
paralelismo ni tamaño lo justifican). T4 corre en ROJO antes de T2/T3 (test
primero) y se verifica en verde después.

## Log

L1 (2026-12-07): petición verbatim del usuario: "vamos a arreglar el responsive usa playwrite , revisa que se vea bien el cualquier dispositivo

[Image 1]  mira que en telefono el usuario debe bajar y los medios de pago ni se ven pon esos metodo de pago por orden

Cedula/RIF: X 

numero de telefono; X y que carge la foto del pago SOLO EN ESTA VISTA y pon un boton de continuar mas pequño

luedo de continuar la idea es que sea una modal que vaya mostrando pasos luego mostrara [Image 1] en otra modal NO ENCIMA sino como si fuera una diaposotiva pasando , osea que sea un pago por fases para que sea comodo para las personas y usar mi ubicacion esta fallando asi que mejor poner que pongan la direcioon manualy bueno la nota sigue estando con eso dicho vamos a ello usa playwrite para revisar lo que haces ya esta subido en http://localhost:4321/tienda/"

L2 (2026-12-07): diagnóstico con Playwright contra el dev server (390×844 y
1440×900): el cuerpo de la modal mide 1291px de scroll (2,2 pantallas) — el
formulario de entrega queda bajo el fold; medios de pago es un párrafo
("Cuenta 500000 · Banco Provincial · Pago móvil 0412558995") en caja de 107px;
botón Continuar de 64px; sin scroll horizontal. Orden de fases elegido: **datos →
pago → confirmación** (lectura literal de "luego de continuar … mostrará [Image 1]",
que es la vista de pago; coincide con el subtítulo actual "Paso 1 de 2 · Tus datos").

L3 (2026-12-07): T4 en ROJO primero, como manda la política de test-first. La
suite nueva corrió contra el build viejo y falló con evidencia observada: 5 FAIL
("Paso 1 de 2 · Tus datos" en vez de fase 1, "Pagar pedido" como fase 1, la
modalidad mal ubicada, seguía el botón de ubicación) y corte por timeout en
`#btnAvanzar` deshabilitado sin captura — exactamente el comportamiento que los
tests nuevos rechazan. `api-servidor` quedó en rojo con el pin del mensaje nuevo
("Cuenta 500000 · Banco Provincial · Cédula/RIF: V-19144828-2 · Número de
teléfono: 0412558995"). Nota: el gate de frescura de `api-servidor` pidió
rebuild (un mtime externo tocó `pedido.ts`); git limpio en `src/`.

L4 (2026-12-07): T1-T3 en VERDE. `CONFIG.pago` + exports `mediosPago`/
`mediosPagoTexto` con sus 3 consumidores; `Pago.tsx` con 3 fases en `.pago-libro`
re-keyed (`key={paso}`) y clases `dir-adelante`/`dir-atras` → keyframes
`diapositiva-*`; `#btnAvanzar` valida sólo nombre/dirección, `#btnAvanzarPago`
exige la foto; sin `#btnUbicacion`, chip y nota intactos; `.btn-chico` 48px.
Ajuste de responsive descubierto midiendo: en 390×844 la fase 1 se pasaba 130px
(formulario con scroll y «Nota para el local» cortada). Compactación en ≤760
(modalidad en 2 columnas — se quitó el apilado a ≤420 —, ritmo de campos más
apretado, textarea de 56px, cabecera/pie 4px más finos) → **scroll 0 en 360 y
390**, y el check de teléfono se endureció para exigirlo (`form.a <= pie.t` y
`scrollCuerpo === 0`), no un `<= 844` que se tragaba el recorte. Corrida final:
typecheck 0, 197/197 (verificar), 25/25 (api), 51/51 (home), 8/8 (coherencia).
Commit `309805c` (7 archivos, +394/-255: una sola unidad de comportamiento —
el flujo de pago — con sus tests; excede las ~400 de guía por eso mismo).

L5 (2026-12-07): T5 — capturas de las 3 fases en 360/390/768/1440
(`pago-{vw}-fase{1,2,3}.png`, 12 archivos, sin desborde horizontal ni foto en la
fase 3) revisadas una por una: fase 1 completa sin scroll en 360 y 390, libro
correcto en 768 y 1440. Docs: DESIGN.md (Payment Dialog → tres fases con
diapositiva, Address Field → sólo manual, Alert sin "geolocation failures"),
PRODUCT.md, `compra-por-pasos.md` S4/S5/S7 + L11, `tienda-pago-editar.md` S2/S3
+ L9. Pendiente: push — decisión del usuario.
