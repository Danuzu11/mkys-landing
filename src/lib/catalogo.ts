import type { EstadoCatalogo, Producto } from './tipos';
import datos from '../data/catalogo.json';

export const UMBRAL_ULTIMAS = 5;
export const CATEGORIAS: string[] = datos.categorias;

/* ============================================================
   COSTURA SUPABASE — Fase 2
   Hoy: JSON local. Mañana: supabase.from('productos').select(...)
   Misma firma y mismo contrato => ni las islas ni las stores cambian.
   ============================================================ */
export async function cargarCatalogo(): Promise<Producto[]> {
  return datos.productos as Producto[];
}
