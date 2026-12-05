import { useEffect, useRef } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { aviso$, cerrarAviso } from '../../stores/ui';
import type { Aviso as EstadoAviso } from '../../stores/ui';

/* Modal de aviso única de la página: por acá pasa TODA la alerta —
   validación, ubicación, envío y confirmaciones — nunca como banda
   dentro del panel. Es un <dialog> en el top layer: trampa de foco,
   Escape y backdrop nativos, y queda POR ENCIMA del panel lateral y de
   la modal de pago sin que nadie tenga que apilar z-index a mano. */
export default function Aviso() {
  const aviso = useStore(aviso$);
  const cajaRef = useRef<HTMLDialogElement>(null);

  /* El navegador devuelve el foco a quien abrió la modal; si el aviso
     apunta a un campo concreto, ese campo manda al cerrar. */
  const focoPrevio = useRef<HTMLElement | null>(null);
  /* `aviso` llega en null exactamente cuando la modal se cierra, así que
     el cierre lee el último estado con datos de acá, no del render. */
  const ultimo = useRef<EstadoAviso | null>(null);
  if (aviso) ultimo.current = aviso;

  /* Oyente único del cierre: Escape del navegador y cualquier close()
     por estado comparten un solo camino de desenfoque. */
  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return;
    const alCerrar = () => {
      const sel = ultimo.current?.foco;
      const volver =
        (sel && document.querySelector<HTMLElement>(sel)) || focoPrevio.current;
      ultimo.current = null;
      cerrarAviso();
      if (volver && document.contains(volver)) volver.focus();
    };
    caja.addEventListener('close', alCerrar);
    return () => caja.removeEventListener('close', alCerrar);
  }, []);

  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return;
    if (aviso && !caja.open) {
      focoPrevio.current = document.activeElement as HTMLElement | null;
      caja.showModal();
      /* El foco aterriza en el botón seguro: Cancelar si hay confirmación,
         Entendido si es una alerta simple. */
      caja.querySelector<HTMLElement>('button')?.focus();
    } else if (!aviso && caja.open) {
      caja.close();
    }
  }, [aviso]);

  const alConfirmar = () => {
    const ejecutar = ultimo.current?.accion?.alEjecutar;
    cerrarAviso();
    ejecutar?.();
  };

  const tono = aviso?.tono ?? 'error';
  /* `info` es confirmación o instrucción, no fallo: lleva check. */
  const icono = tono === 'info' ? '#i-check' : '#i-alerta';

  return (
    <dialog
      class="aviso-modal"
      ref={cajaRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titAviso"
      aria-describedby="avisoTexto"
      /* Tocar el fondo también cierra: en una confirmación eso es cancelar. */
      onClick={e => { if (e.target === e.currentTarget) cerrarAviso(); }}
    >
      <div class="aviso-cab">
        <h2 id="titAviso">{aviso?.titulo}</h2>
      </div>

      <div class="aviso-cuerpo">
        <p class={`aviso-caja aviso-caja--${tono}`} id="avisoTexto">
          <svg aria-hidden="true"><use href={icono} /></svg>
          <span>{aviso?.texto}</span>
        </p>
      </div>

      <div class="aviso-pie">
        {aviso?.accion ? (
          <>
            <button type="button" class="btn btn-contorno aviso-cancelar" onClick={cerrarAviso}>
              Cancelar
            </button>
            <button type="button" class="btn btn-peligro aviso-confirmar" onClick={alConfirmar}>
              {aviso.accion.etiqueta}
            </button>
          </>
        ) : aviso?.enlace ? (
          <>
            <button type="button" class="btn btn-contorno aviso-entender" onClick={cerrarAviso}>
              Entendido
            </button>
            <a
              class="btn btn-primario aviso-factura"
              href={aviso.enlace.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg aria-hidden="true"><use href="#i-elegir" /></svg>
              {aviso.enlace.etiqueta}
            </a>
          </>
        ) : (
          <button type="button" class="btn btn-primario aviso-entender" onClick={cerrarAviso}>
            Entendido
          </button>
        )}
      </div>
    </dialog>
  );
}
