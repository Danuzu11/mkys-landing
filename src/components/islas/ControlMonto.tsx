import { useEffect, useRef, useState } from 'preact/hooks';
import type { Linea, Modo, Producto } from '../../lib/tipos';
import { CONFIG } from '../../config';
import { aModo, enUsd, esFlexible, estadoMonto, fmtKg, pasoDe } from '../../lib/pedido';

const normalizar = (v: number) => String(Math.round(v * 100) / 100);

/* Acceso directo (S2): cantidades fijas bajo las pestañas. En «Por peso»
   el valor se fija en kg; en «Por monto» en Bs. (= n × tasa del negocio),
   con la etiqueta ya convertida a $ (decisión del usuario, L2). */
const CHIPS_PESO = [0.25, 0.5, 1, 2];
const CHIPS_MONTO = [1, 2, 5, 10];
const etiquetaPeso = (kg: number) =>
  kg < 1 ? `${Math.round(kg * 1000)} g` : `${fmtKg(kg)} kg`;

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
   se sincroniza cuando el valor cambia por fuera.
   `Linea.valor` sigue guardando Bs. (S1): en modo monto sólo se CONVIERTE
   en la capa de display — texto del input, `step` y etiqueta en $ — mientras
   el stepper ± opera sobre los Bs. como siempre. */
export default function ControlMonto({ producto, linea, ctx, onChange }: Props) {
  /* Tasa ESTÁTICA del negocio (L3): la UI no habla con ningún feed. */
  const tasa = CONFIG.tasaUsd;
  /* Texto visible de un valor en Bs.: en modo monto es $ con 2 decimales. */
  const aTexto = (v: number) => normalizar(linea.modo === 'monto' ? v / tasa : v);
  const [texto, setTexto] = useState(aTexto(linea.valor));
  const empujado = useRef(linea.valor);
  const flexible = esFlexible(producto);
  const est = estadoMonto(producto, linea);
  const paso = pasoDe(producto, linea.modo);
  const unidad = linea.modo === 'peso' ? 'kg' : linea.modo === 'monto' ? 'US$' : 'unid.';
  /* El paso del input se declara en la MISMA unidad que se muestra ($). */
  const pasoVisible = linea.modo === 'monto' ? paso / tasa : paso;

  useEffect(() => {
    if (linea.valor !== empujado.current) {
      empujado.current = linea.valor;
      setTexto(aTexto(linea.valor));
    }
  }, [linea.valor]);

  const emitir = (nueva: Linea) => {
    empujado.current = nueva.valor;
    onChange(nueva);
  };

  const alEscribir = (valor: string) => {
    setTexto(valor);
    const v = parseFloat(valor);
    /* En modo monto lo que se teclea es $: $ × tasa → valor en Bs. */
    const b = !isFinite(v)
      ? 0
      : (linea.modo === 'monto' ? Math.round(v * tasa) : v);
    emitir({ modo: linea.modo, valor: b });
  };

  /* El stepper sigue moviendo los Bs. (paso de `pasoDe`); sólo el texto
     que se pinta se convierte a $. */
  const alPulsar = (dir: number) => {
    const v = Math.max(0, Math.round((linea.valor + paso * dir) * 100) / 100);
    setTexto(aTexto(v));
    emitir({ modo: linea.modo, valor: v });
  };

  const alChip = (valor: number) => {
    setTexto(aTexto(valor));
    emitir({ modo: linea.modo, valor });
  };

  const alCambiarModo = (modo: Modo) => {
    if (linea.modo === modo) return;
    const v = Math.round(aModo(producto, linea, modo) * 100) / 100;
    setTexto(normalizar(modo === 'monto' ? v / tasa : v));
    emitir({ modo, valor: v });
  };

  /* El set de chips depende del modo activo: kg en «Por peso»,
     equivalentes en $ en «Por monto». El precio del chip siempre se
     calcula en Bs. (peso × precio) y se pinta con `enUsd`. */
  const chips: { valor: number; cant: string | null; precio: string }[] =
    linea.modo === 'monto'
      ? CHIPS_MONTO.map(n => ({
          valor: n * tasa, cant: null as string | null, precio: enUsd(n * tasa),
        }))
      : CHIPS_PESO.map(kg => ({
          valor: kg, cant: etiquetaPeso(kg), precio: enUsd(kg * producto.precio),
        }));

  return (
    <div class="monto">
      {flexible && (
        <>
          {/* S4: el rótulo va SOBRE las pestañas, sólo con pestañas. */}
          <p class="monto-orden">¿Cómo quieres ordenar?</p>
          {/* S3: exactamente dos pestañas — «Por peso» y «Por monto». */}
          <div class="monto-modos" role="group" aria-label={`Forma de comprar ${producto.nombre}`}>
            <button type="button" data-modo="peso" data-ctx={ctx} data-id={producto.id}
                    aria-pressed={linea.modo === 'peso'} onClick={() => alCambiarModo('peso')}>
              Por peso
            </button>
            <button type="button" data-modo="monto" data-ctx={ctx} data-id={producto.id}
                    aria-pressed={linea.modo === 'monto'} onClick={() => alCambiarModo('monto')}>
              Por monto
            </button>
          </div>
          {/* S2: acceso directo a los precios — sólo con pestañas. */}
          <div class="acceso" role="group" aria-label={`Acceso directo de ${producto.nombre}`}>
            {chips.map(chip => (
                <button
                  key={chip.valor}
                  type="button"
                  data-chip={chip.valor}
                  data-ctx={ctx}
                  data-id={producto.id}
                  aria-pressed={Math.abs(linea.valor - chip.valor)
                    <= (linea.modo === 'monto' ? 1 : 0.01)}
                  onClick={() => alChip(chip.valor)}
                >
                  {chip.cant && <span class="acceso-cant">{chip.cant}</span>}
                  <span class={chip.cant ? 'acceso-precio' : 'acceso-precio acceso-precio--solo'}>
                    {chip.precio}
                  </span>
                </button>
              ))}
          </div>
        </>
      )}
      <div class="monto-fila">
        <button type="button" class="ctrl" data-paso="-1" data-ctx={ctx} data-id={producto.id}
                aria-label={`Menos ${producto.nombre}`} onClick={() => alPulsar(-1)}>−</button>
        <input class="monto-campo" type="number" size={6}
               inputMode={linea.modo === 'unidad' ? 'numeric' : 'decimal'}
               min="0" step={pasoVisible} value={texto}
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
