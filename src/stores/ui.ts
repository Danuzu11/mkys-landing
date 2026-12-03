import { atom } from 'nanostores';
import type { Entrega, Linea } from '../lib/tipos';

/** Modal de aviso de la página: la única forma en que una alerta se muestra. */
export interface Aviso {
  texto: string;
  titulo: string;
  /** `error` para lo que falló; `info` para lo que hay que hacer ahora. */
  tono: 'error' | 'info';
  /** Selector a enfocar cuando la modal se cierra (el campo que falló). */
  foco?: string;
  /** Confirmación: segundo botón destructivo que ejecuta una acción. */
  accion?: { etiqueta: string; alEjecutar: () => void };
  /** Segundo botón que abre una página (p. ej. la factura recién creada). */
  enlace?: { href: string; etiqueta: string };
}

/* Estado efímero de la UI: no se persiste, es estado de pantalla.
   Todas las mutaciones pasan por las acciones de abajo: ningún componente
   hace .set() directo. */

/** Panel lateral abierto/cerrado. El gatillo del header lo escribe; la isla del panel lo lee. */
export const panel$ = atom<'abierto' | 'cerrado'>('cerrado');

/** Borrador de cada etiqueta: lo que se teclea antes de agregar. */
export const borradores$ = atom<Record<string, Linea>>({});

/** Modo de entrega del panel y la modal de aviso abierta (null = cerrada). */
export const entrega$ = atom<Entrega>('delivery');
export const aviso$ = atom<Aviso | null>(null);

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
  limpiarAviso();
}

/** Abre la modal de aviso. `titulo` y `tono` por defecto son los de una alerta. */
export function mostrarAviso(texto: string, extra?: Partial<Omit<Aviso, 'texto'>>) {
  aviso$.set({ texto, titulo: 'Atención', tono: 'error', ...extra });
}

export function limpiarAviso() {
  aviso$.set(null);
}

/** Cierra la modal de aviso desde sus propios botones. */
export const cerrarAviso = limpiarAviso;

export function pulsar() {
  pulso$.set(pulso$.get() + 1);
}
