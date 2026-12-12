import { useEffect, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import type { Linea, Producto } from '../../lib/tipos';
import { CATEGORIAS } from '../../lib/catalogo';
import { estadoStock, fmtKg, kilosDe, enUsd, borradorDe, textoMontoUI, totalDe } from '../../lib/pedido';
import { actualizarLinea, agregar, carrito$, prepararCarrito, setLinea } from '../../stores/carrito';
import { estadoCatalogo$, busqueda$, filtro$, productos$, setBusqueda, setFiltro } from '../../stores/catalogo';
import { borradores$, pulsar } from '../../stores/ui';
import ModalMonto from './ModalMonto';

/* La tarjeta es sólo el ticket: categoría, nombre, precios, stock y el
   botón. El modo (por kilo / por monto) y la cantidad se deciden en la
   modal que abre ese mismo botón (S8). */
function Etiqueta({ p, num, linea, conMonto, enCarrito, onComprar }: {
  p: Producto;
  /** Número de serie en el catálogo completo (ref `N.º 001`). */
  num: string;
  linea: Linea;
  /** El usuario ya eligió una cantidad (está en el pedido o quedó en el
      borrador al quitarla): recién entonces la tarjeta muestra un total. */
  conMonto: boolean;
  enCarrito: boolean;
  onComprar: () => void;
}) {
  const agotado = p.stock <= 0;
  const st = estadoStock(p);
  /* S9: la foto viene del catálogo (`img`); si la URL falla, la tarjeta
     vuelve al placeholder «Foto del producto». */
  const [fotoOk, setFotoOk] = useState(true);

  /* Jerarquía: sin monto elegido EL PRECIO UNITARIO es el número
     principal —es lo que el cliente compara— y NO aparece la unidad
     (S8: la tarjeta nunca dice «por kilo»). Con monto, manda el total y
     el renglón chico dice la cantidad. Con "Por monto" el total ES el
     monto, así que abajo van los kilos: nunca la misma cifra dos veces.
     Todo en $ (S1). */
  const principal = conMonto ? enUsd(totalDe(p, linea)) : enUsd(p.precio);
  const chico = !conMonto
    ? null
    : linea.modo === 'monto'
      ? `≈ ${fmtKg(kilosDe(p, linea))} kg`
      : textoMontoUI(p, linea);
  /* El número lo calcula el padre sobre el catálogo COMPLETO (como el
     `P.indexOf` del original): así «N.º 003» no salta al filtrar. */

  return (
    <article class={`etiqueta${agotado ? ' agotada' : ''}`} data-id={p.id}>
      {/* Ref `.cp`: clip dorado montado sobre el borde superior */}
      <div class="troquel" aria-hidden="true" />
      {/* Ref `.sb`: tira de categoría mono con línea punteada inferior */}
      <div class="et-cat">N.º {num} · {p.cat}</div>
      {/* Ref `.ph`: hueco de foto. Con `img` en el catálogo va la foto
          (S9); sin ella — o si la URL falla — queda el placeholder. */}
      <div class="ph" aria-hidden="true">
        {p.img && fotoOk ? (
          <img
            class="ph-img"
            src={p.img}
            alt=""
            onError={() => setFotoOk(false)}
          />
        ) : (
          'Foto del producto'
        )}
      </div>
      <div class="tb2">
        <h3 class="et-nom">{p.nombre}</h3>
        {/* S8: la tarjeta no muestra «por kilo» en ningún sitio — sólo
            la cifra; con monto, la cantidad como renglón chico. */}
        <div class="et-precio">
          {principal}
          {chico && <small>{chico}</small>}
        </div>
        {/* Ref `.un`: con monto, el precio unitario va DEBAJO de la
            cifra grande, sólo la cifra — sin la unidad (S8). */}
        {conMonto && (
          <div class="et-unitario">{enUsd(p.precio)}</div>
        )}
        {/* Ref: la línea de stock SIEMPRE está (en agotados con el
            texto "Sin existencias hoy"); el sello sobre la foto no la
            sustituye — sólo la palabra AGOTADO vive en el sello. */}
        <div class={`stock ${st.cls}`}>
          {!agotado && <svg aria-hidden="true"><use href={st.icono} /></svg>}
          {st.txt}
        </div>
        <button
          type="button"
          class="agregar"
          data-add={p.id}
          disabled={agotado}
          onClick={onComprar}
        >
          {agotado ? 'Sin existencias' : enCarrito ? 'Editar cantidad' : 'Agregar al pedido'}
        </button>
      </div>
      {/* Ref `.bc`: barra de código impresa al pie del ticket */}
      <div class="bc" aria-hidden="true" />
      {/* Ref `.stp`: PEDIDO y AGOTADO en la MISMA posición absoluta,
          montados sobre la foto. */}
      {enCarrito && <span class="sello-pedido" aria-hidden="true">Pedido</span>}
      {agotado && <span class="sello-agotado" aria-hidden="true">Agotado</span>}
    </article>
  );
}

/* Isla catálogo: buscador + filtros + etiquetas. Sustituye a
   pintarFiltros/pintarEtiquetas. La modal de cantidad vive acá (una sola)
   para que nunca quede un <dialog> colgado de la tarjeta. */
export default function Catalogo() {
  const productos = useStore(productos$);
  const estado = useStore(estadoCatalogo$);
  const filtro = useStore(filtro$);
  const busqueda = useStore(busqueda$);
  const carrito = useStore(carrito$);
  const borradores = useStore(borradores$);
  /* Producto cuya cantidad se está decidiendo; null = modal cerrada. */
  const [comprando, setComprando] = useState<string | null>(null);

  useEffect(() => {
    prepararCarrito();
  }, []);

  const q = busqueda.trim().toLowerCase();
  const lista = estado === 'listo'
    ? productos.filter(p => {
        if (filtro !== 'Todos' && p.cat !== filtro) return false;
        if (!q) return true;
        return p.nombre.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q);
      })
    : [];

  const abierto = comprando ? productos.find(p => p.id === comprando) : undefined;
  const enCarritoAbierto = !!(abierto && carrito[abierto.id]);
  const lineaAbierta = abierto
    ? (carrito[abierto.id] ?? borradores[abierto.id] ?? borradorDe(abierto))
    : null;

  /* Confirmar en la modal: con el producto ya agregado se actualiza la
     línea (nunca se suma un renglón nuevo); sin agregar se guarda el
     borrador y recién ahí entra al carrito. Cerrar cancela: esto sólo
     corre con el botón primario. */
  const alConfirmar = (nueva: Linea) => {
    const id = comprando;
    if (!id) return;
    if (id in carrito) actualizarLinea(id, nueva);
    else {
      setLinea(id, nueva);
      agregar(id);
      pulsar();
    }
    setComprando(null);
  };

  return (
    <>
      <div class="buscador">
        <svg aria-hidden="true"><use href="#i-buscar" /></svg>
        <input
          type="search"
          class="buscador-campo"
          placeholder="Buscar producto…"
          aria-label="Buscar producto"
          value={busqueda}
          onInput={e => setBusqueda((e.currentTarget as HTMLInputElement).value)}
        />
        {busqueda && (
          <button type="button" class="buscador-limpiar" onClick={() => setBusqueda('')}>
            Limpiar
          </button>
        )}
      </div>

      <div class="filtros" role="group" aria-label="Filtrar por categoría" id="filtros">
        {CATEGORIAS.map(c => (
          <button
            key={c}
            type="button"
            class="filtro"
            data-cat={c}
            aria-pressed={c === filtro ? 'true' : 'false'}
            onClick={() => setFiltro(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <p class="resultado-n" aria-live="polite">
        {lista.length === 0
          ? 'No encontramos nada con ese nombre.'
          : `${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`}
      </p>

      <div class="etiquetas" id="etiquetas">
        {lista.map(p => (
          <Etiqueta
            key={p.id}
            p={p}
            num={String(productos.indexOf(p) + 1).padStart(3, '0')}
            /* Con el producto en el carrito la fuente es SU línea: la tarjeta
               la pinta y la modal la edita, nunca arranca de un borrador viejo. */
            linea={carrito[p.id] ?? borradores[p.id] ?? borradorDe(p)}
            conMonto={!!carrito[p.id] || !!borradores[p.id]}
            enCarrito={!!carrito[p.id]}
            onComprar={() => setComprando(p.id)}
          />
        ))}
      </div>

      {abierto && lineaAbierta && (
        <ModalMonto
          producto={abierto}
          linea={lineaAbierta}
          enCarrito={enCarritoAbierto}
          onCerrar={() => setComprando(null)}
          onConfirmar={alConfirmar}
        />
      )}
    </>
  );
}
