/* Mensaje de WhatsApp: puro, sin DOM. */
import type { DatosPedido, Entrega, Item } from './tipos';
import { CONFIG } from '../config';
import { lineaTexto, money, textoEntrega } from './pedido';

export function armarMensaje(
  d: DatosPedido,
  items: Item[],
  total: number,
  entrega: Entrega,
): string {
  const partes = [
    `*${CONFIG.nombre} — Pedido*`,
    '',
    ...items.map(({ p, l }) => lineaTexto(p, l)),
    '',
    `*Total: ${money(total)}*`,
    '',
    `Entrega: ${textoEntrega(entrega, d.direccion)}`,
    `Cliente: ${d.nombre}`,
  ];
  if (d.nota) partes.push(`Nota: ${d.nota}`);
  partes.push('', 'Pedido enviado desde la página.');
  return partes.join('\n');
}

export const linkWhatsApp = (texto: string) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
