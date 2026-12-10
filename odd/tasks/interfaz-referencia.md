# Refactor de interfaz sobre la referencia "Precios del día"

Referencia única de estilo: el HTML autónomo entregado por el usuario (CSS/JS/animaciones inline).
Además: transición de apertura suave y bidireccional entre home y tienda, verificada con Playwright.

## Specs

### S1 — Toda la interfaz sigue la referencia
- El usuario: "este sera nuestro nueva referenmcia vamos a cambiar todo para seguir losmismo estilos aqui".
- El archivo `C:/Users/AMD/Downloads/Bodegón MYKS – Precios del día.html` (copia de trabajo: `C:/Users/AMD/AppData/Local/Temp/referencia-precios.html`) es la única fuente de estilo del sitio: sus tokens de color (`--g:#1F6B3A`, `--gd:#134A28`, `--m:#E8F3EA`, `--pl:#D3E6D8`, `--au:#E3B23C`, `--pa:#FFF8E6`, `--ink:#24302A`, `--mu:#526257`, `--rd:#A8382A`, `--bg:#F1F8F3`, `--tx`, `--tm`, `--hd:#fff`, `--ln:#D3E6D8`, `--h:#134A28`), sus tipografías (`Anton`, `Barlow Condensed` 600/700, `IBM Plex Mono` 400/500/600, `Inter` 400/500/600), sus reglas de layout, sus componentes y sus animaciones/transiciones definen el nuevo aspecto de navbar, home, tienda, factura y pie.
- El sitio debe leerse como el mismo producto que la referencia: mismos estilos, misma paleta, mismas tipografías, mismas animaciones. Donde la referencia y el código actual difieren, gana la referencia.
- Mantener accesible el contraste (AA) en los textos sobre fondos, sin inventar estilos que la referencia no define.

### S2 — Transición de apertura al ir a home y a tienda
- El usuario: "acomoda la animacion de entrar en la tienda que salga en el hombre tambien", "debe salir cuando vamos al home y cuando vamos a tienda como si estuviera abriendo", "que se vea una transicion y tiempo suaves".
- Navegar de home → tienda y de tienda → home reproduce, en ambos sentidos, una animación de "apertura" visible (como si se abriera), con duración y curva suaves.
- La transición no rompe la navegación, el estado de las islas Preact ni el scroll esperado; respeta `prefers-reduced-motion` (sin animación en ese modo).

### S3 — Verificación con Playwright y checks
- El usuario: "puedes usar playwrtie para verificarlo", "apoyate en playwrit4e para estar seguro".
- Verificar con Playwright el aspecto de las páginas (home, tienda, factura) y que la transición de apertura ocurre en ambos sentidos.
- `npm run build` y `npm test` en verde (la suite actual son 185 pruebas).

### S4 — Documentación al día
- `DESIGN.md` (y `tokens.css` si documenta la paleta) reflejan el nuevo sistema tomado de la referencia: paleta, tipografías, componentes y la transición de apertura.

## Tasks

- T1 · S1 · inline (worker caído) · commit: pendiente — Adoptar el sistema visual de la referencia en toda la interfaz (tokens, tipografías, navbar, home, tienda, modal/etiquetas, factura, pie). ✅ hecho y verificado (197/197 + 24/24 T4).
- T2 · S2 · inline (worker caído) · commit: pendiente — Transición de apertura suave y bidireccional home ↔ tienda. ✅ hecho y verificado (ambos sentidos <4 s).
- T3 · S4 · inline · commit: pendiente — Actualizar DESIGN.md y documentación de tokens al nuevo sistema. ✅ hecho (DESIGN.md reescrito).
- T4 · S3 · inline · commit: pendiente — Verificación Playwright (páginas + ambos sentidos de la transición), `npm run build`, `npm test`. ✅ typecheck + build + 197/197 + t4 24/24.

## Log

- L1 · Petición original del usuario (verbatim): "vamos a hacer una refatorizacion toda la interfaz grafica mira el html con todo el css y js animaciones etc nuevo puedes usar playwrtie para verificarlo , este sera nuestro nueva referenmcia vamos a cambiar todo para seguir losmismo estilos aqui,, apoyate en playwrit4e para estar seguro y acomoda la animacion de entrar en la tienda que salga en el hombre tambien que se vea una transicion y tiempo suaves , osea debe salir cuando vamos al home y cuando vamos a tienda como si estuviera abriendo ayudame con estos cambios"
- L2 · El explorador `gentle-ai-explore` no arranca (3 intentos, error `invalid_request`; no hay Agente nativo de respaldo): la lectura de la referencia se hace inline de forma acotada y la escritura se delega en `gentle-ai-worker`.
- L3 · La referencia trae su propia paleta verde (`--bg:#F1F8F3`, `--g:#1F6B3A`) y sus propias fuentes (Anton/Barlow Condensed/IBM Plex Mono/Inter): S1 manda sobre decisiones de estilo anteriores (papel ticket crema, navbar glass, factura gris), que se reemplazan por lo que diga la referencia. El trabajo previo ya está commiteado y pusheado en `main` (`dc3f8a7..7b4002f`).
- L4 · Rama de trabajo: `refactor/interfaz-referencia` (creada desde `main` @ `7b4002f`). Copia de la referencia en temp para no leer fuera del proyecto en subagentes.
- L5 · `gentle-ai-worker` también caído (mismo `invalid_request` en el primer llamado del modelo, 5 intentos en total entre agentes; sin Agente nativo disponible): T1–T4 se ejecutan **inline** por el padre. Fallback registrado según la regla de delegación (rol no usable).
- L5b · Sonda de salud del worker con `Spec:` válida: la admisión pasa, la llamada al modelo falla igual (`invalid_request`) — total 6 fallos / 2 agentes. Infraestructura de subagentes confirmada caída; no se reintenta más (evitar burn de intentos).
- L6 · **T1 completo (inline).** `tokens.css` reescrito: paleta de la referencia mapeada a los nombres del proyecto (papel #FFF8E6, página #F1F8F3, verde #1F6B3A, bandas #134A28, oro #E3B23C), `--grano:none` (la referencia es plana), 4 tipografías auto-alojadas (Anton, Barlow Condensed 600/700, IBM Plex Mono 400/500/600, Inter 400–700; descargadas con `fetch-fonts.mjs`, subsets no-latin borrados). Restyle: navbar blanca 1px con brand mono y badge oro, h1 Anton 400, buscador/chips píldora, ticket con riel `::before` + clip + muescas, precios Barlow 700 44px, stock píldora dorada con pulso, sellos goma `mix-blend multiply`, botón verde con `:has(.sello-pedido)`, drawer 430px papel, 3 diálogos papel radio 10 con backdrop `rgba(10,30,18,.5)` y entrada `.35s`, factura papel. Ojo: `.pago-paso` y `.factura-estado` NO llevan `text-transform` — el `innerText` de Playwright los lee literales (regresión detectada en la primera tanda de tests y corregida).
- L7 · **T2 completo.** Script de precarga del cargador movido de `tienda.astro` a `Base.astro` (condicionado a la prop `cargador`, rescate 8s incluido); `index.astro` pasa `cargador`. Ambas rutas reproducen la apertura al navegar.
- L8 · **T3 completo.** `DESIGN.md` reescrito de cero: frontmatter con la paleta y 4 tipografías de la referencia, North Star = «Precios del día», componentes re-descritos, reglas «No Grain» y «Four-Face».
- L9 · **T4 completo.** `npm run typecheck` ✓, `npm run build` ✓, `npm test` **197/197** ✓, `test/t4-verificar.mjs` (Playwright propio) **24/24**: cargador en home y en ambos sentidos de navegación (home→tienda 2.2 s, <4 s), estilos computados = referencia (Inter 15px, fondo #F1F8F3, Barlow 44px verde, mono en categorías, píldoras 999px, ticket papel radio 6px, cabecera blanca 1px, riel presente), reduced-motion sin cargador, 0 errores JS. Capturas `t4-home.png`/`t4-tienda.png` revisadas visualmente.
- L10 · El script `t4-verificar.mjs` se corrigió dos veces (era el script, no el código): el home usa la variante film (transparente) y el primer chip está `pressed` (verde, correcto según la referencia).
- L11 · **Corte de slice (registro de la política ~400 líneas):** slice 1 = commit `742136a` (27 archivos, +885/−700 ≈ 1585 líneas: restyle + fuentes + DESIGN.md + feature doc); slice 2 = commit `bea38a1` (4 archivos, +198/−21: transición de apertura + test T4); slice 3 = chore de la caché `.atl`. La feature se entrega como unidad al cerrar.
- L12 · **Feedback del usuario (verbatim):** "[Image #1] aun falta el espacio de la imagen y acomodar sello de agotado y pedido en la misma posicion posicion le falta estilos a los tickets [Image #2], aun le faltan". Con la imagen de la referencia adjunta: el ticket debe llevar su hueco de foto (ref `.ph`, 130px rayado), la tira `N.º 001 · CARNES` con línea punteada, el barcode (ref `.bc`), y AMBOS sellos en la misma posición absoluta `top:150px right:10px` sobre la foto. Además la línea de stock vuelve a ser **siempre presente** (en agotados, "Sin existencias hoy" — texto de la referencia), revirtiendo la decisión previa de omitirla (el sello absoluto ya no infla la fila).
- L13 · **T1 reabierto y completado (inline).** Markup de `Catalogo.tsx` reestructurado (tira + foto + `.tb2` + barcode + sellos absolutos), CSS de la tarjeta reconstruido por bloques con insets propios (padding:0 en `.etiqueta`), clip a `top:-12px`, muescas a `54px`, `estadoStock` devuelve "Sin existencias hoy" para agotados. Tests ajustados al nuevo requisito: `alto ≤ 500px` (antes 400, sin foto), contenido en flujo excluye hijos absolutos, y el check de agotado ahora exige sello + línea "Sin existencias hoy". Verificación: `npm run build` ✓, `npm test` **197/197** ✓, `test/t4-verificar.mjs` **24/24** ✓, capturas comparadas contra la referencia (t4-tickets-sellos.png, t4-agotada.png).
- L14 · **Feedback del usuario (verbatim):** "solo una pequena correccion el div dond esale pedidos pongamosle lo mismo del codigo de barras que salen en los tickets y colocalo blanco como aqui tenemos un fondo cream entonces para que resalte". Hecho (inline): `.talonario` pasa de `transparent` a `var(--blanco)` y recibe `::after` con el mismo `repeating-linear-gradient` de `.bc`. `npm test` **197/197** ✓, captura `t4-talonario.png`. Misma ronda: el usuario consulta (SOLO CONSULTA, no implementar) si sería costoso un botón "deseas pagar y ver todo en $" que cambie todos los precios a dólares.
