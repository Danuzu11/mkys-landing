// Edge Function `factura` — la única puerta de lectura de las facturas.
//
// Corre con la service role: es el único camino que lee `transacciones` y
// que firma una URL del bucket. El navegador nunca toca la tabla ni el
// bucket directamente (las RLS no tienen policy de SELECT para anon).
//
// Contrato:
//   POST { "id": "<uuid v4>" }
//   200 { factura: { ..., captura_url } }   mientras el link esté abierto
//   404 { error: "no_existe" }              no hay factura con ese id
//   410 { error: "cerrada" }                entregada o rechazada: link cerrado
//
// El id es el token: uuid v4 con 122 bits, no se adivina y no existe
// ningún endpoint que liste facturas.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Estados en los que el link ya no se muestra. */
const CERRADOS = new Set(['entregado', 'rechazado']);
/** Validez de la URL firmada de la captura: sólo para quien tiene el link. */
const SEGUNDOS_FIRMA = 600;

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, 405);

  let id = '';
  try {
    const cuerpo: unknown = await req.json();
    id = String((cuerpo as { id?: unknown } | null)?.id ?? '').trim().toLowerCase();
  } catch {
    return json({ error: 'solicitud_invalida' }, 400);
  }
  if (!UUID.test(id)) return json({ error: 'no_existe' }, 404);

  const sb = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  );

  const { data, error } = await sb
    .from('transacciones')
    .select('id, created_at, nombre, direccion, nota, entrega, items, total_bs, tasa_usd, total_usd, estado, captura_path')
    .eq('id', id)
    .maybeSingle();

  if (error) return json({ error: 'consulta_fallida' }, 500);
  if (!data) return json({ error: 'no_existe' }, 404);
  if (CERRADOS.has(String(data.estado))) return json({ error: 'cerrada' }, 410);

  /* La foto sólo sale firmada y con poca vida: el bucket sigue cerrado. */
  let captura_url: string | null = null;
  const ruta = String(data.captura_path ?? '');
  const separado = ruta.split('/');
  if (separado.length === 2 && separado[1]) {
    const { data: firmada } = await sb.storage
      .from(separado[0])
      .createSignedUrl(separado[1], SEGUNDOS_FIRMA);
    captura_url = firmada?.signedUrl ?? null;
  }

  const { captura_path: _interno, ...factura } = data;
  return json({ factura: { ...factura, captura_url } }, 200);
});
