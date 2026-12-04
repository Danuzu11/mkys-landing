/* GET /api/productos — el catálogo sale de la tabla `productos`, no del
   bundle: cambiar un precio en la base cambia lo que ve el navegador. */
import type { APIRoute } from 'astro';
import { cfgServidor } from '../../lib/api-servidor';

export const prerender = false;

export const GET: APIRoute = async () => {
  const cfg = cfgServidor();
  if (!cfg) return Response.json({ error: 'sin-config' }, { status: 500 });
  try {
    const r = await fetch(
      `${cfg.url}/rest/v1/productos?select=id,nombre,cat,precio,unidad,stock&order=orden`,
      { headers: { apikey: cfg.clave, Authorization: `Bearer ${cfg.clave}` } },
    );
    if (!r.ok) return Response.json({ error: 'catalogo' }, { status: 502 });
    const productos = await r.json();
    return Response.json({ productos });
  } catch {
    return Response.json({ error: 'catalogo' }, { status: 502 });
  }
};
