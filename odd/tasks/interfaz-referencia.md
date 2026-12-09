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
