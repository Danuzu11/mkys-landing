/* S2: un carrito escrito por la landing original (mkys.html) debe seguir
   sirviendo en el build de Astro, con su formato legado y sus ids muertos. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = 'C:/Users/AMD/Desktop/mkys_landing/dist/client';
/* La página pide el catálogo a /api/productos: el mock sirve los mismos
   16 productos del JSON para que los precios se rendericen como antes. */
const CATALOGO = require('../src/data/catalogo.json');
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const archivo = path.join(RAIZ, rel === '/' ? 'tienda/index.html' : rel);
  fs.readFile(archivo, (err, data) => {
    if (err) { res.statusCode = 404; res.end('no'); return; }
    res.setHeader('Content-Type', tipos[path.extname(archivo).toLowerCase()] || 'application/octet-stream');
    res.end(data);
  });
});

const resultados = [];
const check = (n, ok, extra) => {
  resultados.push({ n, ok: !!ok });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + n + (extra !== undefined ? '  -> ' + extra : ''));
};

/* Formato vigente + formato antiguo (número suelto) + id que ya no existe */
const GUARDADO = JSON.stringify({
  c1: { modo: 'peso', valor: 1.5 },
  v1: 3,                                  // formato legado: sólo el número
  f1: { modo: 'monto', valor: 500 },
  borrado: { modo: 'peso', valor: 2 },     // id fuera del catálogo
  roto: 'no-es-una-linea',                // basura
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.addInitScript(s => localStorage.setItem('myks-carrito', s), GUARDADO);
  await page.route('**/api/productos', r => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ productos: CATALOGO.productos }),
  }));

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
  await page.waitForSelector('.etiqueta', { timeout: 15000 });

  const badge = await page.locator('#cuentaCarrito').innerText();
  check('lee el carrito guardado: 3 renglones (id muerto y basura fuera)', badge === '3', `cuenta=${badge}`);

  await page.click('.panel-gatillo');
  await page.waitForSelector('.panel.abierto', { timeout: 4000 });

  const c1 = await page.locator('.renglon[data-id="c1"]').innerText();
  check('mantiene el formato vigente {modo,valor}: 1.5 kg', c1.includes('1.5 kg'), c1.replace(/\n/g, ' | '));

  const v1 = await page.locator('.renglon[data-id="v1"]').innerText();
  check('migra el formato legado (número suelto) a unidades enteras', v1.includes('3 unidad'), v1.replace(/\n/g, ' | '));

  const f1 = await page.locator('.renglon[data-id="f1"]').innerText();
  check('mantiene el modo monto: Bs. 500', f1.includes('500'), f1.replace(/\n/g, ' | '));

  const noExiste = await page.locator('.renglon[data-id="borrado"]').count();
  check('descarta los ids que ya no están en el catálogo', noExiste === 0, `encontrados=${noExiste}`);

  const total = await page.locator('#totalPedido').innerText();
  check('total recalculado con el catálogo actual (1.5·890 + 3·120 + 500)', total === 'Bs. 2.195', total);

  check('sin excepciones de JavaScript', errores.length === 0, errores.join(' | ') || 'ninguna');

  /* Recargar: el carrito debe persistir tras la normalización */
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
  const trasRecargar = await page.locator('#cuentaCarrito').innerText();
  check('sobrevive a F5 con los mismos 3 renglones', trasRecargar === '3', `cuenta=${trasRecargar}`);

  await browser.close();
  server.close();
  const fallidos = resultados.filter(r => !r.ok).length;
  console.log('='.repeat(50));
  console.log(`${resultados.length - fallidos}/${resultados.length} comprobaciones S2 OK`);
  process.exit(fallidos ? 1 : 0);
})().catch(e => { console.error('ERROR DEL TEST:', e); process.exit(2); });
