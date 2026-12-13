/* Mensaje de WhatsApp: puro, sin DOM. */
import type { DatosPedido, Entrega, Item } from './tipos';
import { CONFIG, mediosPagoTexto } from '../config';
import { lineaTexto, money, moneyUsd, textoEntrega } from './pedido';

/** Tasa usada para el equivalente en dólares (la modal la calcula). */
export interface InfoPago {
  usd: number;
  tasa: number;
}

/** Sección del mensaje: una por categoría del catálogo, en el orden en
    que aparece la primera compra de cada una (S12). */
interface Seccion { titulo: string; lineas: string[] }

/** Agrupa los renglones por la categoría DEL CATÁLOGO: `p.cat` ya viaja
    en el producto — en el navegador viene del JSON y en el servidor de la
    tabla `productos` — así que no hace falta guardar `cat` en
    `itemsParaGuardar` (el jsonb sigue con los mismos campos). */
function seccionar(items: Item[]): Seccion[] {
  const porTitulo = new Map<string, Seccion>();
  for (const { p, l } of items) {
    /* Sin categoría (fila de la base sin `cat`) cae en la sección OTROS:
       el mensaje nunca se queda con un renglón suelto sin sección. */
    const titulo = (p.cat || '').trim().toUpperCase() || 'OTROS';
    const seccion = porTitulo.get(titulo);
    if (seccion) seccion.lineas.push(lineaTexto(p, l));
    else porTitulo.set(titulo, { titulo, lineas: [lineaTexto(p, l)] });
  }
  return [...porTitulo.values()];
}

export function armarMensaje(
  d: DatosPedido,
  items: Item[],
  total: number,
  entrega: Entrega,
  pago?: InfoPago,
  factura?: string,
): string {
  const partes = [`*${CONFIG.nombre} — Pedido*`, ''];
  /* Una sección por categoría, en mayúsculas, con línea en blanco ENTRE
     secciones: así el mensaje no queda «muy pegado y desordenado». */
  seccionar(items).forEach((s, i) => {
    if (i > 0) partes.push('');
    partes.push(`*${s.titulo}*`, ...s.lineas);
  });
  partes.push('', `*Total: ${money(total)}*`);
  if (pago) {
    partes.push(
      `Equivalente: ${moneyUsd(pago.usd)} (tasa ${Math.round(pago.tasa)} Bs./US$)`,
      `Medios de pago: ${mediosPagoTexto}`,
      'Captura de pago: la adjunto en este chat.',
    );
  }
  partes.push(
    '',
    `Entrega: ${textoEntrega(entrega, d.direccion)}`,
    `Cliente: ${d.nombre}`,
    /* S2: el teléfono viaja justo debajo del nombre (S12 lo pinea). */
    `Teléfono: ${d.telefono}`,
  );
  if (d.nota) partes.push(`Nota: ${d.nota}`);
  /* El link sólo viaja si la factura quedó registrada: un enlace roto en el
     chat de un cliente es peor que no ponerlo. */
  if (factura) {
    partes.push('', `Tu factura (con el estado de tu pedido):`, factura);
  }
  partes.push('', 'Pedido enviado desde la página.');
  return partes.join('\n');
}

export const linkWhatsApp = (texto: string) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;

/** El esquema del botón «Open app» de WhatsApp: abre la app YA en el chat
    (celular y escritorio con la app instalada), sin página intermedia. */
export const linkApp = (texto: string) =>
  `whatsapp://send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(texto)}`;

/** WhatsApp Web directo: cae en el chat sin el rodeo de wa.me (que en
    escritorio aterriza en una página con «Continue to WhatsApp Web»). */
export const linkWeb = (texto: string) =>
  `https://web.whatsapp.com/send?phone=${CONFIG.whatsapp}&text=${encodeURIComponent(texto)}`;

/** ¿Es un teléfono? Se le pasa el UA para que el módulo siga sin tocar
    el DOM. En el celular sin app, WhatsApp no corre en el navegador:
    ahí manda wa.me, que funciona con y sin app. */
export const esMovil = (ua: string) => /android|iphone|ipad|ipod|mobile/i.test(ua);
