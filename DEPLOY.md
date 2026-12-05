# Despliegue

Landing construida con Astro (páginas pre-renderizadas) servida por el
servidor standalone de `@astrojs/node` dentro del contenedor; las rutas
`/api/*` corren en ese mismo proceso.

## Repositorio

`https://github.com/Danuzu11/mkys-landing.git`

## Dokploy

1. **Create Service → Dockerfile** (proveedor "Dockerfile").
2. Rama: `main`.
3. **Dockerfile path**: `./Dockerfile`.
4. **Puerto**: `80` (lo sirve el proceso Node con `HOST=0.0.0.0` y `PORT=80`).
5. **Environment** — variables de runtime (ver abajo).
6. Deploy.

El build **no necesita secretos**: las credenciales se leen en runtime
desde las variables de entorno del contenedor (`.env` está en
`.gitignore` y en `.dockerignore`).

## Variables de entorno

Se definen en el panel de Dokploy y las lee el proceso Node al atender
`/api/*`. **El navegador no recibe ninguna**: no existe `env.js` ni
configuración embebida en el bundle (lo pina `npm run test:api`).

| Variable | Alcance | Uso |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | **sólo servidor** (proceso Node) | Proyecto Supabase; la usan los endpoints `/api/*`. |
| `PUBLIC_SUPABASE_ANON_KEY` | **sólo servidor** (proceso Node) | Clave publicable; sólo sirve para lo que las RLS permiten (crear facturas, subir capturas, leer el catálogo). |
| `SUPABASE_SERVICE_KEY` | **sólo servidor** | **No hace falta en Dokploy.** La Edge Function `factura` recibe `SUPABASE_SERVICE_ROLE_KEY` sola, de Supabase. |

**Falta configurarlas.** Sin ellas los endpoints responden
`{ok:false, motivo:"sin-config"}` y el pedido sale igual por WhatsApp
**sin factura ni link** (el cliente tiene fallback); la tienda se ve
igual de completa porque el catálogo es local. Ponerlas en Dokploy =
redeploy, sin tocar la imagen.

### Desarrollo local

Crea `.env` en la raíz — ninguna herramienta de este repo puede escribirlo,
te lo tienes que crear tú:

```bash
PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
PUBLIC_SUPABASE_ANON_KEY=LA_CLAVE_PUBLISHABLE_DEL_PROYECTO
```

Los valores están en Supabase → **Project Settings → API** (`Project URL`
y `anon public`). `npm run dev` los lee desde `.env` (los endpoints los
usan en runtime). Sin `.env`, `/api/*` responde
`sin-config` y la página funciona igual, sólo que sin factura — el
catálogo sale del JSON, no de la API.

## Arquitectura de la Fase 2 (API propia)

El navegador habla **sólo con `/api/*` en el mismo origen** — cero
peticiones a `*.supabase.co`, cero credenciales en el bundle. El catálogo
**no** pasa por la API: vive en `src/data/catalogo.json` (inventario
ficticio), así la tienda renderiza hasta sin credenciales:

- `POST /api/pedido` — manda sólo la intención (sin precios); el servidor
  calcula total y stock contra la tabla `productos`, sube la captura,
  inserta con la clave anon (RLS sigue mandando) y devuelve `mensaje` +
  `link` para WhatsApp. 10/min por IP; exige `Content-Length` (411 sin
  él) y `Origin` del propio sitio (403 si no).
- `POST /api/factura` — puerta delante de la Edge Function `factura`
  (devuelve 200 / 404 / 410). 60/min por IP.

Las páginas siguen pre-renderizadas en `dist/client`; sólo `/api` es
dinámico (`export const prerender = false`).

## Build local

```bash
docker build -t mkys-landing .
docker run --rm -p 8080:80 \
  -e PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co \
  -e PUBLIC_SUPABASE_ANON_KEY=LA_CLAVE \
  mkys-landing
# http://localhost:8080
```

En producción esas variables las pone Dokploy; sin ellas la página
funciona pero sin factura.

## Verificación

```bash
npm run typecheck       # sin errores
npm test                # 135/135 — tienda, pago, factura y envío
npm run test:api        # 25/25  — contrato del servidor (hermético)
npm run test:home       # 51/51  — portada con vídeo
npm run test:coherencia # 8/8    — coherencia del carrito
```

Correrlos **en serie**: `test:home` en paralelo con `build` da un falso
negativo por reescribir `dist/` al mismo tiempo.
