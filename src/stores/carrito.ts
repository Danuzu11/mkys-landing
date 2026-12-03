import { computed } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import type { Carrito, Linea } from '../lib/tipos';
import { borradorDe, estadoMonto, itemsDe, normalizarCarrito, totalItems } from '../lib/pedido';
import { initCatalogo, productos$ } from './catalogo';
import { borradores$, limpiarAviso, mostrarAviso } from './ui';

/** Clave de localStorage heredada de la landing original: los carritos guardados siguen sirviendo. */
export const CLAVE_CARRITO = 'myks-carrito';

export const carrito$ = persistentAtom<Carrito>(CLAVE_CARRITO, {}, {
  encode: valor => JSON.stringify(valor),
  decode: crudo => {
    try {
      const x = JSON.parse(crudo || '{}');
      return x && typeof x === 'object' && !Array.isArray(x) ? (x as Carrito) : {};
    } catch {
      return {};
    }
  },
  listen: true,
});

/* Derivados: el carrito sólo existe una vez, cruzando las tres islas. */
export const items$ = computed([carrito$, productos$], (c, ps) => itemsDe(c, ps));
export const total$ = computed(items$, xs => totalItems(xs));
export const lineas$ = computed(items$, xs => xs.length);

/** Guarda el borrador de la etiqueta: lo que se teclea antes de agregar.
    Con el producto ya en el carrito la fuente es la línea del carrito
    (la edita `actualizarLinea`), no el borrador. */
export function setLinea(id: string, nueva: Linea): void {
  borradores$.set({ ...borradores$.get(), [id]: nueva });
}

let preparado = false;

/** Carga el catálogo y normaliza el carrito (migra el formato legado). Idempotente. */
export async function prepararCarrito(): Promise<void> {
  await initCatalogo();
  if (preparado) return;
  preparado = true;
  const actual = carrito$.get();
  const limpio = normalizarCarrito(actual, productos$.get());
  if (JSON.stringify(limpio) !== JSON.stringify(actual)) carrito$.set(limpio);
}

/** Agrega el borrador de la etiqueta al carrito. Nunca suma: si el producto
    ya está, queda como está — la cantidad se edita en su tarjeta con
    `actualizarLinea`, no se acumula con clics repetidos. */
export function agregar(id: string): boolean {
  const p = productos$.get().find(x => x.id === id);
  if (!p || p.stock <= 0) return false;
  if (id in carrito$.get()) return true;

  const b = borradores$.get()[id] ?? borradorDe(p);
  const est = estadoMonto(p, b);
  if (!est.ok) {
    mostrarAviso(est.msg);
    return false;
  }

  carrito$.set({ ...carrito$.get(), [id]: { ...b } });
  limpiarAviso();
  return true;
}

/** Escribe la línea ya agregada desde su tarjeta: la cantidad se edita en
    vivo y el panel la refleja. La validez (stock, >0) la juzga el control
    y la bloquea el envío, igual que con el borrador. */
export function actualizarLinea(id: string, nueva: Linea): void {
  if (!(id in carrito$.get())) return;
  carrito$.set({ ...carrito$.get(), [id]: nueva });
}

export function quitar(id: string) {
  const actual = carrito$.get();
  if (!(id in actual)) return;
  /* La tarjeta conserva la cantidad que tenía: la línea pasa al borrador
     para que re-agregar no arranque de cero. */
  borradores$.set({ ...borradores$.get(), [id]: actual[id] });
  const copia = { ...actual };
  delete copia[id];
  carrito$.set(copia);
}

/** Vacía el carrito y los borradores de las tarjetas: el pedido arranca de cero.
    Se llama al limpiar a mano y cuando el pedido ya salió por WhatsApp. */
export function limpiarCarrito(): void {
  borradores$.set({});
  carrito$.set({});
}
