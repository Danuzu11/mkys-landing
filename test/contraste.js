/* Audita el contraste WCAG AA de todos los textos visibles y reporta
   los que fallan, con selector y colores reales. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const RAIZ = path.join(ROOT, 'dist', 'client');
/* La tienda pide el catálogo a /api/productos: el mock sirve los mismos
   16 productos del JSON para que los precios se rendericen como antes. */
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

const AUDITAR = () => {
  const parse = c => {
    const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const p = m[1].split(',').map(s => parseFloat(s.trim()));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const lum = ({ r, g, b }) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1
  });
  const sel = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    if (typeof el.className === 'string' && el.className.trim())
      s += '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.');
    return s;
  };
  /* Peor caso del velo del home: negro puro sobre un píxel blanco puro —
     el fotograma más brillante que puede traer el vídeo, ya sin filtro.
     El velo es un gradiente, así que se mide a la altura de cada texto,
     no con una tanda fija. El rótulo del home flota sobre el vídeo y su
     cadena de fondos termina en el body (papel claro), así que sin esta
     base el auditor inventa fallas de contraste que no existen. */
  const veloInfo = (() => {
    const el = document.querySelector('.home-velo');
    const home = document.querySelector('.home');
    if (!el || !home) return null;
    const stops = [];
    const re = /rgba?\(([^)]+)\)\s*([\d.]+)%/g;
    let m;
    const r = home.getBoundingClientRect();
    while ((m = re.exec(getComputedStyle(el).backgroundImage)) !== null) {
      const p = m[1].split(',').map(s => parseFloat(s));
      stops.push({ a: p.length > 3 ? p[3] : 1, pos: parseFloat(m[2]) / 100 });
    }
    return { stops, top: r.top, alto: r.height };
  })();
  const VELO_PEOR = yC => {
    const blanco = { r: 255, g: 255, b: 255, a: 1 };
    if (!veloInfo || !veloInfo.stops.length) return blanco;
    const frac = (yC - veloInfo.top) / veloInfo.alto;
    if (!(frac >= 0 && frac <= 1)) return blanco;
    let a = veloInfo.stops[0].a;
    for (let i = 1; i < veloInfo.stops.length; i++) {
      const s = veloInfo.stops[i];
      if (frac <= s.pos) {
        const t = (frac - veloInfo.stops[i - 1].pos) / (s.pos - veloInfo.stops[i - 1].pos || 1);
        a = veloInfo.stops[i - 1].a + (s.a - veloInfo.stops[i - 1].a) * t;
        break;
      }
      a = s.a;
    }
    return over({ r: 0, g: 0, b: 0, a }, blanco);
  };
  const fondoDe = el => {
    /* El rótulo del home flota sobre el vídeo: su cadena de fondos no
       termina en el body (papel claro) sino en el velo. Se corta ahí. */
    const film = el.closest ? el.closest('.rotulo--film') : null;
    let n = el;
    const pila = [];
    while (n && n.nodeType === 1) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0) { pila.push(c); if (c.a === 1) break; }
      if (n === film) break;
      n = n.parentElement;
    }
    let capa = { r: 255, g: 255, b: 255, a: 1 };
    if (film) {
      const r = el.getBoundingClientRect();
      capa = VELO_PEOR(r.top + r.height / 2);
    }
    for (let i = pila.length - 1; i >= 0; i--) capa = over(pila[i], capa);
    return capa;
  };

  const fallas = [];
  document.querySelectorAll('body *').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return;
    const txt = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!txt) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;

    const fg = parse(cs.color); if (!fg) return;
    const bg = fondoDe(el);
    const f = fg.a < 1 ? over(fg, bg) : fg;
    const l1 = lum(f), l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const px = parseFloat(cs.fontSize);
    const grande = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const min = grande ? 3 : 4.5;
    if (ratio < min) {
      fallas.push({
        sel: sel(el), ratio: Math.round(ratio * 100) / 100, min, px: Math.round(px),
        fg: cs.color, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
        txt: txt.slice(0, 40)
      });
    }
  });
  return fallas;
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route('**/api/productos', r => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ productos: CATALOGO.productos }),
  }));

  for (const [ruta, nom] of [['/', 'HOME'], ['/tienda/', 'TIENDA']]) {
    await page.goto(`${base}${ruta}`, { waitUntil: 'load' });
    await page.waitForTimeout(600);

    console.log(`=== ${nom} — ESTADO NORMAL ===`);
    let f = await page.evaluate(AUDITAR);
    if (!f.length) console.log('  sin fallas');
    f.forEach(x => console.log(`  ${x.ratio}:1 (min ${x.min}) ${x.px}px  ${x.sel}\n      fg ${x.fg}  bg ${x.bg}  "${x.txt}"`));

    // estado del cargador, si está
    const hayCargador = await page.evaluate(() => !!document.getElementById('cargador'));
    if (hayCargador) {
      await page.evaluate(() => {
        document.documentElement.classList.add('cargando');
        const c = document.getElementById('cargador');
        if (c) c.style.display = 'block';
      });
      await page.waitForTimeout(300);
      console.log(`\n=== ${nom} — CON CARGADOR VISIBLE ===`);
      f = await page.evaluate(AUDITAR);
      if (!f.length) console.log('  sin fallas');
      f.forEach(x => console.log(`  ${x.ratio}:1 (min ${x.min}) ${x.px}px  ${x.sel}\n      fg ${x.fg}  bg ${x.bg}  "${x.txt}"`));
    }
    console.log('');
  }

  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
