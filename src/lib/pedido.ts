/* Lógica de dominio pura: sin DOM, sin Preact, sin Astro.
   Puerta de entrada de los cálculos que antes vivían en public/js/app.js. */
import type {
  Carrito, Entrega, EstadoMonto, EstadoStock, Item, Linea, Modo, Producto,
} from './tipos';
import { CONFIG } from '../config';
import { UMBRAL_ULTIMAS } from './catalogo';

const num = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 });
export const money = (n: number) => `${CONFIG.moneda} ${num.format(n)}`;

const usdFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Equivalente en dólares del monto en Bs. */
export const moneyUsd = (n: number) => `US$ ${usdFmt.format(n)}`;

/** Equivalente en dólares de un monto en Bs., con la tasa ESTÁTICA del
    negocio (`CONFIG.tasaUsd`): toda la UI de compra muestra $ con este
    helper, para que pantalla, factura y WhatsApp digan lo mismo (S1). */
export const enUsd = (bs: number) => moneyUsd(bs / CONFIG.tasaUsd);

/** Se compra por kilo, por monto o por unidades enteras. */
export const esFlexible = (p: Producto) => /kilo/i.test(p.unidad);

export function fmtKg(v: number): string {
  const s = (Math.round(v * 100) / 100).toFixed(2);
  return s.replace(/\.?0+$/, '') || '0';
}

export function pasoDe(p: Producto, modo: Modo): number {
  if (modo === 'unidad') return 1;
  if (modo === 'peso') return 0.1;
  return Math.max(10, Math.round((p.precio * 0.1) / 10) * 10); // el equivalente en Bs. de 0.1 kg
}

export function kilosDe(p: Producto, l: Linea): number {
  if (l.modo === 'monto') return p.precio > 0 ? l.valor / p.precio : 0;
  return l.valor;
}

export function totalDe(p: Producto, l: Linea): number {
  if (l.modo === 'monto') return l.valor;
  return p.precio * l.valor;
}

export function textoMonto(p: Producto, l: Linea): string {
  if (l.modo === 'monto') return money(l.valor);
  if (l.modo === 'peso') return `${fmtKg(l.valor)} kg`;
  return `${l.valor} ${l.valor === 1 ? 'unidad' : 'unidades'}`;
}

/** Lo mismo que `textoMonto` pero para la PANTALLA: en modo monto la
    cantidad va en $ (`enUsd(l.valor)`), kg y unidades no llevan moneda.
    `textoMonto` sigue intacto para API, WhatsApp y factura (contrato
    transaccional en Bs. — S1). */
export function textoMontoUI(p: Producto, l: Linea): string {
  if (l.modo === 'monto') return enUsd(l.valor);
  return textoMonto(p, l);
}

/** Cambia de modo conservando el valor equivalente. */
export function aModo(p: Producto, l: Linea, modo: Modo): number {
  if (l.modo === modo) return l.valor;
  if (modo === 'monto') return Math.round(totalDe(p, l));
  return kilosDe(p, l);
}

export function estadoStock(p: Producto): EstadoStock {
  /* Texto de la referencia para agotados: "Sin existencias hoy"
     (no "Agotado": esa palabra la lleva el sello sobre la foto). */
  if (p.stock <= 0) return { cls: 'agotado', txt: 'Sin existencias hoy', icono: '#i-alerta' };
  if (p.stock <= UMBRAL_ULTIMAS) return { cls: 'ultimas', txt: `Quedan ${p.stock}`, icono: '#i-alerta' };
  return { cls: 'disponible', txt: 'Disponible', icono: '#i-check' };
}

export function estadoMonto(p: Producto, l: Linea): EstadoMonto {
  if (!isFinite(l.valor) || l.valor <= 0) {
    return { ok: false, msg: 'Pon una cantidad mayor que cero.' };
  }
  const k = kilosDe(p, l);
  if (k > p.stock + 1e-9) {
    const disp = esFlexible(p) ? `${fmtKg(p.stock)} kg` : `${p.stock} unidades`;
    return { ok: false, msg: `Solo quedan ${disp} de ${p.nombre}.` };
  }
  if (l.modo === 'monto') return { ok: true, msg: `Equivale a ${fmtKg(k)} kg` };
  if (l.modo === 'peso') return { ok: true, msg: `Hasta ${fmtKg(p.stock)} kg disponibles` };
  return { ok: true, msg: `Hasta ${p.stock} disponibles` };
}

/** Borrador inicial de una etiqueta: listo para agregar sin fricción. */
export function borradorDe(p: Producto): Linea {
  return { modo: esFlexible(p) ? 'peso' : 'unidad', valor: 1 };
}

/** Une el carrito con el catálogo y descarta lo que ya no existe. */
export function itemsDe(carrito: Carrito, productos: Producto[]): Item[] {
  return Object.entries(carrito)
    .map(([id, l]) => ({ p: productos.find(x => x.id === id), l }))
    .filter((x): x is Item => !!x.p && !!x.l && isFinite(x.l.valor));
}

export const totalItems = (items: Item[]) => items.reduce((s, x) => s + totalDe(x.p, x.l), 0);

/** Renglón como queda guardado en `transacciones.items` (jsonb).
    Reutiliza los mismos helpers que el panel y el mensaje de WhatsApp. */
export function itemsParaGuardar(items: Item[]) {
  return items.map(({ p, l }) => ({
    id: p.id,
    nombre: p.nombre,
    expresion: textoMonto(p, l),
    precio: p.precio,
    unidad: p.unidad,
    total: totalDe(p, l),
  }));
}

/** Migración del formato legado (número suelto) y de ids fuera del catálogo. */
export function normalizarCarrito(carrito: Carrito, productos: Producto[]): Carrito {
  const salida: Carrito = {};
  for (const [id, v] of Object.entries(carrito)) {
    const p = productos.find(x => x.id === id);
    if (!p) continue;
    if (typeof v === 'number') {
      salida[id] = { modo: esFlexible(p) ? 'peso' : 'unidad', valor: v };
    } else if (v && typeof v.valor === 'number') {
      salida[id] = { modo: v.modo, valor: v.valor };
    }
  }
  return salida;
}

/** Ancho de la columna de etiquetas del mensaje de WhatsApp (S12): las
    cifras arrancan siempre en la misma columna, sea cual sea el renglón. */
export const ANCHO_ETIQUETA = 32;

/* Espacio duro (U+00A0) en el relleno de la columna: WhatsApp colapsa los
   espacios seguidos y la cifra se pegaría a la etiqueta. */
const RELLENO = '\u00a0';

/** Texto de una línea del mensaje de WhatsApp: etiqueta a la izquierda y
    cifra en la columna fija (`money()` intacto — contrato transaccional). */
export function lineaTexto(p: Producto, l: Linea): string {
  const t = money(totalDe(p, l));
  /* Tres modos, UNA sola columna: cualquier etiqueta actual cabe en
     `ANCHO_ETIQUETA` (la más larga del catálogo mide 27) y la cifra cae
     siempre en la columna 34. En modo monto la cifra ES el monto
     (`totalDe` = valor), así que el dinero se escribe UNA sola vez y el
     equivalente en kg va en la etiqueta: antes el renglón decía
     «Bs. 500 en X (0.05 kg) — Bs. 500» — cifra repetida y fuera de la
     columna. */
  const etiqueta = l.modo === 'unidad'
    ? `${l.valor} × ${p.nombre}`
    : `${fmtKg(kilosDe(p, l))} kg de ${p.nombre}`;
  const falta = Math.max(1, ANCHO_ETIQUETA - etiqueta.length);
  return `• ${etiqueta}${RELLENO.repeat(falta)}${t}`;
}

export const textoEntrega = (entrega: Entrega, direccion: string) =>
  entrega === 'delivery' ? `Delivery — ${direccion}` : 'Retiro en el local';
