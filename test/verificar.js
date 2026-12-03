/* Verificación funcional del build de Astro (dist/) con Playwright.
   Levanta un servidor estático mínimo, maneja la página y comprueba el
   flujo de compra por kilo / por monto, el panel lateral y el pedido.
   Flujo real: agregar todo con el panel cerrado -> abrir -> revisar -> enviar. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
/* --url <base>      probar un servidor ya levantado (admite también --url=<base>)
   Todo lo desconocido o incompleto termina con error: jamás se cae en silencio a
   la corrida local y se publica un verde que no probó nada. */
const ARGUMENTOS = process.argv.slice(2);

function baseDeUrl(argv) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url' || a.startsWith('--url=')) {
      const valor = a.startsWith('--url=') ? a.slice('--url='.length) : argv[i + 1];
      if (!valor || valor.startsWith('-')) {
        console.error('ERROR: --url necesita una base, p. ej. --url http://localhost:8080');
        process.exit(2);
      }
      return valor;
    }
  }
  return null;
}

for (const a of ARGUMENTOS) {
  if (a.startsWith('--') && !a.startsWith('--url')) {
    console.error(`ERROR: bandera desconocida "${a}" (válida: --url <base>)`);
    process.exit(2);
  }
}

const ARG_URL = baseDeUrl(ARGUMENTOS);
const SERVIDOR = path.join(ROOT, 'dist');
/* La tienda vive en /tienda/ desde la creación del home con vídeo:
   el build se prueba en esa ruta, no en la raíz. */
const PAGINA = 'tienda/index.html';
const BASE = ARG_URL ? String(ARG_URL).replace(/\/+$/, '') : null;
const REVIEW = path.join(ROOT, '.impeccable', 'review');
console.log(`modo: ${BASE ? `url externa ${BASE}` : 'build dist/ local'}`);
const results = [];
function check(nombre, ok, extra) {
  results.push({ nombre, ok: !!ok });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + nombre + (extra !== undefined ? '  -> ' + extra : ''));
}
const soloNumero = s => (s || '').replace(/[^\d.,]/g, '');

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  /* La raíz es el home (dist/index.html); la tienda se pide por su ruta. */
  const file = path.join(SERVIDOR, rel === '/' ? 'index.html' : rel);
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; res.end('no encontrado'); return; }
    const ext = path.extname(file).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
      '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json'
    };
    res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
    res.end(data);
  });
});

(async () => {
  let base;
  if (BASE) {
    base = BASE;                       /* servidor externo: ya levantado */
  } else {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.addInitScript(() => {
    window.__whats = [];
    window.__compartidos = [];
    /* Camino de escritorio (wa.me) simulado: window.open captura la URL. */
    window.open = (u) => { window.__whats.push(String(u)); return {}; };
    /* Camino del celular (share con archivo) simulado de forma determinista:
       __shareModo='fail' fuerza el respaldo a wa.me. */
    window.__shareModo = 'ok';
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = (d) => {
      if (window.__shareModo === 'fail') return Promise.reject(new Error('sin share'));
      window.__compartidos.push({
        text: d.text || '',
        archivos: (d.files || []).map(f => f.name),
      });
      return Promise.resolve();
    };
  });

  await page.goto(`${base}/${PAGINA}`, { waitUntil: 'domcontentloaded' });

  /* ---------- 0. Cargador de puertas de contenedor ---------- */
  const c0 = await page.evaluate(() => ({
    display: getComputedStyle(document.getElementById('cargador')).display,
    clase: document.documentElement.className,
    panelInert: document.getElementById('panelPedido').hasAttribute('inert'),
    mainInert: document.querySelector('main').hasAttribute('inert')
  }));
  check('el cargador se muestra al entrar',
    c0.display === 'block' && c0.clase.includes('cargando'), `${c0.display} / ${c0.clase}`);
  check('durante la carga el fondo queda inmóvil e inerte',
    c0.mainInert === true && c0.panelInert === true,
    JSON.stringify({ mainInert: c0.mainInert, panelInert: c0.panelInert }));

  const tQuitar = Date.now();
  await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 7000 });
  const msCargador = Date.now() - tQuitar;
  check('el cargador se retira solo antes de los 4,5 s', msCargador < 4500, `${msCargador} ms`);

  await page.waitForTimeout(400); /* dejar asentarse la interfaz tras las puertas */
  const c1 = await page.evaluate(() => ({
    clase: document.documentElement.className,
    overlay: !!document.getElementById('cargador'),
    inert: Array.from(document.querySelectorAll('[inert]')).map(e => e.id || e.tagName.toLowerCase()),
    hero: getComputedStyle(document.querySelector('.precios h2')).opacity,
    overflow: getComputedStyle(document.documentElement).overflow
  }));
  check('al terminar no queda rastro del cargador',
    c1.clase === '' && c1.overlay === false, JSON.stringify({ clase: c1.clase, overlay: c1.overlay }));
  check('el fondo vuelve a quedar interactivo y los precios visibles',
    c1.overflow !== 'hidden' && c1.hero === '1', JSON.stringify({ overflow: c1.overflow, hero: c1.hero }));
  check('sólo el panel conserva su inert autoral',
    JSON.stringify(c1.inert) === JSON.stringify(['panelPedido']), JSON.stringify(c1.inert));

  const ctxRM = await browser.newContext({ reducedMotion: 'reduce' });
  const pRM = await ctxRM.newPage();
  await pRM.goto(`${base}/${PAGINA}`, { waitUntil: 'domcontentloaded' });
  const rm = await pRM.evaluate(() => ({
    display: getComputedStyle(document.getElementById('cargador')).display,
    clase: document.documentElement.className,
    hero: getComputedStyle(document.querySelector('.precios h2')).opacity
  }));
  check('con movimiento reducido no se muestra el cargador',
    rm.display === 'none' && rm.clase === '' && rm.hero === '1', JSON.stringify(rm));
  await ctxRM.close();

  /* La red colgada no puede dejar la página tapada: el tope duro manda. */
  const ctxLento = await browser.newContext();
  const pLento = await ctxLento.newPage();
  await pLento.route('**/*.woff2', async r => { await new Promise(x => setTimeout(x, 6000)); await r.continue(); });
  await pLento.goto(`${base}/${PAGINA}`, { waitUntil: 'domcontentloaded' });
  const tLento = Date.now();
  await pLento.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
  const msLento = Date.now() - tLento;
  check('con las fuentes atrasadas 6 s, el cargador se retira igual', msLento < 4600, `${msLento} ms`);
  await ctxLento.close();

  await page.waitForTimeout(400);

  /* ---------- 1. Carga limpia ---------- */
  check('sin excepciones de JavaScript', errores.length === 0, errores.join(' | ') || 'ninguna');

  /* ---------- 1b. Datos del negocio ----------
     RIF, horarios y medios de pago viven en «Dónde estamos», sección del
     home: se leen en su propia página, no en la tienda. */
  const pDatos = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await pDatos.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await pDatos.waitForSelector('#datoRif', { timeout: 5000 });
  const datos = await pDatos.evaluate(() => ({
    rif: (document.getElementById('datoRif') || {}).textContent || '',
    horarios: (document.getElementById('datoHorarios') || {}).textContent || '',
    pago: (document.getElementById('datoPagos') || {}).textContent || '',
    horariosVisible: !document.getElementById('filaHorarios').hidden,
    pagoVisible: !document.getElementById('filaPagos').hidden
  }));
  await pDatos.close();
  check('el RIF es el del logo (V-19144828-2)', datos.rif === 'V-19144828-2', datos.rif);
  check('la fila de horarios aparece con 8:30', datos.horariosVisible && /8:30/.test(datos.horarios), datos.horarios);
  check('la fila de medios de pago aparece', datos.pagoVisible && /Banco Provincial/.test(datos.pago), datos.pago);

  let m = await page.evaluate(() => ({
    s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth
  }));
  check('desktop sin desborde horizontal', m.s <= m.c + 1, `${m.s} vs ${m.c}`);

  /* ---------- 2. Filtros ---------- */
  await page.click('.filtro[data-cat="Carnes"]');
  check('filtro Carnes muestra 4 productos', await page.locator('.etiqueta').count() === 4,
    String(await page.locator('.etiqueta').count()));
  await page.click('.filtro[data-cat="Todos"]');

  /* ---------- 3. Modelo de monto en las etiquetas ---------- */
  check('producto por kilo tiene toggle kg/Bs.',
    await page.locator('.etiqueta[data-id="c1"] .monto-modos button').count() === 2);
  check('producto por unidad NO tiene toggle',
    await page.locator('.etiqueta[data-id="v1"] .monto-modos').count() === 0);

  let txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('precio por defecto = Bs. 890 (1 kg)', txt.includes('890'), txt.replace(/\n/g, ' | '));

  /* ---------- 4. Precio vivo por peso ---------- */
  await page.fill('.etiqueta[data-id="c1"] .monto-campo', '0.8');
  txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('0.8 kg -> Bs. 712', txt.includes('712'), txt.replace(/\n/g, ' | '));

  /* ---------- 5. Modo "Por monto" ---------- */
  await page.click('.etiqueta[data-id="c1"] [data-modo="monto"]');
  await page.fill('.etiqueta[data-id="c1"] .monto-campo', '200');
  let ayuda = await page.locator('.etiqueta[data-id="c1"] .monto-ayuda').innerText();
  check('Bs. 200 muestra la equivalencia en kg', /kg/.test(ayuda), ayuda);
  txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('con monto fijo el total es el monto', txt.includes('200'), txt.replace(/\n/g, ' | '));

  /* ---------- 6. Stock respetado ---------- */
  await page.click('.etiqueta[data-id="c1"] [data-modo="peso"]');
  await page.fill('.etiqueta[data-id="c1"] .monto-campo', '99');
  check('99 kg excede el stock -> Agregar deshabilitado',
    await page.locator('.etiqueta[data-id="c1"] .agregar').isDisabled());
  ayuda = await page.locator('.etiqueta[data-id="c1"] .monto-ayuda').innerText();
  check('el aviso dice cuánto queda', /Solo quedan/.test(ayuda), ayuda);

  /* ---------- 7. Agregar varios productos (panel cerrado) ---------- */
  await page.fill('.etiqueta[data-id="c1"] .monto-campo', '1.5');
  await page.click('.etiqueta[data-id="c1"] .agregar');
  for (const id of ['v1', 'v2', 'b1', 'l1', 'f1']) {
    await page.click(`.etiqueta[data-id="${id}"] .agregar`);
  }
  check('el gatillo cuenta 6 productos',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());

  /* ---------- 7b. Editar cantidad en vez de sumar ---------- */
  txt = await page.locator('.etiqueta[data-id="c1"] .agregar').innerText();
  check('con producto en el carrito el botón dice Editar cantidad',
    txt.trim() === 'Editar cantidad', txt);
  check('la tarjeta muestra el sello permanente PEDIDO',
    await page.locator('.etiqueta[data-id="c1"] .sello-pedido').isVisible());
  check('los productos sin agregar siguen diciendo Agregar al pedido',
    (await page.locator('.etiqueta[data-id="c2"] .agregar').innerText()).trim() === 'Agregar al pedido');

  await page.click('.etiqueta[data-id="c1"] .agregar');
  check('Editar cantidad no vuelve a sumar (la cuenta sigue en 6)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  const focoCampo = await page.evaluate(() => {
    const el = document.activeElement;
    return !!el && el.hasAttribute('data-campo') && el.getAttribute('data-id') === 'c1';
  });
  check('Editar cantidad enfoca el control de la tarjeta', focoCampo);

  /* Editar la cantidad con el producto ya agregado cambia la tarjeta al
     instante y NO crea un segundo renglón. v1: 3 × Bs. 120 = Bs. 360. */
  await page.fill('.etiqueta[data-id="v1"] .monto-campo', '3');
  txt = await page.locator('.etiqueta[data-id="v1"] .et-precio').innerText();
  check('editar en la tarjeta recalcula el precio al instante (Bs. 360)',
    txt.includes('360'), txt.replace(/\n/g, ' | '));
  check('editar la cantidad no duplica renglones (sigue en 6)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());

  /* ---------- 8. Abrir el panel ---------- */
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 3000 });
  check('el panel se abre', await page.locator('.panel').isVisible());
  check('el gatillo queda con aria-expanded',
    (await page.locator('.panel-gatillo').getAttribute('aria-expanded')) === 'true');
  check('el gatillo del rótulo refleja aria-expanded al abrir',
    (await page.locator('.rotulo [data-abrir-pedido]').getAttribute('aria-expanded')) === 'true');
  check('mientras está abierto, el fondo queda inert (foco atrapado)',
    await page.evaluate(() => document.querySelector('main').hasAttribute('inert')));

  /* ---------- 9. Renglón del carrito ---------- */
  txt = await page.locator('.renglon[data-id="c1"]').innerText();
  check('el renglón muestra 1.5 kg y Bs. 1.335',
    txt.includes('1.5 kg') && txt.includes('1.335'), txt.replace(/\n/g, ' | '));

  /* ---------- 10. El renglón es de sólo lectura ----------
     La cantidad se fija en la tarjeta del producto: el talonario no
     lleva editor propio (un solo editor por número, para que el panel
     no se desordene). */
  const editorsPanel = await page.locator('.renglon[data-id="c1"] .monto-campo').count();
  check('el renglón del panel no repite el editor de cantidad', editorsPanel === 0,
    `${editorsPanel} editores`);
  check('el renglón conserva el botón Quitar',
    await page.locator('.renglon[data-id="c1"] .quitar').count() === 1);

  /* ---------- 11. Formulario y scroll ---------- */
  await page.fill('#campoNombre', 'María Pérez');
  await page.fill('#campoDireccion', 'Calle 5, casa 12');
  await page.fill('#campoNota', 'Sin tomate');

  m = await page.evaluate(() => {
    const el = document.getElementById('panelCuerpo');
    return { sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY };
  });
  check('el cuerpo del panel hace scroll con el pedido lleno',
    m.oy === 'auto' && m.sh > m.ch, JSON.stringify(m));

  const totalEsperado = await page.locator('#totalPedido').innerText();
  await page.screenshot({ path: path.join(REVIEW, 'panel-desktop.png') });

  /* ---------- 12. Dirección desde Google Maps ----------
     Geolocalización mockeada: el botón escribe el enlace del pin y el
     chip verde marca que es un enlace de Maps (también si se pega a mano). */
  await page.context().grantPermissions(['geolocation'], { origin: base });
  await page.context().setGeolocation({ latitude: 10.4806, longitude: -66.9036 });  // Caracas
  await page.click('#btnUbicacion');
  await page.waitForFunction(
    () => (document.getElementById('campoDireccion')?.value || '').includes('google.com/maps?q='),
    null, { timeout: 5000 });
  const enlacePin = await page.inputValue('#campoDireccion');
  check('Usar mi ubicación escribe el enlace del pin en el campo',
    enlacePin.includes('google.com/maps?q=10.480600,-66.903600'), enlacePin);
  check('el chip verde de Google Maps aparece con el enlace',
    await page.locator('.chip-maps').isVisible());
  check('el botón vuelve a habilitarse tras localizar',
    !(await page.locator('#btnUbicacion').isDisabled()));

  await page.fill('#campoDireccion', 'https://maps.app.goo.gl/abc123');
  check('un enlace de Maps pegado a mano también activa el chip',
    await page.locator('.chip-maps').isVisible());
  await page.fill('#campoDireccion', 'https://www.google.com/maps/search/?api=1&query=10.48,-66.90');
  check('también un enlace google.com/maps pegado a mano',
    await page.locator('.chip-maps').isVisible());
  await page.fill('#campoDireccion', 'Calle 5, casa 12');
  check('una dirección escrita a mano no muestra el chip',
    (await page.locator('.chip-maps').count()) === 0);

  /* ---------- 12b. La validación avisa en modal ---------- */
  await page.fill('#campoNombre', '');
  await page.click('#btnPagar');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  await page.waitForTimeout(400);                       // dejar terminar la transición
  await page.screenshot({ path: path.join(REVIEW, 'aviso-validacion.png') });
  check('la validación del nombre sale como modal',
    await page.locator('dialog.aviso-modal').isVisible());
  check('la modal de aviso reemplaza a la banda del formulario',
    (await page.locator('.aviso-error').count()) === 0);
  let avisoTxt = await page.locator('dialog.aviso-modal').innerText();
  check('la modal explica qué falta y cómo resolverlo',
    /Pon tu nombre/.test(avisoTxt), avisoTxt.replace(/\n/g, ' | '));
  check('el campo inválido queda marcado',
    (await page.getAttribute('#campoNombre', 'aria-invalid')) === 'true');
  await page.click('.aviso-entender');
  await page.waitForTimeout(250);
  const focoTrasAviso = await page.evaluate(() => document.activeElement?.id || 'ninguno');
  check('al cerrar el aviso el foco vuelve al campo que falló',
    focoTrasAviso === 'campoNombre', focoTrasAviso);
  await page.fill('#campoNombre', 'María Pérez');
  check('corregir el nombre limpia la marca de inválido',
    (await page.getAttribute('#campoNombre', 'aria-invalid')) === 'false');

  /* ---------- 12c. Limpiar el pedido pide confirmación ---------- */
  await page.click('#btnLimpiar');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  await page.waitForTimeout(400);                       // dejar terminar la transición
  await page.screenshot({ path: path.join(REVIEW, 'aviso-confirmacion.png') });
  const confTxt = await page.locator('dialog.aviso-modal').innerText();
  check('Limpiar pedido abre una modal de confirmación',
    /¿Limpiar el pedido\?/.test(confTxt), confTxt.replace(/\n/g, ' | '));
  check('la confirmación advierte qué se borra',
    /productos y tus datos/.test(confTxt), confTxt.replace(/\n/g, ' | '));
  await page.click('.aviso-cancelar');
  await page.waitForTimeout(250);
  check('Cancelar cierra la confirmación sin tocar el carrito',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('no queda ninguna modal de aviso abierta',
    (await page.locator('dialog.aviso-modal[open]').count()) === 0);

  /* ---------- 13. Pago obligatorio con captura ---------- */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  check('el botón Pagar abre la modal de pago', await page.locator('.pago-modal').isVisible());

  const pagoTxt = await page.locator('.pago-modal').innerText();
  check('la modal muestra el total en Bs. igual al panel',
    pagoTxt.includes(totalEsperado) && /total a pagar/i.test(pagoTxt),
    pagoTxt.slice(0, 120).replace(/\n/g, ' | '));
  check('la modal muestra el equivalente en dólares',
    /US\$\s*[\d.,]+/.test(pagoTxt), (pagoTxt.match(/US\$\s*[\d.,]+/) || [''])[0]);
  check('la modal muestra los medios de pago',
    pagoTxt.includes('Banco Provincial') && pagoTxt.includes('Pago móvil'));
  check('sin captura el botón de envío está deshabilitado',
    await page.locator('#btnEnviarPago').isDisabled());

  /* Sube la captura: el candado se abre. */
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.setInputFiles('#capturaPago', { name: 'pago.png', mimeType: 'image/png', buffer: png });
  check('con captura el botón de envío se habilita',
    !(await page.locator('#btnEnviarPago').isDisabled()));
  check('la modal muestra la vista previa de la captura',
    await page.locator('.pago-preview img').isVisible());
  check('la modal manda al panel a inert', await page.evaluate(() =>
    document.getElementById('panelPedido').hasAttribute('inert')));

  /* Ventana emergente bloqueada: la alerta sale como modal, no como banda. */
  await page.evaluate(() => {
    window.__openOk = window.open;
    window.open = () => null;
  });
  await page.click('#btnEnviarPago');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  check('sin poder abrir WhatsApp la alerta sale como modal',
    await page.locator('dialog.aviso-modal').isVisible());
  const errTxt = await page.locator('dialog.aviso-modal').innerText();
  check('la alerta nombra el problema y la salida',
    /No se pudo abrir WhatsApp/.test(errTxt) && /ventanas emergentes/.test(errTxt),
    errTxt.replace(/\n/g, ' | '));
  check('con el envío fallido el carrito sigue intacto',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('con el envío fallido la modal de pago sigue abierta',
    (await page.locator('.pago-modal').count()) === 1);

  /* Escape cierra sólo el aviso; la modal de pago queda. */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  check('Escape cierra el aviso sin cerrar el pago',
    (await page.locator('dialog.aviso-modal[open]').count()) === 0
    && (await page.locator('.pago-modal').count()) === 1);

  /* Escape cierra la modal de pago; el panel sigue abierto. */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  check('Escape cierra la modal de pago',
    (await page.locator('.pago-modal').count()) === 0);
  check('con la modal cerrada el panel sigue abierto',
    await page.evaluate(() => document.querySelector('.panel').classList.contains('abierto')));

  /* Envío normal: siempre wa.me (WhatsApp Web en escritorio, la app en el
     celular). La hoja de compartir del sistema nunca se usa. */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  await page.setInputFiles('#capturaPago', { name: 'pago.png', mimeType: 'image/png', buffer: png });
  await page.evaluate(() => {
    window.open = window.__openOk;
    window.__whats = [];
    window.__compartidos = [];
  });
  await page.click('#btnEnviarPago');
  await page.waitForTimeout(300);
  const whats = await page.evaluate(() => window.__whats);
  const share = await page.evaluate(() => window.__compartidos);
  check('el envío abre wa.me con el número de la empresa',
    whats.length === 1 && whats[0].includes('wa.me/584247146194'), whats[0] || 'ninguno');
  check('el envío nunca pasa por la hoja de compartir del sistema',
    share.length === 0, JSON.stringify(share));
  const cuerpo = whats[0] ? decodeURIComponent(whats[0].split('text=')[1] || '') : '';
  check('el mensaje de pago lleva el peso en kg',
    cuerpo.includes('1.5 kg'), cuerpo.slice(0, 140).replace(/\n/g, ' | '));
  const lineaTotalPago = (cuerpo.split('\n').find(l => l.includes('Total')) || '');
  check('el total del mensaje de pago coincide con el panel',
    soloNumero(lineaTotalPago) === soloNumero(totalEsperado),
    `${lineaTotalPago.trim()}  vs  ${totalEsperado}`);
  check('el mensaje de pago incluye nombre, dirección y la tasa',
    cuerpo.includes('María Pérez') && cuerpo.includes('Calle 5, casa 12')
    && cuerpo.includes('Bs./US$') && cuerpo.includes('Medios de pago'));
  check('el mensaje de pago sigue pidiendo la captura en el chat',
    cuerpo.includes('Captura de pago'), cuerpo.slice(0, 140).replace(/\n/g, ' | '));
  check('el envío exitoso cierra la modal de pago',
    (await page.locator('.pago-modal').count()) === 0);
  check('al enviar se vacía el carrito (contador en 0)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '0',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('al enviar se borra el carrito guardado en localStorage',
    await page.evaluate(() => {
      const crudo = localStorage.getItem('myks-carrito');
      return !crudo || JSON.stringify(JSON.parse(crudo)) === '{}';
    }), await page.evaluate(() => localStorage.getItem('myks-carrito') || 'sin clave'));
  check('al enviar se borran los datos del formulario',
    await page.evaluate(() =>
      document.getElementById('campoNombre').value === ''
      && document.getElementById('campoDireccion').value === ''));
  await page.screenshot({ path: path.join(REVIEW, 'aviso-envio.png') });
  const enviadoTxt = await page.locator('dialog.aviso-modal').innerText();
  check('el aviso de envío dice qué hacer con la foto',
    /Adjunta la foto/.test(enviadoTxt), enviadoTxt.replace(/\n/g, ' | '));
  check('el aviso de envío confirma que el carrito quedó vacío',
    /carrito/.test(enviadoTxt), enviadoTxt.replace(/\n/g, ' | '));
  check('el panel sigue abierto tras enviar',
    await page.evaluate(() => document.querySelector('.panel').classList.contains('abierto')));

  /* Escape cierra el aviso; el panel sigue abierto y ya interactivo. */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check('Escape cierra el aviso de envío',
    (await page.locator('dialog.aviso-modal[open]').count()) === 0);
  check('con el aviso cerrado el panel sigue abierto',
    await page.evaluate(() => document.querySelector('.panel').classList.contains('abierto')));
  check('con el aviso cerrado el panel vuelve a ser interactivo', await page.evaluate(() =>
    !document.getElementById('panelPedido').hasAttribute('inert')));

  /* ---------- 14. Escape ---------- */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  check('Escape cierra el panel',
    !(await page.evaluate(() => document.querySelector('.panel').classList.contains('abierto'))));
  check('al cerrar, el gatillo del rótulo vuelve a aria-expanded=false',
    (await page.locator('.rotulo [data-abrir-pedido]').getAttribute('aria-expanded')) === 'false');
  check('al cerrar se restaura el scroll del fondo',
    (await page.evaluate(() => document.body.style.overflow)) === '');
  check('al cerrar el fondo vuelve a quedar interactivo',
    !(await page.evaluate(() => document.querySelector('main').hasAttribute('inert'))));

  /* ---------- 15. Captura desktop ---------- */
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(REVIEW, 'desktop.png'), fullPage: true });

  /* ---------- 15b. Volver a llenar el carrito ----------
     El envío lo vació: las capturas de teléfono y la prueba final de
     Limpiar necesitan un pedido real en pantalla. */
  for (const id of ['c1', 'v1', 'v2', 'b1', 'l1', 'f1']) {
    await page.click(`.etiqueta[data-id="${id}"] .agregar`);
  }
  check('el carrito vuelve a llenarse para las capturas',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());

  /* ---------- 16. Teléfono ---------- */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  m = await page.evaluate(() => ({
    s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth
  }));
  check('teléfono sin desborde horizontal', m.s <= m.c + 1, `${m.s} vs ${m.c}`);
  await page.screenshot({ path: path.join(REVIEW, 'mobile.png'), fullPage: true });

  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 3000 });
  await page.waitForTimeout(450);                       // dejar terminar la transición
  const anchoPanel = await page.evaluate(() => document.getElementById('panelPedido').getBoundingClientRect().width);
  check('en teléfono el panel ocupa toda la pantalla', Math.round(anchoPanel) === 390, String(Math.round(anchoPanel)));
  await page.screenshot({ path: path.join(REVIEW, 'panel-mobile.png') });

  m = await page.evaluate(() => {
    const el = document.getElementById('panelCuerpo');
    return { sh: el.scrollHeight, ch: el.clientHeight };
  });
  check('en teléfono el contenido del panel scrollea', m.sh > m.ch, JSON.stringify(m));

  const cajaTotal = await page.evaluate(() => {
    const v = document.getElementById('totalPedido');
    const b = v.getBoundingClientRect();
    const pie = document.querySelector('.panel-pie').getBoundingClientRect();
    return { texto: v.textContent, der: Math.round(b.right), ancho: Math.round(b.width),
             limite: Math.round(pie.right - 20), lineas: v.getClientRects().length };
  });
  check('el total entra completo en el panel (una sola línea, sin cortarse)',
    cajaTotal.der <= cajaTotal.limite && cajaTotal.lineas === 1, JSON.stringify(cajaTotal));

  /* ---------- 17. Teclado ---------- */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto');
  await page.waitForTimeout(250);
  const foco = await page.evaluate(() => document.activeElement.id);
  check('al abrir, el foco entra al panel', foco === 'btnCerrarPanel', foco);

  /* ---------- 18. Limpiar el pedido ---------- */
  await page.fill('#campoNombre', 'Ana Pérez');
  await page.fill('#campoDireccion', 'Calle 7, casa 3');
  await page.click('#btnLimpiar');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  await page.click('.aviso-confirmar');
  await page.waitForTimeout(350);
  check('Limpiar vacía el carrito',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '0',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('Limpiar borra el carrito guardado en localStorage',
    await page.evaluate(() => {
      const crudo = localStorage.getItem('myks-carrito');
      return !crudo || JSON.stringify(JSON.parse(crudo)) === '{}';
    }), await page.evaluate(() => localStorage.getItem('myks-carrito') || 'sin clave'));
  check('Limpiar deja el talonario en su estado vacío',
    /Todavía no elegiste nada/.test(await page.locator('.talonario').innerText()));
  check('Limpiar borra los datos del formulario',
    await page.evaluate(() =>
      document.getElementById('campoNombre').value === ''
      && document.getElementById('campoDireccion').value === ''));
  check('Limpiar cierra la confirmación',
    (await page.locator('dialog.aviso-modal[open]').count()) === 0);
  check('Limpiar retira su propio botón con el carrito vacío',
    (await page.locator('#btnLimpiar').count()) === 0);

  check('sin excepciones de JavaScript al final', errores.length === 0, errores.join(' | ') || 'ninguna');

  await browser.close();
  if (!BASE) server.close();

  const fallidos = results.filter(r => !r.ok);
  console.log('\n' + '='.repeat(60));
  console.log(`${results.length - fallidos.length}/${results.length} comprobaciones OK`);
  if (fallidos.length) console.log('FALLAN: ' + fallidos.map(f => f.nombre).join(' ; '));
  process.exit(fallidos.length ? 1 : 0);
})().catch(e => { console.error('ERROR DEL TEST:', e); process.exit(2); });
