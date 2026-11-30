import { useEffect, useRef } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import type { Linea, Producto } from '../../lib/tipos';
import { CATEGORIAS } from '../../lib/catalogo';
import { estadoMonto, estadoStock, money, borradorDe, textoMonto, totalDe } from '../../lib/pedido';
import { agregar, carrito$, prepararCarrito, setLinea } from '../../stores/carrito';
import { estadoCatalogo$, filtro$, productos$, setFiltro } from '../../stores/catalogo';
import { borradores$, pulsar } from '../../stores/ui';
import ControlMonto from './ControlMonto';

function Etiqueta({ p, linea, enCarrito }: { p: Producto; linea: Linea; enCarrito: boolean }) {
  const sello = useRef<HTMLSpanElement>(null);
  const agotado = p.stock <= 0;
  const st = estadoStock(p);
  const est = estadoMonto(p, linea);

  const alAgregar = () => {
    if (!agregar(p.id)) return;
    const s = sello.current;
    if (s) {
      s.classList.remove('puesto');
      void s.offsetWidth;                 // reflujo forzado: reinicia el keyframe
      s.classList.add('puesto');
    }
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
          onChange={n => setLinea('etiqueta', p.id, n)}
        />
      )}
      <div class={`stock ${st.cls}`}>
        <svg aria-hidden="true"><use href={st.icono} /></svg>
        {st.txt}
      </div>
      <button
        type="button"
        class="agregar"
        data-add={p.id}
        disabled={!agotado && !est.ok}
        onClick={alAgregar}
      >
        {agotado ? 'Sin existencias' : enCarrito ? 'Sumar otra vez' : 'Agregar al pedido'}
      </button>
      <span class="sello-marca" ref={sello} aria-hidden="true">Agregado</span>
    </article>
  );
}

/* Isla catálogo: filtros + etiquetas. Sustituye a pintarFiltros/pintarEtiquetas. */
export default function Catalogo() {
  const productos = useStore(productos$);
  const estado = useStore(estadoCatalogo$);
  const filtro = useStore(filtro$);
  const carrito = useStore(carrito$);
  const borradores = useStore(borradores$);

  useEffect(() => {
    prepararCarrito();
  }, []);

  const lista = estado === 'listo'
    ? productos.filter(p => filtro === 'Todos' || p.cat === filtro)
    : [];

  return (
    <>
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

      <div class="etiquetas" id="etiquetas">
        {lista.map(p => (
          <Etiqueta
            key={p.id}
            p={p}
            linea={borradores[p.id] ?? borradorDe(p)}
            enCarrito={!!carrito[p.id]}
          />
        ))}
      </div>
    </>
  );
}
