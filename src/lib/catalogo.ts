import type { Producto } from './tipos';
import datos from '../data/catalogo.json';

export const UMBRAL_ULTIMAS = 5;
/* Las categorías son etiquetas de la página, no datos de la base:
   siguen viviendo en el JSON. */
export const CATEGORIAS: string[] = datos.categorias;

/* El catálogo lo sirve /api/productos desde la tabla `productos`: cambiar
   un precio en la base cambia lo que ve el navegador. Si la petición
   falla se lanza y el store queda en estado `error`. */
export async function cargarCatalogo(): Promise<Producto[]> {
  const r = await fetch('/api/productos');
  if (!r.ok) throw new Error(`catálogo: HTTP ${r.status}`);
  const cuerpo = (await r.json()) as { productos?: Producto[] };
  if (!Array.isArray(cuerpo.productos)) throw new Error('catálogo: respuesta sin productos');
  return cuerpo.productos;
}
