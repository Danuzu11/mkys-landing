/* Genera public/env.js a partir de .env.
   Sólo para local (npm run dev / npm run build en tu máquina).
   En producción el archivo lo escribe docker/40-mkys-env.sh con las
   variables de Dokploy al arrancar el contenedor, así que esto no manda. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function leerEnv(ruta) {
  if (!existsSync(ruta)) return {};
  const salida = {};
  for (const linea of readFileSync(ruta, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let valor = m[2].trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    salida[m[1]] = valor;
  }
  return salida;
}

const vars = leerEnv(resolve(raiz, '.env'));
const supabaseUrl = vars.PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = vars.PUBLIC_SUPABASE_ANON_KEY ?? '';

const salida = `/* Generado por scripts/env.mjs desde .env — no editar a mano ni commitear.
   En el contenedor este archivo lo escribe docker/40-mkys-env.sh. */
window.__MKYS = ${JSON.stringify({ supabaseUrl, supabaseAnonKey }, null, 2)};
`;

const destino = resolve(raiz, 'public', 'env.js');
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, salida, 'utf8');
console.log(`[mkys] env.js escrito (supabaseUrl=${supabaseUrl ? 'definida' : 'no definida'})`);
