/* Factura online: identidad idempotente, captura lista para el envío y
   guardado del pedido vía /api/pedido. Sin DOM salvo para recodificar la foto. */
import type { Entrega, Modo } from './tipos';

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

/** Deja la captura lista para el envío. Si el navegador no la decodifica
    (heic en algunos navegadores) o ya está compacta, viaja tal cual. */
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

export type MotivoFallo = 'sin-config' | 'subida' | 'insert' | 'tiempo' | 'error';
export type ResultadoGuardado =
  | { ok: true; link: string; mensaje: string }
  | { ok: false; motivo: MotivoFallo };

/** Un renglón tal como lo manda el navegador: sólo la intención de compra,
    sin precios ni totales — esos los calcula el servidor. */
export interface ItemIntencion {
  id: string;
  modo: Modo;
  valor: number;
}

export interface PedidoAGuardar {
  id: string;
  nombre: string;
  direccion: string;
  nota: string;
  telefono: string;
  entrega: Entrega;
  items: ItemIntencion[];
  archivo: File;
}

/** Motivos que el servidor devuelve tal cual; todo lo demás — validación,
    catálogo caído, límite de tasa — es un fallo genérico para el caller,
    que sólo mira `ok`. */
function motivoDe(crudo: unknown): MotivoFallo {
  const m = (crudo as { motivo?: unknown } | null | undefined)?.motivo;
  return m === 'sin-config' || m === 'subida' || m === 'insert' ? m : 'error';
}

async function guardar(p: PedidoAGuardar): Promise<ResultadoGuardado> {
  /* La recodificación sigue en el navegador: el servidor recibe la foto ya
     compacta y sólo valida tipo y peso. */
  const { blob, ext } = await prepararCaptura(p.archivo);
  const nombreArchivo = `${p.id}.${ext}`;
  /* Un blob sin tipo viaja como jpeg, igual que el Content-Type que mandaba
     la subida directa al bucket. */
  const captura = blob.type ? blob : new File([blob], nombreArchivo, { type: 'image/jpeg' });

  /* Sólo la intención: id, datos, entrega, renglones {id,modo,valor} y la
     foto. Los precios, el total, el mensaje y el link los calcula el
     servidor — editar el HTML no cambia lo que llega al chat (S2). */
  const fd = new FormData();
  fd.append('id', p.id);
  fd.append('nombre', p.nombre);
  fd.append('direccion', p.direccion);
  fd.append('nota', p.nota);
  fd.append('telefono', p.telefono);
  fd.append('entrega', p.entrega);
  fd.append('items', JSON.stringify(p.items));
  fd.append('captura', captura, nombreArchivo);

  const r = await fetch('/api/pedido', { method: 'POST', body: fd });
  let cuerpo: { ok?: unknown; motivo?: unknown; link?: unknown; mensaje?: unknown } | null = null;
  try { cuerpo = await r.json(); } catch { cuerpo = null; }
  if (r.ok && cuerpo?.ok === true
    && typeof cuerpo.link === 'string' && typeof cuerpo.mensaje === 'string') {
    return { ok: true, link: cuerpo.link, mensaje: cuerpo.mensaje };
  }
  /* El servidor trata al duplicado como éxito (mismo id = mismo link): aquí
     sólo queda mapear los fallos. */
  return { ok: false, motivo: motivoDe(cuerpo) };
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
    quedar sin salir por una red lenta, un fallo de red o una respuesta
    ilegible — si algo se rompe, se manda sólo por WhatsApp. */
export async function guardarPedido(p: PedidoAGuardar): Promise<ResultadoGuardado> {
  try {
    return await conTope(guardar(p), 15_000, { ok: false, motivo: 'tiempo' });
  } catch {
    return { ok: false, motivo: 'error' };
  }
}
