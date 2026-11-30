# syntax=docker/dockerfile:1
# ============================================================
# Bodegón MYKS — landing Astro (salida estática)
#
#   Etapa 1  build  -> npm ci + astro build genera dist/
#   Etapa 2  runtime -> nginx sirve dist/ y en cada arranque genera
#                       /env.js con las variables del entorno, para
#                       que las credenciales se configuren en Dokploy
#                       SIN reconstruir la imagen.
#
# Dokploy: proveedor "Dockerfile", ruta ./Dockerfile, puerto 80.
#
# FASE 2 (Supabase + POST /api/orders): sustituir la etapa final por
#   FROM node:22-alpine
#   COPY --from=build /app/dist ./dist
#   CMD ["node", "dist/server/entry.mjs"]
# y añadir @astrojs/node con `export const prerender = false` en la ruta API.
# ============================================================

FROM node:22-alpine AS build
WORKDIR /app

# La landing usa Playwright sólo para los tests del repo: no hace falta
# descargar navegadores dentro de la imagen.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build


FROM nginx:stable-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/40-mkys-env.sh /docker-entrypoint.d/40-mkys-env.sh
RUN chmod +x /docker-entrypoint.d/40-mkys-env.sh

EXPOSE 80
