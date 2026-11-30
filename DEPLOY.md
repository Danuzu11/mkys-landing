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
| `PUBLIC_SUPABASE_URL` | público (llega al navegador) | Proyecto Supabase — Fase 2. Protección real: RLS. |
| `PUBLIC_SUPABASE_ANON_KEY` | público (llega al navegador) | Clave anónima — Fase 2. |
| `SUPABASE_SERVICE_KEY` | **sólo servidor** | Fase 2, `POST /api/orders`. Nunca con prefijo `PUBLIC_`, nunca en el HTML. |

Ninguna de estas variables se usa todavía: la Fase 1 funciona sin ellas. Se
configuran ahora para que el día que llegue la Fase 2 no haya que reconstruir
la imagen.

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

## Ruta de la Fase 2 (Supabase + API)

El `Dockerfile` documenta el cambio: la etapa final pasa a `node:22-alpine`
ejecutando `dist/server/entry.mjs` (adapter `@astrojs/node`) porque el
`POST /api/orders` necesita `export const prerender = false`. El resto del
Dockerfile no cambia.

## Verificación

```bash
npm test              # 47/47  — mkys.html (referencia congelada)
npm run test:dist     # 47/47  — build de Astro
npm run test:coherencia # 8/8  — coherencia del carrito
npm run test:estilos  # 0      — estilos originales vs build
npm run typecheck
```
