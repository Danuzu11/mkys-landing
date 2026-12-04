/* POST /api/factura — puerta delante de la Edge Function `factura`.
   El navegador nunca ve supabase.co: la función (dueña de la service role)
   se llama desde el servidor y sólo se redevuelven sus estados: 200 con la
   factura, 404 si no existe, 410 si ya se entregó o rechazó. */
import type { APIRoute } from 'astro';
import { cfgServidor, ES_UUID_V4 } from '../../lib/api-servidor';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const cfg = cfgServidor();
  if (!cfg) return Response.json({ error: 'sin-config' }, { status: 500 });

  let id = '';
  try {
    const cuerpo = (await request.json()) as { id?: unknown };
    id = typeof cuerpo?.id === 'string' ? cuerpo.id : '';
  } catch { /* cuerpo ilegible: se responde abajo */ }
  if (!ES_UUID_V4.test(id)) return Response.json({ error: 'id' }, { status: 400 });

  try {
    const r = await fetch(`${cfg.url}/functions/v1/factura`, {
      method: 'POST',
      headers: {
        apikey: cfg.clave,
        Authorization: `Bearer ${cfg.clave}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ id }),
    });
    const texto = await r.text();
    return new Response(texto, {
      status: r.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return Response.json({ error: 'funcion' }, { status: 502 });
  }
};
