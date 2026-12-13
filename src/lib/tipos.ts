/* Tipos del dominio: una sola fuente de verdad para el catálogo y el carrito. */

export type Modo = 'peso' | 'monto' | 'unidad';
export type Entrega = 'delivery' | 'retiro';

export interface Producto {
  id: string;
  nombre: string;
  cat: string;
  /** Precio en Bs. a tasa estática: $ × CONFIG.tasaUsd (932) — S7. */
  precio: number;
  unidad: string;
  stock: number;
  /** URL directa de una imagen libre (S9). Sin ella — o si falla al
      cargar — la tarjeta muestra el placeholder «Foto del producto». */
  img?: string;
}

/** Una línea del carrito o un borrador de la etiqueta: {modo, valor}. */
export interface Linea {
  modo: Modo;
  valor: number;
}

/** Clave exacta de localStorage que ya usaba la landing: "myks-carrito". */
export type Carrito = Record<string, Linea>;

export interface Item {
  p: Producto;
  l: Linea;
}

export interface EstadoMonto {
  ok: boolean;
  msg: string;
}

export interface EstadoStock {
  cls: 'agotado' | 'ultimas' | 'disponible';
  txt: string;
  icono: string;
}

export interface DatosPedido {
  nombre: string;
  direccion: string;
  nota: string;
  telefono: string;
}

export type EstadoCatalogo = 'cargando' | 'listo' | 'error';
