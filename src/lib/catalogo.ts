import type { Producto } from './tipos';
import datos from '../data/catalogo.json';

export const UMBRAL_ULTIMAS = 5;
/* Las categorías son etiquetas de la página, no datos de la base:
   siguen viviendo en el JSON. */
export const CATEGORIAS: string[] = datos.categorias;

/* El catálogo vive en el JSON: el inventario todavía es ficticio y el
   usuario no quiere gastar la API en leerlo (cambio de alcance del
   2026-12-05 — con esto la tienda también renderiza SIN credenciales,
   como al inicio). La autoridad de precios NO vive acá: al guardar, el
   servidor recalcula contra la tabla `productos` o, si esa tabla aún no
   existe, contra este mismo JSON embebido. */
export async function cargarCatalogo(): Promise<Producto[]> {
  return datos.productos as Producto[];
}
