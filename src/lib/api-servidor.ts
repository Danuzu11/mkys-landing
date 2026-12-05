/* Utilidades SÓLO del servidor: las usan los endpoints de `src/pages/api`.
   Nunca importar este módulo desde un componente de cliente — acá viven las
   credenciales, que en el navegador no existen. */
import type { Producto } from './tipos';

export interface CfgServidor {
  url: string;
  clave: string;
}

/** Credenciales leídas en runtime: manda el proceso Node (Dokploy); en
    desarrollo, Vite entrega el `.env` por `import.meta.env`. Las dos vías
    son de servidor — el navegador no recibe ninguna. */
export function cfgServidor(): CfgServidor | null {
  const url = process.env.PUBLIC_SUPABASE_URL ?? import.meta.env.PUBLIC_SUPABASE_URL;
  const clave = process.env.PUBLIC_SUPABASE_ANON_KEY ?? import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !clave) return null;
  return { url: url.replace(/\/+$/, ''), clave };
}

/** Encabezados de autenticación para PostgREST / Storage / Functions. */
export function encabezados(
  cfg: CfgServidor, extra?: Record<string, string>,
): Record<string, string> {
  return { apikey: cfg.clave, Authorization: `Bearer ${cfg.clave}`, ...extra };
}

/** uuid v4 en minúsculas, con versión y variante reales (no basta con hex). */
export const ES_UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/* Límite de tasa en memoria: un solo proceso, un solo Map, sin servicios
   externos. Las claves son `${recurso}:${ip}` para que los presupuestos de
   /api/pedido, /api/factura y /api/productos no se pisen entre sí. */
const VENTANA_MS = 60_000;
const hitos = new Map<string, number[]>();
let ultimaPoda = 0;

/** Devuelve 0 si pasa; si no, los segundos que faltan para reintentar. */
export function limitar(clave: string, tope: number): number {
  const ahora = Date.now();
  /* Poda como máximo una vez por ventana: sin ella, las claves de un solo
     uso se acumulan por la vida del proceso (hallazgo R4-MAP/R3-hitos). */
  if (ahora - ultimaPoda >= VENTANA_MS) {
    ultimaPoda = ahora;
    for (const [k, tiempos] of hitos) {
      if (!tiempos.length || ahora - tiempos[tiempos.length - 1] >= VENTANA_MS) {
        hitos.delete(k);
      }
    }
  }
  const recientes = (hitos.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= tope) {
    hitos.set(clave, recientes);
    return Math.max(1, Math.ceil((VENTANA_MS - (ahora - recientes[0])) / 1000));
  }
  recientes.push(ahora);
  hitos.set(clave, recientes);
  return 0;
}

/* IP real detrás del proxy de Dokploy: Traefik AÑADE la IP del cliente al
   final del X-Forwarded-For, así que el ÚLTIMO salto es el único que el
   cliente no controla — el primero es spoofable y con él se evadía el 429
   (hallazgo CRITICAL R1-ratelimit-xff / R3-xff-rate-limit-bypass / R4-XFF
   de la revisión). Sin cabeceras, manda el socket: nada de confiar en lo
   que el cliente se puede inventar. */
export function ipDe(request: Request, socket?: string): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const saltos = xff.split(',').map((s) => s.trim()).filter(Boolean);
    if (saltos.length) return saltos[saltos.length - 1];
  }
  return socket || 'local';
}

/* Catálogo: UNA sola consulta para las dos puertas (/api/productos y el
   cálculo de precios de /api/pedido) — hallazgo R2-duplicated-catalog-query. */
export const CONSULTA_CATALOGO =
  'rest/v1/productos?select=id,nombre,cat,precio,unidad,stock&order=orden';

export async function traerCatalogo(cfg: CfgServidor): Promise<Producto[] | null> {
  try {
    const r = await fetch(`${cfg.url}/${CONSULTA_CATALOGO}`, {
      headers: encabezados(cfg),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return null;
    return (await r.json()) as Producto[];
  } catch {
    return null;
  }
}

/** Fetch con tope: un upstream colgado no sostiene la petición para siempre
    (hallazgo R4-NO-UPSTREAM-TIMEOUT). */
export function fetchConTope(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
}
