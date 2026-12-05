/* POST /api/pedido — la única puerta de entrada para guardar un pedido.

   El navegador manda sólo la INTENCIÓN: uuid, datos de contacto, entrega,
   renglones {id, modo, valor} y la foto. Los precios, el stock, el total,
   el mensaje de WhatsApp y el link los calcula ESTE servidor contra la
   tabla `productos`: editar el HTML no cambia lo que se guarda ni lo que
   llega al chat. La escritura sigue pasando por RLS con la clave anon —
   el servidor no es dueño de la base, sólo añade la validación que RLS
   no puede hacer (que el total corresponda a los renglones). */
import type { APIRoute } from 'astro';
import type { Entrega, Item, Linea, Modo, Producto } from '../../lib/tipos';
import { CONFIG } from '../../config';
import { esFlexible, fmtKg, itemsParaGuardar, kilosDe, totalDe } from '../../lib/pedido';
import { armarMensaje } from '../../lib/whatsapp';
import {
  cfgServidor, encabezados, ES_UUID_V4, fetchConTope, limiteDeRecurso,
  traerCatalogo, type CfgServidor,
} from '../../lib/api-servidor';

export const prerender = false;

/** La política del bucket sólo acepta estas extensiones; el tipo manda. */
const EXT_POR_TIPO: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};
const MODOS: Modo[] = ['peso', 'monto', 'unidad'];
const TOPE_ARCHIVO = 10 * 1024 * 1024; // 10 MB: la recodificación del cliente deja todo muy por debajo
/* Cuerpo completo (archivo + campos + bordes multipart): se rechaza ANTES de
   parsearlo — el hallazgo R4-BODY-BUFFER/R1-unbounded-multipart-parse. */
const TOPE_CUERPO = TOPE_ARCHIVO + 1_000_000;
const ID_PRODUCTO = /^[a-z0-9]{1,20}$/;
const TOPE_RENGLONES = 50;
const TOPE_VALOR = 1e7; // tope de abuso por renglón (≈10 M Bs.): nadie compra eso de verdad
const TOPE_NOMBRE = { min: 2, max: 120 };
const TOPE_TEXTO = 500; // sanción de abuso, no de negocio: el formulario no limita
const TOPE_PEDIDOS = 10; // por IP y minuto — la S5 anti-script

const json = (estado: number, cuerpo: unknown) =>
  Response.json(cuerpo, { status: estado });

type Resultado = 'ok' | 'duplicado' | 'fallo';

async function subirCaptura(
  cfg: CfgServidor, id: string, ext: string, archivo: File,
): Promise<Resultado> {
  try {
    const r = await fetchConTope(`${cfg.url}/storage/v1/object/capturas-pago/${id}.${ext}`, {
      method: 'POST',
      headers: encabezados(cfg, { 'Content-Type': archivo.type }),
      body: await archivo.arrayBuffer(),
    });
    if (r.ok) return 'ok';
    const texto = await r.text();
    /* El reintento reutiliza el mismo uuid y por tanto el mismo nombre:
       si ya existe, la foto de este pedido ya está subida. */
    if (r.status === 409 || /duplicate|already exists/i.test(texto)) return 'duplicado';
    console.error('[mkys] subida de captura rechazada:', r.status, texto.slice(0, 200));
    return 'fallo';
  } catch (e) {
    console.error('[mkys] subida de captura sin respuesta:', e);
    return 'fallo';
  }
}

async function insertarFila(cfg: CfgServidor, fila: Record<string, unknown>): Promise<Resultado> {
  try {
    const r = await fetchConTope(`${cfg.url}/rest/v1/transacciones`, {
      method: 'POST',
      headers: encabezados(cfg, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      }),
      body: JSON.stringify(fila),
    });
    if (r.ok) return 'ok';
    const texto = await r.text();
    /* Clave duplicada = el reintento del mismo pedido: la fila ya existe
       con este id y el link sigue siendo el bueno. */
    if (r.status === 409 || /23505|duplicate|already exists/i.test(texto)) return 'duplicado';
    console.error('[mkys] insert de transacción rechazado:', r.status, texto.slice(0, 200));
    return 'fallo';
  } catch (e) {
    console.error('[mkys] insert de transacción sin respuesta:', e);
    return 'fallo';
  }
}

interface RenglonEntrada { id: string; l: Linea }

function leerItems(crudo: unknown): RenglonEntrada[] | null {
  if (!Array.isArray(crudo) || crudo.length < 1 || crudo.length > TOPE_RENGLONES) return null;
  const salida: RenglonEntrada[] = [];
  for (const x of crudo) {
    const r = x as { id?: unknown; modo?: unknown; valor?: unknown };
    if (typeof r?.id !== 'string' || !ID_PRODUCTO.test(r.id)) return null;
    if (typeof r.modo !== 'string' || !MODOS.includes(r.modo as Modo)) return null;
    if (typeof r.valor !== 'number' || !isFinite(r.valor) || r.valor <= 0 || r.valor > TOPE_VALOR) return null;
    salida.push({ id: r.id, l: { modo: r.modo as Modo, valor: r.valor } });
  }
  return salida;
}

export const POST: APIRoute = async (ctx) => {
  const { request } = ctx;

  /* El límite va primero: es la puerta anti-script y no cuesta nada. */
  let socket: string | undefined;
  try { socket = ctx.clientAddress; } catch { socket = undefined; }
  const bloqueado = limiteDeRecurso('pedido', request, socket, TOPE_PEDIDOS);
  if (bloqueado) return bloqueado;

  const cfg = cfgServidor();
  if (!cfg) return json(500, { ok: false, motivo: 'sin-config' });

  /* Origen: el POST sólo se acepta desde este sitio — o sin cabecera, que
     es un cliente script que paga con su propia IP. Un Origin distinto
     (incluido `null` de un iframe sandbox) ni gasta presupuesto
     (hallazgo R1-CROSS-ORIGIN-ORDER-POST). */
  const origen = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origen) {
    let coincide = false;
    try { coincide = new URL(origen).host === host; } catch { coincide = false; }
    if (!coincide) return json(403, { ok: false, motivo: 'origen' });
  }

  /* Tope de cuerpo ANTES de parsearlo: se EXIGE Content-Length — sin
     cabecera (body chunked) o con valor no numérico no se parsea nada,
     así request.formData() jamás bufferiza bytes arbitrarios en el único
     proceso que sirve el sitio (CRITICAL R4-BODY-CHUNKED / R1-PEDIDO-
     CHUNKED-BYPASS: mirar sólo el número dejaba colarse lo chunked). */
  const crudo = request.headers.get('content-length');
  if (crudo === null) return json(411, { ok: false, motivo: 'largo' });
  const largo = Number(crudo);
  if (!Number.isFinite(largo) || largo > TOPE_CUERPO) {
    return json(413, { ok: false, motivo: 'peso' });
  }

  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return json(400, { ok: false, motivo: 'forma' });
  }

  const id = String(fd.get('id') ?? '');
  const nombre = String(fd.get('nombre') ?? '').trim();
  const direccion = String(fd.get('direccion') ?? '').trim();
  const nota = String(fd.get('nota') ?? '').trim();
  const entrega = String(fd.get('entrega') ?? '');
  const captura = fd.get('captura');

  if (!ES_UUID_V4.test(id)) return json(400, { ok: false, motivo: 'id' });
  if (nombre.length < TOPE_NOMBRE.min || nombre.length > TOPE_NOMBRE.max) {
    return json(400, { ok: false, motivo: 'nombre' });
  }
  if (direccion.length > TOPE_TEXTO || nota.length > TOPE_TEXTO) return json(400, { ok: false, motivo: 'largos' });
  if (entrega !== 'delivery' && entrega !== 'retiro') return json(400, { ok: false, motivo: 'entrega' });
  /* Misma regla que el formulario: sin dirección no hay delivery. */
  if (entrega === 'delivery' && !direccion) return json(400, { ok: false, motivo: 'direccion' });
  if (!(captura instanceof File)) return json(400, { ok: false, motivo: 'captura' });
  const ext = EXT_POR_TIPO[captura.type];
  if (!ext) return json(400, { ok: false, motivo: 'tipo' });
  if (captura.size <= 0 || captura.size > TOPE_ARCHIVO) return json(400, { ok: false, motivo: 'peso' });

  let renglones: RenglonEntrada[] | null;
  try {
    renglones = leerItems(JSON.parse(String(fd.get('items') ?? '')));
  } catch {
    renglones = null;
  }
  if (!renglones) return json(400, { ok: false, motivo: 'items' });

  /* La autoridad del precio: el catálogo se lee de la base, jamás de lo
     que mande el cliente. Si un id no existe o no alcanza el stock, el
     pedido no pasa — aunque el total que traiga diga otra cosa. */
  const productos = await traerCatalogo(cfg);
  if (!productos) return json(502, { ok: false, motivo: 'catalogo' });
  const porId = new Map(productos.map((p) => [p.id, p]));

  /* Stock AGREGADO por producto (hallazgo R3-items-duplicados): varios
     renglones del mismo id se exigen juntos contra el stock total, uno
     por uno cada línea pasaría el chequeo individual en conjunto no. */
  const grupos = new Map<string, { p: Producto; lineas: Linea[] }>();
  for (const { id: pid, l } of renglones) {
    const p = porId.get(pid);
    if (!p) return json(400, { ok: false, motivo: 'producto' });
    const grupo = grupos.get(pid);
    if (grupo) grupo.lineas.push(l);
    else grupos.set(pid, { p, lineas: [l] });
  }
  for (const { p, lineas } of grupos.values()) {
    const exigido = lineas.reduce((s, l) => s + kilosDe(p, l), 0);
    if (exigido > p.stock + 1e-9) {
      const disp = esFlexible(p) ? `${fmtKg(p.stock)} kg` : `${p.stock} unidades`;
      return json(400, { ok: false, motivo: 'stock', msg: `Solo quedan ${disp} de ${p.nombre}.` });
    }
  }

  const items: Item[] = renglones.map(({ id: pid, l }) => ({ p: porId.get(pid)!, l }));
  const total = items.reduce((s, x) => s + totalDe(x.p, x.l), 0);
  const tasa = CONFIG.tasaUsd;

  /* Primero la foto, después la fila: una fila sin foto es una factura
     rota, un objeto huérfano es ruido invisible (anon no puede ni verlo). */
  const subida = await subirCaptura(cfg, id, ext, captura);
  if (subida === 'fallo') return json(502, { ok: false, motivo: 'subida' });

  const ruta = `capturas-pago/${id}.${ext}`;
  const insert = await insertarFila(cfg, {
    id,
    nombre,
    direccion: direccion || null,
    nota: nota || null,
    entrega,
    items: itemsParaGuardar(items),
    total_bs: total,
    tasa_usd: tasa,
    captura_path: ruta,
    estado: 'pendiente',
  });
  if (insert === 'fallo') return json(502, { ok: false, motivo: 'insert' });

  /* El mensaje se arma ACÁ con los números de ACÁ: el chat y la base
     dicen lo mismo, y ninguno de los dos sale de un navegador manipulado.
     El origen del link es el que pasó el filtro de arriba (o la URL de la
     petición si no venía cabecera): un script ya no inyecta un dominio
     ajeno en el link (hallazgo R1-ORIGIN-DERIVED-LINK). */
  const origenLink = (origen || new URL(request.url).origin).replace(/\/+$/, '');
  const link = `${origenLink}/factura/?i=${id}`;
  const mensaje = armarMensaje(
    { nombre, direccion, nota },
    items,
    total,
    entrega as Entrega,
    { usd: total / tasa, tasa },
    link,
  );

  return json(200, {
    ok: true,
    id,
    link,
    mensaje,
    totalBs: total,
    tasaUsd: tasa,
    items: itemsParaGuardar(items),
  });
};
