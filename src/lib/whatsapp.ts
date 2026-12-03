/* Mensaje de WhatsApp: puro, sin DOM. */
import type { DatosPedido, Entrega, Item } from './tipos';
import { CONFIG } from '../config';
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
      `Medios de pago: ${CONFIG.mediosPago}`,
      'Captura de pago: la adjunto en este chat.',
    );
  }
  partes.push(
    '',
    `Entrega: ${textoEntrega(entrega, d.direccion)}`,
    `Cliente: ${d.nombre}`,
  );
  if (d.nota) partes.push(`Nota: ${d.nota}`);
  partes.push('', 'Pedido enviado desde la página.');
  return partes.join('\n');
}

export const linkWhatsApp = (texto: string) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
