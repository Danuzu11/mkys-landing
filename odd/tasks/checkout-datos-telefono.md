# Feature: Checkout paso 1 (columnas + «Escribe tus datos» + teléfono) y ajustes de botones

Refactor del paso 1 del checkout y de los botones del carrito. El teléfono
pasa a ser un dato del pedido: formulario, mensaje de WhatsApp, API y base.

## Specs

### S1 · Columnas del paso 1
> "pasemos el notas para el local a la izquierda y los datos a la derecha y ponle un escribe tus datos"

- **Izquierda:** el selector Delivery/Retiro (igual que ahora) y, debajo, el
  bloque **«Nota para el local (opcional)»** con su textarea.
- **Derecha:** título **«Escribe tus datos»**, y debajo **«Tu nombre
  (obligatorio)»**, **«Dirección (obligatorio)»** (sólo en delivery, con su
  ayuda de Google Maps) y **«Teléfono (obligatorio)»**.
- Actualizar el comentario del componente que describe el layout actual.

### S2 · Teléfono como dato del pedido
> "tambien agrega el input de enumero de telefono, agregalo a la DB tambien de ser necesario"

- `DatosPedido` gana `telefono: string`.
- Input `type="tel"` (`campoTelefono`, `autocomplete="tel"`, `inputmode="tel"`,
  placeholder `Ej.: 0412 123 4567`), etiqueta **«Teléfono (obligatorio)»**.
- Validación en el paso 1: vacío → aviso con foco en el campo; se aceptan
  dígitos con espacios, `+`, `-` y paréntesis, **mínimo 7 dígitos**.
- El mensaje de WhatsApp lleva la línea **`Teléfono: {telefono}`** justo
  después de **`Cliente:`**.
- `POST /api/pedido` exige `telefono` (400 `motivo:'telefono'` si falta o no
  es válido), lo valida en el servidor y lo guarda en la fila.
- Base: la tabla necesita la columna — se entrega el `ALTER TABLE` para que
  el usuario lo corra en el SQL Editor de Supabase. La factura **no** muestra
  el teléfono (fuera de alcance).

### S3 · Botones del carrito
> "no seas cochino y metele margin al boton … pegado a la modal" · "en vez de tu pedido pon solo la bolsita y el numero porque aqui arriba ya lo tenemos" · "quita rounded a ese boton … blanco no amarrillo que se ve feo"

- **Gatillo flotante:** desaparece el texto **«Tu pedido»** — sólo la bolsita
  y el contador (arriba ya está el botón con texto). Se quita también la regla
  que lo ocultaba en pantallas chicas.
- **Forma:** píldora (`border-radius: 999px`), igual que el botón del navbar
  — decisión del usuario en el Q&A, pese a «quítale rounded» inicial.
- **Contador blanco en los dos:** el del navbar deja el amarillo y pasa a
  blanco; el flotante ya es blanco.
- **Pie del checkout:** el botón «Continuar» queda pegado a la modal — se le
  da margen/padding sin romper el pie de dos columnas ni sus media queries.

## Tasks
- T1 · S1–S2 · src: columnas del paso 1, campo teléfono, `DatosPedido`,
  validación, mensaje de WhatsApp y `POST /api/pedido` — commit: `451d5b8`
- T2 · S2 · tests: `test/verificar.js` y `test/api-servidor.js` (campos, pins
  del mensaje, `motivo:'telefono'`) + `ALTER TABLE` para el usuario — commit: `451d5b8`
- T3 · S3 · src/styles + src/components/islas/Pedido.tsx: gatillo sin texto,
  píldora, contador blanco y margen del «Continuar» — commit: `451d5b8`
- T4 · Verificación: `npm run typecheck`, `npm run build`, `npm test`,
  `npm run test:api`, `npm run test:coherencia`, `npm run test:home` + commit y
  push a `main` — commit: `451d5b8`

## Log
- L1 · **Petición (verbatim):** "bien quedo perfecta solo un pequeño ajsute mas [Image #1] pasemos el notas para el local a la izquierda y los datos a la derecha y ponle un escribe tus datos , tambien agrega el input de enumero de telefono, agregalo a la DB tambien de ser necesario y mira esto [Image #2] no seas cochino y metele margin al boton no seas asi cmo lo vas a dejar pegado a la modal del resto todo perfecto ah bueno y aqui [Image #3] en ves de tu pedido pon solo la bolsita y el numero porque aqui arriba ya lo tenemos [Image #4] y ojo quitale rounded a ese boton no me gusta pon igaul que como esta aqui [Image #5] y blanco no amarrillo que se ve feo y no se si los ultimos cambios estan ya subidos asi que arreglemos esto, comiteemos y push con eso a la rama main , ojo todo debe estar alineado a la rama main ya sin features por fuera o stageados" + 5 imágenes (paso 1 del checkout, pie con «Continuar» pegado, gatillo flotante, botón del navbar).
- L2 · **Q&A del usuario (4 preguntas):** forma del gatillo → **«Mismo que el de arriba (píldora)»**; contador → **«Blanco en los dos»**; teléfono → **«Obligatorio»**; ramas → **«Bórralas (local y remota)»** (`flujo-compra`, `refactor/interfaz-referencia`).
- L3 · **Entregado y subido (`451d5b8` en `main`):** `npm run typecheck` ✅ · `npm test` **235/235** · `test:api` **39/39** · `test:coherencia` **8/8** · `test:home` **48/51** (las 3 fallas son previas, reproducidas en worktree limpio de `7d433b9`). La fase 1 en teléfono desbordaba 42px tras ganar el titular y el teléfono: se compactó el espaciado (no los campos) en `ui.css` hasta `scrollCuerpo === 0`. Ramas `flujo-compra` y `refactor/interfaz-referencia` borradas en local y en GitHub; `main` sincronizada con `origin/main`, sin nada en staging ni stash. **Pendiente del usuario:** correr en el SQL Editor de Supabase `alter table public.transacciones add column telefono text;`.
