# Migración de mkys.html a Astro + Preact + Nano Stores

- **Objetivo**: llevar la landing del Bodegón MYKS de un HTML monolítico a Astro con islas Preact y Nano Stores, sin romper los estilos definidos ni la coherencia de los datos del carrito; Fase 1 solo front, Fase 2 Supabase.
- **Rama**: `master` (sin remoto) · **Delivery strategy**: `exception-ok` (sin PR: repositorio local, commits por fase).
- **Test runner**: `node test/verificar.js` → gate de regresión (hoy: 45/45 en el baseline `7ff2853`).

## Specs

### S1 — Preservación visual (no romper los estilos ya definidos)
La migración conserva el mundo visual "Rótulo de almacén" sin cambios: tokens `--papel`, `--tinta`, `--sello`, `--grano`, roles tipográficos (Anton ≥30px, etiquetas a Atkinson 700), y las animaciones existentes (cargador de puertas, `.sello-marca.puesto`, `.abierto` del panel).
- Aceptación: los 45 checks de `test/verificar.js` en verde tras cada paso, y las capturas base de `.impeccable/review/` siguen coincidiendo en estructura y estilo.
- Verificación: `node test/verificar.js`.

### S2 — Coherencia de datos del carrito
La clave de `localStorage` sigue siendo exactamente `"myks-carrito"` y su forma sigue siendo `{ [id]: {modo:"peso"|"monto"|"unidad", valor:number} }`, con la migración del formato legado (número suelto) intacta. Un carrito guardado antes de la migración debe seguir funcionando después.
- Aceptación: F5 conserva el carrito; el formato legado se lee sin pérdida.
- Verificación: checks del gate + prueba manual con un carrito pre-existente en `localStorage`.

### S3 — Stack acordado: Astro + Preact + Nano Stores
Astro genera el HTML estático; solo 3 bloques son islas Preact: `Badge` (`client:load`), `Catalogo` (`client:visible`), `Pedido` (`client:load`). El estado compartido vive en módulos de `src/stores/*` (Nano Stores) que las 3 islas importan del mismo chunk. El cargador y las secciones siguen siendo `.astro` puros (vanilla, un solo escritor por nodo).
- Aceptación: agregar un producto actualiza a la vez badge del header y panel, sin recargar; ninguna delegación global en `document` queda en el código de las islas.

### S4 — Fase 1: solo front, sin DB
El catálogo sale de `src/data/catalogo.json` a través de `lib/catalogo.ts` con firma `cargarCatalogo(): Promise<Producto[]>` (async desde el día uno). `productos$` y `estadoCatalogo$` modelan `cargando | listo | error` aunque hoy cargue síncrono.
- Aceptación: los 16 productos, precios, unidades, stock y categorías son idénticos a los del array `CATALOGO` de `mkys.html`.

### S5 — Costura para Supabase (definida ahora, implementada en Fase 2)
El único archivo que cambia al migrar la data es `src/lib/catalogo.ts`. La Fase 2 agrega `supabase/schema.sql` con RLS (lectura pública de `productos`, sin policy de select para anon en `pedidos`), `POST /api/orders` con `prerender = false` que recalcula precios en servidor, y Docker multi-stage con `@astrojs/node`.
- Aceptación (Fase 2): editar un precio en Supabase se refleja en <1s; la orden queda `pending` antes de abrir WhatsApp; `SUPABASE_SERVICE_KEY` no aparece en el bundle ni en el HTML.

### S6 — Commit por fase
Cada fase de este documento cierra con su propio commit Conventional Commit, con tests y docs junto al comportamiento. Sin `Co-Authored-By` ni atribución a IA.

### S7 — Sin optimización en la Fase 1
No se agrega SSR en el HTML, ni API, ni webhook, ni `<ClientRouter/>`, ni reescritura de estilos. La optimización y la extensión se piden aparte.

### S8 — Despliegue (VPS con Dokploy)

El repositorio se sube a `https://github.com/Danuzu11/mkys-landing.git` y se despliega con Dokploy desde un `Dockerfile` multi-stage (build con `node:22-alpine`, runtime con `nginx:stable-alpine`, puerto 80). Ningún secreto va al repositorio ni al contexto de build: `.env*` está en `.gitignore` y en `.dockerignore`. La configuración que falta se inyecta en runtime (`docker/40-mkys-env.sh` → `/env.js`), así se cambia en Dokploy **sin reconstruir**.
- Aceptación: `docker build` exitoso; el contenedor sirve la landing con el gate completo (47/47) y `/env.js` refleja las variables del entorno; el escaneo de secretos del árbol trackeado no arroja hallazgos.

## Tasks

| ID | Spec | Ruta | Estado | Commit |
|----|------|------|--------|--------|
| T0 | S1 | inline | done | `7ff2853` baseline (45/45) |
| T1 | S6 | inline | done | — estructura Astro + Preact + Nano Stores (6 dependencias) |
| T2 | S1 | inline | done | — CSS partido en `src/styles/*.css` (5 archivos) |
| T3 | S1 | inline | done | — `index.astro` + 9 componentes + 3 scripts `is:inline` |
| T4 | S2, S4 | inline | done | — `tipos.ts`, `data/catalogo.json` (16 productos), `lib/catalogo.ts` async |
| T5 | S3 | inline | done | — stores `carrito$`, `productos$`, `panel$`, `borradores$` + acciones |
| T6 | S3 | inline | done | — islas `ControlMonto`, `Catalogo`, `BotonPedido` |
| T7 | S3 | inline | done | — isla `Pedido` (panel, talonario, form, WhatsApp); borrado `public/js/app.js` |
| T8 | S3, S1 | inline | done | — valores estáticos de `CONFIG` renderizados en el build; `Donde`/`Pie` con su propio script |
| T9 | S1 | inline | done | — verificación completa (ver E3) |
| F2 | S5 | inline | pending | — |
| T10 | S8 | inline | done | — Dockerfile + .dockerignore + `env.js` runtime + `DEPLOY.md` + rama `main` |

Ruta justificada: todas las tareas son escritura de una unidad entendida en un árbol ya mapeado, con gate de regresión propio → escritura inline (sin trigger de delegación). Los estados se cierran con observación, nunca por intención.

### Contrato de edición de la Fase 1

- Un nodo, un escritor. Cargador y secciones son `.astro` puros; dentro de `Catalogo.tsx`/`Pedido.tsx` sólo escribe Preact.
- Único oyente de mando documental: el de la isla `Pedido` (`[data-abrir-pedido]` y `Escape`), porque el botón del nav del rótulo sigue siendo HTML estático. `abrirPanel()` es idempotente.
- Ninguna mutación directa a `$.set()` desde componentes: sólo acciones.
- Sin `<ClientRouter/>`, sin SSR en el HTML, sin API, sin webhook.

## Log

- **L1** (petición original, verbatim): "tueve una discusion con gemini del stack a usar ... Quiero evaluar la viabilidad técnica de migrar/montar nuestro HTML, CSS y animaciones existentes sobre **Astro** (usando islas interactivas ligeras con Preact/React y **Nano Stores** para el carrito) en lugar de usar Next.js u otro meta-framework pesado ... No me des teoría genérica ni me sugieras cambiar a Next.js. Sé directo, evalúa la viabilidad de esta arquitectura para nuestro caso exacto y dame un plan de implementación paso a paso. o que opinarias para migarr todo lo que tenemos a un stack TENIENDO EN CUENTA que lo moveremos a un VPS dockerizado"
- **L2** (decisión de stack): "usa lo que creas mejor y sea mas rapido en terminos de rendimiento asi que usemos preact + nano stores PERO explicamelos primero que hace y cual es el plan final no optimizacion POR AHORA seguiremos usando solo front, y luego migraremos a supabase TODA la data necesaria pero por ahora dbemos definir bien como funcionara esta store"
- **L3** (aprobación del diseño de store): "ah listo asi si , PERFECTO integremos esto ya , dame denuevo el plan final de integracion front y el plan futuro para migrar a supabase"
- **L4** (autorización de implementación): "hermoso recuerda no romper los estilos que ya definimos y la coherencia de los datos en la migracion a astro, solo editamos para la optimizacion y extension , con eso dicho vamos a ello fase a fase tiene su propio commit"
- **E1** (evidencia baseline): `7ff2853` — `node test/verificar.js` → **45/45 OK**. El archivo es UTF-8 sin BOM; el mojibake en consola es solo decodificación ANSI de PowerShell 5.1.
- **E2** (auditoría previa): 0 `IntersectionObserver` en `mkys.html`; animaciones 100% CSS keyframes por toggle de clases + `rAF` del loader. 3 `<script>` (937 fuentes/listo, 993 loader, 1407 app).
- **E3** (verificación de Fase 1, todo observado):
  - `npx tsc --noEmit` → 0 errores.
  - `npm run build` → 1 página, 947 ms.
  - `node test/verificar.js --dist` → **45/45 comprobaciones OK**.
  - `node test/verificar.js` (mkys.html original) → **45/45** → el gate original sigue intacto.
  - Comparador de estilos (32 selectores × 22 propiedades + 6 cajas, original vs build): **SIN DIFERENCIAS**; `astro-island` tiene `display: contents` (no altera el layout).
  - Test S2 de coherencia de datos (scratch en temp, 8 checks): formato vigente, migración del formato legado (número suelto), modo monto, ids muertos fuera, total recalculado, F5 → **8/8 OK**.
  - Estructura: el `aside` nace con `inert`, el fondo con `hidden`, la fila de horarios no nace oculta, RIF/horarios/pago renderizados en el build, sprite íntegro, sin `app.js`.
  - La store persistente del carrito vive en **un solo chunk** (`jsxRuntime.*.js`): las 3 islas comparten instancia.
- **E4** (decisiones técnicas de la Fase 1):
  - `client:load` también para `Catalogo`: con `client:visible` los tiles no se hidratarían hasta scrollear y el gate (y un usuario con JS que llega directo a `#precios`) se quedaría sin catálogo.
  - El script de arranque va como `<script is:inline>`: corre antes del primer pintado y no se convierte en módulo diferido (si no, `DOMContentLoaded` ya habría disparado y el cargador quedaría pegado).
  - Las 6 rutas de `url()` de fuentes pasaron a absolutas (`/assets/fonts/...`): CSS empaquetado se sirve desde `/_astro/`, las relativas se romperían.
  - El botón del nav del rótulo conserva `data-abrir-pedido` y lo atiende el oyente único de la isla `Pedido`.
  - `Donde.astro` y `Pie.astro` renderizan `CONFIG` en el build (cero JS para RIF/horarios/pago/wa.me); el año se calcula en el cliente para no quedar congelado.
  - Sólo el comprobante (`#comprobante`) se escribe imperativamente desde la isla: nodo fuera del árbol de Preact, un solo escritor.
- **E5** (commit de Fase 1): `1533e08` — 42 archivos, +8267/−19 en `src/`. Evaluación RDD posterior: `risk: medium`, `review_due: false` (`under_budget`) → queda pendiente en el presupuesto de la tajada.
- **E6** (limpieza): `dist/` y `.astro/` entran al `.gitignore` (artefactos de build); `public/` sí va al repo porque es lo que se sirve.
- **E7** (verificación independiente + corrección): `gentle-ai-verify` ejecutó los 8 puntos sobre `1533e08`. Confirmó que el gate no fue debilitado (46 `check(` en `7ff2853` y en `1533e08`, 4 `timeout:` en ambos) y halló **1 blocker**: el botón del nav del rótulo perdía `aria-expanded` porque el script original lo sincronizaba en *todos* los `[data-abrir-pedido]` y la migración sólo lo hacía en las islas. El gate no lo cubría (sólo afirmaba `.panel-gatillo`).
- **E8** (corrección, una sola tanda): `sincronizarGatillos()` en la isla `Pedido` vuelve a sincronizar todos los gatillos al abrir/cerrar; se suman **2 probes** al gate (`47/47`), se promueven a `test/` los dos gates que estaban en scratch (`coherencia-carrito.js`, `comparar-estilos.js`) y se añade `test:coherencia` / `test:estilos` a `package.json`.
- **E9** (batería tras la corrección): `tsc` 0 · `verificar.js` **47/47** · `verificar.js --dist` **47/47** · `coherencia-carrito.js` **8/8** · `comparar-estilos.js` **0 diferencias** · build OK.
- **E10** (desviación registrada): la Fase 1 queda en **dos commits** (`1533e08` + el `fix` de E8) en lugar de uno. El presupuesto de la fórmula "un commit por fase" cede ante la corrección que pidió el verificador: una corrección con su propio diff es más trazable que un amend silencioso.
- **E11** (despliegue verificado, no sólo escrito): `docker build -t mkys-landing:verify .` → **exit 0** (build en `node:22-alpine`, runtime `nginx:stable-alpine`, puerto 80). Con el contenedor levantado y `-e PUBLIC_SUPABASE_URL=https://ejemplo.supabase.co`: `GET /` 200 con la etiqueta `/env.js`; `/env.js` devuelve `{"supabaseUrl":"https://ejemplo.supabase.co",...}` → la inyección en runtime funciona; las 8 referencias del HTML devuelven 200; el CSS responde `text/css`, las fuentes `font/woff2`; una ruta inexistente da 404 (sin SPA fallback); el log confirma `[mkys] env.js escrito`.
- **E12** (gate de contenedor): `test/verificar.js` aprende `--url <base>` para probar un servidor ya levantado (su comportamiento por defecto no cambia). Resultado: **47/47 contra nginx en el contenedor**, además de 47/47 en la referencia y 47/47 en `--dist`.
- **E13** (secretos): los 62 archivos trackeados pasan el escaneo por patrones (claves JWT, private keys, tokens de GitHub, AWS, contraseñas duras, URLs con credenciales) → **sin hallazgos**. `git check-ignore` confirma que `.env`, `.env.local` y `.env.production` quedan fuera del repo mientras `.env.example` queda incluido (negación `!.env.example`). `.dockerignore` repite la exclusión para que los secretos tampoco entren en el contexto de build ni en la imagen.
- **E14** (rama): `master` → `main`, para que coincida con el default de GitHub y con lo que indica `DEPLOY.md`.
- **E15** (evaluación RDD por commit): `1533e08` → `risk medium`, `review_due false (under_budget)`; `ac6f983` → `risk medium`, `under_budget`; `4e406ed` → **`risk high`** (`process_boundary` + `shell_source` sobre `docker/40-mkys-env.sh`) → `review_due true (high_risk)`.
- **E16** (revisión nativa, **aprobada**): línea `review-a836101e496fae61`, 2 lentes (`review-risk` orden 0, `review-resilience` orden 1), presupuesto de corrección congelado en 93 líneas, consentimiento concedido por el usuario. Ambas capturas admitidas con `admission_decision: completed`. **0 blockers**, 5 hallazgos no bloqueantes. Estado `approved` y **autoridad quemada** (`consumed_revision sha256:13511c4a…`, envelope `gentle-ai.review-acknowledged/v1`, `authority: "burned"`). La revisión no autoriza ni bloquea la entrega: eso ya lo había decidido el usuario con el push.
- **E17** (verificador independiente del commit de despliegue): veredicto **`pass`**, 0 blockers, 3 advertencias; `Risk: item 5` (coincide con la línea declarada). Evidencia nueva: `docker build --no-cache` → 34,3 s; `find / -name '.env*'` en la imagen → vacío; `printf '%s'` con el valor como argumento protege contra inyección de formato; los 67 archivos trackeados escaneados con 0 hallazgos (cerró el hueco de mi escaneo previo de 62, que corría antes de los archivos nuevos).
- **E18** (backlog — hallazgos informativos de la revisión, **fuera** de esta fase por regla del usuario de "sin optimización por ahora"):
  1. `R1-ENVJS-UNESCAPED` (WARNING/risk) — escapar JSON de `PUBLIC_SUPABASE_*` en `docker/40-mkys-env.sh` antes de la Fase 2.
  2. `R4-render-blocking-envjs` (WARNING/resilience) — el `<script src="/env.js">` es bloqueante en el `head` y en Fase 1 nadie lo consume.
  3. `R4-release-gate` (WARNING/resilience) — el build de la imagen no ejecuta el gate 47/47, queda manual.
  4. `R4-rollback-doc` (SUGGESTION) — `DEPLOY.md` documenta sólo el despliegue hacia adelante, sin rollback.
  5. `R4-injection-fail-fatal` (SUGGESTION) — `set -eu` en el inyector hace fallar el arranque en vez de degradar al `env.js` vacío.
  6. `Cache-Control` ausente en `/env.js` (advertencia del verificador): podría servir una credencial vieja cacheada.
- **E19** (incidencia de proceso): los relays de revisor fallaron tres veces con `opencode_review_transport_relay_refused (reason: provider_failed)`; las tareas subyacentes corrieron igual y devolvieron las capturas por background, que se enlazaron con `capture-result --input`. La revisión se cerró sin reintentos ciegos: cada reintento pasó por el STATUS de la misma línea.
- **E20** (defecto CRITICAL verificado y corregido *después* del cierre de la revisión): una captura tardía de `resilience` (lanzamiento anterior al cierre) reportó `R4-URL-IGNORED` — `--url=<base>` y `--url` sin valor se ignoraban en silencio y la suite caía a la corrida local imprimiendo 47/47. **Reproducido antes de creerlo**: contra un puerto muerto, la forma con espacio fallaba (`ERR_UNSAFE_PORT`, exit ≠ 0) → la usada por mí y por el verificador sí era legítima; la forma `--url=http://localhost:1` **imprimía 47/47 con exit 0** → verde falso confirmado. Corrección: parseo estricto que acepta `--url <base>` y `--url=<base>`, rechaza valor ausente o que empiece por `-`, rechaza banderas desconocidas y anuncia el modo en cada corrida. Sondas negativas tras el arreglo: `--url=` → error de conexión (exit ≠ 0), `--url` → exit 2, `--disto` → exit 2. Batería: 47/47 en las tres modalidades, `tsc` 0, 8/8, 0 diferencias. El envelope de la revisión indica explícitamente que un hallazgo no la reabre: esto es trabajo normal posterior, no una corrección nativa.
- **P1** (riesgo conocido T3): los `<script>` de Astro son módulos diferidos → `DOMContentLoaded` ya disparó; usar guard de `readyState`.
