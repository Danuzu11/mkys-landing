/* Factura online: identidad idempotente, captura lista para el bucket y
   guardado del pedido. Sin DOM salvo para recodificar la foto. */
import type { Entrega, Item } from './tipos';
import { textoMonto, totalDe } from './pedido';
import { supabase } from './supabase';

export const BUCKET = 'capturas-pago';
export const TABLA = 'transacciones';

/** Por encima de estos cortes la captura se recodifica; si no, viaja tal cual. */
const TOPE_PESO = 1_500_000;   // 1.5 MB
const TOPE_LADO = 1920;        // px del lado más largo

function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  /* Respaldo para contextos sin `randomUUID`: 122 bits aleatorios en forma v4. */
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  let h = '';
  for (let i = 0; i < 16; i++) h += b[i].toString(16).padStart(2, '0');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/* Identidad de la factura guardada en localStorage: una sola por combinación
   carrito + captura, compartida entre pestañas. Si viviera en una variable de
   módulo, dos pestañas del mismo carrito generarían dos uuid y saldrían dos
   facturas para un mismo pedido. */
const CLAVE_IDENTIDAD = 'myks-factura';

let memoria: { firma: string; id: string } | null = null;

function leerIdentidad(): { firma: string; id: string } | null {
  try {
    const crudo = localStorage.getItem(CLAVE_IDENTIDAD);
    if (!crudo) return null;
    const x = JSON.parse(crudo) as { firma?: unknown; id?: unknown };
    return typeof x.firma === 'string' && typeof x.id === 'string'
      ? { firma: x.firma, id: x.id }
      : null;
  } catch {
    /* Sin localStorage (modo privado, sin permisos): nos quedamos en memoria. */
    return memoria;
  }
}

function guardarIdentidad(firma: string, id: string): void {
  memoria = { firma, id };
  try {
    localStorage.setItem(CLAVE_IDENTIDAD, JSON.stringify({ firma, id }));
  } catch { /* modo privado: vale la copia en memoria */ }
}

/** Identidad de la factura: uno sólo por combinación carrito + captura.
    Un reintento con el mismo carrito y la misma foto reutiliza el id, así que
    el insert no duplica y el link de WhatsApp siempre es el mismo. Si cambia
    el carrito o la foto, cambia el id: es otro pedido.
    El `lastModified` queda fuera a propósito: volver a elegir el mismo archivo
    desde la galería no debe crear una segunda factura. */
export function idDeFactura(
  carrito: unknown,
  captura: { name: string; size: number },
): string {
  const firma = `${JSON.stringify(carrito)}|${captura.name}|${captura.size}`;
  const guardada = leerIdentidad();
  if (guardada && guardada.firma === firma) return guardada.id;
  const nueva = uuid();
  guardarIdentidad(firma, nueva);
  return nueva;
}

/** Se llama cuando el pedido ya salió: el próximo empieza con id nuevo. */
export function olvidarFactura(): void {
  memoria = null;
  try {
    localStorage.removeItem(CLAVE_IDENTIDAD);
  } catch { /* modo privado: basta con la copia en memoria */ }
}

export function urlDeFactura(origen: string, idFactura: string): string {
  return `${origen.replace(/\/+$/, '')}/factura/?i=${idFactura}`;
}

function extension(tipo: string): string {
  switch (tipo) {
    case 'image/png': return 'png';
    case 'image/webp': return 'webp';
    case 'image/heic': return 'heic';
    case 'image/heif': return 'heif';
    default: return 'jpg';
  }
}

function decodificar(src: Blob): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(src);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolver(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('no se pudo decodificar')); };
    img.src = url;
  });
}

/** Deja la captura lista para el bucket. Si el navegador no la decodifica
    (heic en algunos navegadores) o ya está compacta, se sube tal cual. */
export async function prepararCaptura(archivo: File): Promise<{ blob: Blob; ext: string }> {
  const ext = extension(archivo.type);
  let img: HTMLImageElement;
  try {
    img = await decodificar(archivo);
  } catch {
    return { blob: archivo, ext };
  }

  const largo = Math.max(img.naturalWidth, img.naturalHeight);
  if (!largo || (archivo.size <= TOPE_PESO && largo <= TOPE_LADO)) {
    return { blob: archivo, ext };
  }

  const escala = Math.min(1, TOPE_LADO / largo);
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala));
  const alto = Math.max(1, Math.round(img.naturalHeight * escala));
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return { blob: archivo, ext };
  ctx.drawImage(img, 0, 0, ancho, alto);
  const blob = await new Promise<Blob | null>(res => lienzo.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) return { blob: archivo, ext };
  return { blob, ext: 'jpg' };
}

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

export type MotivoFallo = 'sin-config' | 'subida' | 'insert' | 'tiempo' | 'error';
export type ResultadoGuardado = { ok: true; ruta: string } | { ok: false; motivo: MotivoFallo };

export interface PedidoAGuardar {
  id: string;
  nombre: string;
  direccion: string;
  nota: string;
  entrega: Entrega;
  items: Item[];
  totalBs: number;
  tasaUsd: number;
  archivo: File;
}

function esDuplicado(e: { message?: string; code?: string; status?: number | string }): boolean {
  const m = (e.message || '').toLowerCase();
  return e.code === '23505' || e.status === 409 || m.includes('already exists') || m.includes('duplicate');
}

async function guardar(p: PedidoAGuardar): Promise<ResultadoGuardado> {
  const sb = await supabase();
  if (!sb) return { ok: false, motivo: 'sin-config' };

  const { blob, ext } = await prepararCaptura(p.archivo);
  const objeto = `${p.id}.${ext}`;
  const ruta = `${BUCKET}/${objeto}`;

  /* Primero la foto, después la fila: una fila sin foto es una factura rota,
     un objeto huérfano es ruido invisible (anon no puede ni verlo). */
  const { error: subida } = await sb.storage.from(BUCKET).upload(objeto, blob, {
    contentType: blob.type || 'image/jpeg',
  });
  /* Un reintento reutiliza el mismo id y por tanto el mismo nombre: si ya
     existe, la foto de este pedido ya está subida y seguimos adelante. */
  if (subida && !esDuplicado(subida)) return { ok: false, motivo: 'subida' };

  /* `insert` sin `.select()`: PostgREST responde con cuerpo vacío (verificado
     contra el proyecto), así que no necesita permiso de SELECT. El RLS
     rechaza rutas ajenas al id y estados distintos de 'pendiente'.
     Clave duplicada = el reintento del mismo pedido: la fila ya existe con
     este id (mismo carrito, misma foto) y el link sigue siendo el bueno. */
  const { error: insert } = await sb.from(TABLA).insert({
    id: p.id,
    nombre: p.nombre,
    direccion: p.direccion.trim() || null,
    nota: p.nota.trim() || null,
    entrega: p.entrega,
    items: itemsParaGuardar(p.items),
    total_bs: p.totalBs,
    tasa_usd: p.tasaUsd,
    captura_path: ruta,
    estado: 'pendiente',
  });
  if (insert && !esDuplicado(insert)) return { ok: false, motivo: 'insert' };
  return { ok: true, ruta };
}

async function conTope<T>(p: Promise<T>, ms: number, alVencer: T): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<T>(res => { reloj = setTimeout(() => res(alVencer), ms); });
  try {
    return await Promise.race([p, tope]);
  } finally {
    if (reloj) clearTimeout(reloj);
  }
}

/** Guarda la factura con un tope y sin poder lanzar: el pedido no puede
    quedar sin salir por una red lenta, un fallo de red o una importación
    diferida que falle — si algo se rompe, se manda sólo por WhatsApp. */
export async function guardarPedido(p: PedidoAGuardar): Promise<ResultadoGuardado> {
  try {
    return await conTope(guardar(p), 15_000, { ok: false, motivo: 'tiempo' });
  } catch {
    return { ok: false, motivo: 'error' };
  }
}
