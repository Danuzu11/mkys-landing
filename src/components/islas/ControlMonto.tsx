import { useEffect, useRef, useState } from 'preact/hooks';
import type { Linea, Modo, Producto } from '../../lib/tipos';
import { aModo, esFlexible, estadoMonto, pasoDe } from '../../lib/pedido';

const normalizar = (v: number) => String(Math.round(v * 100) / 100);

interface Props {
  producto: Producto;
  /** Línea que el usuario está decidiendo: el borrador de la tarjeta o la
      línea ya agregada. El renglón del panel es de sólo lectura, así que
      este control vive sólo en la modal. */
  linea: Linea;
  ctx: 'etiqueta' | 'modal';
  onChange: (nueva: Linea) => void;
}

/* Control de monto de la modal de cantidad. El input conserva el texto
   mientras se escribe (nunca lo normaliza a mitad de la palabra) y sólo
   se sincroniza cuando el valor cambia por fuera. */
export default function ControlMonto({ producto, linea, ctx, onChange }: Props) {
  const [texto, setTexto] = useState(normalizar(linea.valor));
  const empujado = useRef(linea.valor);
  const flexible = esFlexible(producto);
  const est = estadoMonto(producto, linea);
  const paso = pasoDe(producto, linea.modo);
  const unidad = linea.modo === 'peso' ? 'kg' : linea.modo === 'monto' ? 'Bs.' : 'unid.';

  useEffect(() => {
    if (linea.valor !== empujado.current) {
      empujado.current = linea.valor;
      setTexto(normalizar(linea.valor));
    }
  }, [linea.valor]);

  const emitir = (nueva: Linea) => {
    empujado.current = nueva.valor;
    onChange(nueva);
  };

  const alEscribir = (valor: string) => {
    setTexto(valor);
    const v = parseFloat(valor);
    emitir({ modo: linea.modo, valor: isFinite(v) ? v : 0 });
  };

  const alPulsar = (dir: number) => {
    const v = Math.max(0, Math.round((linea.valor + paso * dir) * 100) / 100);
    setTexto(normalizar(v));
    emitir({ modo: linea.modo, valor: v });
  };

  const alCambiarModo = (modo: Modo) => {
    if (linea.modo === modo) return;
    const v = Math.round(aModo(producto, linea, modo) * 100) / 100;
    setTexto(normalizar(v));
    emitir({ modo, valor: v });
  };

  return (
    <div class="monto">
      {flexible && (
        <div class="monto-modos" role="group" aria-label={`Forma de comprar ${producto.nombre}`}>
          <button type="button" data-modo="peso" data-ctx={ctx} data-id={producto.id}
                  aria-pressed={linea.modo === 'peso'} onClick={() => alCambiarModo('peso')}>
            Por kilo
          </button>
          <button type="button" data-modo="monto" data-ctx={ctx} data-id={producto.id}
                  aria-pressed={linea.modo === 'monto'} onClick={() => alCambiarModo('monto')}>
            Por monto
          </button>
        </div>
      )}
      <div class="monto-fila">
        <button type="button" class="ctrl" data-paso="-1" data-ctx={ctx} data-id={producto.id}
                aria-label={`Menos ${producto.nombre}`} onClick={() => alPulsar(-1)}>−</button>
        <input class="monto-campo" type="number" size={6}
               inputMode={linea.modo === 'peso' ? 'decimal' : 'numeric'}
               min="0" step={paso} value={texto}
               data-campo data-ctx={ctx} data-id={producto.id}
               aria-label={`Cantidad de ${producto.nombre}`}
               aria-invalid={est.ok ? 'false' : 'true'}
               onInput={e => alEscribir((e.currentTarget as HTMLInputElement).value)} />
        <button type="button" class="ctrl" data-paso="1" data-ctx={ctx} data-id={producto.id}
                aria-label={`Más ${producto.nombre}`} onClick={() => alPulsar(1)}>+</button>
        <span class="monto-unidad">{unidad}</span>
      </div>
      <p class="monto-ayuda" data-ayuda data-estado={est.ok ? 'ok' : 'error'}>{est.msg}</p>
    </div>
  );
}
