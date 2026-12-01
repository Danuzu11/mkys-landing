/* Verificación del home (raíz) y de la costura home -> tienda.
   Levanta dist/ y comprueba el vídeo de fondo, el velo de tinta con su
   contraste AA garantizado, el movimiento reducido y que el CTA lleva
   de verdad a la tienda con su cargador y su catálogo intactos. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('ERROR: no hay build. Ejecuta antes: npm run build');
  process.exit(2);
}

const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.json': 'application/json', '.mp4': 'video/mp4',
};

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let archivo = path.join(DIST, rel === '/' ? 'index.html' : rel);
  /* Igual que el nginx de producción (try_files $uri $uri/): una ruta de
     carpeta se resuelve en su index.html. */
  try {
    if (fs.statSync(archivo).isDirectory()) archivo = path.join(archivo, 'index.html');
  } catch (e) { /* sigue igual: el 404 de abajo lo resuelve */ }
  fs.readFile(archivo, (err, data) => {
    if (err) { res.statusCode = 404; res.end('no encontrado'); return; }
    res.setHeader('Content-Type', tipos[path.extname(archivo).toLowerCase()] || 'application/octet-stream');
    res.end(data);
  });
});

const results = [];
function check(nombre, ok, extra) {
  results.push({ nombre, ok: !!ok });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + nombre + (extra !== undefined ? '  -> ' + extra : ''));
}

/* Contraste WCAG 2.1 sobre valores rgb ya compuestos */
const canal = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const luminancia = ([r, g, b]) => 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const aRgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errores = [];
  const rotos = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('response', r => { if (r.status() >= 400) rotos.push(`${r.status()} ${r.url()}`); });

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });

  /* ---------- 1. El home existe y es una sola pantalla ---------- */
  const h = await page.evaluate(() => {
    const home = document.querySelector('.home');
    const riel = document.querySelector('.home-riel');
    return {
      hay: !!home,
      h1: (document.querySelector('.home h1') || {}).textContent || '',
      cargador: !!document.getElementById('cargador'),
      rielAbajo: riel ? Math.round(riel.getBoundingClientRect().bottom) : -1,
      viewport: window.innerHeight,
      desborde: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  check('la raíz renderiza el home con su h1', h.hay && h.h1.includes('Pide tus víveres'), h.h1.slice(0, 40));
  check('el home no hereda el cargador de la tienda', h.cargador === false);
  check('sin desborde horizontal en escritorio', h.desborde <= 1, `${h.desborde}px`);
  check('el home cabe en una pantalla: la franja queda a la vista',
    h.rielAbajo > 0 && h.rielAbajo <= h.viewport + 2, `riel=${h.rielAbajo} / viewport=${h.viewport}`);

  /* ---------- 2. El vídeo de fondo ---------- */
  await page.waitForFunction(() => {
    const v = document.getElementById('homeVideo');
    return v && v.readyState >= 1;
  }, null, { timeout: 15000 }).catch(() => {});

  const v = await page.evaluate(() => {
    const el = document.getElementById('homeVideo');
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      autoplay: el.hasAttribute('autoplay'), muted: el.muted, loop: el.loop,
      playsinline: el.hasAttribute('playsinline'), preload: el.preload,
      src: (el.querySelector('source') || {}).src || '',
      ready: el.readyState, filter: cs.filter, objeto: cs.objectFit,
      oculto: el.getAttribute('aria-hidden'),
    };
  });
  check('el vídeo está declarado para reproducción automática en silencio',
    v && v.autoplay && v.muted && v.loop && v.playsinline, JSON.stringify(v && { a: v.autoplay, m: v.muted, l: v.loop }));
  check('el vídeo apunta a /videos/myks-hero.mp4 y carga',
    v && v.src.endsWith('/videos/myks-hero.mp4') && v.ready >= 1, `${v && v.src} readyState=${v && v.ready}`);
  check('el vídeo se recorta a pantalla completa sin distorsión',
    v && v.objeto === 'cover', v && v.objeto);
  check('el vídeo lleva el filtro gris pedido', v && /grayscale/.test(v.filter) && /brightness/.test(v.filter), v && v.filter);
  check('el vídeo es decorativo para el lector de pantalla', v && v.oculto === 'true');

  /* ---------- 3. El velo y el contraste AA garantizado ---------- */
  const velo = await page.evaluate(() => {
    const el = document.querySelector('.home-velo');
    const h1 = document.querySelector('.home h1');
    const sub = document.querySelector('.home-sub');
    const riel = document.querySelector('.home-riel');
    const cta = document.querySelector('.home-riel-cta');
    return {
      bg: el ? getComputedStyle(el).backgroundImage : '',
      h1: h1 ? getComputedStyle(h1).color : '',
      sub: sub ? getComputedStyle(sub).color : '',
      rielFondo: riel ? getComputedStyle(riel).backgroundColor : '',
      rielTxt: riel ? getComputedStyle(riel).color : '',
      ctaTxt: cta ? getComputedStyle(cta).color : '',
    };
  });

  const alfas = [];
  const re = /rgba?\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(velo.bg)) !== null) {
    const p = m[1].split(',').map(s => parseFloat(s));
    alfas.push(p.length > 3 ? p[3] : 1);
  }
  const alphaMin = alfas.length ? Math.min(...alfas) : 0;
  /* Caso límite: el velo sobre el píxel más claro posible (blanco puro,
     como si el filtro no se aplicara). Ese es el fondo más brillante
     contra el que se lee el texto claro del hero. */
  const tinta = [26, 24, 21];
  const fondoMasClaro = tinta.map(c => c * alphaMin + 255 * (1 - alphaMin));
  const Lclaro = luminancia(fondoMasClaro);
  const Lh1 = luminancia(aRgb(velo.h1));
  const Lsub = luminancia(aRgb(velo.sub));
  const LrielFondo = luminancia(aRgb(velo.rielFondo));
  const LrielTxt = luminancia(aRgb(velo.rielTxt));
  const Lcta = luminancia(aRgb(velo.ctaTxt));

  check('el velo existe como gradiente de tinta', /linear-gradient/.test(velo.bg));
  check(`el velo nunca baja de alpha .72 en la zona de texto (mín=${alphaMin})`, alphaMin >= 0.72, String(alphaMin));
  check('h1 sobre el peor caso del velo: contraste AA (≥4.5:1)', contraste(Lh1, Lclaro) >= 4.5, `${contraste(Lh1, Lclaro).toFixed(2)}:1`);
  check('subtítulo sobre el peor caso del velo: contraste AA (≥4.5:1)', contraste(Lsub, Lclaro) >= 4.5, `${contraste(Lsub, Lclaro).toFixed(2)}:1`);
  check('la franja de papel mantiene el contraste AA', contraste(LrielTxt, LrielFondo) >= 4.5, `${contraste(LrielTxt, LrielFondo).toFixed(2)}:1`);
  check('la acción de la franja mantiene el contraste AA', contraste(Lcta, LrielFondo) >= 4.5, `${contraste(Lcta, LrielFondo).toFixed(2)}:1`);

  /* ---------- 4. La costura home -> tienda ---------- */
  const enlaces = await page.evaluate(() => ({
    primario: document.querySelector('.home .btn-primario').getAttribute('href'),
    secundario: document.querySelector('.home .btn-contorno').getAttribute('href'),
    franja: document.querySelector('.home-riel').getAttribute('href'),
    nav: Array.from(document.querySelectorAll('.rotulo-nav a')).map(a => a.getAttribute('href')),
    marca: document.querySelector('.marca').getAttribute('href'),
  }));
  check('el CTA principal lleva a la tienda con su ancla de precios',
    enlaces.primario === '/tienda/#precios', enlaces.primario);
  check('la franja de categorías lleva a la tienda', enlaces.franja === '/tienda/', enlaces.franja);
  check('la navegación del rótulo apunta a /tienda',
    enlaces.nav.every(h2 => h2.startsWith('/tienda/')), JSON.stringify(enlaces.nav));
  check('el logo vuelve al home', enlaces.marca === '/', enlaces.marca);

  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    page.click('.home .btn-primario'),
  ]);
  const tras = await page.evaluate(() => ({
    url: location.pathname + location.hash,
    tablero: !!document.querySelector('.tablero'),
    precios: !!document.querySelector('.precios'),
    logoCargado: (() => { const i = document.querySelector('.marca img'); return !!i && i.naturalWidth > 0; })(),
  }));
  check('al entrar por el CTA se llega a la tienda con su tablero',
    tras.url.startsWith('/tienda') && tras.tablero && tras.precios, tras.url);
  check('el logo absoluto carga en /tienda (antes era un 404 en ruta anidada)',
    tras.logoCargado === true);

  const cargador = await page.evaluate(async () => {
    const el = document.getElementById('cargador');
    if (!el) return { existe: false };
    return { existe: true, display: getComputedStyle(el).display };
  });
  check('en /tienda corre el cargador de contenedor', cargador.existe === true, JSON.stringify(cargador));
  await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 7000 }).catch(() => {});
  const sinTapar = await page.evaluate(() => ({
    cargador: !!document.getElementById('cargador'),
    overflow: getComputedStyle(document.documentElement).overflow,
  }));
  check('la tienda queda destapada tras el cargador',
    sinTapar.cargador === false && sinTapar.overflow !== 'hidden', JSON.stringify(sinTapar));

  /* ---------- 5. Movimiento reducido ---------- */
  const ctxRM = await browser.newContext({ reducedMotion: 'reduce' });
  const pRM = await ctxRM.newPage();
  await pRM.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  const rm = await pRM.evaluate(() => {
    const v = document.getElementById('homeVideo');
    return { display: v ? getComputedStyle(v).display : 'AUSENTE', h1: !!document.querySelector('.home h1') };
  });
  check('con movimiento reducido no se reproduce el vídeo y el home sigue legible',
    rm.display === 'none' && rm.h1, JSON.stringify(rm));
  await ctxRM.close();

  /* ---------- 6. Móvil ---------- */
  const ctxMovil = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pMovil = await ctxMovil.newPage();
  const rotosMovil = [];
  pMovil.on('response', r => { if (r.status() >= 400) rotosMovil.push(`${r.status()} ${r.url()}`); });
  await pMovil.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  const movil = await pMovil.evaluate(() => ({
    desborde: document.documentElement.scrollWidth - window.innerWidth,
    btnAncho: Math.round(document.querySelector('.home .btn-primario').getBoundingClientRect().width),
    viewport: window.innerWidth,
  }));
  check('en móvil no hay desborde horizontal', movil.desborde <= 1, `${movil.desborde}px`);
  check('en móvil el CTA ocupa todo el ancho (target grande)',
    movil.btnAncho >= movil.viewport - 44, `${movil.btnAncho}/${movil.viewport}`);
  await ctxMovil.close();

  check('sin peticiones rotas en el recorrido', rotos.length === 0 && rotosMovil.length === 0,
    JSON.stringify(rotos.concat(rotosMovil)));
  check('sin errores de consola', errores.length === 0, JSON.stringify(errores));

  await browser.close();
  server.close();

  const fallas = results.filter(r => !r.ok);
  console.log(`\n${results.length - fallas.length}/${results.length} comprobaciones correctas`);
  if (fallas.length) {
    console.log('FALLAS:');
    fallas.forEach(f => console.log('  - ' + f.nombre));
    process.exit(1);
  }
})().catch(e => { console.error('ERROR:', e); process.exit(1); });
