# syntax=docker/dockerfile:1
# ============================================================
# Bodegón MYKS — landing Astro (Fase 2: páginas estáticas + API propia)
#
#   Etapa 1  build  -> npm ci + astro build genera dist/
#   Etapa 2  runtime -> node sirve dist/ (páginas pre-renderizadas
#                       y rutas /api) y en cada arranque genera
#                       dist/client/env.js con las variables de
#                       entorno, para que las credenciales se
#                       configuren en Dokploy SIN reconstruir.
#
# Dokploy: proveedor "Dockerfile", ruta ./Dockerfile, puerto 80.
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


FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# El servidor standalone lee HOST y PORT en runtime (por defecto 8080).
ENV HOST=0.0.0.0
ENV PORT=80

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY docker/40-mkys-env.sh /app/generar-env.sh
RUN chmod +x /app/generar-env.sh

EXPOSE 80
CMD ["/bin/sh", "-c", "/app/generar-env.sh && exec node dist/server/entry.mjs"]
