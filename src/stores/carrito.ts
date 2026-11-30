import { computed } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import type { Carrito, Linea, Producto } from '../lib/tipos';
import { aModo, borradorDe, estadoMonto, itemsDe, normalizarCarrito, totalItems } from '../lib/pedido';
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

export type Ctx = 'etiqueta' | 'renglon';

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

export function leerLinea(ctx: Ctx, id: string, p: Producto): Linea {
  return ctx === 'etiqueta' ? (borradores$.get()[id] ?? borradorDe(p))
                            : (carrito$.get()[id] ?? borradorDe(p));
}

export function setLinea(ctx: Ctx, id: string, nueva: Linea): boolean {
  if (ctx === 'etiqueta') {
    borradores$.set({ ...borradores$.get(), [id]: nueva });
    return true;
  }
  if (!carrito$.get()[id]) return false;
  carrito$.set({ ...carrito$.get(), [id]: nueva });
  return true;
}

const redondear = (v: number) => Math.round(v * 100) / 100;

/** Agrega el borrador de la etiqueta al carrito, sumando si ya estaba. */
export function agregar(id: string): boolean {
  const p = productos$.get().find(x => x.id === id);
  if (!p || p.stock <= 0) return false;

  const b = borradores$.get()[id] ?? borradorDe(p);
  const est = estadoMonto(p, b);
  if (!est.ok) {
    mostrarAviso(est.msg);
    return false;
  }

  const actual = carrito$.get()[id];
  let propuesto: Linea;
  if (!actual) propuesto = { ...b };
  else if (actual.modo === b.modo) propuesto = { modo: b.modo, valor: redondear(actual.valor + b.valor) };
  else propuesto = { modo: b.modo, valor: redondear(aModo(p, actual, b.modo) + b.valor) };

  const est2 = estadoMonto(p, propuesto);
  if (!est2.ok) {
    mostrarAviso(est2.msg);
    return false;
  }

  carrito$.set({ ...carrito$.get(), [id]: propuesto });
  limpiarAviso();
  return true;
}

export function quitar(id: string) {
  const actual = carrito$.get();
  if (!(id in actual)) return;
  const copia = { ...actual };
  delete copia[id];
  carrito$.set(copia);
}
