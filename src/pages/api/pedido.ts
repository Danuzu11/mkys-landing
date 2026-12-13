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
/* Respaldo: el mismo JSON que pinta el front, para cuando la tabla
   `productos` no existe todavía en Supabase (S13). */
import catalogoLocal from '../../data/catalogo.json';
import { esFlexible, fmtKg, itemsParaGuardar, kilosDe, totalDe } from '../../lib/pedido';
import { armarMensaje } from '../../lib/whatsapp';
import {
  bloquearCuerpo, bloquearEntrada, cfgServidor, encabezados, ES_UUID_V4,
  fetchConTope, traerCatalogo, type CfgServidor,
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
const TOPE_TELEFONO = 30;   // longitud razonable de un número escrito a mano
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

  /* Primero el origen, después el límite: un Origin distinto (incluido
     `null` de un iframe sandbox) ni gasta presupuesto, y la respuesta es
     la misma que en /api/factura — el preludio vive en un helper. */
  const rechazo = bloquearEntrada('pedido', ctx, TOPE_PEDIDOS);
  if (rechazo) return rechazo;

  const cfg = cfgServidor();
  if (!cfg) return json(500, { ok: false, motivo: 'sin-config' });

  /* Tope de cuerpo ANTES de parsearlo (CRITICAL R4-BODY-CHUNKED): se
     exige Content-Length y se respeta el tope, así request.formData()
     jamás bufferiza bytes arbitrarios en el único proceso que sirve el
     sitio — el body chunked se quedaba fuera con la guarda vieja. */
  const cuerpo = bloquearCuerpo(request, TOPE_CUERPO);
  if (cuerpo) return cuerpo;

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
  const telefono = String(fd.get('telefono') ?? '').trim();
  const entrega = String(fd.get('entrega') ?? '');
  const captura = fd.get('captura');

  if (!ES_UUID_V4.test(id)) return json(400, { ok: false, motivo: 'id' });
  if (nombre.length < TOPE_NOMBRE.min || nombre.length > TOPE_NOMBRE.max) {
    return json(400, { ok: false, motivo: 'nombre' });
  }
  /* S2: el teléfono es un dato EXIGIDO del pedido — mismo formato que el
     formulario (dígitos con espacios, +, - y paréntesis) y al menos 7
     dígitos. Lo que falta o no pasa no llega ni a subir la foto. */
  {
    const digitos = telefono.replace(/\D/g, '');
    if (!telefono || telefono.length > TOPE_TELEFONO
      || !/^[0-9+\-()\s]+$/.test(telefono) || digitos.length < 7) {
      return json(400, { ok: false, motivo: 'telefono' });
    }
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

  /* Catálogo y subida no dependen uno del otro: se piden en paralelo y el
     peor caso baja de ~12 s a ~8 s antes del insert (S2 — el usuario veía
     "Guardando tu pedido…" demasiado tiempo). El insert sigue esperando a
     los dos: la fila nunca existe sin foto y el total exige el catálogo.
     Un pedido rechazado después (stock) puede dejar la foto huérfana en el
     bucket — ruido invisible que anon no puede ver ni listar. */
  const [remoto, subida] = await Promise.all([
    traerCatalogo(cfg),
    subirCaptura(cfg, id, ext, captura),
  ]);
  /* Primero el upstream, sin saltearlo: cuando vuelva la tabla `productos`
     manda la tabla. Si no devuelve nada (tabla quitada / vacía), el
     respaldo es el JSON embebido — el mismo que pinta el front. El 502
     queda sólo para el caso defensivo en que NI el upstream NI el JSON
     aportan productos (S13: el cliente no debe perder la factura en línea). */
  let productos: Producto[] | null = remoto && remoto.length > 0 ? remoto : null;
  if (!productos) {
    const local = catalogoLocal.productos as Producto[];
    if (local.length > 0) {
      productos = local;
      console.error('[mkys] catálogo remoto no disponible: el pedido se validó contra el JSON embebido (src/data/catalogo.json)');
    }
  }
  if (!productos) return json(502, { ok: false, motivo: 'catalogo' });
  if (subida === 'fallo') return json(502, { ok: false, motivo: 'subida' });

  /* La autoridad del precio: el catálogo se lee de la base, jamás de lo
     que mande el cliente. Si un id no existe o no alcanza el stock, el
     pedido no pasa — aunque el total que traiga diga otra cosa. */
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
    /* 1e-9: tolerancia de coma flotante — kilosDe divide valor/precio en
       modo monto, y sin ella un redondeo microscópico rechazaría un
       pedido que sí alcanza. */
    const exigido = lineas.reduce((s, l) => s + kilosDe(p, l), 0);
    if (exigido > p.stock + 1e-9) {
      const disp = esFlexible(p) ? `${fmtKg(p.stock)} kg` : `${p.stock} unidades`;
      return json(400, { ok: false, motivo: 'stock', msg: `Solo quedan ${disp} de ${p.nombre}.` });
    }
  }

  const items: Item[] = renglones.map(({ id: pid, l }) => ({ p: porId.get(pid)!, l }));
  const total = items.reduce((s, x) => s + totalDe(x.p, x.l), 0);
  const tasa = CONFIG.tasaUsd;

  /* La foto ya subió en paralelo con el catálogo; acá sólo queda la fila
     (nunca existe sin foto). */
  const ruta = `capturas-pago/${id}.${ext}`;
  const insert = await insertarFila(cfg, {
    id,
    nombre,
    direccion: direccion || null,
    nota: nota || null,
    telefono,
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
  /* El header ya pasó el filtro de arriba (o no venía): nunca un origen
     ajeno puede terminar en el link (hallazgo R1-ORIGIN-DERIVED-LINK). */
  const origenLink = (request.headers.get('origin') || new URL(request.url).origin).replace(/\/+$/, '');
  const link = `${origenLink}/factura/?i=${id}`;
  const mensaje = armarMensaje(
    { nombre, direccion, nota, telefono },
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
