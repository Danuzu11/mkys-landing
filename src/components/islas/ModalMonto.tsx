import { useEffect, useRef, useState } from 'preact/hooks';
import type { Linea, Producto } from '../../lib/tipos';
import { estadoMonto, enUsd, fmtKg, kilosDe, textoMontoUI, totalDe } from '../../lib/pedido';
import ControlMonto from './ControlMonto';

interface Props {
  producto: Producto;
  /** Lo que se va a agregar (o a actualizar si ya está en el pedido):
      vive ACÁ hasta que el usuario confirma, así que cerrar cancela
      sin tocar ni el borrador ni la línea. */
  linea: Linea;
  enCarrito: boolean;
  onCerrar: () => void;
  onConfirmar: (nueva: Linea) => void;
}

/* Modal de cantidad — el modo (por kilo / por monto) y el número se
   deciden acá, no en la tarjeta: la tarjeta queda sólo con precios,
   stock y el botón. Es un <dialog> en el top layer, igual que la de
   aviso: backdrop, trampa de foco y Escape nativos, sin apilar
   z-index a mano. */
export default function ModalMonto({ producto, linea, enCarrito, onCerrar, onConfirmar }: Props) {
  const [actual, setActual] = useState<Linea>(linea);
  const cajaRef = useRef<HTMLDialogElement>(null);
  const est = estadoMonto(producto, actual);

  /* Sólo un diálogo a la vez: al montar se abre (mostrar el <dialog> fuera
     del top layer no sirve) y el foco aterriza en la cantidad, que es la
     tarea. El navegador devuelve el foco al botón al cerrar. */
  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja || caja.open) return;
    caja.showModal();
    caja.querySelector<HTMLInputElement>('.monto-campo')?.focus();
  }, []);

  /* Un solo camino de salida: Escape, backdrop, ✕ y confirmar pasan por
     close(), que dispara el `close` y avisa al padre. */
  const cerrar = () => cajaRef.current?.close();

  const confirmar = () => {
    const nueva = actual;
    cajaRef.current?.close();
    onConfirmar(nueva);
  };

  return (
    <dialog
      class="monto-modal"
      ref={cajaRef}
      data-id={producto.id}
      aria-modal="true"
      aria-labelledby="titMonto"
      onClose={onCerrar}
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}
    >
      <div class="monto-cab">
        <div class="monto-cab-txt">
          <p class="monto-cat">{producto.cat}</p>
          <h2 id="titMonto">{producto.nombre}</h2>
          <p class="monto-unitario">
            <strong>{enUsd(producto.precio)}</strong>
            <span>{producto.unidad}</span>
          </p>
        </div>
        <button type="button" class="monto-cerrar" aria-label="Cerrar la cantidad" onClick={cerrar}>
          <svg aria-hidden="true"><use href="#i-cerrar" /></svg>
        </button>
      </div>

      <div class="monto-cuerpo">
        <ControlMonto
          producto={producto}
          linea={actual}
          ctx="modal"
          onChange={setActual}
        />
        <div class="monto-total">
          <span class="monto-total-etiq">Total</span>
          <strong>{enUsd(totalDe(producto, actual))}</strong>
          {/* En modo monto el total ES el monto: el `small` no repite la
              cifra, pasa a la equivalencia en kg (S5). */}
          <small>
            {actual.modo === 'monto'
              ? `≈ ${fmtKg(kilosDe(producto, actual))} kg`
              : textoMontoUI(producto, actual)}
          </small>
        </div>
      </div>

      <div class="monto-pie">
        <button
          type="button"
          class="btn btn-primario monto-ok"
          disabled={!est.ok}
          onClick={confirmar}
        >
          {enCarrito ? 'Actualizar cantidad' : 'Agregar al pedido'}
        </button>
        <button type="button" class="monto-volver" onClick={cerrar}>
          Seguir mirando
        </button>
      </div>
    </dialog>
  );
}
