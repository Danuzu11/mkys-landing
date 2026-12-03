import { useEffect } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import type { Linea, Producto } from '../../lib/tipos';
import { CATEGORIAS } from '../../lib/catalogo';
import { estadoMonto, estadoStock, money, borradorDe, textoMonto, totalDe } from '../../lib/pedido';
import { actualizarLinea, agregar, carrito$, prepararCarrito, setLinea } from '../../stores/carrito';
import { estadoCatalogo$, busqueda$, filtro$, productos$, setBusqueda, setFiltro } from '../../stores/catalogo';
import { borradores$, pulsar } from '../../stores/ui';
import ControlMonto from './ControlMonto';

function Etiqueta({ p, linea, enCarrito }: { p: Producto; linea: Linea; enCarrito: boolean }) {
  const agotado = p.stock <= 0;
  const st = estadoStock(p);
  const est = estadoMonto(p, linea);

  /* En el carrito el botón sólo enfoca el control: la línea ya se edita en
     vivo, así que el clic nunca vuelve a agregar ni suma. */
  const alAgregar = () => {
    if (enCarrito) {
      const campo = document.querySelector(
        `[data-campo][data-ctx="etiqueta"][data-id="${p.id}"]`) as HTMLInputElement | null;
      campo?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      campo?.focus({ preventScroll: true });
      return;
    }
    if (!agregar(p.id)) return;
    pulsar();
  };

  return (
    <article class={`etiqueta${agotado ? ' agotada' : ''}`} data-id={p.id}>
      <div class="troquel" aria-hidden="true" />
      <div class="rasgado" aria-hidden="true" />
      <div class="et-cat">{p.cat}</div>
      <h3 class="et-nom">{p.nombre}</h3>
      <div class="et-unitario">{money(p.precio)} {p.unidad}</div>
      <div class="et-precio">{money(totalDe(p, linea))}<small>{textoMonto(p, linea)}</small></div>
      {!agotado && (
        <ControlMonto
          producto={p}
          linea={linea}
          ctx="etiqueta"
          onChange={n => (enCarrito ? actualizarLinea(p.id, n) : setLinea(p.id, n))}
        />
      )}
      {agotado && <span class="sello-agotado" aria-hidden="true">Agotado</span>}
      <div class={`stock ${st.cls}`}>
        <svg aria-hidden="true"><use href={st.icono} /></svg>
        {st.txt}
      </div>
      <button
        type="button"
        class="agregar"
        data-add={p.id}
        disabled={!agotado && !enCarrito && !est.ok}
        onClick={alAgregar}
      >
        {agotado ? 'Sin existencias' : enCarrito ? 'Editar cantidad' : 'Agregar al pedido'}
      </button>
      {enCarrito && <span class="sello-pedido" aria-hidden="true">Pedido</span>}
    </article>
  );
}

/* Isla catálogo: buscador + filtros + etiquetas. Sustituye a
   pintarFiltros/pintarEtiquetas. */
export default function Catalogo() {
  const productos = useStore(productos$);
  const estado = useStore(estadoCatalogo$);
  const filtro = useStore(filtro$);
  const busqueda = useStore(busqueda$);
  const carrito = useStore(carrito$);
  const borradores = useStore(borradores$);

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
               la edita en vivo y nunca arranca de un borrador viejo. */
            linea={carrito[p.id] ?? borradores[p.id] ?? borradorDe(p)}
            enCarrito={!!carrito[p.id]}
          />
        ))}
      </div>
    </>
  );
}
