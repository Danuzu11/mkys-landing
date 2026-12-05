/* POST /api/factura — puerta delante de la Edge Function `factura`.
   El navegador nunca ve supabase.co: la función (dueña de la service role)
   se llama desde el servidor y sólo se redevuelven sus estados: 200 con la
   factura, 404 si no existe, 410 si ya se entregó o rechazó. */
import type { APIRoute } from 'astro';
import { cfgServidor, encabezados, ES_UUID_V4, fetchConTope, limiteDeRecurso } from '../../lib/api-servidor';

export const prerender = false;

const TOPE_CONSULTAS = 60; // por IP y minuto: las facturas se consultan poco

export const POST: APIRoute = async (ctx) => {
  const { request } = ctx;

  let socket: string | undefined;
  try { socket = ctx.clientAddress; } catch { socket = undefined; }
  const bloqueado = limiteDeRecurso('factura', request, socket, TOPE_CONSULTAS);
  if (bloqueado) return bloqueado;

  /* Mismo filtro de origen que /api/pedido: un Origin distinto ni llega
     a tocar el cuerpo (hallazgo R1-CROSS-ORIGIN-ORDER-POST). */
  const origen = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origen) {
    let coincide = false;
    try { coincide = new URL(origen).host === host; } catch { coincide = false; }
    if (!coincide) return Response.json({ ok: false, motivo: 'origen' }, { status: 403 });
  }

  const cfg = cfgServidor();
  if (!cfg) return Response.json({ ok: false, motivo: 'sin-config' }, { status: 500 });

  /* Tope de cuerpo ANTES de parsearlo: aquí el body es JSON chico (≤4 KB)
     y se exige Content-Length como en /api/pedido (hallazgos
     R1-FACTURA-UNBOUNDED-BODY / R3-FACTURA-BODY). */
  const crudo = request.headers.get('content-length');
  if (crudo === null) return Response.json({ ok: false, motivo: 'largo' }, { status: 411 });
  const largo = Number(crudo);
  if (!Number.isFinite(largo) || largo > 4096) {
    return Response.json({ ok: false, motivo: 'peso' }, { status: 413 });
  }

  let id = '';
  try {
    const cuerpo = (await request.json()) as { id?: unknown };
    id = typeof cuerpo?.id === 'string' ? cuerpo.id : '';
  } catch { /* cuerpo ilegible: se responde abajo */ }
  if (!ES_UUID_V4.test(id)) return Response.json({ ok: false, motivo: 'id' }, { status: 400 });

  try {
    const r = await fetchConTope(`${cfg.url}/functions/v1/factura`, {
      method: 'POST',
      headers: encabezados(cfg, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ id }),
    });
    const texto = await r.text();
    return new Response(texto, {
      status: r.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[mkys] Edge Function factura sin respuesta:', e);
    return Response.json({ ok: false, motivo: 'funcion' }, { status: 502 });
  }
};
