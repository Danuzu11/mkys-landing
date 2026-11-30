import { atom } from 'nanostores';
import { cargarCatalogo } from '../lib/catalogo';
import type { EstadoCatalogo, Producto } from '../lib/tipos';

/* Catálogo: productos crudos + estado de carga.
   La costura con Supabase vive en lib/catalogo.ts, no acá. */
export const productos$ = atom<Producto[]>([]);
export const estadoCatalogo$ = atom<EstadoCatalogo>('cargando');
export const filtro$ = atom('Todos');

export function setFiltro(cat: string) {
  filtro$.set(cat);
}

let cargando: Promise<void> | null = null;

/** Idempotente: las tres islas la llaman, sólo carga una vez. */
export function initCatalogo(): Promise<void> {
  if (!cargando) {
    cargando = cargarCatalogo()
      .then(lista => {
        productos$.set(lista);
        estadoCatalogo$.set('listo');
      })
      .catch(err => {
        cargando = null;
        estadoCatalogo$.set('error');
        console.error('No se pudo cargar el catálogo', err);
      });
  }
  return cargando;
}
