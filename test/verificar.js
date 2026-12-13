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
const SERVIDOR = path.join(ROOT, 'dist', 'client');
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
  /* La raíz es el home (dist/index.html); la tienda y la factura se piden
     por su ruta. Las rutas que terminan en / resuelven a su index.html:
     Astro las genera como directorio. */
  const file = path.join(SERVIDOR, rel.endsWith('/') ? `${rel}index.html` : rel);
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
  /* S1/L3: la tasa es la de CONFIG — la UI no debe pedirle nada al feed
     en vivo de open.er-api.com (el fetch de Pago se retiró). */
  const peticionesTasa = [];
  page.on('request', r => {
    if (r.url().includes('open.er-api.com')) peticionesTasa.push(r.url());
  });
  await page.addInitScript(() => {
    window.__whats = [];
    window.__compartidos = [];
    window.__orden = [];
    window.__placeholder = false;
    window.__ph = [];
    /* true = la app robó el foco de la ventana: el respaldo no corre. */
    window.__appAbierta = false;
    /* Camino de escritorio: la ventana se abre en el gesto con
       about:blank y DESPUÉS se navega con w.location.href (S1). Primero
       se intenta la app (whatsapp://) y, si el navegador no la tiene, la
       ventana cae sola al chat de WhatsApp Web. El stub registra cada
       navegación y el orden open→api, que es la prueba de que el open va
       antes de cualquier await. */
    window.open = (u) => {
      const url = String(u ?? '');
      window.__orden.push('open');
      const w = {
        closed: false,
        opener: null,
        document: {
          write(t) { window.__placeholder = true; window.__ph.push(String(t)); },
          close() {},
          hasFocus: () => !window.__appAbierta,
        },
        location: {},
      };
      Object.defineProperty(w.location, 'href', {
        get: () => '',
        set: (v) => { window.__whats.push(String(v)); window.__orden.push('navega'); },
      });
      /* Compat defensivo: si algo aún abre la ventana con la URL directa,
         el registro no se pierde. */
      if (url && url !== 'about:blank') window.__whats.push(url);
      return w;
    };
    /* Marca el inicio del guardado en la misma pila de órdenes. */
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = (u, ...args) => {
      if (String(u).includes('/api/pedido')) window.__orden.push('api');
      return fetchOriginal(u, ...args);
    };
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

  /* ---- API propia simulada ----
     La suite sirve dist/client con un servidor estático, así que los fetchs
     del navegador a /api/* se interceptan acá. El servidor-mock es el dueño
     de los precios: calcula total y mensaje con src/data/catalogo.json, igual
     que el endpoint real, para que las aserciones reciban los mismos números
     que antes. */
  const CATALOGO = require('../src/data/catalogo.json');
  const TASA = 932;   // CONFIG.tasaUsd del build
  const EXT_POR_TIPO = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
    'image/heic': 'heic', 'image/heif': 'heif',
  };
  const subidas = [];     // lo que el servidor sube al bucket (por pedido)
  const inserts = [];     // fila que el servidor insertaría en `transacciones`
  const pedidos = [];     // FormData recibido en POST /api/pedido
  const respuestas = [];  // {id, ok} de cada POST /api/pedido
  let fallaApi = false;   // si es true, /api/pedido contesta 500 (fallback S6)
  const idsVistos = new Set();  // el servidor ya conoció este id (reintento)
  let duplicados = 0;            // cuántas veces el reintento trajo un id conocido
  const mensajes = [];           // mensaje REAL que el servidor-mock devolvió
  /* id -> respuesta de POST /api/factura; cualquier otro id responde 404. */
  const facturas = new Map();

  /* S1: el navegador no habla con Supabase — cualquier petición a
     *.supabase.co se contesta 500 y cae en "peticiones rotas". */
  await page.route('https://*.supabase.co/**', r => r.fulfill({ status: 500, body: 'bloqueado' }));

  /* S9: las fotos del catálogo son URLs directas de Wikimedia. La suite
     las responde con un PNG 1x1 para que el check no dependa de la red;
     el camino de fallback (onerror → placeholder) se prueba aparte, con
     la red cortada. */
  const PNG_1X1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.route(/upload\.wikimedia\.org/, r => r.fulfill({
    status: 200, contentType: 'image/png', body: PNG_1X1 }));

  /* Espejos puros de src/lib/pedido.ts y src/lib/whatsapp.ts: el mensaje lo
     arma el servidor con los precios del catálogo, no el navegador. */
  const num = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 });
  const money = n => `Bs. ${num.format(n)}`;
  const usdFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  /* Espejo de `moneyUsd`/`enUsd`: la superficie de pantalla va en $ con
     la tasa estática TASA (S1). */
  const moneyUsd = n => `US$ ${usdFmt.format(n)}`;
  const fmtKg = v => { const s = (Math.round(v * 100) / 100).toFixed(2); return s.replace(/\.?0+$/, '') || '0'; };
  const totalDe = (p, l) => (l.modo === 'monto' ? l.valor : p.precio * l.valor);
  const kilosDe = (p, l) => (l.modo === 'monto' ? (p.precio > 0 ? l.valor / p.precio : 0) : l.valor);
  /* Columna fija de la etiqueta (S12): la cifra arranca siempre en la
     columna 34. El relleno es espacio duro, igual que en el servidor. */
  const ANCHO_ETIQUETA = 32;
  const RELL = '\u00a0';
  const lineaTexto = (p, l) => {
    const t = money(totalDe(p, l));
    /* Tres modos, una sola columna: en monto la cifra ES el monto, así que
       el dinero se escribe una sola vez y el kg va en la etiqueta. */
    const etiqueta = l.modo === 'unidad'
      ? `${l.valor} × ${p.nombre}`
      : `${fmtKg(kilosDe(p, l))} kg de ${p.nombre}`;
    return `• ${etiqueta}${RELL.repeat(Math.max(1, ANCHO_ETIQUETA - etiqueta.length))}${t}`;
  };
  /* Agrupa por la categoría DEL CATÁLOGO (`p.cat`): una sección por
     categoría en orden de aparición, sin repetir (S12). */
  const seccionar = items => {
    const porTitulo = new Map();
    for (const { p, l } of items) {
      const titulo = (p.cat || '').trim().toUpperCase() || 'OTROS';
      if (!porTitulo.has(titulo)) porTitulo.set(titulo, []);
      porTitulo.get(titulo).push(lineaTexto(p, l));
    }
    return [...porTitulo.entries()];
  };
  const armarMensaje = (d, items, total, entrega, pago, factura) => {
    const partes = ['*Bodegón MYKS — Pedido*', ''];
    seccionar(items).forEach(([titulo, lineas], i) => {
      if (i > 0) partes.push('');
      partes.push(`*${titulo}*`, ...lineas);
    });
    partes.push(
      '',
      `*Total: ${money(total)}*`,
      `Equivalente: US$ ${usdFmt.format(pago.usd)} (tasa ${pago.tasa} Bs./US$)`,
      'Medios de pago: Cuenta 500000 · Banco Provincial · Cédula/RIF: V-19144828-2 · Número de teléfono: 0412558995',
      'Captura de pago: la adjunto en este chat.',
      '',
      entrega === 'delivery' ? `Delivery — ${d.direccion}` : 'Retiro en el local',
      `Cliente: ${d.nombre}`,
      `Teléfono: ${d.telefono}`,
    );
    if (d.nota) partes.push(`Nota: ${d.nota}`);
    partes.push('', 'Tu factura (con el estado de tu pedido):', factura,
      '', 'Pedido enviado desde la página.');
    return partes.join('\n');
  };

  /* Total en Bs. del carrito tal como está guardado: la pantalla muestra
     $, pero el mensaje de WhatsApp y la factura siguen en Bs. (S1), así
     que se compara contra el mismo número de origen. */
  const totalBsDelCarrito = async () => {
    const crudo = await page.evaluate(() => localStorage.getItem('myks-carrito'));
    const carrito = crudo ? JSON.parse(crudo) : {};
    const porId = new Map(CATALOGO.productos.map(p => [p.id, p]));
    return Object.entries(carrito).reduce((s, [id, l]) => {
      const p = porId.get(id);
      return p ? s + totalDe(p, l) : s;
    }, 0);
  };

  await page.route('**/api/**', async r => {
    const req = r.request();
    const u = new URL(req.url());

    if (u.pathname === '/api/factura') {
      const id = (req.postDataJSON() || {}).id;
      const rta = facturas.get(id) || { status: 404, body: JSON.stringify({ error: 'no_existe' }) };
      return r.fulfill({ status: rta.status, contentType: 'application/json', body: rta.body });
    }

    if (u.pathname === '/api/pedido') {
      if (fallaApi) {
        return r.fulfill({ status: 500, contentType: 'application/json',
          body: JSON.stringify({ ok: false, motivo: 'catalogo' }) });
      }
      const fd = await new Response(req.postDataBuffer(), {
        headers: { 'content-type': req.headers()['content-type'] || '' },
      }).formData();
      const captura = fd.get('captura');
      if (!captura || typeof captura === 'string') {
        respuestas.push({ id: String(fd.get('id') ?? ''), ok: false });
        return r.fulfill({ status: 400, contentType: 'application/json',
          body: JSON.stringify({ ok: false, motivo: 'captura' }) });
      }
      const id = String(fd.get('id') ?? '');
      const nombre = String(fd.get('nombre') ?? '');
      const direccion = String(fd.get('direccion') ?? '');
      const nota = String(fd.get('nota') ?? '');
      const telefono = String(fd.get('telefono') ?? '');
      const entrega = String(fd.get('entrega') ?? '');
      const items = JSON.parse(String(fd.get('items') ?? '[]'));
      pedidos.push({ id, campos: [...fd.keys()], items,
        captura: { name: captura.name, size: captura.size, type: captura.type } });

      /* La autoridad del precio: el total sale del catálogo, no del cliente. */
      const porId = new Map(CATALOGO.productos.map(p => [p.id, p]));
      const renglones = items.map(i => ({ p: porId.get(i.id), l: i })).filter(x => x.p);
      const total = renglones.reduce((s, x) => s + totalDe(x.p, x.l), 0);
      const ext = EXT_POR_TIPO[captura.type] || 'jpg';

      if (idsVistos.has(id)) duplicados += 1; else idsVistos.add(id);
      subidas.push(`/storage/v1/object/capturas-pago/${id}.${ext}`);
      const fila = { id, nombre, direccion: direccion || null, nota: nota || null,
        telefono: telefono || null,
        entrega, items: renglones.map(({ p, l }) => ({ id: p.id, total: totalDe(p, l) })),
        total_bs: total, tasa_usd: TASA,
        captura_path: `capturas-pago/${id}.${ext}`, estado: 'pendiente' };
      inserts.push(fila);

      const link = `${u.origin}/factura/?i=${id}`;
      const mensaje = armarMensaje(
        { nombre, direccion, nota, telefono }, renglones, total, entrega,
        { usd: total / TASA, tasa: TASA }, link,
      );
      mensajes.push(mensaje);
      respuestas.push({ id, ok: true });
      return r.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ ok: true, id, link, mensaje, totalBs: total, tasaUsd: TASA,
          items: fila.items }) });
    }

    return r.fulfill({ status: 404, contentType: 'text/plain', body: 'sin ruta simulada' });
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

  /* ---------- 1c. Foto por link o placeholder (S9) ---------- */
  await page.waitForSelector('.etiqueta[data-id="c1"] .ph-img', { timeout: 8000 });
  const fotoC1 = await page.evaluate(() => {
    const img = document.querySelector('.etiqueta[data-id="c1"] .ph-img');
    const ph = document.querySelector('.etiqueta[data-id="c1"] .ph');
    return img
      ? { src: img.getAttribute('src') || '', ancho: img.naturalWidth,
          objectFit: getComputedStyle(img).objectFit,
          texto: ph ? ph.textContent.trim() : 'sin .ph' }
      : null;
  });
  check('la tarjeta renderiza la imagen del catálogo, a cover y sin texto (S9)',
    !!fotoC1 && fotoC1.src.includes('upload.wikimedia.org')
    && fotoC1.ancho > 0 && fotoC1.objectFit === 'cover' && fotoC1.texto === '',
    JSON.stringify(fotoC1));

  /* Con la red cortada el onerror devuelve el placeholder: la misma
     tarjeta, el mismo texto de siempre. */
  const ctxFoto = await browser.newContext();
  const pFoto = await ctxFoto.newPage();
  await pFoto.route(/upload\.wikimedia\.org/, r => r.abort());
  await pFoto.goto(`${base}/${PAGINA}`, { waitUntil: 'domcontentloaded' });
  await pFoto.waitForSelector('.etiqueta[data-id="c1"]', { timeout: 15000 });
  const volvioPlaceholder = await pFoto.waitForFunction(() => {
    const ph = document.querySelector('.etiqueta[data-id="c1"] .ph');
    return !!ph && ph.textContent.includes('Foto del producto') && !ph.querySelector('img');
  }, null, { timeout: 15000 }).then(() => true).catch(() => false);
  check('si la imagen falla, la tarjeta vuelve al placeholder «Foto del producto» (S9)',
    volvioPlaceholder, String(volvioPlaceholder));
  await ctxFoto.close();

  /* ---------- 2. Filtros ---------- */
  await page.click('.filtro[data-cat="Carnes"]');
  check('filtro Carnes muestra 7 productos (4 + solomo, lomito y bisteck)',
    await page.locator('.etiqueta').count() === 7,
    String(await page.locator('.etiqueta').count()));
  /* S7: los tres cortes nuevos viven en CARNES con sus precios en $. */
  const carnesNuevas = await page.evaluate(() =>
    ['c5', 'c6', 'c7'].map(id => {
      const el = document.querySelector(`.etiqueta[data-id="${id}"]`);
      return { id,
        nom: el?.querySelector('.et-nom')?.textContent?.trim() || '',
        precio: el?.querySelector('.et-precio')?.textContent?.trim() || '' };
    }));
  check('solomo, lomito y bisteck aparecen en CARNES con su precio en $ (S7)',
    JSON.stringify(carnesNuevas.map(c => c.nom)) === JSON.stringify(['Solomo', 'Lomito', 'Bisteck'])
    && carnesNuevas[0].precio.includes('15.00')
    && carnesNuevas[1].precio.includes('15.00')
    && carnesNuevas[2].precio.includes('10.00'),
    JSON.stringify(carnesNuevas));
  await page.click('.filtro[data-cat="Todos"]');

  /* ---------- 3. El control de monto vive en una modal (S8) ----------
     La tarjeta se simplifica (nombre, precios, stock y el botón) y al
     pulsar comprar abre la modal con el modo y la cantidad. */
  const abrirMonto = async (id) => {
    await page.click(`.etiqueta[data-id="${id}"] .agregar`);
    await page.waitForSelector(`.monto-modal[data-id="${id}"][open]`, { timeout: 3000 });
    await page.waitForTimeout(200);                     // dejar que el campo tome el foco
  };
  const cerrarMonto = async (id) =>
    page.waitForSelector(`.monto-modal[data-id="${id}"]`, { state: 'hidden', timeout: 3000 });
  const comprarPorModal = async (id) => {
    await abrirMonto(id);
    await page.click(`.monto-modal[data-id="${id}"] .monto-ok`);
    await cerrarMonto(id);
  };

  check('la tarjeta ya no trae el control de monto',
    await page.locator('.etiqueta[data-id="c1"] .monto').count() === 0);
  check('la tarjeta ya no trae el toggle de modo',
    await page.locator('.etiqueta[data-id="c1"] .monto-modos').count() === 0);

  await abrirMonto('c1');
  const mmodal = await page.evaluate(() => {
    const el = document.querySelector('.monto-modal[data-id="c1"]');
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      modal: el.getAttribute('aria-modal'), abierto: el.hasAttribute('open'),
      centroX: Math.round(b.left + b.width / 2), centroY: Math.round(b.top + b.height / 2),
      vw: window.innerWidth, vh: window.innerHeight,
      campos: el.querySelectorAll('.monto-campo').length,
      modos: el.querySelectorAll('.monto-modos button').length,
      enfocado: document.activeElement?.classList.contains('monto-campo') ?? false,
    };
  });
  check('comprar abre la modal de monto',
    !!mmodal && mmodal.abierto && mmodal.modal === 'true', JSON.stringify(mmodal));
  check('la modal de monto queda centrada en la pantalla',
    !!mmodal && Math.abs(mmodal.centroX - mmodal.vw / 2) < 3
    && Math.abs(mmodal.centroY - mmodal.vh / 2) < 3,
    JSON.stringify(mmodal));
  check('el control de monto vive dentro de la modal',
    !!mmodal && mmodal.campos === 1, JSON.stringify(mmodal));
  check('la modal trae el toggle kg/$ para producto por kilo',
    !!mmodal && mmodal.modos === 2, JSON.stringify(mmodal));
  check('al abrir, el foco entra en la cantidad',
    !!mmodal && mmodal.enfocado, JSON.stringify(mmodal));
  await page.screenshot({ path: path.join(REVIEW, 'monto-desktop.png') });

  /* Producto por unidad: la modal no ofrece modo, sólo unidades. */
  await page.keyboard.press('Escape');
  await cerrarMonto('c1');
  await abrirMonto('v1');
  check('producto por unidad NO tiene toggle en la modal',
    await page.locator('.monto-modal[data-id="v1"] .monto-modos').count() === 0);
  check('producto por unidad tampoco tiene rótulo ni acceso directo (S2/S4)',
    (await page.locator('.monto-modal[data-id="v1"] .monto-orden').count()) === 0
    && (await page.locator('.monto-modal[data-id="v1"] .acceso').count()) === 0);
  await page.keyboard.press('Escape');
  await cerrarMonto('v1');
  await abrirMonto('c1');

  let txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();

  /* ---------- 3b. Jerarquía de precios y tarjeta compacta ----------
     Sin monto elegido la tarjeta hace EL PRECIO UNITARIO su número
     principal, sin ninguna unidad al lado (S8) — no una cantidad
     inventada — y el precio de la modal sigue grande. */
  const info = await page.evaluate(() => {
    const tarjeta = document.querySelector('.etiqueta[data-id="c1"]');
    const precio = tarjeta?.querySelector('.et-precio');
    const chico = precio?.querySelector('small');
    const uni = tarjeta?.querySelector('.et-unitario');
    const stock = tarjeta?.querySelector('.stock')?.getBoundingClientRect();
    const btn = tarjeta?.querySelector('.agregar')?.getBoundingClientRect();
    const modal = document.querySelector('.monto-modal');
    const px = (el) => (el ? parseFloat(getComputedStyle(el).fontSize) : 0);
    /* Contenido EN FLUJO: sólo hijos que ocupan espacio (excluye el
       clip y los sellos, absolutos). Es lo que infla la fila. Con la
       foto de la referencia la tarjeta mide ~450px. */
    const enFlujo = el => [...el.children]
      .filter(h => getComputedStyle(h).position !== 'absolute')
      .reduce((s, h) => s + h.getBoundingClientRect().height, 0);
    const suma = tarjeta ? enFlujo(tarjeta) : 0;
    const agotada = document.querySelector('.etiqueta[data-id="c4"]');
    return {
      tarjetaTexto: tarjeta?.innerText || '',
      tarjetaPrecio: precio?.innerText || '',
      tarjetaChico: chico?.innerText || '',
      tarjetaUnitario: uni ? uni.innerText : null,
      pxPrecio: px(precio), pxChico: px(chico),
      /* Con monto la cantidad («1.5 kg») fluye en la MISMA línea que la
         cifra, con el mismo font-size y la misma familia que el precio. */
      famPrecio: precio ? getComputedStyle(precio).fontFamily : '',
      famChico: chico ? getComputedStyle(chico).fontFamily : '',
      dispChico: chico ? getComputedStyle(chico).display : '',
      chicoDesfase: precio && chico
        ? Math.round(chico.getBoundingClientRect().top - precio.getBoundingClientRect().top)
        : -1,
      /* Una sola línea visual: con 2 líneas la altura del bloque es 2× el
         font-size. El rect del <small> NO lo delata (abarca ambas
         líneas y su top sigue siendo el de la 1ª), por eso este dato. */
      precioAlto: precio ? Math.round(precio.getBoundingClientRect().height) : -1,
      alto: tarjeta ? Math.round(tarjeta.getBoundingClientRect().height) : 0,
      hueco: stock && btn ? Math.round(btn.top - stock.bottom) : -1,
      contenido: Math.round(suma),
      modalUnitario: px(modal?.querySelector('.monto-unitario strong')),
      modalUnitarioTxt: modal?.querySelector('.monto-unitario')?.innerText || '',
      modalTotal: px(modal?.querySelector('.monto-total strong')),
      agotada: agotada ? {
        sello: !!agotada.querySelector('.sello-agotado'),
        stock: !!agotada.querySelector('.stock'),
        stockTxt: agotada.querySelector('.stock')?.textContent || '',
        contenido: enFlujo(agotada),
      } : null,
    };
  });
  check('sin monto elegido, el precio unitario en $ es el número principal y NO hay unidad (S8)',
    txt.includes('9.00') && info.tarjetaChico === '',
    txt.replace(/\n/g, ' | '));
  check('la tarjeta no inventa una cantidad que nadie eligió',
    !info.tarjetaPrecio.includes('1 kg') && info.tarjetaUnitario === null,
    JSON.stringify(info));
  check('el precio principal de la tarjeta se ve grande (≥ 32px)',
    info.pxPrecio >= 32, String(info.pxPrecio));
  /* S8 (Q&A: «Sólo de la tarjeta»): la tarjeta no imprime «por kilo» en
     ningún sitio — ni en el precio ni en .et-unitario — y el precio se
     ve completo: ≥32px y en una sola línea (ni cortado ni envuelto). */
  check('la tarjeta no contiene «por kilo» y el precio se ve completo (S8)',
    !info.tarjetaTexto.includes('por kilo') && info.pxPrecio >= 32
    && info.precioAlto <= info.pxPrecio * 1.4,
    JSON.stringify({ tarjeta: info.tarjetaTexto.replace(/\n/g, ' | '),
                     pxPrecio: info.pxPrecio, altoLinea: info.precioAlto }));
  check('en la modal el precio por kilo se ve grande (≥ 24px) y se conserva (S8)',
    info.modalUnitario >= 24 && /US\$ 9\.00/.test(info.modalUnitarioTxt)
    && info.modalUnitarioTxt.includes('por kilo'), JSON.stringify(info));
  check('en la modal el total sigue siendo el número más grande',
    info.modalTotal >= 36 && info.modalTotal >= info.modalUnitario, JSON.stringify(info));
  check('la tarjeta queda compacta (hueco muerto ≤ 40px y ≤ 500px con foto)',
    info.alto > 0 && info.alto <= 500 && info.hueco <= 40, JSON.stringify(info));
  check('la tarjeta agotada lleva el sello y la línea Sin existencias hoy (ref)',
    !!info.agotada && info.agotada.sello && info.agotada.stock
    && /Sin existencias hoy/.test(info.agotada.stockTxt), JSON.stringify(info.agotada));
  check('la tarjeta agotada mide lo mismo que las demás (sin inflar la fila)',
    !!info.agotada && Math.abs(info.agotada.contenido - info.contenido) <= 40,
    JSON.stringify({ agotada: info.agotada && info.agotada.contenido, normal: info.contenido }));

  /* ---------- 4. Total vivo dentro de la modal ---------- */
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '0.8');
  let totalModal = await page.locator('.monto-modal[data-id="c1"] .monto-total').innerText();
  check('0.8 kg -> US$ 7.20 en el total de la modal (6710,4 Bs. a tasa 932)',
    totalModal.includes('7.20'), totalModal.replace(/\n/g, ' | '));

  /* ---------- 5. Modo "Por monto" (todo en $) ---------- */
  await page.click('.monto-modal[data-id="c1"] [data-modo="monto"]');
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '5');
  let ayuda = await page.locator('.monto-modal[data-id="c1"] .monto-ayuda').innerText();
  check('US$ 5 (4660 Bs.) muestra la equivalencia en kg', /kg/.test(ayuda), ayuda);
  totalModal = await page.locator('.monto-modal[data-id="c1"] .monto-total').innerText();
  check('con monto fijo el total es el monto, en $', totalModal.includes('5.00'),
    totalModal.replace(/\n/g, ' | '));

  /* ---------- 5b. Acceso directo, rótulo y pestañas (S2-S4) ----------
     La modal sigue abierta en «Por monto», con el monto de US$ 5. */
  const ordenTxt = (await page.locator('.monto-modal[data-id="c1"] .monto-orden').innerText()).trim();
  const ordenEncima = await page.evaluate(() => {
    const r = document.querySelector('.monto-modal[data-id="c1"] .monto-orden');
    const m = document.querySelector('.monto-modal[data-id="c1"] .monto-modos');
    return !!r && !!m && !!(r.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  check('las pestañas llevan el rótulo ¿Cómo quieres ordenar? encima (S4)',
    ordenTxt === '¿Cómo quieres ordenar?' && ordenEncima,
    JSON.stringify({ ordenTxt, ordenEncima }));

  const pestanas = await page.$$eval('.monto-modal[data-id="c1"] .monto-modos button',
    bs => bs.map(b => ({ txt: b.textContent.trim(), modo: b.getAttribute('data-modo'),
      on: b.getAttribute('aria-pressed') })));
  check('son exactamente dos pestañas: «Por peso» y «Por monto» con sus data-modo (S3)',
    pestanas.length === 2
    && pestanas[0].modo === 'peso' && pestanas[0].txt === 'Por peso'
    && pestanas[1].modo === 'monto' && pestanas[1].txt === 'Por monto'
    && pestanas[1].on === 'true' && pestanas[0].on === 'false',
    JSON.stringify(pestanas));

  const cuerpoModal = await page.locator('.monto-modal[data-id="c1"]').innerText();
  check('la modal no trae «Para cuántos» ni la sección «¿Cómo lo quieres?» (S2/S3)',
    !/Para cuánt|cuántos|Cómo lo quieres|Fileteada|Picada|Nota para el carnicero/.test(cuerpoModal)
    && !pestanas.some(p => /cuánt/i.test(p.txt)),
    cuerpoModal.slice(0, 200).replace(/\n/g, ' | '));

  const chipsMonto = await page.$$eval('.monto-modal[data-id="c1"] .acceso button',
    bs => bs.map(b => ({ txt: b.textContent.trim(), chip: b.getAttribute('data-chip'),
      on: b.getAttribute('aria-pressed') })));
  check('en «Por monto» el acceso directo trae US$ 1 / 2 / 5 / 10 en Bs. internos (S2)',
    chipsMonto.length === 4
    && JSON.stringify(chipsMonto.map(c => c.txt))
      === JSON.stringify(['US$ 1.00', 'US$ 2.00', 'US$ 5.00', 'US$ 10.00'])
    && JSON.stringify(chipsMonto.map(c => Number(c.chip)))
      === JSON.stringify([932, 1864, 4660, 9320]),
    JSON.stringify(chipsMonto));
  check('el chip activo en «Por monto» es el que coincide con el valor (tolerancia 1 Bs.)',
    chipsMonto.filter(c => c.on === 'true').length === 1
    && chipsMonto.find(c => c.on === 'true').chip === '4660',
    JSON.stringify(chipsMonto));

  await page.click('.monto-modal[data-id="c1"] .acceso button[data-chip="9320"]');
  check('el chip US$ 10 fija 9320 Bs. y el input lo muestra en $ (10)',
    (await page.inputValue('.monto-modal[data-id="c1"] .monto-campo')) === '10',
    await page.inputValue('.monto-modal[data-id="c1"] .monto-campo'));
  const pasoUsd = await page.getAttribute('.monto-modal[data-id="c1"] .monto-campo', 'step');
  const modoInput = await page.getAttribute('.monto-modal[data-id="c1"] .monto-campo', 'inputmode');
  const unidadMonto = (await page.locator('.monto-modal[data-id="c1"] .monto-unidad').innerText()).trim();
  /* `pasoDe` en modo monto: precio 8388 × 0.1 redondeado al múltiplo de
     10 → 840 Bs. de paso, declarados al input en $ (840 / 932). */
  check('en «Por monto» el input va en $: paso en $, inputMode decimal y etiqueta US$ (S1)',
    Math.abs(Number(pasoUsd) - 840 / 932) < 1e-12 && modoInput === 'decimal'
    && unidadMonto === 'US$',
    JSON.stringify({ pasoUsd, esperado: String(840 / 932), modoInput, unidadMonto }));

  /* El stepper ± sigue moviendo los Bs. (paso 840 de `pasoDe`): 9320 +
     840 = 10160 Bs. = 10.90… → «10.9» en $, y el − devuelve a 10. */
  await page.click('.monto-modal[data-id="c1"] [data-paso="1"]');
  const trasMas = await page.inputValue('.monto-modal[data-id="c1"] .monto-campo');
  await page.click('.monto-modal[data-id="c1"] [data-paso="-1"]');
  const trasMenos = await page.inputValue('.monto-modal[data-id="c1"] .monto-campo');
  check('el stepper ± sigue en Bs. y sólo se convierte al pintar (10 → 10.9 → 10)',
    trasMas === '10.9' && trasMenos === '10', JSON.stringify({ trasMas, trasMenos }));

  /* Los chips son un atajo del campo: van DEBAJO de `.monto-fila` y
     traen UN sólo renglón (un hijo), sin segunda línea de precio (L4). */
  const formaChips = await page.$$eval('.monto-modal[data-id="c1"] .acceso button',
    bs => bs.map(b => ({ hijos: b.children.length,
      precio: b.querySelector('.acceso-precio')?.textContent ?? '' })));
  check('cada chip es un solo renglón con la cantidad, sin línea de precio (L4)',
    formaChips.length === 4 && formaChips.every(c => c.hijos === 1 && c.precio === ''),
    JSON.stringify(formaChips));
  const ordenAcceso = await page.$eval('.monto-modal[data-id="c1"] .monto-cuerpo', c => {
    const fila = c.querySelector('.monto-fila');
    const acceso = c.querySelector('.acceso');
    return { fila: !!fila, acceso: !!acceso,
      despues: !!(fila && acceso
        && (fila.compareDocumentPosition(acceso) & Node.DOCUMENT_POSITION_FOLLOWING)) };
  });
  check('el acceso directo vive debajo del campo de cantidad (L4)',
    ordenAcceso.fila && ordenAcceso.acceso && ordenAcceso.despues,
    JSON.stringify(ordenAcceso));

  await page.click('.monto-modal[data-id="c1"] [data-modo="peso"]');
  const chipsPeso = await page.$$eval('.monto-modal[data-id="c1"] .acceso button',
    bs => bs.map(b => ({
      txt: b.textContent.trim(),
      hijos: b.children.length,
      chip: b.getAttribute('data-chip'),
      on: b.getAttribute('aria-pressed'),
    })));
  check('en «Por peso» el acceso directo trae 250 g…2 kg en un renglón (S2/L4)',
    JSON.stringify(chipsPeso.map(c => c.txt))
      === JSON.stringify(['250 g', '500 g', '1 kg', '2 kg'])
    && chipsPeso.every(c => c.hijos === 1)
    && JSON.stringify(chipsPeso.map(c => c.chip))
      === JSON.stringify(['0.25', '0.5', '1', '2']),
    JSON.stringify(chipsPeso));
  await page.click('.monto-modal[data-id="c1"] .acceso button[data-chip="0.5"]');
  check('el chip 500 g fija 0.5 kg en el input',
    (await page.inputValue('.monto-modal[data-id="c1"] .monto-campo')) === '0.5',
    await page.inputValue('.monto-modal[data-id="c1"] .monto-campo'));
  const chipsPesoOn = await page.$$eval('.monto-modal[data-id="c1"] .acceso button',
    bs => bs.filter(b => b.getAttribute('aria-pressed') === 'true')
      .map(b => b.getAttribute('data-chip')));
  check('el chip activo en «Por peso» es el que coincide con el valor (tolerancia 0,01 kg)',
    JSON.stringify(chipsPesoOn) === JSON.stringify(['0.5']), JSON.stringify(chipsPesoOn));
  const pasoPeso = await page.getAttribute('.monto-modal[data-id="c1"] .monto-campo', 'step');
  const unidadPeso = (await page.locator('.monto-modal[data-id="c1"] .monto-unidad').innerText()).trim();
  check('en «Por peso» el input sigue en kg con paso 0.1 (comportamiento previo)',
    pasoPeso === '0.1' && unidadPeso === 'kg', JSON.stringify({ pasoPeso, unidadPeso }));

  /* ---------- 6. Stock respetado y cierre sin confirmar ---------- */
  await page.click('.monto-modal[data-id="c1"] [data-modo="peso"]');
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '99');
  check('99 kg excede el stock -> confirmar deshabilitado',
    await page.locator('.monto-modal[data-id="c1"] .monto-ok').isDisabled());
  ayuda = await page.locator('.monto-modal[data-id="c1"] .monto-ayuda').innerText();
  check('el aviso dice cuánto queda', /Solo quedan/.test(ayuda), ayuda);

  await page.click('.monto-modal[data-id="c1"] .monto-cerrar');
  await cerrarMonto('c1');
  check('cerrar sin confirmar deja el carrito vacío',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '0',
    await page.locator('.panel-gatillo .cuenta').innerText());
  txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('cerrar sin confirmar no cambia la tarjeta (sigue en US$ 9.00)',
    txt.includes('9.00'), txt.replace(/\n/g, ' | '));

  /* ---------- 7. Agregar varios productos (panel cerrado) ----------
     1.5 kg = 12.582 Bs. → US$ 13.50 a tasa 932: la cantidad se elige en la
     modal y se confirma. */
  await abrirMonto('c1');
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '1.5');
  await page.click('.monto-modal[data-id="c1"] .monto-ok');
  await cerrarMonto('c1');
  txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('confirmar en la modal deja 1.5 kg (US$ 13.50) en la tarjeta',
    txt.includes('13.50'), txt.replace(/\n/g, ' | '));
  const enPedido = await page.evaluate(() => {
    const el = document.querySelector('.etiqueta[data-id="c1"]');
    return {
      precio: el?.querySelector('.et-precio')?.innerText || '',
      unitario: el?.querySelector('.et-unitario')?.innerText || '',
    };
  });
  check('la tarjeta en el pedido muestra total, cantidad y precio unitario SIN «por kilo» (S8)',
    enPedido.unitario === 'US$ 9.00' && !enPedido.unitario.includes('por kilo')
    && enPedido.precio.includes('1.5 kg'), JSON.stringify(enPedido));
  for (const id of ['v1', 'v2', 'b1', 'l1', 'f1']) {
    await comprarPorModal(id);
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

  await abrirMonto('c1');
  check('Editar cantidad no vuelve a sumar (la cuenta sigue en 6)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('la modal abre con la cantidad ya elegida (1.5)',
    (await page.inputValue('.monto-modal[data-id="c1"] .monto-campo')) === '1.5',
    await page.inputValue('.monto-modal[data-id="c1"] .monto-campo'));
  await page.keyboard.press('Escape');
  await cerrarMonto('c1');

  /* Editar la cantidad con el producto ya agregado cambia la tarjeta al
     instante y NO crea un segundo renglón. v1: 3 × 2265 Bs. = 6795 Bs.
     → US$ 7.29. */
  await abrirMonto('v1');
  await page.fill('.monto-modal[data-id="v1"] .monto-campo', '3');
  await page.click('.monto-modal[data-id="v1"] .monto-ok');
  await cerrarMonto('v1');
  txt = await page.locator('.etiqueta[data-id="v1"] .et-precio').innerText();
  check('editar en la modal recalcula el precio al instante (US$ 7.29)',
    txt.includes('7.29'), txt.replace(/\n/g, ' | '));
  check('editar la cantidad no duplica renglones (sigue en 6)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());

  /* Con "Por monto" el total ES el monto: la tarjeta muestra los kilos
     en el renglón chico en vez de repetir la misma cifra dos veces. */
  await abrirMonto('c1');
  await page.click('.monto-modal[data-id="c1"] [data-modo="monto"]');
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '5');
  await page.click('.monto-modal[data-id="c1"] .monto-ok');
  await cerrarMonto('c1');
  const montoTxt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('con Por monto la tarjeta muestra los kilos, no el total dos veces',
    (montoTxt.split('US$ 5.00').length - 1) === 1 && /kg/.test(montoTxt),
    montoTxt.replace(/\n/g, ' | '));

  /* Se devuelve a 1.5 kg: el resto de la suite lee esa cantidad. */
  await abrirMonto('c1');
  await page.click('.monto-modal[data-id="c1"] [data-modo="peso"]');
  await page.fill('.monto-modal[data-id="c1"] .monto-campo', '1.5');
  await page.click('.monto-modal[data-id="c1"] .monto-ok');
  await cerrarMonto('c1');
  txt = await page.locator('.etiqueta[data-id="c1"] .et-precio').innerText();
  check('volver a 1.5 kg restaura el total de la tarjeta (US$ 13.50)',
    txt.includes('13.50'), txt.replace(/\n/g, ' | '));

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
  check('el renglón muestra 1.5 kg y el total en $ (US$ 13.50)',
    txt.includes('1.5 kg') && txt.includes('13.50'), txt.replace(/\n/g, ' | '));

  /* ---------- 10. El renglón es de sólo lectura ----------
     La cantidad se fija en la modal de monto de la tarjeta: el talonario
     no lleva editor propio (un solo editor por número, para que el panel
     no se desordene). */
  const editorsPanel = await page.locator('.renglon[data-id="c1"] .monto-campo').count();
  check('el renglón del panel no repite el editor de cantidad', editorsPanel === 0,
    `${editorsPanel} editores`);
  check('el renglón conserva el botón Quitar',
    await page.locator('.renglon[data-id="c1"] .quitar').count() === 1);

  /* ---------- 11. Panel sólo con productos y total (S3) ----------
     El formulario de datos vive ahora en la modal de pago: el panel no
     tiene campos, ni botón de ubicación, ni formulario. */
  const enPanel = await page.evaluate(() => ({
    nombre: document.querySelectorAll('#panelPedido #campoNombre').length,
    direccion: document.querySelectorAll('#panelPedido #campoDireccion').length,
    nota: document.querySelectorAll('#panelPedido #campoNota').length,
    ubicacion: document.querySelectorAll('#panelPedido #btnUbicacion').length,
    form: document.querySelectorAll('#panelPedido form').length,
  }));
  check('el panel no tiene formulario ni campos de datos (S3)',
    Object.values(enPanel).every(v => v === 0), JSON.stringify(enPanel));

  m = await page.evaluate(() => {
    const el = document.getElementById('panelCuerpo');
    return { sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY };
  });
  check('el cuerpo del panel hace scroll con el pedido lleno',
    m.oy === 'auto' && m.sh > m.ch, JSON.stringify(m));

  const totalEsperado = await page.locator('#totalPedido').innerText();
  /* El Bs. del mismo pedido: el mensaje de WhatsApp y la factura siguen
     en Bs. (S1), mientras que el talonario muestra $ con el Bs. de
     subtítulo — HERMANO de #totalPedido, nunca dentro del span. */
  const totalBsEsperado = await totalBsDelCarrito();
  const panelBs = await page.evaluate(() => {
    const t = document.getElementById('totalPedido');
    const bs = t ? t.nextElementSibling : null;
    return {
      usd: t ? t.innerText : '',
      bs: bs ? bs.textContent : '',
      clase: bs ? bs.className : '',
      dentro: t ? t.textContent.includes('Bs.') : true,
      hermano: !!(t && bs && bs.parentElement === t.parentElement && !t.contains(bs)),
    };
  });
  check('el total del talonario va en $ y el Bs. queda como subtítulo hermano (S1)',
    /^US\$/.test(panelBs.usd) && /^Bs\./.test(panelBs.bs)
    && !panelBs.dentro && panelBs.hermano && panelBs.clase === 'total-bs',
    JSON.stringify(panelBs));
  check('el total en $ del panel es el Bs. del mismo pedido convertido a tasa 932',
    totalEsperado === moneyUsd(totalBsEsperado / TASA)
    && panelBs.bs === money(totalBsEsperado),
    JSON.stringify({ usd: totalEsperado, bs: panelBs.bs,
      esperado: [moneyUsd(totalBsEsperado / TASA), money(totalBsEsperado)] }));
  await page.screenshot({ path: path.join(REVIEW, 'panel-desktop.png') });

  /* ---------- 12. Modal fase 1: datos para la entrega (S4, S5) ---------- */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  check('el botón Pagar abre la modal en su fase 1',
    await page.locator('.pago-modal').isVisible()
    && /Paso 1 de 3/.test(await page.locator('.pago-paso').innerText()),
    await page.locator('.pago-paso').innerText());
  check('la fase 1 se titula Datos para la entrega (S4)',
    /Datos para la entrega/.test(await page.locator('.pago-cab h2').innerText()),
    await page.locator('.pago-cab h2').innerText());
  const fase1Txt = await page.locator('.pago-modal').innerText();
  check('la fase 1 no muestra total, medios de pago ni foto: eso es la fase 2 (S4)',
    !/Total a pagar/.test(fase1Txt) && !fase1Txt.includes('Medios de pago')
    && (await page.locator('#capturaPago').count()) === 0,
    fase1Txt.slice(0, 120).replace(/\n/g, ' | '));

  /* ---------- 12a. La modal en formato libro (dos hojas) ----------
     S1: modalidad y nota para el local a la izquierda; «Escribe tus
     datos» con nombre, dirección y teléfono a la derecha; el lomo
     corre de la hoja hasta el pie. */
  await page.waitForTimeout(350);                 // dejar terminar la transición
  const libro = await page.evaluate(() => {
    const caja = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { i: Math.round(b.left), d: Math.round(b.right), t: Math.round(b.top),
               a: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const izqEl = document.querySelector('.pago-pagina-izq');
    const pieIzqEl = document.querySelector('.pago-pie > *:first-child');
    const pieIzqBox = pieIzqEl ? pieIzqEl.getBoundingClientRect() : null;
    const cuerpo = document.querySelector('.pago-cuerpo');
    return {
      modal: caja('.pago-modal'),
      izq: caja('.pago-pagina-izq'),
      der: caja('.pago-pagina-der'),
      pie: caja('.pago-pie'),
      btn: caja('#btnAvanzar'),
      volver: caja('.pago-volver'),
      cuerpoCh: cuerpo ? cuerpo.clientHeight : 0,
      lomo: izqEl ? getComputedStyle(izqEl).borderRightWidth : '',
      lomoPie: pieIzqEl ? getComputedStyle(pieIzqEl).borderRightWidth : '',
      lomoPieX: pieIzqBox ? Math.round(pieIzqBox.right) : 0,
      modalidadEnIzq: !!document.querySelector('.pago-pagina-izq #optDelivery'),
      notaEnIzq: !!document.querySelector('.pago-pagina-izq #campoNota'),
      titEnDer: /Escribe tus datos/.test(
        document.querySelector('.pago-pagina-der')?.textContent || ''),
      nombreEnDer: !!document.querySelector('.pago-pagina-der #campoNombre'),
      direccionEnDer: !!document.querySelector('.pago-pagina-der #campoDireccion')
        && !!document.querySelector('.pago-pagina-der .campo-mapa-nota'),
      telefonoEnDer: !!document.querySelector('.pago-pagina-der #campoTelefono'),
      izqEnFila: !!document.querySelector('.pago-libro .pago-pagina-izq'),
      derEnFila: !!document.querySelector('.pago-libro .pago-pagina-der'),
    };
  });
  check('la modal abre ancha, en formato hoja abierta',
    libro.modal && libro.modal.w >= 900, JSON.stringify(libro.modal));
  check('la modalidad y la nota para el local viven en la hoja izquierda (S1)',
    libro.modalidadEnIzq && libro.notaEnIzq && libro.izqEnFila, JSON.stringify(libro.izq));
  check('«Escribe tus datos» y los campos nombre, dirección y teléfono viven en la hoja derecha (S1)',
    libro.titEnDer && libro.nombreEnDer && libro.direccionEnDer && libro.telefonoEnDer
    && libro.derEnFila, JSON.stringify(libro.der));
  check('las dos hojas quedan lado a lado, sin superponerse',
    !!libro.izq && !!libro.der && libro.izq.d <= libro.der.i + 1
    && libro.izq.h > 0 && libro.der.h > 0,
    JSON.stringify({ izq: libro.izq, der: libro.der }));
  check('el lomo de 2px separa las dos hojas',
    libro.lomo === '2px', libro.lomo);
  check('el lomo baja hasta el pie de la modal',
    !!libro.izq && libro.izq.h >= libro.cuerpoCh - 1,
    JSON.stringify({ alto: libro.izq && libro.izq.h, cuerpo: libro.cuerpoCh }));
  check('Continuar queda bajo la hoja derecha y Volver bajo la izquierda',
    !!libro.btn && !!libro.volver && !!libro.der && !!libro.izq
    && libro.btn.i >= libro.der.i - 1
    && libro.volver.d <= libro.izq.d + 1,
    JSON.stringify({ btn: libro.btn, volver: libro.volver }));
  check('el lomo del pie sigue la línea de la hoja',
    libro.lomoPie === '2px' && !!libro.izq && Math.abs(libro.lomoPieX - libro.izq.d) <= 1,
    JSON.stringify({ lomoPie: libro.lomoPie, x: libro.lomoPieX, hoja: libro.izq && libro.izq.d }));
  await page.screenshot({ path: path.join(REVIEW, 'pago-libro-desktop.png') });

  /* Dirección manual (S5): se fue la geolocalización; el chip verde
     marca el enlace de Maps cuando se pega a mano. */
  check('la dirección se escribe a mano: no queda botón de ubicación (S5)',
    (await page.locator('#btnUbicacion').count()) === 0);
  check('la nota de ayuda para pegar el enlace de Maps sigue visible (S5)',
    await page.locator('.campo-mapa-nota').isVisible());

  await page.fill('#campoDireccion', 'https://maps.app.goo.gl/abc123');
  check('un enlace de Maps pegado a mano también activa el chip',
    await page.locator('.chip-maps').isVisible());
  await page.fill('#campoDireccion', 'https://www.google.com/maps/search/?api=1&query=10.48,-66.90');
  check('también un enlace google.com/maps pegado a mano',
    await page.locator('.chip-maps').isVisible());
  await page.fill('#campoDireccion', 'Calle 5, casa 12');
  check('una dirección escrita a mano no muestra el chip',
    (await page.locator('.chip-maps').count()) === 0);

  await page.fill('#campoNombre', 'María Pérez');
  await page.fill('#campoNota', 'Sin tomate');

  /* ---------- 12b. La validación al avanzar sale en modal (S4) ----------
     La fase 1 exige nombre (y dirección en delivery) para pasar al pago:
     la captura se pide recién en la fase 2 (S2). */
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  await page.fill('#campoNombre', '');
  await page.click('#btnAvanzar');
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

  /* ---------- 12b2. Teléfono en el paso 1 (S1, S2) ----------
     El campo vive en la hoja derecha, después de la dirección: mismo
     aviso modal que el nombre, con el foco cayendo en el campo. */
  const telCampo = await page.evaluate(() => {
    const el = document.getElementById('campoTelefono');
    const lab = document.querySelector('label[for="campoTelefono"]');
    return el
      ? { tipo: el.type, id: el.id, nombre: el.name, auto: el.autocomplete,
          modo: el.getAttribute('inputmode'), placeholder: el.placeholder,
          etiqueta: lab ? lab.textContent.replace(/\s+/g, ' ').trim() : '' }
      : null;
  });
  check('el campo de teléfono trae type tel, autocomplete tel, inputmode tel y su placeholder (S2)',
    !!telCampo && telCampo.tipo === 'tel' && telCampo.id === 'campoTelefono'
    && telCampo.nombre === 'telefono' && telCampo.auto === 'tel'
    && telCampo.modo === 'tel' && telCampo.placeholder === 'Ej.: 0412 123 4567',
    JSON.stringify(telCampo));
  check('la etiqueta del teléfono dice Teléfono (obligatorio) (S1/S2)',
    !!telCampo && telCampo.etiqueta === 'Teléfono (obligatorio)',
    String(telCampo && telCampo.etiqueta));
  check('el teléfono va en la hoja derecha, después de la dirección (S1)',
    await page.evaluate(() => {
      const tel = document.getElementById('campoTelefono');
      const dir = document.getElementById('campoDireccion');
      return !!tel && !!dir && !!(dir.compareDocumentPosition(tel)
        & Node.DOCUMENT_POSITION_FOLLOWING);
    }));

  /* Sin teléfono el paso 1 no avanza: el aviso apunta al campo (S2). */
  await page.fill('#campoTelefono', '');
  await page.click('#btnAvanzar');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  await page.waitForTimeout(400);
  avisoTxt = await page.locator('dialog.aviso-modal').innerText();
  check('sin teléfono el aviso del paso 1 lo pide (S2)',
    /teléfono/i.test(avisoTxt), avisoTxt.replace(/\n/g, ' | '));
  check('el campo de teléfono queda marcado como inválido',
    (await page.getAttribute('#campoTelefono', 'aria-invalid')) === 'true');
  await page.click('.aviso-entender');
  await page.waitForTimeout(250);
  const focoTel = await page.evaluate(() => document.activeElement?.id || 'ninguno');
  check('al cerrar el aviso el foco cae en #campoTelefono',
    focoTel === 'campoTelefono', focoTel);

  /* Menos de 7 dígitos no pasa (S2). */
  await page.fill('#campoTelefono', '0412 12');
  await page.click('#btnAvanzar');
  await page.waitForSelector('dialog.aviso-modal[open]', { timeout: 3000 });
  await page.waitForTimeout(400);
  avisoTxt = await page.locator('dialog.aviso-modal').innerText();
  check('un teléfono con menos de 7 dígitos no avanza (S2)',
    /teléfono/i.test(avisoTxt), avisoTxt.replace(/\n/g, ' | '));
  await page.click('.aviso-entender');
  await page.waitForTimeout(250);

  /* Formato válido: dígitos con espacios, +, - y paréntesis (S2). */
  await page.fill('#campoTelefono', '+58 (0412) 123-4567');
  check('corregir el teléfono limpia la marca de inválido (S2)',
    (await page.getAttribute('#campoTelefono', 'aria-invalid')) === 'false');

  /* ---------- 12c. Limpiar el pedido pide confirmación ----------
     La modal se cierra para volver a interactuar con el panel; los datos
     persisten en el padre y se retoman al reabrir (S5). */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  check('Escape cierra la modal de pago',
    (await page.locator('.pago-modal').count()) === 0);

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

  /* ---------- 13. Pago por fases: datos → pago → confirmación ---------- */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });

  /* S5: los datos se escribieron antes de cerrar la modal y siguen acá. */
  check('los datos persisten al cerrar y reabrir la modal (S5)',
    (await page.inputValue('#campoNombre')) === 'María Pérez'
    && (await page.inputValue('#campoDireccion')) === 'Calle 5, casa 12'
    && (await page.inputValue('#campoTelefono')) === '+58 (0412) 123-4567'
    && (await page.inputValue('#campoNota')) === 'Sin tomate');
  const reabiertaTxt = await page.locator('.pago-modal').innerText();
  check('la fase 1 reabierta sigue sin mostrar el pago (S4)',
    !/Total a pagar/.test(reabiertaTxt) && !reabiertaTxt.includes('Medios de pago'),
    reabiertaTxt.slice(0, 120).replace(/\n/g, ' | '));
  check('el Continuar de la fase 1 no depende de la captura (S4)',
    !(await page.locator('#btnAvanzar').isDisabled()));

  /* Avanza a la fase 2: la fase nueva entra como diapositiva (S4). */
  await page.click('#btnAvanzar');
  const anim = await page.waitForFunction(() => {
    const el = document.querySelector('.pago-libro');
    const nombre = el ? getComputedStyle(el).animationName : '';
    if (nombre.includes('diapositiva')) return { ok: true, nombre };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return { ok: true, nombre: 'reduced-motion' };
    }
    return false;
  }, null, { timeout: 2000 }).then(h => h.jsonValue())
    .catch(() => ({ ok: false, nombre: 'sin animación' }));
  check('al avanzar, la fase nueva entra como diapositiva (S4)',
    anim.ok, JSON.stringify(anim));
  await page.waitForTimeout(400);                       // dejar terminar la transición

  check('la fase 2 es el pago (S4)',
    /Paso 2 de 3/.test(await page.locator('.pago-paso').innerText())
    && /Pagar pedido/.test(await page.locator('.pago-cab h2').innerText()),
    await page.locator('.pago-paso').innerText());

  const pagoTxt = await page.locator('.pago-modal').innerText();
  check('la fase 2 muestra el total en $ igual al panel',
    pagoTxt.includes(totalEsperado) && /total a pagar/i.test(pagoTxt),
    pagoTxt.slice(0, 120).replace(/\n/g, ' | '));
  check('la fase 2 muestra el equivalente en dólares',
    /US\$\s*[\d.,]+/.test(pagoTxt), (pagoTxt.match(/US\$\s*[\d.,]+/) || [''])[0]);
  check('la fase 2 conserva el monto a transferir en Bs. debajo (S1)',
    pagoTxt.includes(`≈ ${money(totalBsEsperado)}`),
    pagoTxt.slice(0, 160).replace(/\n/g, ' | '));
  check('la línea de tasa es la de CONFIG: 932 Bs./US$ (S1/L3)',
    (await page.locator('.pago-tasa').innerText()).trim() === 'Tasa: 932 Bs./US$',
    await page.locator('.pago-tasa').innerText());
  check('la UI nunca pidió la tasa a open.er-api.com (fetch en vivo retirado)',
    peticionesTasa.length === 0, JSON.stringify(peticionesTasa));

  /* S1: los medios de pago dejan de ser un párrafo apretado: son una
     lista ordenada, un dato por renglón, con los valores de CONFIG. */
  const medios = await page.evaluate(() => {
    const ol = document.querySelector('.pago-medios ol');
    return ol
      ? { tipo: ol.tagName, items: [...ol.querySelectorAll('li')].map(li => li.textContent.trim()) }
      : null;
  });
  check('los medios de pago se muestran como lista ordenada de 3 renglones (S1)',
    !!medios && medios.tipo === 'OL' && medios.items.length === 3
    && /Cuenta/.test(medios.items[0]) && /Cédula\/RIF/.test(medios.items[1])
    && /Número de teléfono/.test(medios.items[2]),
    JSON.stringify(medios));
  check('la lista trae el RIF y el teléfono del negocio (S1)',
    !!medios && medios.items[1].includes('V-19144828-2')
    && medios.items[2].includes('0412558995'),
    JSON.stringify(medios));
  /* La foto vive sólo en la fase de pago (S2). */
  check('la fase 2 ofrece subir la foto del pago (S2)',
    (await page.locator('#capturaPago').count()) === 1);
  check('sin captura el Continuar del pago está deshabilitado',
    await page.locator('#btnAvanzarPago').isDisabled());

  /* Sube la captura: el candado se abre. */
  await page.setInputFiles('#capturaPago', { name: 'pago.png', mimeType: 'image/png', buffer: png });
  check('con captura el Continuar del pago se habilita',
    !(await page.locator('#btnAvanzarPago').isDisabled()));
  check('la fase 2 muestra la vista previa de la captura',
    await page.locator('.pago-preview img').isVisible());
  check('la modal manda al panel a inert', await page.evaluate(() =>
    document.getElementById('panelPedido').hasAttribute('inert')));

  /* Avanza a la fase 3: la confirmación resume productos, total y datos
     antes de dejar enviar — SIN la foto (S2). */
  await page.click('#btnAvanzarPago');
  await page.waitForTimeout(400);
  const confirmTxt = await page.locator('.pago-modal').innerText();
  check('la fase 3 es la confirmación (S4)',
    /Paso 3 de 3/.test(await page.locator('.pago-paso').innerText())
    && /Confirma tu pedido/.test(confirmTxt),
    await page.locator('.pago-paso').innerText());
  check('la confirmación lista los productos',
    confirmTxt.includes('Carne molida de res') && confirmTxt.includes('Jamón de pierna'),
    confirmTxt.slice(0, 140).replace(/\n/g, ' | '));
  check('la confirmación muestra el total',
    confirmTxt.includes(totalEsperado), totalEsperado);
  check('la confirmación muestra los datos de entrega',
    confirmTxt.includes('María Pérez') && confirmTxt.includes('Calle 5, casa 12'));
  check('la confirmación NO muestra la foto del pago (S2)',
    (await page.locator('.pago-preview').count()) === 0);
  check('la confirmación ofrece volver al pago',
    await page.locator('.pago-volver').isVisible());

  /* La fase 3 también es un libro: resumen a la izquierda, tus datos a
     la derecha, sin la captura (S2). */
  const libro2 = await page.evaluate(() => {
    const izq = document.querySelector('.pago-pagina-izq');
    const der = document.querySelector('.pago-pagina-der');
    const i = izq ? izq.getBoundingClientRect() : null;
    const d = der ? der.getBoundingClientRect() : null;
    return {
      resumenEnIzq: !!document.querySelector('.pago-pagina-izq .pago-resumen'),
      sinFotoEnIzq: !document.querySelector('.pago-pagina-izq .pago-preview'),
      datosEnDer: !!document.querySelector('.pago-pagina-der .pago-entrega'),
      ladoALado: !!i && !!d && Math.round(i.right) <= Math.round(d.left) + 1,
    };
  });
  check('la fase 3 abre en libro: resumen izquierda, datos derecha, sin foto (S2)',
    libro2.resumenEnIzq && libro2.sinFotoEnIzq && libro2.datosEnDer && libro2.ladoALado,
    JSON.stringify(libro2));
  await page.screenshot({ path: path.join(REVIEW, 'pago-confirmacion.png') });

  /* Intento 1 con la ventana emergente bloqueada: la alerta sale como modal
     con un enlace clicable al chat, y aunque no se pueda abrir la ventana,
     el pedido ya quedó registrado. */
  subidas.length = 0;
  inserts.length = 0;
  pedidos.length = 0;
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
  /* S1: si la ventana queda bloqueada, el aviso ofrece un enlace clicable
     — un clic en un enlace jamás lo bloquea el navegador. En escritorio
     va directo al chat (sin la página intermedia de wa.me). */
  const enlaceBloqueo = await page.locator('dialog.aviso-modal .aviso-factura').getAttribute('href');
  check('el aviso de bloqueo ofrece un enlace directo al chat',
    !!enlaceBloqueo && enlaceBloqueo.includes('web.whatsapp.com/send?phone=584124058285'),
    String(enlaceBloqueo));
  check('con el envío fallido el carrito sigue intacto',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  check('con el envío fallido la modal de pago sigue abierta',
    (await page.locator('.pago-modal').count()) === 1);
  check('aunque falle WhatsApp, la captura subió al bucket',
    subidas.length === 1 && subidas[0].startsWith('/storage/v1/object/capturas-pago/'),
    JSON.stringify(subidas));
  const primerInsert = inserts[0] || {};
  check('aunque falle WhatsApp, la factura quedó en pendiente',
    inserts.length === 1 && primerInsert.estado === 'pendiente',
    JSON.stringify(inserts).slice(0, 220));
  check('la ruta de la captura es exactamente el id de la factura',
    !!primerInsert.id && subidas[0] === `/storage/v1/object/capturas-pago/${primerInsert.id}.png`,
    `${subidas[0]}  vs  ${primerInsert.id}`);
  const idFactura = primerInsert.id;
  check('el id de la factura es un uuid v4',
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(idFactura)),
    String(idFactura));
  /* S2: el navegador sólo manda la intención del pedido. */
  const campos = pedidos[0] ? pedidos[0].campos : [];
  check('el navegador envía sólo la intención (id, datos, entrega, items, captura)',
    JSON.stringify([...new Set(campos)].sort())
      === JSON.stringify(['captura', 'direccion', 'entrega', 'id', 'items', 'nombre', 'nota', 'telefono']),
    JSON.stringify(campos));
  check('el navegador no envía precios ni totales: los calcula el servidor',
    pedidos.length === 1 && campos.every(c => !/precio|total|tasa/i.test(c)), JSON.stringify(campos));
  /* La identidad vive en localStorage: así una segunda pestaña con el mismo
     carrito reutiliza el mismo id en vez de crear una segunda factura. */
  const identidad = await page.evaluate(() => localStorage.getItem('myks-factura'));
  check('la identidad de la factura queda en localStorage (compartida entre pestañas)',
    !!identidad && JSON.parse(String(identidad)).id === idFactura,
    String(identidad).slice(0, 140));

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

  /* Envío normal: primero la app (whatsapp://), y si el navegador no la
     tiene, la ventana cae sola al chat de WhatsApp Web. La hoja de
     compartir del sistema nunca se usa. */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  await page.fill('#campoNombre', 'María Pérez');   // los datos de la fase 1 viajan al mensaje
  await page.fill('#campoDireccion', 'Calle 5, casa 12');
  await page.fill('#campoTelefono', '0412 123 4567');   // el teléfono viaja al mensaje (S2)
  await page.click('#btnAvanzar');            // fase 1 → fase 2 (los datos persisten)
  await page.waitForTimeout(400);
  await page.setInputFiles('#capturaPago', { name: 'pago.png', mimeType: 'image/png', buffer: png });
  await page.evaluate(() => {
    window.open = window.__openOk;
    window.__whats = [];
    window.__compartidos = [];
    window.__orden = [];
    window.__placeholder = false;
    window.__ph = [];
  });
  await page.click('#btnAvanzarPago');        // fase 2 → confirmación
  await page.waitForTimeout(400);
  /* Reintento con el mismo carrito y la misma foto: la identidad no cambia. */
  subidas.length = 0;
  inserts.length = 0;
  pedidos.length = 0;
  await page.click('#btnEnviarPago');
  await page.waitForTimeout(300);
  const whats = await page.evaluate(() => window.__whats);
  const share = await page.evaluate(() => window.__compartidos);
  /* S1: la ventana se abre en el gesto — ANTES de que el fetch a la API
     empiece. Sin este orden, el popup blocker la mata tras el await. */
  const orden = await page.evaluate(() => window.__orden);
  check('la ventana se abre en el gesto, ANTES de llamar a la API',
    orden.indexOf('open') !== -1 && orden.indexOf('api') !== -1
    && orden.indexOf('open') < orden.indexOf('api'),
    JSON.stringify(orden));
  check('la ventana abierta muestra el placeholder mientras espera',
    await page.evaluate(() => window.__placeholder === true));
  check('el reintento reutiliza la misma captura (idempotencia)',
    subidas.length === 1 && subidas[0] === `/storage/v1/object/capturas-pago/${idFactura}.png`,
    JSON.stringify(subidas));
  check('el reintento no crea una segunda factura',
    inserts.length === 1 && inserts[0].id === idFactura,
    JSON.stringify(inserts).slice(0, 220));
  check('el reintento se encontró la fila ya existente (el servidor no duplica)',
    duplicados === 1, `duplicados=${duplicados}`);
  check('el reintento responde ok:true con el mismo id (idempotencia)',
    respuestas.length === 2 && respuestas.every(x => x.ok && x.id === idFactura),
    JSON.stringify(respuestas));
  check('el envío intenta la app primero (whatsapp:// con el número de la empresa)',
    whats.length >= 1 && whats[0].includes('whatsapp://send?phone=584124058285'),
    whats[0] || 'ninguno');
  /* Sin app instalada la navegación no va a ninguna parte y la ventana se
     queda donde estaba: a los 1,4 s cae sola al chat directo (sin la
     página intermedia de wa.me) y el placeholder ya llevaba el enlace. */
  await page.waitForTimeout(1700);
  const whatsDespues = await page.evaluate(() => window.__whats);
  check('si la app no responde, la ventana cae sola al chat de WhatsApp Web',
    whatsDespues.length === 2
    && whatsDespues[1].includes('web.whatsapp.com/send?phone=584124058285'),
    JSON.stringify(whatsDespues));
  check('el placeholder de la ventana trae el enlace de respaldo al chat',
    await page.evaluate(() =>
      window.__ph.some(t => t.includes('web.whatsapp.com/send?phone=584124058285'))),
    await page.evaluate(() => JSON.stringify(window.__ph.map(t => t.slice(0, 70)))));
  check('el envío nunca pasa por la hoja de compartir del sistema',
    share.length === 0, JSON.stringify(share));
  const cuerpo = whats[0] ? decodeURIComponent(whats[0].split('text=')[1] || '') : '';
  check('el mensaje de pago lleva el link de la factura',
    !!idFactura && cuerpo.includes(`/factura/?i=${idFactura}`),
    (cuerpo.match(/factura\/\?i=[^\s]*/) || ['sin link'])[0]);
  /* S13: el texto que sale al chat es EL DEL SERVIDOR, byte a byte — el
     mensaje local sólo se arma cuando la API falla (fallback sin link). */
  check('el navegador envía EL MENSAJE DEL SERVIDOR, verbatim (S13)',
    mensajes.length > 0 && cuerpo === mensajes[mensajes.length - 1],
    cuerpo === (mensajes[mensajes.length - 1] || '')
      ? 'idéntico' : `distinto:\n${String(cuerpo).slice(0, 200)}`);
  check('el mensaje de pago lleva el peso en kg',
    cuerpo.includes('1.5 kg'), cuerpo.slice(0, 140).replace(/\n/g, ' | '));
  const lineaTotalPago = (cuerpo.split('\n').find(l => l.includes('Total')) || '');
  check('el total del mensaje de pago sigue en Bs. y coincide con el carrito (S1)',
    soloNumero(lineaTotalPago) === soloNumero(money(totalBsEsperado)),
    `${lineaTotalPago.trim()}  vs  ${money(totalBsEsperado)}`);
  check('el mensaje de pago incluye nombre, dirección y la tasa',
    cuerpo.includes('María Pérez') && cuerpo.includes('Calle 5, casa 12')
    && cuerpo.includes('Bs./US$') && cuerpo.includes('Medios de pago'));
  /* S2: la línea Teléfono queda justo después de Cliente:. */
  const lineasTel = cuerpo.split('\n');
  const iClienteMsg = lineasTel.findIndex(l => l.startsWith('Cliente:'));
  check('el mensaje lleva la línea Teléfono justo después de Cliente (S2)',
    iClienteMsg > -1 && lineasTel[iClienteMsg + 1] === 'Teléfono: 0412 123 4567',
    JSON.stringify(lineasTel.slice(Math.max(0, iClienteMsg), iClienteMsg + 3)));
  check('el mensaje de pago sigue pidiendo la captura en el chat',
    cuerpo.includes('Captura de pago'), cuerpo.slice(0, 140).replace(/\n/g, ' | '));
  /* S12 — una sección por categoría del catálogo, línea en blanco entre
     secciones y las cifras en la columna fija. El carrito de este envío es
     c1, v1, v2, b1, l1, f1: cinco categorías en el orden en que entraron. */
  const lineasMsg = cuerpo.split('\n');
  const esCabecera = l => /^\*[A-ZÁÉÍÓÚÑ ]+\*$/.test(l) && l !== '*Bodegón MYKS — Pedido*';
  const cabecerasMsg = lineasMsg.filter(esCabecera);
  check('el mensaje agrupa los renglones por categoría del catálogo (S12)',
    JSON.stringify(cabecerasMsg)
      === JSON.stringify(['*CARNES*', '*VÍVERES*', '*BEBIDAS*', '*LIMPIEZA*', '*FIAMBRES*']),
    JSON.stringify(cabecerasMsg));
  check('hay línea en blanco justo antes de cada sección (S12)',
    cabecerasMsg.every(h => lineasMsg[lineasMsg.indexOf(h) - 1] === ''),
    JSON.stringify(lineasMsg.slice(0, 6)));
  const renglonesMsg = lineasMsg.filter(l => l.startsWith('• '));
  check('las cifras de los renglones arrancan en la columna fija 34 (S12)',
    renglonesMsg.length === 6 && renglonesMsg.every(l => l.lastIndexOf('Bs. ') === 34),
    JSON.stringify(renglonesMsg.map(l => l.lastIndexOf('Bs. '))));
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
  check('al enviar se borra también la identidad de la factura',
    (await page.evaluate(() => localStorage.getItem('myks-factura'))) === null);
  /* Los datos del formulario se borran al enviar: como la modal se
     desmonta, se reabren después (con el carrito rellenado) para leerlos. */
  await page.screenshot({ path: path.join(REVIEW, 'aviso-envio.png') });
  const enviadoTxt = await page.locator('dialog.aviso-modal').innerText();
  check('el aviso de envío dice qué hacer con la foto',
    /Adjunta la foto/.test(enviadoTxt), enviadoTxt.replace(/\n/g, ' | '));
  check('el aviso de envío confirma que el carrito quedó vacío',
    /carrito/.test(enviadoTxt), enviadoTxt.replace(/\n/g, ' | '));
  const enlaceFactura = await page.locator('.aviso-factura').getAttribute('href');
  check('el aviso ofrece abrir la factura recién creada',
    !!enlaceFactura && enlaceFactura.includes(`/factura/?i=${idFactura}`),
    String(enlaceFactura));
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
    await comprarPorModal(id);
  }
  check('el carrito vuelve a llenarse para las capturas',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());

  /* El envío borró los datos: la modal se desmontó al cerrar, así que se
     reabre (con carrito lleno) para leer los campos vacíos. */
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 3000 });
  await page.waitForTimeout(350);
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  check('al enviar se borran los datos del formulario',
    (await page.inputValue('#campoNombre')) === ''
    && (await page.inputValue('#campoDireccion')) === ''
    && (await page.inputValue('#campoTelefono')) === '');
  await page.keyboard.press('Escape');          // cerrar la modal
  await page.waitForTimeout(350);
  await page.keyboard.press('Escape');          // cerrar el panel
  await page.waitForTimeout(450);

  /* ---------- 16. Teléfono ---------- */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  m = await page.evaluate(() => ({
    s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth
  }));
  check('teléfono sin desborde horizontal', m.s <= m.c + 1, `${m.s} vs ${m.c}`);
  await page.screenshot({ path: path.join(REVIEW, 'mobile.png'), fullPage: true });

  /* S6: la tarjeta también se verifica en teléfono — no desborda y sigue
     compacta (alto ≤ 500px, hueco ≤ 40px), con 6 productos en el pedido. */
  const tarj390 = await page.evaluate(() => {
    const el = document.querySelector('.etiqueta[data-id="c1"]');
    if (!el) return null;
    const tb = el.querySelector('.tb2');
    const stock = el.querySelector('.stock')?.getBoundingClientRect();
    const btn = el.querySelector('.agregar')?.getBoundingClientRect();
    return {
      /* El desborde se mide en el CONTENIDO del ticket: el riel
         (::before) sobresale 13px a propósito para cerrar el gap. */
      desborde: tb ? tb.scrollWidth - tb.clientWidth : -1,
      alto: Math.round(el.getBoundingClientRect().height),
      hueco: stock && btn ? Math.round(btn.top - stock.bottom) : -1,
    };
  });
  check('en teléfono la tarjeta no desborda y sigue compacta (≤500px, hueco ≤40px)',
    !!tarj390 && tarj390.desborde <= 1 && tarj390.alto > 0 && tarj390.alto <= 500
    && tarj390.hueco <= 40, JSON.stringify(tarj390));

  /* ---------- 16a. La modal de cantidad en teléfono ----------
     Con el producto ya agregado el botón dice Editar cantidad: la modal
     tiene que entrar completa en la pantalla con el total y la acción. */
  await abrirMonto('c1');
  const telMonto = await page.evaluate(() => {
    const el = document.querySelector('.monto-modal[data-id="c1"]');
    if (!el) return null;
    const b = el.getBoundingClientRect();
    const ok = el.querySelector('.monto-ok')?.getBoundingClientRect();
    return {
      i: Math.round(b.left), d: Math.round(b.right), t: Math.round(b.top), a: Math.round(b.bottom),
      total: el.querySelector('.monto-total')?.textContent || '',
      okAbajo: ok ? Math.round(ok.bottom) : 0,
      desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  check('en teléfono la modal de cantidad entra completa',
    !!telMonto && telMonto.i >= 0 && telMonto.d <= 390 && telMonto.desborde <= 1,
    JSON.stringify(telMonto));
  check('en teléfono el total y el botón quedan a la vista',
    !!telMonto && telMonto.okAbajo > 0 && telMonto.okAbajo <= 844 && /US\$/.test(telMonto.total),
    JSON.stringify(telMonto));
  await page.screenshot({ path: path.join(REVIEW, 'monto-mobile.png') });
  await page.keyboard.press('Escape');          // cerrar la modal de cantidad
  await cerrarMonto('c1');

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

  /* ---------- 16b. Teléfono: pago por fases en una sola columna ----------
      Fase 1 (datos) apilada; después, la fase 2 con total, medios de pago
      y foto TODO a la vista, sin scrollear: esa es la queja original. */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  await page.waitForTimeout(350);                 // dejar terminar la transición
  const tel = await page.evaluate(() => {
    const caja = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { i: Math.round(b.left), d: Math.round(b.right), t: Math.round(b.top),
               a: Math.round(b.bottom), h: Math.round(b.height) };
    };
    return {
      modal: caja('.pago-modal'),
      izq: caja('.pago-pagina-izq'),
      der: caja('.pago-pagina-der'),
      form: caja('.pago-pagina-der .campos'),
      pie: caja('.pago-pie'),
      btn: caja('#btnAvanzar'),
      volver: caja('.pago-volver'),
      scrollCuerpo: (() => {
        const el = document.querySelector('.pago-cuerpo');
        return el ? el.scrollHeight - el.clientHeight : -1;
      })(),
      lomo: (() => {
        const el = document.querySelector('.pago-pagina-izq');
        return el ? getComputedStyle(el).borderRightWidth : '';
      })(),
      desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  check('en teléfono la modal entra completa en la pantalla',
    !!tel.modal && tel.modal.i >= 0 && tel.modal.d <= 390 && tel.desborde <= 1, JSON.stringify(tel.modal));
  check('en teléfono las dos hojas se apilan (modalidad y nota arriba, datos abajo)',
    !!tel.izq && !!tel.der && tel.der.t >= tel.izq.a - 1, JSON.stringify({ izq: tel.izq, der: tel.der }));
  check('en teléfono no hay lomo vertical',
    tel.lomo === '0px' || tel.lomo === '', tel.lomo);
  check('en teléfono la fase 1 deja el formulario completo, sin scroll (S4)',
    !!tel.form && tel.form.t >= 0 && tel.form.a <= tel.pie.t && tel.scrollCuerpo === 0,
    JSON.stringify({ form: tel.form, pie: tel.pie, scroll: tel.scrollCuerpo }));
  check('en teléfono Continuar queda visible sin scrollear',
    !!tel.btn && !!tel.volver && tel.btn.t >= 0 && tel.btn.a <= 844 && tel.volver.a <= tel.btn.t,
    JSON.stringify({ btn: tel.btn, volver: tel.volver }));
  await page.screenshot({ path: path.join(REVIEW, 'pago-mobile-fase1.png') });

  /* La fase 2 en teléfono: total, los 3 medios de pago y la foto, todos
     a la vista sin bajar (S1) — el Continuar de 48px también (S3). */
  await page.fill('#campoNombre', 'María Pérez');
  await page.fill('#campoDireccion', 'Calle 5, casa 12');
  await page.fill('#campoTelefono', '0412 123 4567');
  await page.click('#btnAvanzar');
  await page.waitForTimeout(400);                 // entrar la diapositiva
  const tel2 = await page.evaluate(() => {
    const caja = sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { i: Math.round(b.left), d: Math.round(b.right), t: Math.round(b.top),
               a: Math.round(b.bottom), h: Math.round(b.height) };
    };
    const vh = window.innerHeight;
    const dentro = b => !!b && b.t >= 0 && b.a <= vh;
    const ol = document.querySelector('.pago-medios ol');
    return {
      vh,
      modal: caja('.pago-modal'),
      monto: caja('.pago-monto'),
      medios: caja('.pago-medios'),
      captura: caja('#capturaPago'),
      btn: caja('#btnAvanzarPago'),
      renglones: ol ? ol.querySelectorAll('li').length : 0,
      mediosDentro: dentro(caja('.pago-medios')),
      montoDentro: dentro(caja('.pago-monto')),
      capturaDentra: dentro(caja('#capturaPago')),
      btnDentro: dentro(caja('#btnAvanzarPago')),
      desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  check('en teléfono la fase 2 entra completa sin desborde horizontal',
    !!tel2.modal && tel2.modal.i >= 0 && tel2.modal.d <= 390 && tel2.desborde <= 1,
    JSON.stringify(tel2.modal));
  check('en teléfono el total del pago queda a la vista sin scrollear (S1)',
    tel2.montoDentro, JSON.stringify(tel2.monto));
  check('en teléfono los 3 medios de pago se ven SIN scrollear (S1)',
    tel2.mediosDentro && tel2.renglones === 3, JSON.stringify(tel2.medios));
  check('en teléfono la foto y el Continuar del pago quedan a la vista (S1, S3)',
    tel2.capturaDentra && tel2.btnDentro,
    JSON.stringify({ captura: tel2.captura, btn: tel2.btn, vh: tel2.vh }));
  check('el Continuar del pago mide 48px de alto (S3)',
    !!tel2.btn && tel2.btn.h >= 44 && tel2.btn.h <= 52, JSON.stringify(tel2.btn));
  await page.screenshot({ path: path.join(REVIEW, 'pago-mobile.png') });
  await page.keyboard.press('Escape');          // cerrar la modal (el panel sigue abierto)
  await page.waitForTimeout(350);

  /* ---------- 17. Teclado ---------- */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto');
  await page.waitForTimeout(250);
  const foco = await page.evaluate(() => document.activeElement.id);
  check('al abrir, el foco entra al panel', foco === 'btnCerrarPanel', foco);

  /* ---------- 18. Limpiar el pedido ----------
     Los datos se escriben en la modal (ahí vive el formulario) y se
     verifican reabriéndola: al limpiar el carrito queda vacío, así que
     hace falta un producto para poder abrirla de nuevo. */
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  await page.fill('#campoNombre', 'Ana Pérez');
  await page.fill('#campoDireccion', 'Calle 7, casa 3');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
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
  check('Limpiar cierra la confirmación',
    (await page.locator('dialog.aviso-modal[open]').count()) === 0);
  check('Limpiar retira su propio botón con el carrito vacío',
    (await page.locator('#btnLimpiar').count()) === 0);
  /* Para leer los datos borrados hay que reabrir la modal, y para eso
     hace falta un producto: se cierra el panel (el fondo queda inert),
     se agrega uno y se vuelve a abrir. */
  await page.keyboard.press('Escape');          // cerrar el panel
  await page.waitForTimeout(450);
  await comprarPorModal('c1');
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 3000 });
  await page.waitForTimeout(350);
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  check('Limpiar borra los datos del formulario',
    (await page.inputValue('#campoNombre')) === ''
    && (await page.inputValue('#campoDireccion')) === ''
    && (await page.inputValue('#campoTelefono')) === '');
  await page.keyboard.press('Escape');          // cerrar la modal
  await page.waitForTimeout(350);

  /* ---------- 18b. Fallback S6: si la API falla, el pedido SALE IGUAL
     por WhatsApp — con el mensaje local y SIN link de factura. ---------- */
  await page.keyboard.press('Escape');          // cerrar el panel
  await page.waitForTimeout(450);
  for (const id of ['c1', 'v1', 'v2', 'b1', 'l1', 'f1']) {
    await comprarPorModal(id);
  }
  check('el fallback arranca con el carrito lleno',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '6',
    await page.locator('.panel-gatillo .cuenta').innerText());
  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 3000 });
  await page.waitForTimeout(350);
  await page.click('#btnPagar');
  await page.waitForSelector('.pago-modal', { timeout: 3000 });
  await page.fill('#campoNombre', 'Ana Pérez');
  await page.fill('#campoDireccion', 'Calle 7, casa 3');
  await page.fill('#campoTelefono', '0412 123 4567');
  await page.click('#btnAvanzar');              // fase 1 → fase 2
  await page.waitForTimeout(400);
  await page.setInputFiles('#capturaPago', { name: 'pago.png', mimeType: 'image/png', buffer: png });
  await page.click('#btnAvanzarPago');          // fase 2 → confirmación
  await page.waitForTimeout(400);
  /* La app tomó el foco de la ventana (celular o escritorio con la app
     instalada): el respaldo no debe abrir una pestaña de más. */
  await page.evaluate(() => { window.__whats = []; window.__appAbierta = true; });
  fallaApi = true;
  await page.click('#btnEnviarPago');
  await page.waitForTimeout(300);
  const whatsFallo = await page.evaluate(() => window.__whats);
  const cuerpoFallo = whatsFallo[0]
    ? decodeURIComponent(whatsFallo[0].split('text=')[1] || '') : '';
  check('con la API caída el pedido sale igual por WhatsApp (S6)',
    whatsFallo.length >= 1 && whatsFallo[0].includes('whatsapp://send?phone=584124058285'),
    whatsFallo[0] || 'ninguno');
  check('el mensaje de fallback NO lleva link de factura',
    cuerpoFallo.includes('Total') && !cuerpoFallo.includes('/factura/?i='),
    cuerpoFallo.slice(0, 120).replace(/\n/g, ' | '));
  await page.waitForTimeout(1700);
  const whatsFinal = await page.evaluate(() => window.__whats);
  check('si la app tomó el foco no se abre una pestaña de más (sin respaldo)',
    whatsFinal.length === 1, JSON.stringify(whatsFinal));
  await page.evaluate(() => { window.__appAbierta = false; });
  const enlaceFallo = (await page.locator('.aviso-factura').count())
    ? await page.locator('.aviso-factura').getAttribute('href')
    : null;
  check('el aviso de fallback no ofrece ver la factura (no hay link)',
    !enlaceFallo || !enlaceFallo.includes('/factura/?i='),
    String(enlaceFallo));
  check('aunque la API falle, el carrito queda vacío (salió el pedido)',
    (await page.locator('.panel-gatillo .cuenta').innerText()) === '0',
    await page.locator('.panel-gatillo .cuenta').innerText());
  fallaApi = false;
  await page.keyboard.press('Escape');          // cerrar el aviso
  await page.waitForTimeout(300);

  /* ---------- 19. Página de la factura ---------- */
  const facturaDePrueba = {
    id: idFactura,
    created_at: new Date().toISOString(),
    nombre: 'María Pérez',
    direccion: 'Calle 5, casa 12',
    nota: 'Sin tomate',
    entrega: 'delivery',
    items: [
      { id: 'c1', nombre: 'Carne molida de res', expresion: '1.5 kg', precio: 8388, unidad: 'kilo', total: 12582 },
      { id: 'v1', nombre: 'Arroz blanco 1 kg', expresion: '3 unidades', precio: 2265, unidad: 'bolsa', total: 6795 },
    ],
    total_bs: 19377,
    tasa_usd: 932,
    total_usd: 20.79,
    estado: 'en_proceso',
    /* Data URI: la captura se ve de verdad en la captura de pantalla. */
    captura_url: `data:image/png;base64,${png.toString('base64')}`,
  };

  facturas.set(idFactura, { status: 200, body: JSON.stringify({ factura: facturaDePrueba }) });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/factura/?i=${idFactura}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.factura-hoja', { timeout: 5000 });
  const facturaTxt = await page.locator('.factura-hoja').innerText();

  check('la factura abre el libro con captura y productos',
    await page.locator('.factura-hoja').isVisible());
  check('la factura muestra si el pedido está listo',
    /En preparación/.test(facturaTxt), facturaTxt.slice(0, 160).replace(/\n/g, ' | '));
  check('la factura lista los productos que compró',
    facturaTxt.includes('Carne molida de res') && facturaTxt.includes('Arroz blanco 1 kg'));
  check('la factura muestra el total en Bs.',
    facturaTxt.includes('Bs. 19.377'), (facturaTxt.match(/Bs\.\s*[\d.]+/) || [''])[0]);
  const srcFoto = await page.locator('.factura-foto img').getAttribute('src');
  check('la factura muestra la captura del pago',
    String(srcFoto).startsWith('data:image/png;base64,'), String(srcFoto).slice(0, 48));
  check('la factura muestra al cliente y su dirección',
    facturaTxt.includes('María Pérez') && facturaTxt.includes('Calle 5, casa 12'));
  check('la factura identifica al local y su RIF',
    facturaTxt.includes('Bodegón MYKS') && facturaTxt.includes('V-19144828-2'));
  check('la factura no expongo el uuid de la factura en pantalla',
    !facturaTxt.includes(String(idFactura)), String(idFactura));
  let fm = await page.evaluate(() => ({
    s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth
  }));
  check('la factura no desborda en escritorio', fm.s <= fm.c + 1, `${fm.s} vs ${fm.c}`);
  await page.screenshot({ path: path.join(REVIEW, 'factura-desktop.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  fm = await page.evaluate(() => ({
    s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth
  }));
  check('la factura no desborda en teléfono', fm.s <= fm.c + 1, `${fm.s} vs ${fm.c}`);
  await page.screenshot({ path: path.join(REVIEW, 'factura-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  /* Entregada -> 410: el link se cierra. */
  facturas.set(idFactura, { status: 410, body: JSON.stringify({ error: 'cerrada' }) });
  await page.goto(`${base}/factura/?i=${idFactura}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.factura-vacia', { timeout: 5000 });
  const facturaCerrada = await page.locator('.factura-vacia').innerText();
  check('entregada, el link de la factura se cierra',
    /ya no está disponible/.test(facturaCerrada), facturaCerrada.replace(/\n/g, ' | '));
  await page.screenshot({ path: path.join(REVIEW, 'factura-cerrada.png') });

  /* Inexistente -> 404: cualquier id fuera del mapa responde 404. */
  await page.goto(`${base}/factura/?i=11111111-2222-4333-8444-555555555555`,
    { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.factura-vacia', { timeout: 5000 });
  check('una factura inexistente lo dice claro',
    /No encontramos esa factura/.test(await page.locator('.factura-vacia').innerText()));

  /* Sin id o con un id que no es uuid: ni siquiera se consulta. */
  await page.goto(`${base}/factura/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.factura-vacia', { timeout: 5000 });
  check('un enlace sin id no pide nada',
    /Enlace incompleto/.test(await page.locator('.factura-vacia').innerText()));
  await page.goto(`${base}/factura/?i=hola`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.factura-vacia', { timeout: 5000 });
  check('un id que no es uuid no llega a consultarse',
    /Enlace incompleto/.test(await page.locator('.factura-vacia').innerText()));

  check('sin excepciones de JavaScript al final', errores.length === 0, errores.join(' | ') || 'ninguna');

  await browser.close();
  if (!BASE) server.close();

  const fallidos = results.filter(r => !r.ok);
  console.log('\n' + '='.repeat(60));
  console.log(`${results.length - fallidos.length}/${results.length} comprobaciones OK`);
  if (fallidos.length) console.log('FALLAN: ' + fallidos.map(f => f.nombre).join(' ; '));
  process.exit(fallidos.length ? 1 : 0);
})().catch(e => { console.error('ERROR DEL TEST:', e); process.exit(2); });
