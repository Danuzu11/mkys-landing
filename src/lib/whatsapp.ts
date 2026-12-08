/* Mensaje de WhatsApp: puro, sin DOM. */
import type { DatosPedido, Entrega, Item } from './tipos';
import { CONFIG, mediosPagoTexto } from '../config';
import { lineaTexto, money, moneyUsd, textoEntrega } from './pedido';

/** Tasa usada para el equivalente en dólares (la modal la calcula). */
export interface InfoPago {
  usd: number;
  tasa: number;
}

export function armarMensaje(
  d: DatosPedido,
  items: Item[],
  total: number,
  entrega: Entrega,
  pago?: InfoPago,
  factura?: string,
): string {
  const partes = [
    `*${CONFIG.nombre} — Pedido*`,
    '',
    ...items.map(({ p, l }) => lineaTexto(p, l)),
    '',
    `*Total: ${money(total)}*`,
  ];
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
