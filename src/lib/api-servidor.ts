/* Utilidades SÓLO del servidor: las usan los endpoints de `src/pages/api`.
   Nunca importar este módulo desde un componente de cliente — acá viven las
   credenciales, que en el navegador no existen. */

export interface CfgServidor {
  url: string;
  clave: string;
}

/** Credenciales leídas en runtime (Dokploy / .env): jamás entran al bundle. */
export function cfgServidor(): CfgServidor | null {
  const url = process.env.PUBLIC_SUPABASE_URL;
  const clave = process.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !clave) return null;
  return { url: url.replace(/\/+$/, ''), clave };
}

/** uuid v4 en minúsculas, con versión y variante reales (no basta con hex). */
export const ES_UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/* Límite de tasa en memoria: el contenedor corre un solo proceso, así que el
   Map vive con él. Ventana deslizante por IP y sin servicios externos — si el
   proceso reinicia, el contador empieza de cero, que es aceptable acá. */
const VENTANA_MS = 60_000;
const TOPE_PEDIDOS = 10;
const hitos = new Map<string, number[]>();

/** Devuelve 0 si el IP pasa; si no, los segundos que faltan para reintentar. */
export function limitarPedido(ip: string): number {
  const ahora = Date.now();
  const recientes = (hitos.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= TOPE_PEDIDOS) {
    hitos.set(ip, recientes);
    return Math.max(1, Math.ceil((VENTANA_MS - (ahora - recientes[0])) / 1000));
  }
  recientes.push(ahora);
  hitos.set(ip, recientes);
  return 0;
}

/** IP real detrás del proxy de Dokploy; si no hay proxy, la del socket. */
export function ipDe(request: Request, socket?: string): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = request.headers.get('x-real-ip');
  if (real) return real.trim();
  return socket || 'local';
}
