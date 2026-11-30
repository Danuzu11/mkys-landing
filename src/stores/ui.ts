import { atom } from 'nanostores';
import type { Entrega, Linea } from '../lib/tipos';

/* Estado efímero de la UI: no se persiste, es estado de pantalla.
   Todas las mutaciones pasan por las acciones de abajo: ningún componente
   hace .set() directo. */

/** Panel lateral abierto/cerrado. El gatillo del header lo escribe; la isla del panel lo lee. */
export const panel$ = atom<'abierto' | 'cerrado'>('cerrado');

/** Borrador de cada etiqueta: lo que se teclea antes de agregar. */
export const borradores$ = atom<Record<string, Linea>>({});

/** Modo de entrega y aviso de error del panel. */
export const entrega$ = atom<Entrega>('delivery');
export const aviso$ = atom('');

/** Contador del "pulso" de los botones del carrito al agregar algo. */
export const pulso$ = atom(0);

/** Fecha del talonario: sólo se llena en el cliente (nunca en el build). */
export const talonFecha$ = atom('');

export function abrirPanel() {
  if (panel$.get() !== 'cerrado') return;
  panel$.set('abierto');
}

export function cerrarPanel() {
  if (panel$.get() !== 'abierto') return;
  panel$.set('cerrado');
}

export function setBorrador(id: string, linea: Linea) {
  borradores$.set({ ...borradores$.get(), [id]: linea });
}

export function setEntrega(modo: Entrega) {
  entrega$.set(modo);
  aviso$.set('');
}

export function mostrarAviso(txt: string) {
  aviso$.set(txt);
}

export function limpiarAviso() {
  aviso$.set('');
}

export function pulsar() {
  pulso$.set(pulso$.get() + 1);
}
