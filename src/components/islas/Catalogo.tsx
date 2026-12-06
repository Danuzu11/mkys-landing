import { useEffect, useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import type { Linea, Producto } from '../../lib/tipos';
import { CATEGORIAS } from '../../lib/catalogo';
import { estadoStock, fmtKg, kilosDe, money, borradorDe, textoMonto, totalDe } from '../../lib/pedido';
import { actualizarLinea, agregar, carrito$, prepararCarrito, setLinea } from '../../stores/carrito';
import { estadoCatalogo$, busqueda$, filtro$, productos$, setBusqueda, setFiltro } from '../../stores/catalogo';
import { borradores$, pulsar } from '../../stores/ui';
import ModalMonto from './ModalMonto';

/* La tarjeta es sólo el ticket: categoría, nombre, precios, stock y el
   botón. El modo (por kilo / por monto) y la cantidad se deciden en la
   modal que abre ese mismo botón (S8). */
function Etiqueta({ p, linea, conMonto, enCarrito, onComprar }: {
  p: Producto;
  linea: Linea;
  /** El usuario ya eligió una cantidad (está en el pedido o quedó en el
      borrador al quitarla): recién entonces la tarjeta muestra un total. */
  conMonto: boolean;
  enCarrito: boolean;
  onComprar: () => void;
}) {
  const agotado = p.stock <= 0;
  const st = estadoStock(p);

  /* Jerarquía: sin monto elegido EL PRECIO POR KILO es el número
     principal —es lo que el cliente compara— y no aparece una cantidad
     que nadie eligió. Con monto, manda el total y el renglón chico dice
     la cantidad. Con "Por monto" el total ES el monto, así que abajo
     van los kilos: nunca la misma cifra dos veces. */
  const principal = conMonto ? money(totalDe(p, linea)) : money(p.precio);
  const chico = !conMonto
    ? p.unidad
    : linea.modo === 'monto'
      ? `≈ ${fmtKg(kilosDe(p, linea))} kg`
      : textoMonto(p, linea);

  return (
    <article class={`etiqueta${agotado ? ' agotada' : ''}`} data-id={p.id}>
      <div class="troquel" aria-hidden="true" />
      <div class="rasgado" aria-hidden="true" />
      <div class="et-cat">{p.cat}</div>
      <h3 class="et-nom">{p.nombre}</h3>
      {conMonto && (
        <div class="et-unitario">{money(p.precio)} {p.unidad}</div>
      )}
      <div class="et-precio">{principal}<small>{chico}</small></div>
      {agotado && <span class="sello-agotado" aria-hidden="true">Agotado</span>}
      {/* El sello ya dice AGOTADO: la línea de stock sólo repetiría el
          dato y, sobre todo, haría el ticket más alto que los demás. */}
      {!agotado && (
        <div class={`stock ${st.cls}`}>
          <svg aria-hidden="true"><use href={st.icono} /></svg>
          {st.txt}
        </div>
      )}
      <button
        type="button"
        class="agregar"
        data-add={p.id}
        disabled={agotado}
        onClick={onComprar}
      >
        {agotado ? 'Sin existencias' : enCarrito ? 'Editar cantidad' : 'Agregar al pedido'}
      </button>
      {enCarrito && <span class="sello-pedido" aria-hidden="true">Pedido</span>}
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
