# Factura online en Supabase (sin PDF)

Objetivo: guardar cada compra en Supabase (fila + captura en bucket privado), darle al cliente
un link no adivinable en el WhatsApp que abre una "factura libro" virtual con la captura a la
izquierda y los productos a la derecha, con estado visible y link que se cierra al entregar.
Rama: main · Runner: `npm run build && npm run typecheck && npm test && npm run test:home && npm run test:coherencia`
Estrategia de entrega: commits por fase en main (workflow acordado con el usuario en la feature
tienda-pago-editar), sin push hasta su confirmación. Sin PRs.
Riesgo de la feature: item 2 (políticas RLS sobre fotos de pago y datos de clientes) → verificador
independiente al cierre.

## Specs

### S1 — Guardar la compra en Supabase
Cita: "guardemos la compra en una tabla donde este el cap etc y todo"
Cita: "necesitamos usar supabase butckets para manejar mejor este tema de las imagenes"
- Al enviar el pedido se sube la captura al bucket `capturas-pago` y se inserta la fila en `transacciones`.
- Idempotente: dos clics, dos cortes de red o dos pestañas con el mismo carrito → una sola fila y un solo objeto.
- Si Supabase falla, el pedido **igual sale por WhatsApp** (el flujo actual no se rompe).

### S2 — Factura virtual tipo libro, sin PDF
Cita: "no generaremos pdf solo ahs una facutra virtual tipo libro donde salga el cap a la izquierda y los productos que compro"
- Página `/factura/` con dos columnas en escritorio: captura a la izquierda, productos a la derecha; apilado en móvil.
- No se genera ningún PDF.

### S3 — Estados y cierre del link
Cita: "recuerda poner un sta5tus de en proceso y entregado ya que la factura el cliente debe ver si su pedido esta listo o no cuando quiera"
Cita: "una ves entregada la factura listo el link se cierra y ya no se ve la factura"
- Estados: `pendiente` → `en_proceso` → `listo` → `entregado`, más `rechazado`.
- Mientras esté `pendiente`/`en_proceso`/`listo` el link responde200 y el cliente ve el estado.
- En `entregado` o `rechazado` el link responde **410** y la página dice que ya no está disponible.

### S4 — Link en WhatsApp, id no adivinable, idempotencia
Cita: "entonces que veremos en el whatsapp el link para ver su factura online OJO debe ser un codigo UID o algo asi encriptado el id de las facturas para que un toche no se ponga buscar facturas debemos hgarantizar idempotencia y seguridad"
- El mensaje de WhatsApp incluye `…/factura/?i=<uuid v4>`.
- uuid v4 (122 bits): no se adivina y no existe ningún endpoint que liste facturas.
- El id se genera una vez por carrito y se reutiliza en todos los reintentos.

### S5 — RLS y bucket privado
Cita: "las RLS debemos configurarlas de una para que no puedan acceder a nuestro butcket, es importante que el cliente vea la foto que subio pero solo se puede ver desde la plataforma no quiero payaso ingresando al bbutcket viendo las fotos que hay de los demas"
- `transacciones`: policy de INSERT sólo para `anon` con `estado = 'pendiente'`; **sin policy de SELECT** (no hay listado ni enumeración); sin UPDATE/DELETE.
- `storage.objects` en `capturas-pago`: policy de INSERT sólo para `anon` limitada a nombre uuid + extensión de imagen; **sin SELECT/UPDATE/DELETE**.
- La foto se lee sólo desde la Edge Function `factura`, que devuelve una URL firmada de corta duración con la service role.

### S6 — Cambios de estado manuales por ahora
Cita: "luego creamos un dashboard para cambiar los status por ahora dejemoslo asi hago los cambios manuales yo"
Cita: "estos tickets de compra luego se alinearan con las ventas que se hace del negocio pero por ahora manejemosla aparte"
- Sin dashboard en esta feature. Se documenta el SQL manual para mover `estado`.
- SQL manual (SQL Editor de Supabase, rol `postgres`):

  ```sql
  -- ver los pedidos
  select id, created_at, nombre, entrega, total_bs, estado
    from public.transacciones
   order by created_at desc limit 50;

  -- mover el estado (en 'entregado' o 'rechazado' el link deja de responder)
  update public.transacciones
     set estado = 'en_proceso'   -- 'listo' | 'entregado' | 'rechazado'
   where id = '<uuid de la factura>';
  ```
- Estados: `pendiente → en_proceso → listo → entregado`, más `rechazado`.

### S7 — `.env` y buckets
Cita: "NO ME TOQUE EL .ENV crealo pero sera la unica ves que lo puedas ver"
Cita: "si es importante definir los butckets si algo crealos tu y yo los pongo en el .env manual"
- Se crea `.env` una sola vez con `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY`; no se vuelve a leer ni a modificar.
- `.env.example` committeado sin valores; `public/env.js` deja de estar en el repo y se genera desde `.env`.
- Buckets: sólo hace falta `capturas-pago` (ya existente, privado, 10 MB, sólo imágenes).

### S8 — Fuera de alcance (lo pidió el usuario)
Cita: "luego creamos un panel o cron para borrar todo no te preocupes por ahora solo implementa todo lo demas ignora todo esto"
- Sin Edge Function de limpieza, sin pg_cron/pg_net, sin retención de capturas, sin panel de estados.

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|----|-------|------|--------|--------|
| T1 | S5 | Supabase (MCP) | hecho | vive en el proyecto: `factura_online_estados_y_rls`, `factura_online_grant_insert_anon`, `factura_online_grant_service_role` |
| T2 | S7 | repo | hecho | `be98e5e` |
| T3 | S1, S4 | src/ (lib + stores + Pago + Aviso + whatsapp) | hecho | `f671dda` |
| T4 | S3, S4 | supabase/functions/factura | hecho | `f671dda` |
| T5 | S2, S3 | src/pages/factura + isla + styles | hecho | `f671dda` |
| T6 | S1-S5 | test/ | hecho | `f671dda` |
| T7 | S1-S7 | DESIGN.md, PRODUCT.md | hecho | `f6a2c22` |

## Log

L1 (2026-12-03): petición original verbatim en la sesión: "pero podemos hacer algo interesante que el cliente pueda ver su factura online que sea un pdf simple de la compra / y como se genera una factura online con la foto que subio y los datos de su compra, usando los datos de la compra de supabase se puede o no? de manera estamos integrandolo ya o no?"

L2 (2026-12-03): verificación de estado real. Proyecto `oivxddhicnznmtrlkhvk`: tabla `transacciones` creada con RLS activo y **cero policies**; bucket `capturas-pago` privado (10 MB, jpeg/png/webp/heic/heif); una sola migración `create_transacciones_and_capturas_bucket`; **cero Edge Functions**; pg_cron 1.6.4 instalado, pg_net disponible pero sin instalar. En el repo: `docker/40-mkys-env.sh` ya escribe `supabaseUrl`/`supabaseAnonKey` en `/env.js` y nadie lo lee; `src/lib/catalogo.ts` tiene la costura "Fase 2" anotada; el sitio es estático (nginx, sin adapter SSR); `.gitignore` ya ignora `.env`.

L3 (2026-12-03): decisión del usuario sobre la ruta — sin PDF, con Supabase. Verbatim: "NO usemos la ruta B de una ves guardemos la compra en una tabla donde este el cap etc y todo / necesitamos usar supabase butckets para manejar mejor este tema de las imagenes pero OJO importante al dia nos entrarian cientos de compras por ende es importante hacer un plan para borrar captures viejos del dia anterior, no generaremos pdf solo ahs una facutra virtual tipo libro donde salga el cap a la izquierda y los productos que compro , estos tickets de compra luego se alinearan con las ventas que se hace del negocio pero por ahora manejemosla aparrte y recuerda poner un sta5tus de en proceso y entregado ya que la factura el cliente debe ver si su pedido esta listo o no cuando quiera / entonces que veremos en el whatsapp el link para ver su factura online OJO debe ser un codigo UID o algo asi encriptado el id de las facturas para que un toche no se ponga buscar facturas debemos hgarantizar idempotencia y seguridad / las RLS debemos configurarlas de una para que no puedan acceder a nuestro butcket, es importante que el cliente vea la foto que subio pero solo se puede ver desde la plataforma no quiero payaso ingresando al bbutcket viendo las fotos que hay de los demas, y una ves entregada la factura listo el link se cierra y ya no se ve la factura luego creamos un dashboard para cambiar los status por ahora dejemoslo asi hago los cambios manuales yo, no usaremos PDF pero si es importante definir los butckets si algo crealos tu y yo los pongo en el .env manual NO ME TOQUE EL .ENV crealo pero sera la unica ves que lo puedas ver"

L4 (2026-12-03): verificación de la doc de Supabase antes de prometer la limpieza: `updateBucketLifecycle` sólo soporta `noncurrentVersionExpiration` (versiones viejas reemplazadas) — **no sirve** para borrar el objeto actual a los N días, y devuelve `FeatureNotEnabled` si el proyecto no tiene lifecycle. La limpieza tendría que ser propia (Edge Function + pg_cron + pg_net).

L5 (2026-12-03): el usuario saca la limpieza del alcance. Verbatim: "bien implementa todo y luego me dices si tengo que hacer algo a mano, luego creamos un panel o cron para borrar todo no te preocupes por ahora solo implementa todo lo demas ignora todo esto" → S8, sin retención ni cron en esta feature.

L6 (2026-12-03): T1 — migración `factura_online_estados_y_rls` (check de `estado` → `pendiente|en_proceso|listo|entregado|rechazado`; policy `anon_crea_factura` INSERT sólo con `estado='pendiente'` y `captura_path` apuntando a un objeto del **mismo** `id`; policy `anon_sube_captura` en `storage.objects` sólo para nombre uuid + extensión de imagen). **Dos huecos encontrados y corregidos**: `anon` no tenía GRANT de INSERT en la tabla (sólo TRUNCATE) y `service_role` no tenía **ningún** GRANT — por eso la Edge Function devolvía 403. Migraciones `factura_online_grant_insert_anon` y `factura_online_grant_service_role`.

L7 (2026-12-03): T1 verificado contra el proyecto real, no supuesto. Como `anon`: SELECT de `transacciones` → permission denied (0 filas); INSERT válido → **pasa**; INSERT con captura ajena → **RLS**; INSERT con `estado != pendiente` → **RLS**; UPDATE y DELETE → permission denied. En el bucket, con **una fila real insertada**: SQL de anon → 0 objetos, `POST /object/list` → `[]`, `GET` del objeto → 404, `POST /object/sign` → 404, y `upload/sign` con nombre que no es uuid → **403 "new row violates row-level security policy"**. Después de las pruebas: 0 facturas, 0 objetos, sólo las2 policies,0 policies temporales.

L8 (2026-12-03): hallazgo de API — `.insert()` de supabase-js **no** añade `Prefer: return=representation` (sólo lo hace `.select()`); verificado contra el proyecto: `POST /rest/v1/transacciones` devuelve **201 con cuerpo vacío**, así que el insert no necesita permiso de SELECT y el RLS de lectura no lo rompe.

L9 (2026-12-03): T4 — Edge Function `factura` desplegada (v1, `verify_jwt: true`). Probada contra el proyecto: `OPTIONS` preflight → 200 con CORS completo (la plataforma deja pasar el preflight aunque exija JWT); id basura → 404; uuid inexistente → 404; pedido completo → 200 con la fila + URL firmada, y esa URL descarga la foto → 200; `estado=entregado` → **410**; `estado=rechazado` → **410**; anon intentando cambiar `estado` o leer la fila → 401/42501.

L10 (2026-12-03): T2 — el runtime **bloquea** escribir archivos `.env*` (`permission.rejected`), así que `.env` y `.env.example` no los pude crear yo; no se saltó el bloqueo. Queda `scripts/env.mjs` (genera `public/env.js` desde `.env` en local) + `predev`/`prebuild`, `public/env.js` fuera del repo y `.gitignore` cubriéndolo. **Paso manual del usuario**: crear `.env` con `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY`, y poner las mismas dos variables en Dokploy.

L11 (2026-12-03): T6 y T7 — runner completo: `typecheck` OK, `build` OK (3 páginas), `npm test` **124/124**, `test:home` **51/51**, `test:coherencia` **8/8**. Detector de Impeccable sobre los archivos cambiados: **0 hallazgos** (antes de corregirlos hubo2 advisories de rampa tipográfica en `factura.css`). Supabase se simula en red (`/env.js` y `https://sb.test/**` ruteados), así que la suite no toca el proyecto real.

L12 (2026-12-03): commits — `be98e5e` (T2 entorno), `f671dda` (T3+T4+T5+T6, **984 líneas: excede el presupuesto de ~400**; razón — `test/verificar.js` es una sola suite secuencial que no se puede partir sin dejar un commit en rojo, y separar pruebas del código que verifican rompe la regla de "tests con su código"), `f6a2c22` (T7 docs). Sin push: decisión del usuario. **Sigue sin haber `.env` ni variables en Dokploy — es lo único que falta para que esto funcione en producción.**

L13 (2026-12-03): hueco encontrado antes del verificador y corregido con RED→GREEN. El reintento de un envío reutiliza el mismo `id`, así que PostgREST contesta **409 clave duplicada**; `guardar()` lo trataba como fallo y el segundo intento mandaba el WhatsApp **sin link** aunque la factura existiera. Corregido: `esDuplicado()` reconoce `code === '23505'` y el `insert` duplicado se toma como éxito (la fila ya existe con ese id = mismo carrito y misma foto). El test ahora hace que el mock devuelva 409 de verdad en el reintento y añade la comprobación `duplicados === 1`. Verificado: sin el fix **RED** (falla esperando `.aviso-factura`), con el fix **GREEN 125/125**, más `typecheck` OK, `build` OK, `51/51` y `8/8`.

L14 (2026-12-04): verificación independiente (`gentle-ai-verify`, baseline `a8a66e6`). Veredictos: S2/S3/S4/S5/S8 **CUMPLE** — el riesgo declarado (ítem 2, RLS sobre fotos de pago y datos de clientes) **no se pudo refutar**: probes de rol en transacción revertida, `pg_policies` sólo con las2 policies de INSERT, endpoints de list/get/sign devolviendo vacío o404, una sola Edge Function, `service_role` sólo en `Deno.env.get`, cero secretos en el repo o en `dist/`. S1/S6/S7 **NO CUMPLE**. Corregido:

- **S1 (blocker real)**: la identidad vivía en una variable de módulo, así que dos pestañas del mismo carrito generaban dos uuid — el probe `probe-dos-pestanas.js` daba **2 objetos** y un WhatsApp con `Total: Bs. 0` sin link. Ahora la identidad vive en `localStorage` (`myks-factura`, compartida entre pestañas), se borra al enviar, y `alEnviar` se niega a mandar un pedido con el carrito vacío (el `storage event` vacía el carrito de la otra pestaña mientras la modal está abierta). Probe relanzado: **`filas_totales: 1`, `objetos_totales: 1`**, la segunda pestaña no manda nada.
- **Advisory convertido en fix**: `guardarPedido` ya no puede lanzar — un fallo del `import()` diferido habría cortado el `try` y el pedido no salía por WhatsApp.
- **S6**: el SQL manual para mover `estado` quedó documentado en la propia spec.
- **S7**: `.env` y `.env.example` **no los pude crear** — el runtime bloquea escribir `.env*` (`permission.rejected`) y no se saltó el bloqueo. Queda como paso manual del usuario; `DEPLOY.md` documenta ahora las dos variables, avisa que `SUPABASE_SERVICE_KEY` **no** hace falta en Dokploy, y corrige la sección "Fase 2 con API propia" que ya no aplica.

Advisories aceptados sin cambio: la URL firmada (600 s) sigue descargando la foto hasta10 min después de cerrar el link; `anon` puede subir objetos con nombre uuid arbitrario (riesgo de spam de disco — misma clase que poder crear pedidos sin registro, resoluble cuando haya autenticación o límite de tasa); el 410 en vivo no lo re-ejecutó el verificador porque exige una fila persistente, pero sí quedó probado en L9; y `test:home` en paralelo con `build` da falso negativo (correr en serie).

Verificación final: `typecheck` OK, `build` OK (3 páginas), **127/127**, **51/51**, **8/8**, detector de Impeccable **0 hallazgos**.

L15 (2026-12-04): recheck acotada del verificador sobre `a8a66e6..287c02b` — **Blocker 1 RESUELTO** (su propio probe: `filas_totales: 1`, `objetos_totales: 1`; la segunda pestaña ya no sube ni inserta ni manda nada; las dos comprobaciones nuevas de `localStorage` pasan dentro del 127/127). **Blocker 2 RESUELTO** (el SQL de S6 usa columnas y valores que admite el CHECK). **Blocker 3 SIGUE ABIERTO por diseño**: `.env` y `.env.example` no existen, el runtime los bloquea a ambos agentes con `permission.rejected`, y `DEPLOY.md` quedó con el bloque copiable, la fuente de las variables, el aviso de que `SUPABASE_SERVICE_KEY` no hace falta, y el efecto de `predev`/`prebuild`. S7 queda sin cumplirse al100% por esa razón y es paso manual del usuario.

Advisory nuevo aceptado (no corregido): una carrera **sub-milisegundo** entre dos pestañas que reciben el clic de envío exactamente a la vez (`Promise.all` de los dos clicks) da `filas: 2, objetos: 2` en3/3 corridas, porque ambas leen `myks-factura` antes de que la otra escriba. Con clics secuenciales el resultado es 1/1, y un ser humano no puede disparar dos pestañas de la misma ventana al mismo tiempo; cerrarlo exigiría sostener un `navigator.locks` durante toda la operación de envío (subida + insert + borrado de identidad), que es complejidad real para un caso no alcanzable. Queda registrado como riesgo residual.
