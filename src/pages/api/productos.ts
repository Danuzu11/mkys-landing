/* GET /api/productos — el catálogo sale de la tabla `productos`, no del
   bundle: cambiar un precio en la base cambia lo que ve el navegador. */
import type { APIRoute } from 'astro';
import { cfgServidor, ipDe, limitar, traerCatalogo } from '../../lib/api-servidor';

export const prerender = false;

const TOPE_LECTURAS = 60; // por IP y minuto: el catálogo es público, el abuso no

export const GET: APIRoute = async (ctx) => {
  let socket: string | undefined;
  try { socket = ctx.clientAddress; } catch { socket = undefined; }
  const espera = limitar(`productos:${ipDe(ctx.request, socket)}`, TOPE_LECTURAS);
  if (espera > 0) {
    return new Response(
      JSON.stringify({ ok: false, motivo: 'limite' }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(espera) } },
    );
  }

  const cfg = cfgServidor();
  if (!cfg) return Response.json({ ok: false, motivo: 'sin-config' }, { status: 500 });

  const productos = await traerCatalogo(cfg);
  if (!productos) return Response.json({ ok: false, motivo: 'catalogo' }, { status: 502 });
  return Response.json({ productos });
};
