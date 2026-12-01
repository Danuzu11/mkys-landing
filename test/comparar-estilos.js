/* Compara estilos computados + cajas: mkys.html original vs dist/ de Astro.
   Scratch fuera del worktree; requiere Playwright desde el proyecto. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PROY = 'C:/Users/AMD/Desktop/mkys_landing';

const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json',
};

function servidor(raiz, indice) {
  return http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const archivo = path.join(raiz, rel === '/' ? indice : rel);
    fs.readFile(archivo, (err, data) => {
      if (err) { res.statusCode = 404; res.end('no'); return; }
      res.setHeader('Content-Type', tipos[path.extname(archivo).toLowerCase()] || 'application/octet-stream');
      res.end(data);
    });
  });
}

const SELECTORES = [
  '.rotulo', '.rotulo-int', '.marca-nom', '.rotulo-nav a', '.pedido-btn',
  '.portada h1', '.portada-sub', '.btn-primario', '.tablero',
  '.precios h2', '.intro', '.filtro', '.etiqueta', '.et-cat', '.et-nom',
  '.et-unitario', '.et-precio', '.agregar', '.stock', '.monto-modos button',
  '.monto-campo', '.monto-ayuda', '.como h2', '.panel', '.panel-cab',
  '.renglon-nom', '.total-val', '.btn-enviar', '.datos-dire span',
  'footer', '.pie-legal p', '.pie-marca strong',
];

const PROPIEDADES = [
  'display', 'position', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight',
  'letterSpacing', 'textTransform', 'color', 'backgroundColor', 'backgroundImage',
  'border', 'borderRadius', 'padding', 'margin', 'boxShadow', 'opacity',
  'transitionProperty', 'transitionDuration', 'transform', 'textAlign', 'gap',
];

const CAJAS = ['.rotulo', '.portada h1', '.etiqueta', '.filtro', 'footer', '.btn-primario'];

(async () => {
  /* El build de Astro sirve la tienda en dist/tienda/index.html; el home con
     vídeo vive en la raíz y no se compara contra el mkys.html original. */
  const s1 = servidor(`${PROY}`, 'mkys.html');
  const s2 = servidor(`${PROY}/dist`, 'tienda/index.html');
  await new Promise(r => s1.listen(0, '127.0.0.1', r));
  await new Promise(r => s2.listen(0, '127.0.0.1', r));
  const u1 = `http://127.0.0.1:${s1.address().port}/mkys.html`;
  const u2 = `http://127.0.0.1:${s2.address().port}/`;

  const browser = await chromium.launch();
  const medir = async (url) => {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
    await p.waitForTimeout(1600);
    const r = await p.evaluate(({ sels, props, cajas }) => {
      const estilos = {};
      for (const s of sels) {
        const el = document.querySelector(s);
        if (!el) { estilos[s] = 'AUSENTE'; continue; }
        const c = getComputedStyle(el);
        estilos[s] = Object.fromEntries(props.map(k => [k, c.getPropertyValue(k)]));
      }
      const cajasOut = {};
      for (const s of cajas) {
        const el = document.querySelector(s);
        if (!el) { cajasOut[s] = 'AUSENTE'; continue; }
        const b = el.getBoundingClientRect();
        cajasOut[s] = [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
      }
      // ¿el wrapper astro-island altera el layout?
      const isla = document.querySelector('astro-island');
      return { estilos, cajas: cajasOut, isla: isla ? getComputedStyle(isla).display : 'sin-islas' };
    }, { sels: SELECTORES, props: PROPIEDADES, cajas: CAJAS });
    await p.close();
    return r;
  };

  const a = await medir(u1);
  const b = await medir(u2);

  let fallas = 0;
  const difs = [];
  for (const s of SELECTORES) {
    const A = a.estilos[s], B = b.estilos[s];
    if (A === 'AUSENTE' || B === 'AUSENTE') {
      if (A !== B) { difs.push(`${s}: original=${A} build=${B}`); fallas++; }
      continue;
    }
    for (const k of PROPIEDADES) {
      if (A[k] !== B[k]) { difs.push(`${s} {${k}}: "${A[k]}" ≠ "${B[k]}"`); fallas++; }
    }
  }
  for (const s of CAJAS) {
    const A = a.cajas[s], B = b.cajas[s];
    if (JSON.stringify(A) !== JSON.stringify(B)) { difs.push(`caja ${s}: ${JSON.stringify(A)} ≠ ${JSON.stringify(B)}`); fallas++; }
  }

  console.log('display del wrapper de isla (build):', b.isla);
  console.log(`selectores comparados: ${SELECTORES.length} · propiedades: ${PROPIEDADES.length} · cajas: ${CAJAS.length}`);
  if (fallas === 0) console.log('SIN DIFERENCIAS: los estilos y las cajas son idénticos.');
  else { console.log(`DIFERENCIAS: ${fallas}`); difs.slice(0, 40).forEach(d => console.log('  ' + d)); }

  await browser.close();
  s1.close(); s2.close();
  process.exit(fallas === 0 ? 0 : 1);
})().catch(e => { console.error('ERROR:', e); process.exit(2); });
