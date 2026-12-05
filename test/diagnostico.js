const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const RAIZ = path.join(ROOT, 'dist', 'client');
/* La tienda pide el catálogo a /api/productos: el mock sirve los mismos
   16 productos del JSON para que las etiquetas se rendericen como antes. */
const CATALOGO = require('../src/data/catalogo.json');
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(RAIZ, rel);
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; res.end('x'); return; }
    const ext = path.extname(file).toLowerCase();
    const t = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.ico': 'image/x-icon' };
    res.setHeader('Content-Type', t[ext] || 'application/octet-stream');
    res.end(data);
  });
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route('**/api/productos', r => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ productos: CATALOGO.productos }),
  }));
  await page.goto(`${base}/tienda/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const out = await page.evaluate(() => {
    const w = el => el ? Math.round(el.getBoundingClientRect().width) : null;
    const sec = document.getElementById('precios');
    const env = sec.querySelector('.envoltorio');
    const grid = document.getElementById('etiquetas');
    const tag = grid.querySelector('.etiqueta');

    // min-content de cada hijo directo de la etiqueta
    const hijos = Array.from(tag.children).map(c => {
      const clone = c.cloneNode(true);
      clone.style.position = 'static';
      clone.style.width = 'min-content';
      const holder = document.createElement('div');
      holder.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
      holder.appendChild(clone);
      document.body.appendChild(holder);
      const minc = Math.round(holder.firstChild.getBoundingClientRect().width);
      holder.remove();
      return {
        cls: c.tagName.toLowerCase() + '.' + (typeof c.className === 'string' ? c.className.trim().split(/\s+/).join('.') : ''),
        minContent: minc
      };
    }).sort((a, b) => b.minContent - a.minContent);

    // min-content de cada hijo directo de .monto
    const monto = tag.querySelector('.monto');
    const inner = Array.from(monto.children).map(c => {
      const clone = c.cloneNode(true);
      clone.style.position = 'static';
      clone.style.width = 'min-content';
      const holder = document.createElement('div');
      holder.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
      holder.appendChild(clone);
      document.body.appendChild(holder);
      const minc = Math.round(holder.firstChild.getBoundingClientRect().width);
      holder.remove();
      return {
        cls: c.tagName.toLowerCase() + '.' + (typeof c.className === 'string' ? c.className.trim().split(/\s+/).join('.') : ''),
        minContent: minc
      };
    }).sort((a, b) => b.minContent - a.minContent);

    const campo = monto.querySelector('.monto-campo');
    const cs = campo ? getComputedStyle(campo) : null;

    // --- panel en 390 ---
    const res = {};
    const abrir = document.querySelector('.panel-gatillo');
    if (abrir) abrir.click();
    return new Promise(resolve => {
      setTimeout(() => {
        const r = el => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(b.width)]; };
        const panel = document.getElementById('panelPedido');
        const cab = panel.querySelector('.panel-cab');
        const cerrar = document.getElementById('btnCerrarPanel');
        const pie = panel.querySelector('.panel-pie');
        const total = panel.querySelector('.panel-total');
        const totEtiqueta = total.children[0], totValor = total.children[1];
        resolve({
          vw: document.documentElement.clientWidth,
          scrollW: document.documentElement.scrollWidth,
          panel: r(panel),
          cab: r(cab),
          cerrar: r(cerrar),
          pie: r(pie),
          total: r(total),
          etiqueta: r(totEtiqueta),
          valor: r(totValor),
          sec: w(sec), envoltorio: w(env), grid: w(grid),
          gridCols: getComputedStyle(grid).gridTemplateColumns,
          tag: w(tag), hijos: hijos.slice(0, 3),
          campoMinWidth: cs ? cs.minWidth : null, campoSize: campo ? campo.size : null
        });
      }, 500);
    });
  });

  console.log(JSON.stringify(out, null, 2));
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
