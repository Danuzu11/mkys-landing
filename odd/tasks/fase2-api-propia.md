# Fase 2 — API propia: Supabase invisible al navegador y cálculo server-side

Objetivo: mover todos los fetchs de Supabase detrás de endpoints de Astro (mismo dominio),
calcular precios y stock en el servidor y eliminar las credenciales del navegador.
Rama: `main` — commits por fase, sin push hasta confirmación del usuario (workflow de `factura-online`).
Runner (en serie, PowerShell sin `&&`): `npm run typecheck` → `npm run build` → `npm test` → `npm run test:api` → `npm run test:home` → `npm run test:coherencia`.

## Specs

### S1 — Ocultamiento total de la infraestructura
Cita: "las reglas de los fecths infra y que usamos supabase debe quedar OCULTO o por lo menos para la mayroia del mundo"
Cita: "entre mas oculto este todo mejor"
- El navegador no realiza ninguna petición a `*.supabase.co`.
- Ni la clave anon ni la URL de Supabase aparecen en el bundle ni en `env.js`.
- Ninguna ruta `/rest/v1`, `/storage/v1`, `/functions/v1` se ve en la red del cliente.
Checks: suite con mock de `/api`, grep sobre `dist/`, prueba de red manual.

### S2 — El servidor es el dueño del precio
Cita: "simulemos un backend que haga el caclulo sin tener peligro que me hagan la clasica de editar el html"
- `POST /api/pedido` ignora cualquier precio o total enviado por el cliente.
- Total, stock y mensaje de WhatsApp salen de la respuesta del servidor.
Checks: test "precio manipulado no pasa" (RED → GREEN).

### S3 — Tabla `productos` con el inventario ficticio
Cita: "ya crea tablas y emepcemos a llenarlas"
Cita: "el inventario es ficticio"
- Tabla `productos`: `id text PK` (ids cortos del JSON: `c1`, `v1`… — **no uuid**), `nombre`, `cat`, `precio numeric ≥ 0`, `unidad`, `stock int ≥ 0`.
- RLS habilitado + policy `SELECT TO anon` (catálogo público: los precios ya se muestran en la página).
- Sin GRANT de escritura para `anon`/`authenticated`.
- Seed = los **16** productos de `src/data/catalogo.json`.
- Probes: anon lee 16 filas; anon no INSERT/UPDATE/DELETE/TRUNCATE; HTTP `GET /rest/v1/productos` → 200 con 16; `POST` → 4xx.
Checks: probes SQL (rol) + HTTP con clave anon.

### S4 — Variables de entorno: sólo las dos de siempre
Cita: "dime si tengo que agregar el nombre del butcket al .env para traerme el bucket y que mas y como agregarlo"
Respuesta incorporada al alcance:
- El nombre del bucket **NO** va a `.env` (no es secreto; el bucket `capturas-pago` ya existe desde la Fase 1).
- Sólo `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY`, ahora leídas **sólo por el servidor**.
- `SUPABASE_SERVICE_KEY` **no** entra a Dokploy (la service role vive en los secretos de Supabase, la usa la Edge Function `factura`).
- `env.js` queda fuera del flujo: `scripts/env.mjs`, `docker/40-mkys-env.sh` y su carga en `<head>`.
Checks: grep de credenciales sobre `dist/` → cero; build verde.

### S5 — Límite de tasa contra scripts
Cita: "me hacen mil pedido insertandome un script"
- Más de N `POST /api/pedido` por IP en la ventana → 429.
- Límite en memoria (contenedor único), sin servicios nuevos.
Checks: test de rate limit.

### S6 — Sin complejidad de más; comportamiento existente conservado
Cita: "ente mas seguridad sin complejiodad tengamos mejor"
- Sin servicios nuevos ni secrets nuevos en Dokploy.
- Se conservan: idempotencia en `localStorage`, guard de carrito vacío, alertas en modal `<dialog>`, envío por `wa.me` (nunca `navigator.share`), 404/410 en `/factura/`.
Checks: suite adaptada al 100%.

### S7 — Deploy híbrido
Cita: "creemos el plan de la fase 2 completa para implementar y luego empezar a alinear todo"
- `@astrojs/node` (`mode: 'standalone'`) con `output: 'static'` y `export const prerender = false` sólo en `/api`.
- Las 3 páginas siguen pre-renderizadas en `dist/`.
- Dockerfile: etapa final `node:22-alpine` con `CMD ["node", "dist/server/entry.mjs"]` (documentado en `Dockerfile:13-17`); fuera `docker/40-mkys-env.sh`.
- Runner en serie verde al cierre.
Checks: typecheck, build, test, test:api, test:home, test:coherencia.

## Tasks

- T1 (S3) — Migración `fase2_catalogo_productos`: tabla, grants, RLS, seed de 16 filas + probes — inline — completada
- T2 (S2,S5) — Endpoints `src/pages/api/productos.ts`, `pedido.ts`, `factura.ts` con rate limit — inline — completada
- T3 (S7) — Adaptador `@astrojs/node` + etapa final del Dockerfile + raíz `dist/client` en la suite — inline — completada
- T4 (S1,S2) — Cliente sin `@supabase/supabase-js`: fetchs a `/api/*`, WhatsApp desde la respuesta — **delegada** — completada
- T5 (S4) — Eliminar `env.js` del flujo (`scripts/env.mjs`, `40-mkys-env.sh`, `<head>`) — inline — completada
- T6 (S1,S2,S5) — Pruebas: adaptar suite + precio manipulado + rate limit + foto inválida — inline — completada
- T7 (S4,S7) — Docs (`DEPLOY.md`, `DESIGN.md`, `PRODUCT.md`) y cierre — inline — completada
- T8 (S5,S2) — Correcciones de hallazgos de la revisión: XFF por último hop, guarda de Content-Length antes de `formData`, límite en `/api/factura` y `/api/productos`, query de catálogo compartida, formas de error unificadas, poda del Map, timeouts, stock agregado con ids repetidos — inline — completada
- T9 (S1,S2,S5,S6) — **Cambio de alcance + correcciones de cierre**: el catálogo vuelve a JSON local (sin fetch; endpoint `/api/productos` eliminado); Content-Length obligatorio en `/api/pedido` y `/api/factura` (411/413 antes de parsear, cubre chunked), validación de Origin, link desde la URL de la petición, upstreams a5s, logging mínimo en fallos; tests: contrato real de `/api/factura`, chunked→411, presupuesto exacto del429, mensaje real completo, fallback S6 sin link — inline — pendiente

Ruta declarada: T1-T3 y T5-T8 **inline**; **T4 delegada a `gentle-ai-worker`** — disparador: **backstop de contexto de sesión** (la sesión superó el advisory de ~150k tras el ciclo de revisión de4 lentes + refuter + abandono). Cadena secuencial con contrato compartido (T4 consume el contrato de T2; T6 depende de T2 y de T8); sin unidades independientes que justifiquen paralelismo.

## Log

L1 (2026-12-04) — Solicitud original: "perfecto ente mas seguridad sin complejiodad tengamos mejor, creemos el plan de la fase 2 completa para implementar y luego empezar a alinear todo, como tienes el MCP de supabase ya crea tablas y emepcemos a llenarlas y dime si tengo que agregar el nombre del butcket al .env para traerme el bucket y que mas y como agregarlo — solo con esto por ahora el inventario es ficticio PERO simulemos un backend que haga el caclulo sin tener peligro que me hagan la clasica de editar el html"

L2 (2026-12-04) — Aprobación del plan completo: "hermoso vamos a ello"

L3 (2026-12-04) — Decisiones del plan: API propia en endpoints Astro + `@astrojs/node` híbrido; el servidor usa la clave anon (RLS queda como segunda puerta); la Edge Function `factura` se llama desde el servidor (service role fuera de Dokploy); rate limit por IP en memoria; el nombre del bucket NO va a `.env`; seed desde `src/data/catalogo.json` (16 productos, ids de texto corto → PK `text`, no uuid).

L4 (2026-12-04) — T1 completada. RED observado (`tabla_existe: false`); migración `fase2_catalogo_productos` aplicada vía MCP (`success: true`): tabla `productos` + RLS + policy `catalogo_publico_select` + grants de sólo lectura + seed de 16 filas + `notify pgrst`. Probes GREEN: `anon` lee 16 filas; `anon` insert → 42501; privilegios select=true / insert=update=delete=truncate=false; `GET /rest/v1/productos` → 200 con 16 ids; `POST` → 401 (42501); advisor de seguridad sin hallazgos nuevos de `productos` (los 4 existentes son del cron preexistente que el usuario pidió dejar quieto).

L5 (2026-12-04) — T3 completada, **antes que T2** porque `prerender = false` exige el adaptador. `@astrojs/node@11.1.14` + `adapter: node({ mode: 'standalone' })` con `output: 'static'` (modo híbrido). Build verde: 3 páginas pre-renderizadas + `dist/server/entry.mjs`; layout nuevo `dist/client` + `dist/server`. Dockerfile reescrito a etapa `node:22-alpine` (runtime lee `HOST=0.0.0.0` y `PORT=80`, copia `node_modules` y ejecuta el generador de `env.js` antes de `node dist/server/entry.mjs`); `docker/40-mkys-env.sh` apunta ahora a `/app/dist/client/env.js`. Raíz estática de los 5 tests → `dist/client`. Verificado con el adaptador: standalone lee `PORT`/`HOST` en runtime (Context7, fuente `standalone.ts`). Runner en serie: typecheck ✓, build ✓, **127/127**, **51/51**, **8/8**. Nota: el deploy funcional de `/api` recién opera cuando Dokploy corra la nueva imagen (no se pushea sin confirmación del usuario).

L6 (2026-12-04) — T2 completada. Endpoints `src/pages/api/{productos,pedido,factura}.ts` + `src/lib/api-servidor.ts` (cfg desde `process.env` en runtime, `ES_UUID_V4` estricto, rate limit en memoria 10/min por IP con XFF); `itemsParaGuardar` movido de `factura.ts` a `pedido.ts` (único hogar puro); migración `fase2_productos_orden` (columna `orden` + backfill 1..16 para conservar el orden del JSON — sin ella el orden habría cambiado a alfabético sin que nadie lo pidiera). Runner verde (127/127, 51/51, 8/8). **Smoke de punta a punta 9/9** contra Supabase real con el servidor standalone: A catálogo 16 en orden, B id inválido→400, C uuid inexistente→404 (Edge Function real), D sin forma→400, E no-imagen→400 tipo, F **429 en la 11ª petición**, G alta real→200 con `totalBs=890` **ignorando `total_bs=1` enviado** (S2: el precio lo manda la tabla) + mensaje y link del servidor, H stock→400 con el mensaje del servidor; la segunda corrida de G reutilizó el mismo uuid (idempotencia entre procesos). Limpieza: fila borrada (0 facturas); **objeto de prueba `3f1c9a24-7b6e-4d21-9c88-2a5e0f6b1d90.png` queda en el bucket** — el borrado SQL directo lo bloquea el trigger `storage.protect_delete` (borrado sólo vía Storage API con service role; el usuario lo borra desde el dashboard). El smoke vive en el temp (no se commitea: escribe en prod y T6 lo reemplazará con mock hermético).

L7 (2026-12-05) — **Revisión nativa de la rebanada T1-T3** (consent `granted` del usuario):4 lentes admitidos (`rart1_4f89f85a` risk, `rart1_1e32711e` resilience, `rart1_2f60c890` readability, `rart1_e39f84b3` reliability). Hallazgos: **CRITICAL XFF** (`ipDe()` lee la primera IP del `X-Forwarded-For`, spoofeable → el429 anti-script de S5 sería evadible — corroborado por el refuter), **BLOCKER** tests del contrato nuevo sin cubrir = T6 (corroborado), BLOCKER de observabilidad `R4-SILENT` (**refutado**: los specs no pedían logging y el error sí llega al cliente como502), warnings: Map sin poda, fetchs sin timeout, `/api/factura` y `/api/productos` sin límite, query de catálogo duplicada, formas de error inconsistentes, límites sin nombrar, puntero `Dockerfile:13-17` obsoleto en S7. El refuter corrió (4 corroborados/1 refutado) pero **su envío quedó bloqueado**: `capture-refuter` rechaza a `opencode` en todos los modos (*"no Go-owned role capture contract"*) y el hook de OpenCode falla con `provider_failed` — fallo del runtime cliente, **no** es defecto Gentle AI (sin handoff). Tras4 sondas acotadas del formato de sobre del transporte (binario Go), decisión del usuario: **abandonar y re-revisar al cierre de la feature**. Abandono aplicado (`reason=operator_disposition`, `actor=opencode-orchestrator`, récord `review-reclaim-record/v1` commiteado, linaje en cuarentena). Los hallazgos se aplican en T6 (tests) y la nueva **T8** (correcciones del servidor). Orden ajustado: T4 → T5 → T8 → T6 → T7, para que los tests pinen el comportamiento ya corregido.

L8 (2026-12-05) — **T4 completada (delegada a `gentle-ai-worker` por backstop de contexto)**. Cliente sin `@supabase/supabase-js`: `factura.ts` envía `POST /api/pedido` (sólo intención en FormData; nunca lanza; tope 15 s; éxito → `link`+`mensaje` del servidor), `Pago.tsx` usa la respuesta del servidor en 200 y en cualquier fallo arma el mensaje local **sin link** (el pedido siempre sale por `wa.me`), `Factura.tsx` → `POST /api/factura` con el mapeo 404/410/!ok/ok, `catalogo.ts` → `GET /api/productos`. Suite migrada de `https://sb.test` a `page.route('**/api/**')` con servidor-mock que calcula total y mensaje **desde `catalogo.json`** (las aserciones existentes conservan sus números exactos). **RED observado**:9 fallas reales antes de implementar; **GREEN**: `npm test` **130/130** (+3 aserciones nuevas de S2: sólo-intención, sin-precios, idempotencia `ok:true`). Corrección del padre: la superficie de T4 excluyó por error `test/verificar-home.js`, que también visita `/tienda/` y registró `404 /api/productos` (50/51) — mock añadido por el padre (51/51 restaurado). Diferencial: sólo cambiaron los checks apuntados por T4. Runner completo verde: typecheck, build, **130/130**, **51/51**, **8/8**; suplementarios `contraste.js` y `diagnostico.js` también en verde. `dist/client` sin rastros de `supabase.co` salvo `env.js` (lo elimina T5). Assess RDD tras el commit `d9a21da`: `high / review_due` (señales `process_boundary`+`shell_source` del Dockerfile,20 paths/928 líneas) — **revisión diferida al cierre por decisión del usuario** (L7).

L9 (2026-12-05) — **T5 completada (S4): `env.js` fuera de todo el flujo.** Fuera: el `<script src="/env.js">` de `src/layouts/Base.astro`, `scripts/env.mjs` + hooks `predev`/`prebuild` de `package.json`, `docker/40-mkys-env.sh` (el Dockerfile queda con `CMD ["node", "dist/server/entry.mjs"]` sin generador), `src/lib/supabase.ts` (sin importadores desde T4), el `public/env.js` generado por builds previos, el mock de `/env.js` de la suite (reemplazado por un **guard S1**: `page.route('https://*.supabase.co/**')` contesta 500 → cualquier regresión cae en "peticiones rotas"), la entrada obsoleta de `.gitignore`, y `npm uninstall @supabase/supabase-js` (13 paquetes fuera). **S1 verificado con barrido**: `dist/client` con **cero** rastros de `supabase.co`/JWT/`__MKYS`/`@supabase`; `dist/server/entry.mjs` sí serializa URL+clave desde el `.env` local (comportamiento de env de Astro en build) — en producción el build de Dokploy **no tiene `.env`** (`.dockerignore` lo excluye) y los endpoints leen `process.env` en runtime, así que la imagen desplegada queda limpia y la rotación de credenciales sigue funcionando por Dokploy. Runner verde: typecheck, build, **130/130**, **51/51**, **8/8**.

L10 (2026-12-05) — **T8 completada: las correcciones de los hallazgos de la revisión.** En `src/lib/api-servidor.ts`: **XFF por último salto** (el que Traefik añade — el primero era spoofable y evadía el 429: CRITICAL R1/R3/R4-XFF; sin cabeceras manda el socket), **poda del Map** como máximo una vez por ventana (R4-MAP), `encabezados()` y `traerCatalogo()` compartidos (`CONSULTA_CATALOGO` única — R2-duplicated-catalog-query), `fetchConTope` con `AbortSignal.timeout(10s)` en todos los upstreams (R4-TIMEOUT). En `pedido.ts`: **guarda de `Content-Length` → 413 antes de `formData()`** (R4-BODY-BUFFER), límites con nombre (`TOPE_RENGLONES`, `TOPE_VALOR`, `TOPE_NOMBRE` — R2-UNNAMED-LIMITS), **stock AGREGADO por producto** con `kilosDe` (varios renglones del mismo id se exigen juntos — R3-items-duplicados del lente duplicado), claves de límite por recurso (`pedido:`/`factura:`/`productos:`). En `productos.ts` y `factura.ts`: **límite60/min por IP** (R4-FACTURA-NO-LIMIT/R3-unlimited-read-proxy) y formas de error unificadas a `{ok:false, motivo}` (R2-DUAL-ERROR-ENVELOPE). **NO se aplicó** el hallazgo de observabilidad (R4-SILENT — refutado por el refuter). Verificación: runner verde (typecheck, build, **130/130**, **51/51**, **8/8**) + **smoke de punta a punta 9/9** contra Supabase real con el servidor nuevo (XFF aisló por escenario, 429 en la 11ª, stock agregado → 400 con el mensaje del servidor, alta con `totalBs=890` ignorando `total_bs=1`); fila de prueba borrada (0 facturas; el objeto `3f1c9a24…png` sigue en el bucket para borrar desde el dashboard).

L11 (2026-12-05) — **T6 completada: suite hermética del servidor `test/api-servidor.js` (script `test:api`).** Levanta `dist/server/entry.mjs` real contra un **Supabase simulado en el propio proceso** (nunca toca el proyecto real) y pina10 comprobaciones: (1) `total_bs` manipulado → el servidor calcula890 y la fila guardada lleva890; (2) el mensaje del servidor lleva el total calculado; (3) idempotencia del servidor (23505 → `ok:true` sin duplicar); (4) **429 en la11ª con el mismo ÚLTIMO salto** del XFF; (5) **un primer salto falsificado NO abre cubo nuevo** (pin del fix XFF de T8 — este check habría fallado contra el código previo); (6) no-imagen → 400 `tipo`; (7) cuerpo de11 MB → **413 antes de parsear**; (8) archivo de10.5 MB → 400 `peso` después de parsear; (9) stock agregado (2+2 contra stock3) → 400 `stock`; (10) **barrido S1 de `dist/client`:0 credenciales**. Excepción RED declarada: los tests pinan comportamiento ya implementado en T2/T8 (regresión); la primera corrida dio8/9 por una expectativa equivocada del propio test (esperaba400 y el guard de T8 daba413) — se corrigió la expectativa, no el código. Runner completo: typecheck, build, **130/130**, **10/10**, **51/51**, **8/8**.

L12 (2026-12-05) — **T7 completada: docs y cierre de la feature.** `DEPLOY.md` reescrito para la Fase 2 (runtime Node con `HOST/PORT`, variables **sólo servidor**, arquitectura de los tres endpoints con sus límites, build local con `-e`, runner con `test:api`; fuera las secciones de nginx/`env.js`/`scripts/env.mjs` y la "ruta que NO se tomó" — ya se tomó). `DESIGN.md:335` actualizado (la isla de factura habla con `/api/factura`, no con `window.__MKYS`/Edge Function directa). `PRODUCT.md` sin referencias obsoletas (verificado por grep). **Fix de DX verificado empíricamente**: `astro dev` no populate `process.env` desde `.env` → `cfgServidor()` ahora cae a `import.meta.env` (sólo en código de servidor): probe en dev pasó de `500 sin-config` a **200 con el catálogo**; en producción manda `process.env` (Dokploy) y el fallback queda `undefined` sin `.env` de build. Bitácora actualizada (runner final con `test:api`). Cierre: **8 commits** en `main` sin push (`1130c95`, `033cac6`, `feedb24`, `d9a21da`, `3ac6630`, `fe93254`, `84173f7`, + el de T7); estado de la base:0 facturas,1 objeto de prueba en el bucket (borrar desde el dashboard: `3f1c9a24-7b6e-4d21-9c88-2a5e0f6b1d90.png`),16 productos,3 policies,1 Edge Function.

L13 (2026-12-05) — **Cambio de alcance del usuario (verbatim):** "el catalogo sera un mock todavia no usaremos la api ams que para guardar captures, del resto arreglemos todo lo que falte y ve comiteando". Consecuencias: (1) `cargarCatalogo()` vuelve al JSON local — resuelve el BLOCKER R3-CATALOG-NOCONFIG (la tienda sin credenciales volvía a no renderizar) y el WARNING R4-CATALOG-NO-FALLBACK; el endpoint `/api/productos` queda **eliminado** (sin uso, sin test — resuelve media parte de R3-ENDPOINTS-UNTESTED); la **autoridad de precios en el servidor se mantiene** (S2: `/api/pedido` sigue calculando contra la tabla `productos`, hoy sembrada con el mismo JSON — si el JSON y la DB divergen después, gana la DB; anotado como estado conocido). (2) La revisión de cierre se **abandonó** antes de arreglar (3/4 lentes capturados: risk/resilience/reliability; `rart1_db605e7d…`, `rart1_dcecbf08…`, `rart1_7da5f6ff…`; readability descartada; récord `review-reclaim-record/v1`, linaje `review-b4be4f06b8b70f2f` en cuarentena) — el candidato congelado ya va a cambiar con los arreglos y la revisión se reabre al nuevo cierre. Hallazgos a arreglar en T9: **CRITICAL chunked** (×3 lentes — Content-Length ausente/no-numérico cae al `formData()` sin tope → se exige CL con411), `/api/factura` sin tope de cuerpo (guarda idéntica, JSON ≤4KB), link derivado del header `Origin` (se deriva de la URL de la petición), POST cross-origin sin validar Origin (403 si Origin ≠ Host), timeouts serie30s vs15s del cliente (10s→5s), logging mínimo en502 (console.error), tests faltantes: contrato real de `/api/factura`, chunked→411, presupuesto exacto del429 (no "algún429 en11"), mensaje real completo, fallback S6 sin link, `sin-config`→500. Descartado por refutación previa: observabilidad completa (R4-SILENT).
