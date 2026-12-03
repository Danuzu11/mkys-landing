import { useCallback, useEffect, useState } from 'preact/hooks';
import { CONFIG, urlWa } from '../../config';
import { money, moneyUsd, textoEntrega } from '../../lib/pedido';

/* Factura virtual: la página que abre el link del WhatsApp. No genera PDF
   y no habla con supabase-js — sólo hace un POST a la Edge Function `factura`
   (la única puerta de lectura) con la clave que trae /env.js. */

interface Renglon {
  id: string;
  nombre: string;
  expresion: string;
  precio: number;
  unidad: string;
  total: number;
}

interface DatosFactura {
  id: string;
  created_at: string;
  nombre: string;
  direccion: string | null;
  nota: string | null;
  entrega: 'delivery' | 'retiro';
  items: Renglon[];
  total_bs: number;
  tasa_usd: number;
  total_usd: number;
  estado: string;
  captura_url: string | null;
}

type Vista = 'cargando' | 'ok' | 'sin-id' | 'no-existe' | 'cerrada' | 'error';

interface ConfigRuntime {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/* Lo que el cliente ve mientras el pedido se prepara. `entregado` y
   `rechazado` nunca llegan acá: la función ya devolvió 410. */
const ESTADOS: Record<string, { texto: string; icono: string }> = {
  pendiente: { texto: 'Recibido', icono: '#i-elegir' },
  en_proceso: { texto: 'En preparación', icono: '#i-reloj' },
  listo: { texto: 'Listo para entrega', icono: '#i-check' },
};

async function traer(id: string): Promise<{ vista: Vista; datos?: DatosFactura }> {
  const cfg = (window as unknown as { __MKYS?: ConfigRuntime }).__MKYS;
  if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) return { vista: 'error' };
  try {
    const r = await fetch(`${cfg.supabaseUrl}/functions/v1/factura`, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ id }),
    });
    if (r.status === 404) return { vista: 'no-existe' };
    if (r.status === 410) return { vista: 'cerrada' };
    if (!r.ok) return { vista: 'error' };
    const cuerpo = (await r.json()) as { factura?: DatosFactura };
    return cuerpo.factura ? { vista: 'ok', datos: cuerpo.factura } : { vista: 'error' };
  } catch {
    return { vista: 'error' };
  }
}

function Vacio({
  titulo, texto, alReintentar,
}: { titulo: string; texto: string; alReintentar?: () => void }) {
  return (
    <div class="factura-vacia">
      <h1>{titulo}</h1>
      <p>{texto}</p>
      {alReintentar ? (
        <button type="button" class="btn btn-primario" onClick={alReintentar}>
          Intentar de nuevo
        </button>
      ) : (
        <a class="btn btn-primario" href="/">Volver a la tienda</a>
      )}
    </div>
  );
}

export default function Factura() {
  const [vista, setVista] = useState<Vista>('cargando');
  const [datos, setDatos] = useState<DatosFactura | null>(null);
  /* Si la URL firmada ya venció o el objeto se fue, no dejamos el icono
     de imagen rota: caemos en el mismo mensaje de "ya no está disponible". */
  const [fotoRota, setFotoRota] = useState(false);

  const cargar = useCallback(async () => {
    setFotoRota(false);
    const id = new URLSearchParams(window.location.search).get('i')?.trim().toLowerCase() ?? '';
    if (!UUID.test(id)) {
      setDatos(null);
      setVista('sin-id');
      return;
    }
    const r = await traer(id);
    setDatos(r.datos ?? null);
    setVista(r.vista);
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  if (vista === 'cargando') {
    return (
      <div class="factura-carga" role="status">
        <h1>Cargando tu factura…</h1>
      </div>
    );
  }
  if (vista === 'sin-id') {
    return (
      <Vacio
        titulo="Enlace incompleto"
        texto="Este enlace no trae el número de factura. Copialo completo desde el mensaje de WhatsApp."
      />
    );
  }
  if (vista === 'no-existe') {
    return (
      <Vacio
        titulo="No encontramos esa factura"
        texto="Puede que el enlace esté incompleto. Copialo otra vez desde WhatsApp o escríbenos y te lo buscamos."
      />
    );
  }
  if (vista === 'cerrada') {
    return (
      <Vacio
        titulo="Esta factura ya no está disponible"
        texto="Tu pedido ya fue entregado, así que este enlace se cerró. Si necesitas una copia, escríbenos por WhatsApp."
      />
    );
  }
  if (vista === 'error' || !datos) {
    return (
      <Vacio
        titulo="No pudimos cargar la factura"
        texto="Revisa tu conexión e inténtalo otra vez."
        alReintentar={() => { setVista('cargando'); void cargar(); }}
      />
    );
  }

  const f = datos;
  const sello = ESTADOS[f.estado] ?? { texto: f.estado, icono: '#i-info' };
  const fecha = new Date(f.created_at);
  const fechaTxt = fecha.toLocaleDateString('es-VE', { day: '2-digit', month: 'long', year: 'numeric' });
  const horaTxt = fecha.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <article class="factura-hoja">
      <header class="factura-cab">
        <div>
          <h1>Tu factura</h1>
          <span class="fecha">{fechaTxt} · {horaTxt}</span>
        </div>
        <p class="factura-estado" data-estado={f.estado} role="status">
          <svg aria-hidden="true"><use href={sello.icono} /></svg>
          {sello.texto}
        </p>
      </header>

      <div class="factura-cuerpo">
        <section class="factura-foto">
          <h2 class="factura-hoja-h2">Captura del pago</h2>
          {f.captura_url && !fotoRota ? (
            <img
              src={f.captura_url}
              alt={`Captura del pago de ${f.nombre}`}
              onError={() => setFotoRota(true)}
            />
          ) : (
            <p class="factura-foto-nota">
              La captura de este pedido ya no está disponible. Escríbenos si necesitas verla.
            </p>
          )}
          <p class="factura-foto-nota">Recibida el {fechaTxt} a las {horaTxt}.</p>
        </section>

        <section class="factura-productos">
          <h2 class="factura-hoja-h2">Lo que compraste</h2>
          {f.items.map(r => (
            <div class="factura-renglon" key={r.id}>
              <span class="nom">
                {r.nombre}
                <small>{r.expresion} · {money(r.precio)} {r.unidad}</small>
              </span>
              <span class="importe">{money(r.total)}</span>
            </div>
          ))}
          <div class="factura-total">
            <span class="etiq">Total</span>
            <span>
              <span class="val">{money(f.total_bs)}</span>
              <span class="usd">≈ {moneyUsd(f.total_usd)} · tasa {Math.round(f.tasa_usd)} Bs./US$</span>
            </span>
          </div>
        </section>
      </div>

      <dl class="factura-datos">
        <div>
          <dt>Local</dt>
          <dd>
            {CONFIG.nombre}
            <br />
            {CONFIG.direccion}
            <br />
            RIF {CONFIG.rif}
          </dd>
        </div>
        <div>
          <dt>Cliente</dt>
          <dd>{f.nombre}</dd>
        </div>
        <div>
          <dt>Entrega</dt>
          <dd>{textoEntrega(f.entrega, f.direccion ?? '')}</dd>
        </div>
        <div>
          <dt>Nota</dt>
          <dd class={f.nota ? '' : 'vacio'}>{f.nota || 'Sin nota'}</dd>
        </div>
      </dl>

      <footer class="factura-pie">
        <div class="factura-acciones">
          <button type="button" class="btn btn-contorno" onClick={() => { setVista('cargando'); void cargar(); }}>
            Actualizar estado
          </button>
        </div>
        <a href={urlWa} target="_blank" rel="noopener noreferrer">¿Dudas? Escríbenos</a>
      </footer>
    </article>
  );
}
