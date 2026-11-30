import { useEffect, useRef } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { lineas$ } from '../../stores/carrito';
import { abrirPanel, panel$, pulso$ } from '../../stores/ui';

/* Botón del header: contador del carrito + abrir el panel.
   Es una isla aparte porque vive dentro del rótulo estático. */
export default function BotonPedido() {
  const n = useStore(lineas$);
  const abierto = useStore(panel$) === 'abierto';
  const pulso = useStore(pulso$);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const b = ref.current;
    if (!pulso || !b) return;
    b.classList.add('pulsa');
    const t = setTimeout(() => b.classList.remove('pulsa'), 240);
    return () => clearTimeout(t);
  }, [pulso]);

  return (
    <button
      type="button"
      class={`pedido-btn${n === 0 ? ' vacio' : ''}`}
      data-abrir-pedido
      id="btnPedidoCab"
      aria-expanded={abierto ? 'true' : 'false'}
      onClick={abrirPanel}
      ref={ref}
    >
      <svg aria-hidden="true"><use href="#i-bolsa" /></svg>
      Tu pedido
      <span class="cuenta">{n}</span>
    </button>
  );
}
