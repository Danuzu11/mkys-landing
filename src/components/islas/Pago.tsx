import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { CONFIG } from '../../config';
import type { DatosPedido, Item } from '../../lib/tipos';
import { money, moneyUsd, textoEntrega, textoMonto, totalDe } from '../../lib/pedido';
import { guardarPedido, idDeFactura } from '../../lib/factura';
import { armarMensaje, esMovil, linkApp, linkWhatsApp, linkWeb } from '../../lib/whatsapp';
import { aviso$, entrega$, limpiarAviso, mostrarAviso, setEntrega } from '../../stores/ui';

interface Props {
  total: number;
  items: Item[];
  datos: DatosPedido;
  /** Escribe un dato de entrega en el padre: los datos viven fuera de la
      modal para sobrevivir a cerrarla sin enviar (S5). */
  onDato: (campo: keyof DatosPedido, valor: string) => void;
  /** Cierra la modal y devuelve el foco al botón de pagar. */
  onCerrar: () => void;
  /** El pedido salió: `link` es la factura registrada, o null si no se pudo. */
  onEnviado: (link: string | null) => void;
}

const fmtTasa = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });

/* Lo que se ve en la ventana recién abierta mientras el servidor responde:
   feedback inmediato en lugar de una pestaña en blanco. Se vuelve a escribir
   con el enlace al chat DESPUÉS de la respuesta, por si la app no llega a
   abrir — un clic en un enlace jamás lo bloquea el navegador. */
/* El `&` del query string no necesita escaparse dentro del href: en HTML5
   sólo se expande si arranca con un nombre de entidad válido seguido de
   `;`, y `&text` / `&phone` no lo son. */
const placeholderPedido = (enlace?: string) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bodegón MYKS</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#EAF6EF;color:#1A1815;font-family:system-ui,sans-serif;text-align:center;padding:24px">
<div><p style="font-size:1.125rem;margin:0">Preparando tu pedido…</p>
${enlace ? `<p style="margin:20px 0 0"><a href="${enlace}" style="display:inline-block;background:#1A1815;color:#F4FBF7;font-weight:700;font-size:1rem;padding:15px 24px;border-radius:4px;text-decoration:none">Abrir el chat de WhatsApp</a></p>` : ''}
</div></body></html>`;

/* Modal de compra en DOS pasos, en FORMATO LIBRO:
   paso 1 — hoja IZQUIERDA con el total, los medios de pago y la captura,
   hoja DERECHA con los datos de entrega y el botón Continuar debajo;
   paso 2 — hoja izquierda con lo que compras y la captura, hoja derecha
   con tus datos. Por debajo de 760px las hojas se apilan. */
export default function Pago({ total, items, datos, onDato, onCerrar, onEnviado }: Props) {
  const entrega = useStore(entrega$);
  const [tasa, setTasa] = useState<number>(CONFIG.tasaUsd);
  const [captura, setCaptura] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [invalidos, setInvalidos] = useState({ nombre: false, direccion: false });
  const [ubicando, setUbicando] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titRef = useRef<HTMLHeadingElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);

  const usd = total / tasa;
  const esLinkMaps = /^(https?:\/\/)?(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i
    .test(datos.direccion.trim());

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
     Escape la cierra (desde cualquier paso) y el foco vuelve al botón que
     la abrió. Si hay una modal de aviso abierta por encima, ella manda. */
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

  /* El foco entra al título del paso nuevo: cambia el contexto para
     lectores de pantalla y para quien navega con teclado. */
  const irAPaso = (n: 1 | 2) => {
    setPaso(n);
    requestAnimationFrame(() => titRef.current?.focus());
  };

  const cambiarDato = (campo: keyof DatosPedido, valor: string) => {
    onDato(campo, valor);
    /* Corregir el campo apaga su marca roja al instante: el aviso ya
       dijo qué faltaba, no hace falta volver a fallar para verlo. */
    if (campo === 'nombre' || campo === 'direccion') {
      setInvalidos(prev => ({ ...prev, [campo]: false }));
    }
  };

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

  /* --- Dirección desde Google Maps (vive en la modal: los datos
     de entrega ya no están en el panel) --- */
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

  /* Paso 1 → paso 2: sin cuenta completa no hay confirmación que mostrar.
     El paso 1 ya exige la captura para habilitar el botón. */
  const alAvanzar = () => {
    if (!captura) return;
    limpiarAviso();
    setInvalidos({ nombre: false, direccion: false });
    if (!datos.nombre) {
      mostrarAviso('Pon tu nombre para saber quién hace el pedido.', { foco: '#campoNombre' });
      setInvalidos({ nombre: true, direccion: false });
      document.getElementById('campoNombre')?.focus();
      return;
    }
    if (entrega === 'delivery' && !datos.direccion) {
      mostrarAviso('Pon tu dirección para que te lo podamos llevar.', { foco: '#campoDireccion' });
      setInvalidos({ nombre: false, direccion: true });
      document.getElementById('campoDireccion')?.focus();
      return;
    }
    irAPaso(2);
  };

  /* El pedido sale SIEMPRE por WhatsApp, y va DIRECTO a donde se tenga:
     primero la app (`whatsapp://send`, el esquema del botón «Open app»:
     celular y escritorio con la app instalada); si el navegador no la
     tiene, la ventana cae sola al chat de WhatsApp Web
     (`web.whatsapp.com/send`, sin el rodeo de wa.me) — en el celular
     sin app manda wa.me, que es el único camino que funciona. No hay
     hoja de compartir del sistema: el mensaje siempre termina en nuestro
     chat. (Una pestaña de WhatsApp que abrió el USUARIO no se puede
     enfocar ni reutilizar: eso lo decide el navegador, no la página.)

     Antes de esperar al servidor se abre la ventana de WhatsApp
     SINCRÓNICAMENTE, dentro del gesto del clic: el navegador sólo
     permite window.open mientras la activación del usuario vive
     (~5 s) y guardar el pedido puede tardar más (reencode + subida).
     Tras la respuesta sólo se navega esa ventana ya abierta — mover
     la ubicación de una ventana propia nunca está bloqueado.

     Si la ventana no se abre o se cierra durante la espera, el aviso
     trae un enlace clicable al chat: un clic en un enlace jamás se
     bloquea. El pedido ya quedó guardado en cualquiera de los caminos.

     La captura no viaja en el enlace (`whatsapp://send?text=` no admite
     adjuntos), así que el aviso posterior manda a adjuntarla en el chat. */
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

    /* Ventana YA, dentro del gesto: cualquier await de aquí en adelante
       la dejaría bloqueada por el popup blocker. */
    let w: Window | null = null;
    try {
      w = window.open('about:blank', '_blank');
    } catch {
      w = null;
    }
    if (w) {
      try {
        w.document.write(placeholderPedido());
        w.document.close();
      } catch { /* el navegador no deja escribir: queda en blanco, no rompe */ }
      try { w.opener = null; } catch { /* noop */ }
    }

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
      /* Tres destinos en cadena: la app (`whatsapp://` es el esquema del
         botón «Open app»), si no responde el chat directo (WhatsApp Web en
         escritorio, wa.me en el celular) y, si ni eso abre, el enlace del
         aviso. Un clic en un enlace jamás se bloquea. */
      const chat = esMovil(navigator.userAgent) ? linkWhatsApp(texto) : linkWeb(texto);

      /* Sólo se navega la ventana abierta; si el usuario la cerró mientras
         esperábamos, queda el enlace del aviso. */
      let navego = false;
      if (w && !w.closed) {
        /* Se reescribe el placeholder con el enlace al chat: si la app no
           llega a abrir, la ventana misma ofrece la salida. */
        try {
          w.document.write(placeholderPedido(chat));
          w.document.close();
        } catch { /* el navegador no deja escribir: no rompe */ }

        try {
          w.location.href = linkApp(texto);
          navego = true;
        } catch {
          navego = false;
        }

        /* Sin app instalada esa navegación no va a ninguna parte y la
           ventana se queda donde estaba: a los 1,4 s la mandamos al chat.
           Tres señales frenan ese salto: que la ventana haya perdido el
           foco (la app se llevó el sistema — no queremos una pestaña de
           más), que ya esté en el chat (el usuario hizo clic en el enlace
           del placeholder) y que se haya ido a otro origen, que no
           podemos ni leer. Medimos «ya llegó al chat» y no «sigue en
           about:blank» porque el href de una ventana recién abierta no
           siempre lo refleja: lo que importa es que no aparezca ninguna
           de las URLs de WhatsApp. */
        if (navego) {
          window.setTimeout(() => {
            if (!w || w.closed) return;
            let conFoco = true;
            try { conFoco = w.document.hasFocus(); } catch { conFoco = true; }
            if (!conFoco) return;
            let href = '';
            try { href = String(w.location.href); } catch { return; }
            if (/^https:\/\/(web\.whatsapp\.com|api\.whatsapp\.com|wa\.me)\//.test(href)) return;
            try { w.location.href = chat; } catch { /* el aviso trae el enlace */ }
          }, 1400);
        }
      }
      if (navego) {
        onEnviado(link || null);
      } else {
        mostrarAviso(
          'Revisa que no estén bloqueadas las ventanas emergentes del navegador. '
          + 'Si no se abre sola, usa el botón de abajo: tu pedido ya está escrito.',
          {
            titulo: 'No se pudo abrir WhatsApp',
            enlace: { href: chat, etiqueta: 'Abrir WhatsApp' },
          },
        );
      }
    } finally {
      setEnviando(false);
    }
  };

  const titulo = paso === 1 ? 'Pagar pedido' : 'Confirma tu pedido';
  const subtitulo = paso === 1 ? 'Paso 1 de 2 · Tus datos' : 'Paso 2 de 2 · Revisa antes de enviar';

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
          <div class="pago-cab-txt">
            <h2 id="titPago" tabIndex={-1} ref={titRef}>{titulo}</h2>
            <p class="pago-paso">{subtitulo}</p>
          </div>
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

        {/* Libro abierto: hoja IZQUIERDA = precio y datos de pago,
            hoja DERECHA = datos de entrega. Sólo en anchos de escritorio;
            en teléfono se apilan (precio arriba, datos abajo). */}
        <div class="pago-cuerpo">
          {paso === 1 ? (
            <div class="pago-libro">
              <div class="pago-pagina pago-pagina-izq">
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
                  Sube la foto del pago para continuar al resumen.
                </p>
              </div>

              <div class="pago-pagina pago-pagina-der">
                <form class="campos" noValidate onSubmit={e => { e.preventDefault(); alAvanzar(); }}>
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
                </form>
              </div>
            </div>
          ) : (
            <div class="pago-libro">
              <div class="pago-pagina pago-pagina-izq">
                <div class="pago-resumen">
                  <h3>Lo que compras</h3>
                  {items.map(({ p, l }) => (
                    <div class="resumen-fila" key={p.id}>
                      <span>
                        {p.nombre}
                        <small>{textoMonto(p, l)} · {money(p.precio)} {p.unidad}</small>
                      </span>
                      <strong>{money(totalDe(p, l))}</strong>
                    </div>
                  ))}
                  <div class="resumen-total">
                    <span>Total</span>
                    <span>
                      <strong>{money(total)}</strong>
                      <small>≈ {moneyUsd(usd)} · tasa {fmtTasa.format(tasa)} Bs./US$</small>
                    </span>
                  </div>
                </div>

                <div class="pago-preview">
                  <img src={preview} alt="Vista previa de la captura de pago" />
                  <span class="pago-preview-txt">Foto del pago adjunta</span>
                </div>
              </div>

              <div class="pago-pagina pago-pagina-der">
                <div class="pago-entrega">
                  <strong>Tus datos</strong>
                  <p>
                    {datos.nombre}<br />
                    {textoEntrega(entrega, datos.direccion)}
                    {datos.nota && (<><br />Nota: {datos.nota}</>)}
                  </p>
                </div>

                <p class="pago-nota">
                  Al enviar se abre WhatsApp con tu pedido escrito:
                  adjunta ahí la foto del pago antes de mandarlo.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pie en dos celdas: Volver bajo la hoja izquierda, la acción
            principal bajo la hoja derecha (en teléfono se apilan con la
            acción al final, al alcance del pulgar). */}
        <div class="pago-pie">
          {paso === 1 ? (
            <>
              <button type="button" class="pago-volver" onClick={onCerrar}>
                Volver al pedido
              </button>
              <button
                type="button"
                class="btn btn-primario btn-enviar"
                id="btnAvanzar"
                disabled={!captura}
                onClick={alAvanzar}
              >
                <svg aria-hidden="true"><use href="#i-check" /></svg>
                Continuar
              </button>
            </>
          ) : (
            <>
              <button type="button" class="pago-volver" onClick={() => irAPaso(1)}>
                Volver a mis datos
              </button>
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
            </>
          )}
        </div>
      </div>
    </>
  );
}
