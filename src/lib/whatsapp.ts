/* Mensaje de WhatsApp y comprobante imprimible: puro, sin DOM. */
import type { DatosPedido, Entrega, Item } from './tipos';
import { CONFIG } from '../config';
import {
  esc, fmtKg, kilosDe, lineaTexto, money, textoEntrega, textoMonto, totalDe, totalItems,
} from './pedido';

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

export function armarComprobante(
  d: DatosPedido,
  items: Item[],
  entrega: Entrega,
): string {
  const filas = items.map(({ p, l }) => `
    <tr>
      <td>${esc(textoMonto(p, l))}</td>
      <td>${esc(p.nombre)}<br><span style="font-size:9pt">${money(p.precio)} ${esc(p.unidad)}</span></td>
      <td class="num">${l.modo === 'monto' ? '—' : money(p.precio)}</td>
      <td class="num">${money(totalDe(p, l))}</td>
    </tr>`).join('');

  const modo = textoEntrega(entrega, d.direccion);

  return `
    <h1>${esc(CONFIG.nombre)}</h1>
    <p class="cb-dir">${esc(CONFIG.direccion)} · RIF ${esc(CONFIG.rif)} · ${esc(CONFIG.whatsappVisible)}</p>
    <h2>Comprobante de pedido</h2>
    <table>
      <thead><tr><th>Cant.</th><th>Producto</th><th class="num">Precio</th><th class="num">Importe</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="cb-total"><span>Total</span><span>${money(totalItems(items))}</span></div>
    <dl>
      <dt>Cliente</dt><dd>${esc(d.nombre)}</dd>
      <dt>Entrega</dt><dd>${esc(modo)}</dd>
      ${d.nota ? `<dt>Nota</dt><dd>${esc(d.nota)}</dd>` : ''}
      <dt>Fecha</dt><dd>${esc(new Date().toLocaleString('es-VE'))}</dd>
    </dl>
    <p class="cb-aviso"><strong>Comprobante de pedido.</strong> Documento interno del local. No es una factura fiscal
    y no tiene validez tributaria. La atención del pedido se confirma por WhatsApp.</p>
    <p class="cb-pie">${esc(CONFIG.nombre)} · RIF ${esc(CONFIG.rif)} · ${esc(CONFIG.direccion)}</p>`;
}
