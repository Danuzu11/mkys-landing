/* POST /api/factura — puerta delante de la Edge Function `factura`.
   El navegador nunca ve supabase.co: la función (dueña de la service role)
   se llama desde el servidor y sólo se redevuelven sus estados: 200 con la
   factura, 404 si no existe, 410 si ya se entregó o rechazó. */
import type { APIRoute } from 'astro';
import { bloquearCuerpo, bloquearEntrada, cfgServidor, encabezados, ES_UUID_V4, fetchConTope } from '../../lib/api-servidor';

export const prerender = false;

const TOPE_CONSULTAS = 60; // por IP y minuto: las facturas se consultan poco
const TOPE_CUERPO_JSON = 4096; // el body es sólo {id: uuid} — 4 KB sobran

export const POST: APIRoute = async (ctx) => {
  const { request } = ctx;

  /* Mismo preludio que /api/pedido (helper compartido): primero el
     origen — un Origin distinto ni toca el cuerpo ni gasta presupuesto
     (R1-CROSS-ORIGIN-ORDER-POST) — y después el límite. */
  const rechazo = bloquearEntrada('factura', ctx, TOPE_CONSULTAS);
  if (rechazo) return rechazo;

  const cfg = cfgServidor();
  if (!cfg) return Response.json({ ok: false, motivo: 'sin-config' }, { status: 500 });

  /* Tope de cuerpo ANTES de parsearlo (hallazgos R1-FACTURA-UNBOUNDED-
     BODY / R3-FACTURA-BODY): se exige Content-Length, como en pedido. */
  const cuerpo = bloquearCuerpo(request, TOPE_CUERPO_JSON);
  if (cuerpo) return cuerpo;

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
