import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { CONFIG, urlWa } from '../../config';
import type { DatosPedido, Linea, Producto } from '../../lib/tipos';
import { estadoMonto, money, textoMonto, textoEntrega, totalDe } from '../../lib/pedido';
import { armarComprobante, armarMensaje, linkWhatsApp } from '../../lib/whatsapp';
import { items$, lineas$, prepararCarrito, quitar, setLinea, total$ } from '../../stores/carrito';
import {
  abrirPanel, aviso$, cerrarPanel, entrega$, limpiarAviso, mostrarAviso, panel$, pulso$,
  setEntrega,
} from '../../stores/ui';
import ControlMonto from './ControlMonto';

const FONDOS = ['main', 'footer', '.rotulo', '.panel-gatillo'];

/* Todos los gatillos [data-abrir-pedido] —incluido el HTML estático del nav—
   reflejan el estado del panel. Es lo mismo que hacía el script original. */
function sincronizarGatillos(estado: 'true' | 'false') {
  document.querySelectorAll('[data-abrir-pedido]').forEach(b => b.setAttribute('aria-expanded', estado));
}

function Renglon({ p, linea }: { p: Producto; linea: Linea }) {
  return (
    <div class="renglon" data-id={p.id}>
      <div class="renglon-top">
        <span class="renglon-nom">
          {p.nombre}{' '}
          <small>{textoMonto(p, linea)} · {money(p.precio)} {p.unidad}</small>
        </span>
        <span class="renglon-total">{money(totalDe(p, linea))}</span>
      </div>
      <ControlMonto
        producto={p}
        linea={linea}
        ctx="renglon"
        onChange={n => setLinea('renglon', p.id, n)}
      />
      <div class="renglon-ctrl">
        <button type="button" class="quitar" data-quitar={p.id} onClick={() => quitar(p.id)}>
          Quitar
        </button>
      </div>
    </div>
  );
}

/* Isla del pedido: gatillo, panel lateral, talonario, formulario y salida a WhatsApp.
   Sustituye a pintarPedido/pintarResumen y a toda la delegación de eventos. */
export default function Pedido() {
  const items = useStore(items$);
  const total = useStore(total$);
  const n = useStore(lineas$);
  const abierto = useStore(panel$) === 'abierto';
  const entrega = useStore(entrega$);
  const aviso = useStore(aviso$);
  const pulso = useStore(pulso$);

  const [datos, setDatos] = useState<DatosPedido>({ nombre: '', direccion: '', nota: '' });
  const [invalidos, setInvalidos] = useState({ nombre: false, direccion: false });
  const [copiado, setCopiado] = useState(false);

  const fondoRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const gatilloRef = useRef<HTMLButtonElement>(null);
  const previo = useRef<Element | null>(null);
  const primera = useRef(true);

  useEffect(() => {
    prepararCarrito();
    const talon = document.getElementById('talonFecha');
    if (talon) {
      talon.textContent = new Date().toLocaleDateString('es-VE',
        { day: '2-digit', month: 'long', year: 'numeric' });
    }
    document.getElementById('formPedido')?.setAttribute('novalidate', '');
  }, []);

  /* Abrir/cerrar: el único punto que toca nodos ajenos a la isla (fondo, scroll, foco). */
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const fondo = fondoRef.current;
    const panel = panelRef.current;
    if (!fondo || !panel) return;

    if (abierto) {
      previo.current = document.activeElement;
      fondo.hidden = false;
      const raf = requestAnimationFrame(() => {
        fondo.classList.add('abierto');
        panel.classList.add('abierto');
      });
      panel.setAttribute('aria-hidden', 'false');
      panel.removeAttribute('inert');
      FONDOS.forEach(s => document.querySelector(s)?.setAttribute('inert', ''));
      sincronizarGatillos('true');
      document.body.style.overflow = 'hidden';
      const t = setTimeout(() => document.getElementById('btnCerrarPanel')?.focus(), 80);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(t);
      };
    }

    fondo.classList.remove('abierto');
    panel.classList.remove('abierto');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');
    FONDOS.forEach(s => document.querySelector(s)?.removeAttribute('inert'));
    sincronizarGatillos('false');
    document.body.style.overflow = '';
    const t = setTimeout(() => {
      if (panel$.get() !== 'abierto') fondo.hidden = true;
    }, 340);
    const foco = previo.current;
    if (foco && document.contains(foco) && 'focus' in foco) (foco as HTMLElement).focus();
    return () => clearTimeout(t);
  }, [abierto]);

  /* Escape cierra el panel. Un solo oyente en toda la página. */
  useEffect(() => {
    const alPulsarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && panel$.get() === 'abierto') {
        e.preventDefault();
        cerrarPanel();
      }
    };
    document.addEventListener('keydown', alPulsarEscape);
    return () => document.removeEventListener('keydown', alPulsarEscape);
  }, []);

  /* Los gatillos que quedan en HTML estático (nav del rótulo) también abren:
     un único oyente de mando, sin repintar nada. abrirPanel es idempotente. */
  useEffect(() => {
    const alPulsarGatillo = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('[data-abrir-pedido]')) abrirPanel();
    };
    document.addEventListener('click', alPulsarGatillo);
    return () => document.removeEventListener('click', alPulsarGatillo);
  }, []);

  /* Pulso visual al agregar un producto. */
  useEffect(() => {
    const b = gatilloRef.current;
    if (!pulso || !b) return;
    b.classList.add('pulsa');
    const t = setTimeout(() => b.classList.remove('pulsa'), 240);
    return () => clearTimeout(t);
  }, [pulso]);

  const cambiarDato = (campo: keyof DatosPedido, valor: string) =>
    setDatos(prev => ({ ...prev, [campo]: valor }));

  function validar(): DatosPedido | null {
    limpiarAviso();
    setInvalidos({ nombre: false, direccion: false });

    if (!items.length) {
      mostrarAviso('Tu pedido está vacío. Agrega algo desde la lista de precios.');
      const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      document.getElementById('precios')?.scrollIntoView({ behavior: suave, block: 'start' });
      return null;
    }
    for (const { p, l } of items) {
      const est = estadoMonto(p, l);
      if (!est.ok) {
        mostrarAviso(est.msg);
        const campo = document.querySelector(
          `[data-campo][data-ctx="renglon"][data-id="${p.id}"]`) as HTMLInputElement | null;
        if (campo) {
          campo.setAttribute('aria-invalid', 'true');
          campo.scrollIntoView({ block: 'center' });
          campo.focus();
        }
        return null;
      }
    }
    if (!datos.nombre) {
      mostrarAviso('Pon tu nombre para saber quién hace el pedido.');
      setInvalidos(prev => ({ ...prev, nombre: true }));
      document.getElementById('campoNombre')?.focus();
      return null;
    }
    if (entrega === 'delivery' && !datos.direccion) {
      mostrarAviso('Pon tu dirección para que te lo podamos llevar.');
      setInvalidos(prev => ({ ...prev, direccion: true }));
      document.getElementById('campoDireccion')?.focus();
      return null;
    }
    return datos;
  }

  const alEnviar = (e: Event) => {
    e.preventDefault();
    const d = validar();
    if (!d) return;
    const texto = armarMensaje(d, items, total, entrega);
    let w: Window | null = null;
    try {
      w = window.open(linkWhatsApp(texto), '_blank');
    } catch {
      w = null;
    }
    if (w) {
      try {
        w.opener = null;
      } catch {
        /* noop */
      }
    } else {
      mostrarAviso('No se pudo abrir WhatsApp. Usa el botón “Copiar el pedido” y pégalo en el chat.');
    }
  };

  const alComprobante = () => {
    const d = validar();
    if (!d) return;
    const el = document.getElementById('comprobante');
    if (el) el.innerHTML = armarComprobante(d, items, entrega);
    window.print();
  };

  const alCopiar = async () => {
    const d = validar();
    if (!d) return;
    try {
      await navigator.clipboard.writeText(armarMensaje(d, items, total, entrega));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      mostrarAviso('No se pudo copiar. Seleccioná el texto del pedido y copialo a mano.');
    }
  };

  const sub = n ? `${n} ${n === 1 ? 'producto' : 'productos'} en el pedido` : 'Todavía no elegiste nada';

  return (
    <>
      <div class="panel-fondo" id="panelFondo" hidden ref={fondoRef} onClick={cerrarPanel} />

      <aside
        class="panel"
        id="panelPedido"
        aria-labelledby="tit-pedido"
        aria-hidden="true"
        inert={true}
        ref={panelRef}
      >
        <div class="panel-cab">
          <div class="panel-cab-txt">
            <h2 id="tit-pedido">Tu pedido</h2>
            <p class="panel-sub" id="panelSub">{sub}</p>
          </div>
          <button type="button" class="panel-cerrar" id="btnCerrarPanel" aria-label="Cerrar el pedido"
                  onClick={cerrarPanel}>
            <svg aria-hidden="true"><use href="#i-cerrar" /></svg>
          </button>
        </div>

        <div class="panel-cuerpo" id="panelCuerpo">
          <p class="panel-nota">
            Revisa lo que elegiste, pon tus datos y mándalo. No hay registro ni cuenta:
            el pedido llega escrito a nuestro WhatsApp y nosotros lo confirmamos.
          </p>

          <div class="talonario">
            <div class="talon-tit">Pedido <span id="talonFecha" /></div>
            {items.length === 0 ? (
              <div class="vacio-msg">
                <strong>Todavía no elegiste nada.</strong>
                Vuelve a la lista de precios y agrega lo que necesites.
              </div>
            ) : (
              items.map(({ p, l }) => <Renglon key={p.id} p={p} linea={l} />)
            )}
          </div>

          <form class="campos" id="formPedido" noValidate onSubmit={alEnviar}>
            <h3>Datos para la entrega</h3>

            <div class={`aviso-error${aviso ? ' visible' : ''}`} id="avisoError" role="alert">
              <svg aria-hidden="true"><use href="#i-alerta" /></svg>
              <span id="avisoErrorTxt">{aviso}</span>
            </div>

            <div class="modalidad" role="group" aria-label="Cómo lo quieres recibir">
              <button type="button" id="optDelivery" aria-pressed={entrega === 'delivery' ? 'true' : 'false'}
                      onClick={() => setEntrega('delivery')}>
                <svg aria-hidden="true"><use href="#i-casa" /></svg>
                Delivery
                <span>A tu casa</span>
              </button>
              <button type="button" id="optRetiro" aria-pressed={entrega === 'retiro' ? 'true' : 'false'}
                      onClick={() => setEntrega('retiro')}>
                <svg aria-hidden="true"><use href="#i-local" /></svg>
                Retiro
                <span>En el local</span>
              </button>
            </div>

            <div class="campo">
              <label for="campoNombre">Tu nombre <span class="oblig">(obligatorio)</span></label>
              <input type="text" id="campoNombre" name="nombre" autocomplete="name"
                     placeholder="Ej.: María Pérez" value={datos.nombre}
                     aria-invalid={invalidos.nombre ? 'true' : 'false'}
                     onInput={e => cambiarDato('nombre', (e.currentTarget as HTMLInputElement).value)} />
            </div>

            <div class="campo" id="campoDireccionWrap" hidden={entrega === 'retiro'}>
              <label for="campoDireccion">Dirección <span class="oblig">(obligatorio)</span></label>
              <input type="text" id="campoDireccion" name="direccion" autocomplete="street-address"
                     placeholder="Ej.: Calle 5, casa 12" value={datos.direccion}
                     required={entrega === 'delivery'}
                     aria-invalid={invalidos.direccion ? 'true' : 'false'}
                     onInput={e => cambiarDato('direccion', (e.currentTarget as HTMLInputElement).value)} />
            </div>

            <div class="campo">
              <label for="campoNota">Nota para el local <span class="oblig">(opcional)</span></label>
              <textarea id="campoNota" name="nota" placeholder="Ej.: Sin tomate, llamar antes de llegar"
                        value={datos.nota}
                        onInput={e => cambiarDato('nota', (e.currentTarget as HTMLTextAreaElement).value)} />
            </div>

            <div class="secundarias">
              <button type="button" class="btn-secundario" id="btnComprobante" onClick={alComprobante}>
                <svg aria-hidden="true"><use href="#i-descargar" /></svg>
                Descargar comprobante (PDF)
              </button>
              <button type="button" class="btn-secundario" id="btnCopiar" onClick={alCopiar}>
                <svg aria-hidden="true"><use href={copiado ? '#i-check' : '#i-copiar'} /></svg>
                {copiado ? 'Pedido copiado' : 'Copiar el pedido'}
              </button>
            </div>

            <p class="nota-envio">
              Se abre WhatsApp con el pedido ya escrito. Presionas <strong>enviar</strong> y listo.
              <br />
              Nuestro número: <a id="linkWhats" href={urlWa} target="_blank" rel="noopener">{CONFIG.whatsappVisible}</a>
            </p>
          </form>
        </div>

        <div class="panel-pie">
          <div class="panel-total">
            <span class="total-etiq">Total</span>
            <span class="total-val" id="totalPedido">{money(total)}</span>
          </div>
          <button type="submit" form="formPedido" class="btn btn-primario btn-enviar" id="btnEnviar">
            <svg aria-hidden="true"><use href="#i-chat" /></svg>
            Enviar pedido por WhatsApp
          </button>
        </div>
      </aside>

      <button
        type="button"
        class={`panel-gatillo${n === 0 ? ' vacio' : ''}`}
        id="btnPedido"
        data-abrir-pedido
        aria-expanded={abierto ? 'true' : 'false'}
        aria-controls="panelPedido"
        onClick={abrirPanel}
        ref={gatilloRef}
      >
        <svg aria-hidden="true"><use href="#i-bolsa" /></svg>
        <span class="gatillo-txt">Tu pedido</span>
        <span class="cuenta" id="cuentaCarrito">{n}</span>
      </button>
    </>
  );
}
