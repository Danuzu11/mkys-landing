import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { CONFIG, urlWa } from '../../config';
import type { DatosPedido, Linea, Producto } from '../../lib/tipos';
import { estadoMonto, money, textoMonto, textoEntrega, totalDe } from '../../lib/pedido';
import { items$, lineas$, limpiarCarrito, prepararCarrito, quitar, total$ } from '../../stores/carrito';
import { olvidarFactura } from '../../lib/factura';
import {
  abrirPanel, aviso$, cerrarPanel, entrega$, limpiarAviso, mostrarAviso, panel$, pulso$,
  setEntrega,
} from '../../stores/ui';
import Aviso from './Aviso';
import Pago from './Pago';

const FONDOS = ['main', 'footer', '.rotulo', '.panel-gatillo'];

/* Todos los gatillos [data-abrir-pedido] —incluido el HTML estático del nav—
   reflejan el estado del panel. Es lo mismo que hacía el script original. */
function sincronizarGatillos(estado: 'true' | 'false') {
  document.querySelectorAll('[data-abrir-pedido]').forEach(b => b.setAttribute('aria-expanded', estado));
}

/* Renglon del talonario: sólo se lee y se quita. La cantidad se fija
   en la tarjeta del producto — tener dos editores para el mismo número
   era lo que desordenaba el panel. */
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
  const pulso = useStore(pulso$);

  const [datos, setDatos] = useState<DatosPedido>({ nombre: '', direccion: '', nota: '' });
  const [invalidos, setInvalidos] = useState({ nombre: false, direccion: false });
  const [pago, setPago] = useState(false);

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

  /* Escape cierra una capa por vez: primero la modal de aviso, luego la
     de pago, y con ambas cerradas el panel. Un solo oyente en la página. */
  useEffect(() => {
    const alPulsarEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pago || aviso$.get()) return;  // cada capa cierra la suya
      if (panel$.get() === 'abierto') {
        e.preventDefault();
        cerrarPanel();
      }
    };
    document.addEventListener('keydown', alPulsarEscape);
    return () => document.removeEventListener('keydown', alPulsarEscape);
  }, [pago]);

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

  const cambiarDato = (campo: keyof DatosPedido, valor: string) => {
    setDatos(prev => ({ ...prev, [campo]: valor }));
    /* Corregir el campo apaga su marca roja al instante: el aviso ya
       dijo qué faltaba, no hace falta volver a fallar para verlo. */
    if (campo === 'nombre' || campo === 'direccion') {
      setInvalidos(prev => ({ ...prev, [campo]: false }));
    }
  };

  /* --- Limpiar todo el pedido --- */
  const limpiarTodo = () => {
    limpiarCarrito();
    /* Carrito vacío = identidad de factura nueva para el próximo pedido. */
    olvidarFactura();
    setDatos({ nombre: '', direccion: '', nota: '' });
    setInvalidos({ nombre: false, direccion: false });
    setEntrega('delivery');
  };

  const alLimpiar = () => {
    mostrarAviso('Se borran todos los productos y tus datos del pedido. No se puede deshacer.', {
      titulo: '¿Limpiar el pedido?',
      accion: { etiqueta: 'Limpiar pedido', alEjecutar: limpiarTodo },
    });
  };

  /* --- Dirección desde Google Maps ---
     Dos caminos: escribirla a mano, o compartir la ubicación (botón que
     pide geolocalización y deja el enlace del pin en el campo). Un enlace
     pegado a mano también se reconoce y se marca con el chip. */
  const [ubicando, setUbicando] = useState(false);
  const esLinkMaps = /^(https?:\/\/)?(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i
    .test(datos.direccion.trim());

  const alUsarUbicacion = () => {
    if (!navigator.geolocation) {
      mostrarAviso('Este navegador no puede compartir tu ubicación. Escribe la dirección a mano.');
      return;
    }
    setUbicando(true);
    limpiarAviso();
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        const enlace = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
        cambiarDato('direccion', enlace);
        setUbicando(false);
      },
      () => {
        setUbicando(false);
        mostrarAviso('No pudimos obtener tu ubicación. Revisa el permiso o escribe la dirección a mano.');
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 },
    );
  };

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
        /* El editor vive en la tarjeta: el renglón del panel no edita. */
        const campo = document.querySelector(
          `[data-campo][data-ctx="etiqueta"][data-id="${p.id}"]`) as HTMLInputElement | null;
        if (campo) {
          campo.setAttribute('aria-invalid', 'true');
          campo.scrollIntoView({ block: 'center' });
          campo.focus();
        }
        return null;
      }
    }
    if (!datos.nombre) {
      mostrarAviso('Pon tu nombre para saber quién hace el pedido.', { foco: '#campoNombre' });
      setInvalidos(prev => ({ ...prev, nombre: true }));
      document.getElementById('campoNombre')?.focus();
      return null;
    }
    if (entrega === 'delivery' && !datos.direccion) {
      mostrarAviso('Pon tu dirección para que te lo podamos llevar.', { foco: '#campoDireccion' });
      setInvalidos(prev => ({ ...prev, direccion: true }));
      document.getElementById('campoDireccion')?.focus();
      return null;
    }
    return datos;
  }

  /* Valida el formulario y abre la modal de pago: sin cuenta válida no
     hay cobro que mostrar. El envío en sí lo hace Pago.tsx. */
  const alPagar = (e: Event) => {
    e.preventDefault();
    if (!validar()) return;
    setPago(true);
  };

  /* El pedido ya salió hacia WhatsApp: se cierra la modal de pago, se
     vacía el carrito y los datos, y queda el aviso con el paso que sigue
     (adjuntar la captura en el chat) y, si la factura se registró, el
     link para verla. */
  const alEnviado = (link: string | null) => {
    setPago(false);
    limpiarCarrito();
    olvidarFactura();
    setDatos({ nombre: '', direccion: '', nota: '' });
    setInvalidos({ nombre: false, direccion: false });
    setEntrega('delivery');
    mostrarAviso(
      link
        ? 'Tu pedido ya está escrito en el chat. Adjunta la foto del pago y envíalo. '
          + 'Tu carrito quedó vacío para el próximo pedido.'
        : 'Tu pedido ya está escrito en el chat. Adjunta la foto del pago y envíalo. '
          + 'Esta vez no pudimos crear tu factura en línea. Tu carrito quedó vacío.',
      {
        titulo: 'Se abrió WhatsApp',
        tono: 'info',
        ...(link ? { enlace: { href: link, etiqueta: 'Ver mi factura' } } : {}),
      },
    );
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
            Revisa lo que elegiste, pon tus datos y paga. No hay registro ni cuenta:
            el pedido y la foto del pago llegan a nuestro WhatsApp y nosotros lo confirmamos.
          </p>

          <div class="talonario">
            <div class="talon-tit">Pedido <span id="talonFecha" /></div>
            {items.length === 0 ? (
              <div class="vacio-msg">
                <strong>Todavía no elegiste nada.</strong>
                Vuelve a la lista de precios y agrega lo que necesites.
              </div>
            ) : (
              <>
                {items.map(({ p, l }) => <Renglon key={p.id} p={p} linea={l} />)}
                <div class="talon-pie">
                  <button type="button" class="talon-limpiar" id="btnLimpiar" onClick={alLimpiar}>
                    Limpiar pedido
                  </button>
                </div>
              </>
            )}
          </div>

          <form class="campos" id="formPedido" noValidate onSubmit={alPagar}>
            <h3>Datos para la entrega</h3>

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
              <div class="campo-mapa">
                <button
                  type="button"
                  class="btn-mapa"
                  id="btnUbicacion"
                  disabled={ubicando}
                  onClick={alUsarUbicacion}
                >
                  <svg aria-hidden="true"><use href="#i-pin" /></svg>
                  {ubicando ? 'Localizando…' : 'Usar mi ubicación'}
                </button>
                {esLinkMaps && (
                  <span class="chip-maps" role="status">
                    <svg aria-hidden="true"><use href="#i-check" /></svg>
                    Enlace de Google Maps
                  </span>
                )}
              </div>
              <p class="campo-mapa-nota">
                También puedes abrir Google Maps, compartir tu ubicación y pegar el enlace acá.
              </p>
            </div>

            <div class="campo">
              <label for="campoNota">Nota para el local <span class="oblig">(opcional)</span></label>
              <textarea id="campoNota" name="nota" placeholder="Ej.: Sin tomate, llamar antes de llegar"
                        value={datos.nota}
                        onInput={e => cambiarDato('nota', (e.currentTarget as HTMLTextAreaElement).value)} />
            </div>

            <p class="nota-envio">
              Al pagar se abre la ventana de pago con el total en Bs. y dólares:
              subes la foto del pago y todo llega a nuestro WhatsApp.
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
          <button type="submit" form="formPedido" class="btn btn-primario btn-enviar" id="btnPagar">
            <svg aria-hidden="true"><use href="#i-check" /></svg>
            Pagar pedido
          </button>
        </div>
      </aside>

      {pago && (
        <Pago
          total={total}
          items={items}
          datos={datos}
          entrega={entrega}
          onCerrar={() => setPago(false)}
          onEnviado={alEnviado}
        />
      )}

      <Aviso />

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
