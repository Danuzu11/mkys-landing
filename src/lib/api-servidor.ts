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
let yaAvisoSinConfig = false;

export function cfgServidor(): CfgServidor | null {
  const url = process.env.PUBLIC_SUPABASE_URL ?? import.meta.env.PUBLIC_SUPABASE_URL;
  const clave = process.env.PUBLIC_SUPABASE_ANON_KEY ?? import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !clave) {
    /* Éste es el estado que DEPLOY.md describe como actual en producción:
       sin estas variables todos los pedidos pierden su factura en
       silencio — se avisa una vez por proceso para que el contenedor
       tenga señal (hallazgo R4-SINCONFIG-NO-LOG). */
    if (!yaAvisoSinConfig) {
      yaAvisoSinConfig = true;
      console.error('[mkys] faltan PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY: los endpoints responden sin-config');
    }
    return null;
  }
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
   /api/pedido y /api/factura no se pisen entre sí. */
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
   cliente no controla — el primero es spoofable (hallazgo CRITICAL
   R1-ratelimit-xff / R3-xff / R4-XFF). PERO sólo se confía en esa
   cabecera cuando el PEER es una dirección local o privada (hay un proxy
   de verdad delante): si el puerto se toca directo con una IP pública,
   la cabecera la escribe el atacante y manda la IP real del socket
   (hallazgo R1-XFF-LAST-HOP-TRUST / R4-XFF-NEEDS-PROXY). Residuo
   conocido y aceptado: un peer DENTRO de la red privada también puede
   mentir — eso ya es estar dentro de la red. */
function esDireccionLocal(ip: string): boolean {
  if (ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) {
    return true; // IPv6 de loopback o ULA
  }
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 127) return true;                                   // loopback
  if (a === 10) return true;                                    // privada
  if (a === 172 && b >= 16 && b <= 31) return true;             // privada (incluye la red docker)
  if (a === 192 && b === 168) return true;                      // privada
  return false;
}

export function ipDe(request: Request, socket?: string): string {
  if (socket && !esDireccionLocal(socket)) return socket; // peer público: la cabecera la miente
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const saltos = xff.split(',').map((s) => s.trim()).filter(Boolean);
    if (saltos.length) return saltos[saltos.length - 1];
  }
  return socket || 'local';
}

/** Una sola forma de rechazar por presupuesto agotado, compartida por los
    endpoints (hallazgo R2-RATE-PRELUDE-DUP: el preludio estaba copiado en
    cada archivo). Devuelve null si la petición pasa. */
export function limiteDeRecurso(
  recurso: string, request: Request, socket: string | undefined, tope: number,
): Response | null {
  const espera = limitar(`${recurso}:${ipDe(request, socket)}`, tope);
  if (espera <= 0) return null;
  return new Response(
    JSON.stringify({ ok: false, motivo: 'limite' }),
    { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(espera) } },
  );
}

/* El preluido de entrada, UNA sola vez para los dos endpoints: primero el
   origen (un Origin distinto ni llega a gastar presupuesto — hallazgo
   R1-CROSS-ORIGIN-SPENDS-BUDGET / R3-ORIGIN-BUDGET / R4-RATE-BEFORE-
   ORIGIN — y la respuesta es la misma en las dos rutas), después el
   límite. Orden idéntico en todos lados: antes vivía copiado y ya había
   derivado (R2-ORIGIN-PRELUDE-DUP). */
export function bloquearEntrada(
  recurso: string,
  ctx: { request: Request; clientAddress?: string },
  tope: number,
): Response | null {
  const { request } = ctx;
  const origen = request.headers.get('origin');
  if (origen) {
    const host = request.headers.get('host');
    let coincide = false;
    try { coincide = new URL(origen).host === host; } catch { coincide = false; }
    if (!coincide) {
      return new Response(JSON.stringify({ ok: false, motivo: 'origen' }), {
        status: 403, headers: { 'Content-Type': 'application/json' },
      });
    }
  }
  let socket: string | undefined;
  try { socket = ctx.clientAddress; } catch { socket = undefined; }
  return limiteDeRecurso(recurso, request, socket, tope);
}

/** Tope de cuerpo ANTES de parsearlo: se EXIGE Content-Length — sin
    cabecera (body chunked) o con valor no numérico no se parsea nada
    (CRITICAL R4-BODY-CHUNKED / R1-PEDIDO-CHUNKED-BYPASS / R3-FACTURA-
    BODY: mirar sólo el número dejaba colarse lo chunked). Devuelve
    null si el cuerpo es aceptable. */
export function bloquearCuerpo(request: Request, tope: number): Response | null {
  const crudo = request.headers.get('content-length');
  if (crudo === null) {
    return new Response(JSON.stringify({ ok: false, motivo: 'largo' }), {
      status: 411, headers: { 'Content-Type': 'application/json' },
    });
  }
  const largo = Number(crudo);
  if (!Number.isFinite(largo) || largo > tope) {
    return new Response(JSON.stringify({ ok: false, motivo: 'peso' }), {
      status: 413, headers: { 'Content-Type': 'application/json' },
    });
  }
  return null;
}

/* Catálogo: una sola consulta con la que se calculan los precios al
   guardar (el endpoint /api/productos ya no existe — el catálogo del
   navegador vive en el JSON). */
export const CONSULTA_CATALOGO =
  'rest/v1/productos?select=id,nombre,cat,precio,unidad,stock&order=orden';

/* Tope por llamada al upstream: en serie (catálogo → foto → fila) el peor
   caso queda en ~12 s, holgadamente por debajo de los15 s del cliente
   incluso con el recodificado de la foto dentro de ese mismo reloj
   (hallazgo R4-SERIAL-BUDGET: con5 s cada uno se llegaba a15 s justo en
   el límite y el cliente ya había rendido el link). */
const TOPE_UPSTREAM_MS = 4_000;

export async function traerCatalogo(cfg: CfgServidor): Promise<Producto[] | null> {
  try {
    const r = await fetch(`${cfg.url}/${CONSULTA_CATALOGO}`, {
      headers: encabezados(cfg),
      signal: AbortSignal.timeout(TOPE_UPSTREAM_MS),
    });
    if (!r.ok) {
      console.error('[mkys] catálogo no disponible, upstream:', r.status);
      return null;
    }
    return (await r.json()) as Producto[];
  } catch (e) {
    console.error('[mkys] catálogo no disponible:', e);
    return null;
  }
}

/** Fetch con tope: un upstream colgado no sostiene la petición para siempre
    (hallazgo R4-NO-UPSTREAM-TIMEOUT). */
export function fetchConTope(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TOPE_UPSTREAM_MS) });
}
