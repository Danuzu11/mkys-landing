# Despliegue

Landing construida con Astro (salida estática) y servida por nginx dentro del contenedor.

## Repositorio

`https://github.com/Danuzu11/mkys-landing.git`

## Dokploy

1. **Create Service → Dockerfile** (proveedor "Dockerfile").
2. Rama: `main`.
3. **Dockerfile path**: `./Dockerfile`.
4. **Puerto**: `80` (es el que expone nginx).
5. **Environment** — variables de runtime (ver abajo).
6. Deploy.

El build **no necesita secretos**: el catálogo de la Fase 1 sale de
`src/data/catalogo.json` y las credenciales se leen al arrancar el contenedor,
no en el build.

## Variables de entorno

Se definen en el panel de Dokploy. También van en `.env` sólo para desarrollo
local: `.env` está en `.gitignore` y en `.dockerignore`.

| Variable | Alcance | Uso |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | público (llega al navegador) | Proyecto Supabase. **Ya se usa**: guarda el pedido y abre la factura. |
| `PUBLIC_SUPABASE_ANON_KEY` | público (llega al navegador) | Clave publicable. **Ya se usa**; sólo sirve para lo que las RLS permiten (crear facturas y subir capturas). |
| `SUPABASE_SERVICE_KEY` | **sólo servidor** | **No hace falta en Dokploy.** La Edge Function `factura` recibe `SUPABASE_SERVICE_ROLE_KEY` sola, de Supabase. |

**Falta configurarlas.** El build no las necesita, pero sin ellas el pedido
sale igual por WhatsApp **sin factura ni link**: el guardado se salta y el
aviso lo dice. Ponerlas en Dokploy = redeploy, sin tocar la imagen.

### Desarrollo local

Crea `.env` en la raíz — ninguna herramienta de este repo puede escribirlo,
te lo tienes que crear tú:

```bash
PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
PUBLIC_SUPABASE_ANON_KEY=LA_CLAVE_PUBLISHABLE_DEL_PROYECTO
```

Los valores están en Supabase → **Project Settings → API** (`Project URL` y
`anon public`). `predev` y `prebuild` corren `scripts/env.mjs`, que convierte
`.env` en `public/env.js`; sin `.env` genera el archivo vacío y la página
funciona igual, sólo que sin factura.

### Cómo llegan al navegador

`docker/40-mkys-env.sh` se ejecuta en cada arranque del contenedor (punto de
entrada de la imagen oficial de nginx) y escribe `/env.js` con esos valores.
La página lo carga en el `<head>`. Cambiar una credencial en Dokploy = redeploy
sin tocar el build.

## Build local

```bash
docker build -t mkys-landing .
docker run --rm -p 8080:80 mkys-landing
# http://localhost:8080
```

## Ruta que NO se tomó (Fase 2 con API propia)

El `Dockerfile` documenta un plan anterior: pasar la etapa final a
`node:22-alpine` ejecutando `dist/server/entry.mjs` (adapter `@astrojs/node`)
para un `POST /api/orders` con `export const prerender = false`.

**No se usó.** La factura se guarda desde el navegador con la clave publicable
y las RLS, y la lectura pasa por la Edge Function `factura` (la service role
se la da Supabase, no Dokploy). El sitio sigue siendo estático y el Dockerfile
no cambia.

## Verificación

```bash
npm run typecheck     # sin errores
npm test              # 127/127 — tienda, pago, factura y envío
npm run test:home     # 51/51  — portada con vídeo
npm run test:coherencia # 8/8  — coherencia del carrito
```

Correrlos **en serie**: `test:home` en paralelo con `build` da un falso
negativo por reescribir `dist/` al mismo tiempo.
