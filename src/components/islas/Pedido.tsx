import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import type { DatosPedido, Linea, Producto } from '../../lib/tipos';
import { estadoMonto, enUsd, money, textoMontoUI, totalDe } from '../../lib/pedido';
import { items$, lineas$, limpiarCarrito, prepararCarrito, quitar, total$ } from '../../stores/carrito';
import { olvidarFactura } from '../../lib/factura';
import {
  abrirPanel, aviso$, cerrarPanel, limpiarAviso, mostrarAviso, panel$, pulso$,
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
          <small>{textoMontoUI(p, linea)} · {enUsd(p.precio)} {p.unidad}</small>
        </span>
        <span class="renglon-total">{enUsd(totalDe(p, linea))}</span>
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
  const pulso = useStore(pulso$);

  /* Los datos viven en el padre: si el usuario cierra la modal sin enviar,
     se retoman al reabrir (S5) y se borran con Limpiar y con el envío. */
  const [datos, setDatos] = useState<DatosPedido>({ nombre: '', direccion: '', nota: '' });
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
  };

  /* --- Limpiar todo el pedido --- */
  const limpiarTodo = () => {
    limpiarCarrito();
    /* Carrito vacío = identidad de factura nueva para el próximo pedido. */
    olvidarFactura();
    setDatos({ nombre: '', direccion: '', nota: '' });
    setEntrega('delivery');
  };

  const alLimpiar = () => {
    mostrarAviso('Se borran todos los productos y tus datos del pedido. No se puede deshacer.', {
      titulo: '¿Limpiar el pedido?',
      accion: { etiqueta: 'Limpiar pedido', alEjecutar: limpiarTodo },
    });
  };

  /* Valida sólo el carrito y abre la modal en su paso 1: los datos de
     entrega y la captura se validan dentro de la modal (S3-S4). */
  function validarCarrito(): boolean {
    limpiarAviso();
    if (!items.length) {
      mostrarAviso('Tu pedido está vacío. Agrega algo desde la lista de precios.');
      const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      document.getElementById('precios')?.scrollIntoView({ behavior: suave, block: 'start' });
      return false;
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
        return false;
      }
    }
    return true;
  }

  const alPagar = () => {
    if (!validarCarrito()) return;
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
            Revisa lo que elegiste. No hay registro ni cuenta: al pagar podrás
            poner tus datos y subir la foto del pago, y todo llega a nuestro
            WhatsApp donde nosotros lo confirmamos.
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
        </div>

        <div class="panel-pie">
          <div class="panel-total">
            <span class="total-etiq">Total</span>
            {/* El total va en $ (S1); el Bs. queda de subtítulo DEBAJO, como
                elemento HERMANO de #totalPedido — nunca dentro del span:
                los tests leen #totalPedido.innerText y lo comparan con
                el total del checkout. */}
            <span class="total-doble">
              <span class="total-val" id="totalPedido">{enUsd(total)}</span>
              <span class="total-bs">{money(total)}</span>
            </span>
          </div>
          <button type="button" class="btn btn-primario btn-enviar" id="btnPagar" onClick={alPagar}>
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
          onDato={cambiarDato}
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
