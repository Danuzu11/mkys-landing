import { useEffect, useRef, useState } from 'preact/hooks';
import { CONFIG } from '../../config';
import type { DatosPedido, Entrega, Item } from '../../lib/tipos';
import { money, moneyUsd } from '../../lib/pedido';
import { armarMensaje, linkWhatsApp } from '../../lib/whatsapp';

interface Props {
  total: number;
  items: Item[];
  datos: DatosPedido;
  entrega: Entrega;
  /** Cierra la modal y devuelve el foco al botón de pagar. */
  onCerrar: () => void;
}

const fmtTasa = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });

/* Modal de pago: total en Bs. y dólares, medios de pago y la captura
   obligatoria. Sin archivo no se envía — el cobro no se puede evadir. */
export default function Pago({ total, items, datos, entrega, onCerrar }: Props) {
  const [tasa, setTasa] = useState<number>(CONFIG.tasaUsd);
  const [captura, setCaptura] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [aviso, setAviso] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);

  const usd = total / tasa;

  /* Tasa en vivo con respaldo de CONFIG: si la red falla, el número
     sigue en pantalla con la tasa del negocio. */
  useEffect(() => {
    let vivo = true;
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: unknown) => {
        const v = (j as { rates?: { VES?: unknown } } | null)?.rates?.VES;
        if (vivo && typeof v === 'number' && v > 0) setTasa(v);
      })
      .catch(() => { /* se queda el respaldo de CONFIG */ });
    return () => { vivo = false; };
  }, []);

  /* Trampa de foco: el panel queda inert mientras la modal manda;
     Escape la cierra y el foco vuelve al botón que la abrió. */
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const panel = document.getElementById('panelPedido');
    panel?.setAttribute('inert', '');
    cerrarRef.current?.focus();

    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCerrar();
        return;
      }
      if (e.key !== 'Tab') return;
      const caja = dialogRef.current;
      if (!caja) return;
      const focables = caja.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href]');
      if (!focables.length) return;
      const primero = focables[0];
      const ultimo = focables[focables.length - 1];
      const actual = document.activeElement;
      if (e.shiftKey && actual === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && actual === ultimo) { e.preventDefault(); primero.focus(); }
    };
    document.addEventListener('keydown', alTecla);
    return () => {
      document.removeEventListener('keydown', alTecla);
      panel?.removeAttribute('inert');
      previo?.focus?.();
    };
  }, []);

  /* La vista previa vive en objectURL: se revoca al cambiar y al desmontar. */
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const alElegir = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    setAviso('');
    setCaptura(f);
    setPreview(f ? URL.createObjectURL(f) : '');
  };

  const quitarCaptura = () => {
    setCaptura(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const alEnviar = async () => {
    if (!captura) return;
    const texto = armarMensaje(datos, items, total, entrega, { usd, tasa });

    /* Camino directo: el sistema comparte la foto con el pedido como pie
       (WhatsApp la recibe como imagen con el texto encima). */
    const puede = typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [captura] })
      && typeof navigator.share === 'function';
    if (puede) {
      try {
        await navigator.share({ files: [captura], text: texto });
        onCerrar();
        return;
      } catch (err) {
        if (err && (err as Error).name === 'AbortError') return;  // el usuario canceló
        /* cualquier otro error cae al enlace directo */
      }
    }

    /* Respaldo (escritorio sin share de archivos): wa.me con el pedido
       escrito y la instrucción de adjuntar la captura en el chat. */
    let w: Window | null = null;
    try {
      w = window.open(linkWhatsApp(texto), '_blank');
    } catch {
      w = null;
    }
    if (w) {
      try { w.opener = null; } catch { /* noop */ }
      setAviso('Se abrió WhatsApp con tu pedido escrito. Adjunta la foto del pago en el chat antes de enviar.');
    } else {
      setAviso('No se pudo abrir WhatsApp. Revisa que no estén bloqueadas las ventanas emergentes.');
    }
  };

  return (
    <>
      <div class="pago-fondo" onClick={onCerrar} />
      <div
        class="pago-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titPago"
        ref={dialogRef}
      >
        <div class="pago-cab">
          <h2 id="titPago">Pagar pedido</h2>
          <button
            type="button"
            class="pago-cerrar"
            aria-label="Cerrar el pago"
            onClick={onCerrar}
            ref={cerrarRef}
          >
            <svg aria-hidden="true"><use href="#i-cerrar" /></svg>
          </button>
        </div>

        <div class="pago-cuerpo">
          <div class="pago-monto">
            <span class="pago-monto-etiq">Total a pagar</span>
            <strong class="pago-monto-bs">{money(total)}</strong>
            <span class="pago-monto-usd">≈ {moneyUsd(usd)}</span>
            <span class="pago-tasa">Tasa: {fmtTasa.format(tasa)} Bs./US$</span>
          </div>

          <div class="pago-medios">
            <strong>Medios de pago</strong>
            <p>{CONFIG.mediosPago}</p>
          </div>

          <div class="pago-captura">
            <label for="capturaPago">
              Foto del pago <span class="oblig">(obligatoria)</span>
            </label>
            <input
              type="file"
              id="capturaPago"
              accept="image/*"
              ref={fileRef}
              onChange={alElegir}
            />
            {preview && (
              <div class="pago-preview">
                <img src={preview} alt="Vista previa de la captura de pago" />
                <button type="button" class="pago-quitar" onClick={quitarCaptura}>
                  Quitar foto
                </button>
              </div>
            )}
          </div>

          <p class="pago-nota">
            Se envía tu pedido junto con la foto del pago por WhatsApp.
          </p>

          {aviso && <p class="pago-aviso" role="alert">{aviso}</p>}
        </div>

        <div class="pago-pie">
          <button
            type="button"
            class="btn btn-primario btn-enviar"
            id="btnEnviarPago"
            disabled={!captura}
            onClick={alEnviar}
          >
            <svg aria-hidden="true"><use href="#i-chat" /></svg>
            Enviar pedido y captura
          </button>
          <button type="button" class="pago-volver" onClick={onCerrar}>
            Volver al pedido
          </button>
        </div>
      </div>
    </>
  );
}
