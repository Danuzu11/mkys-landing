---
version: 1
slug: "mkys-html"
primary_target: "mkys.html"
related_targets: []
---

# Surface brief — mkys.html

Scope: single landing page for Bodegón MYKS. Visitor mode: **Persuade**.

## Audience, job, action, proof, constraints

- **Audience:** vecinos de la Urbanización Don Perucho (Venezuela), incluyendo adultos mayores como audiencia primaria declarada.
- **Job:** pedir víveres, carnes y fiambres para delivery dentro de la urbanización, o retirar en el local, sin app ni registro.
- **Action:** elegir productos con precio y disponibilidad a la vista, ajustar cantidades, y enviar el pedido con un solo toque a WhatsApp (`+58 424-7146194`).
- **Proof/content:** catálogo con precio por unidad y estado de stock; dirección "Av. Principal, Don Perucho" y RIF "V-19144828-2"; modalidades delivery y retiro.
- **Constraints:** HTML estático único, sin build, sin backend, sin base de datos. Catálogo y stock son datos de ejemplo con la estructura lista para reemplazarlos por un `fetch`. El comprobante es un pedido, no una factura fiscal. Horarios: de 8:30 a.m. a 7:30 p.m. (provistos por el usuario). Medios de pago: cargados como datos ficticios a pedido del usuario, pendientes de reemplazo por los reales. Texto ≥17px, contraste AA, targets ≥48px, foco visible, `prefers-reduced-motion`.

## Chosen direction and memorable moment

**"Rótulo de almacén" — dirección fijada por el usuario.** El usuario la eligió en una ronda resuelta y confirmó "me parece todo correcto"; es también el candidato mejor rankeado de la lista grounded. La ruleta `concept-seed` corrió y asignó la opción 4 ("toldo a rayas + vidriera"); la precedencia del pin sobre la ronda queda registrada aquí para la revisión final.

**Momento memorable:** cada producto es una etiqueta de precio troquelada con el precio en grande, y el pedido completo sale escrito y listo para enviar en WhatsApp.

**Decisión de cierre sobre el carácter de la letra.** El revisor marcó `painted character` como parcial: Anton es condensada pero de terminaciones vectoriales limpias, no pinceladas. La palabra "painted" en OWN-WORLD fue añadida por el autor del contrato, no por el usuario — el pin del usuario dice literalmente "Condensada bold para rótulos (tipo cartel de precios) + sans legible para el cuerpo", que Anton cumple. Se planteó al usuario como decisión con el trade-off explícito (ninguna fuente disponible es a la vez pincelada, condensada y legible a 13px) y el usuario eligió **"Mantener Anton"**. El contrato se corrigió a "condensed bold sign face" y el ítem queda cerrado por decisión del usuario, no por relajación del estándar.

## Unresolved decisions

- Horarios de atención: provistos (de 8:30 a.m. a 7:30 p.m.). Medios de pago: provistos como datos ficticios, pendientes de los reales.
- Fotografías reales del local y de sus productos: no hay. El logo es el único activo real.
- Precio y stock reales: pendientes; se usan datos de ejemplo.

## Direction contract

THESIS: The shop counter read from across the street — the page is the bodegón's painted sign and its price tags, not a marketing hero. It refuses the category default of a serif display headline over a gradient with a row of equal cards beneath.

OWN-WORLD: kraft paper ground, stamp-ink text, a single oxide-red accent reserved for price and action; a condensed bold sign face for rótulos and prices against a hyperlegible sans for body copy; components read as perforated paper tags, ruled lists, and a stamped total.

STORY: the visitor lands, understands in one line that this is the neighborhood bodegón that delivers to the urbanización, scans real prices with visible availability, adds what they need, and sends the whole order to the store in one tap.

FIRST VIEWPORT: painted sign band carrying the logo and the store name at full width; one-line offer stating delivery and pickup; the primary action "Ver precios del día" sitting in the fold with the cart bar already visible from the start.

FORM: rótulo de almacén — kraft ground, stamp ink, one oxide-red seal; position 1 on the grounded list; seed: b27f34701968c928.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
