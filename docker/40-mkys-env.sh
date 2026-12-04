#!/bin/sh
# Genera dist/client/env.js con la configuración en runtime.
#
# Motivo: Vite congelaba cualquier PUBLIC_* dentro del bundle en el build.
# Con este punto de entrada las credenciales se leen al arrancar el contenedor,
# así cambiar la conexión en Dokploy no obliga a reconstruir la imagen.
set -eu

target=/app/dist/client/env.js

printf 'window.__MKYS = {"supabaseUrl":"%s","supabaseAnonKey":"%s"};\n' \
  "${PUBLIC_SUPABASE_URL:-}" \
  "${PUBLIC_SUPABASE_ANON_KEY:-}" \
  > "$target"

echo "[mkys] env.js escrito (supabaseUrl=${PUBLIC_SUPABASE_URL:-no definida})"
