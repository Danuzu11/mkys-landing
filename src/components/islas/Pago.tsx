import { useEffect, useRef, useState } from 'preact/hooks';
import { CONFIG } from '../../config';
import type { DatosPedido, Entrega, Item } from '../../lib/tipos';
import { money, moneyUsd } from '../../lib/pedido';
import { guardarPedido, idDeFactura } from '../../lib/factura';
import { armarMensaje, linkWhatsApp } from '../../lib/whatsapp';
import { aviso$, limpiarAviso, mostrarAviso } from '../../stores/ui';

interface Props {
  total: number;
  items: Item[];
  datos: DatosPedido;
  entrega: Entrega;
  /** Cierra la modal y devuelve el foco al botón de pagar. */
  onCerrar: () => void;
  /** El pedido salió: `link` es la factura registrada, o null si no se pudo. */
  onEnviado: (link: string | null) => void;
}

const fmtTasa = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });

/* Modal de pago: total en Bs. y dólares, medios de pago y la captura
   obligatoria. Sin archivo no se envía — el cobro no se puede evadir. */
export default function Pago({ total, items, datos, entrega, onCerrar, onEnviado }: Props) {
  const [tasa, setTasa] = useState<number>(CONFIG.tasaUsd);
  const [captura, setCaptura] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [enviando, setEnviando] = useState(false);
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
     Escape la cierra y el foco vuelve al botón que la abrió. Si hay una
     modal de aviso abierta por encima, ella manda y ésta no se entromete. */
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const panel = document.getElementById('panelPedido');
    panel?.setAttribute('inert', '');
    cerrarRef.current?.focus();

    const alTecla = (e: KeyboardEvent) => {
      if (aviso$.get()) return;   // la modal de aviso trampa sus propias teclas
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
      /* El aviso que abrió el envío es quien tiene el foco ahora: no lo
         devolvemos al botón de pagar por debajo de ella. */
      if (!aviso$.get()) previo?.focus?.();
    };
  }, []);

  /* La vista previa vive en objectURL: se revoca al cambiar y al desmontar. */
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const alElegir = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    limpiarAviso();
    setCaptura(f);
    setPreview(f ? URL.createObjectURL(f) : '');
  };

  const quitarCaptura = () => {
    setCaptura(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  /* El pedido sale SIEMPRE por WhatsApp: wa.me abre WhatsApp Web en
     escritorio y la app en el celular. No hay hoja de compartir del
     sistema — el mensaje siempre termina en nuestro chat.

     Antes de abrirlo se envía a /api/pedido (foto + intención), que es lo
     que permite mandarle al cliente el link con los números del servidor.
     Si eso falla o se pasa del tope, el pedido sale igual con el mensaje
     local y sin link: WhatsApp es el canal, la factura es un extra.

     La captura no viaja en el enlace (`wa.me?text=` no admite adjuntos),
     así que el aviso posterior manda a adjuntarla en el chat. */
  const alEnviar = async () => {
    if (!captura || enviando) return;
    /* El carrito se sincroniza entre pestañas (storage event): si otra pestaña
       lo vació mientras esta modal estaba abierta, no se manda un pedido en
       cero — el servidor lo rechazaría y el WhatsApp saldría roto. */
    if (!items.length) {
      mostrarAviso('Tu pedido está vacío. Agrega algo desde la lista de precios.', {
        titulo: 'Tu pedido está vacío',
      });
      return;
    }
    setEnviando(true);
    try {
      const id = idDeFactura(items, captura);
      const guardado = await guardarPedido({
        id,
        nombre: datos.nombre,
        direccion: datos.direccion,
        nota: datos.nota,
        entrega,
        /* Sólo la intención: id, modo y valor por renglón. Precios, total,
           mensaje y link los calcula el servidor (S2). */
        items: items.map(({ p, l }) => ({ id: p.id, modo: l.modo, valor: l.valor })),
        archivo: captura,
      });
      /* Con respuesta 200 mandan los números del servidor (S2). Si la API
         falla — red, tope, 4xx/5xx — el pedido SALE IGUAL por WhatsApp con
         el mensaje local y sin link (S6). */
      const link = guardado.ok ? guardado.link : '';
      const texto = guardado.ok
        ? guardado.mensaje
        : armarMensaje(datos, items, total, entrega, { usd, tasa });

      let w: Window | null = null;
      try {
        w = window.open(linkWhatsApp(texto), '_blank');
      } catch {
        w = null;
      }
      if (!w) {
        mostrarAviso(
          'Revisa que no estén bloqueadas las ventanas emergentes del navegador e inténtalo de nuevo.',
          { titulo: 'No se pudo abrir WhatsApp' },
        );
        return;
      }
      try { w.opener = null; } catch { /* noop */ }
      onEnviado(link || null);
    } finally {
      setEnviando(false);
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
            Al enviar se abre WhatsApp con tu pedido escrito:
            adjunta ahí la foto del pago antes de mandarlo.
          </p>
        </div>

        <div class="pago-pie">
          <button
            type="button"
            class="btn btn-primario btn-enviar"
            id="btnEnviarPago"
            disabled={!captura || enviando}
            onClick={alEnviar}
          >
            <svg aria-hidden="true"><use href="#i-chat" /></svg>
            {enviando ? 'Guardando tu pedido…' : 'Enviar pedido y captura'}
          </button>
          <button type="button" class="pago-volver" onClick={onCerrar}>
            Volver al pedido
          </button>
        </div>
      </div>
    </>
  );
}
