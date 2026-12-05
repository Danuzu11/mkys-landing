/* Verificación del home (raíz) y de la costura home -> tienda.
   El home abre con una portada de vídeo a sangre compuesta como ficha de
   cine: nav flotante en cristal oscuro arriba, la oferta en tipo gigante
   abajo a la izquierda y el bloque de texto con la única acción abajo a la
   derecha — sin dirección, que vive en «Dónde estamos», más abajo. Bajo la
   portada están las secciones informativas y el pie; la franja de
   categorías y el gatillo de carrito no entran acá. El beige no domina:
   el vídeo oscuro (~60%), la tipografía crema (~30%) y el rojo sólo en
   la acción (~10%). */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist', 'client');

/* La página pide el catálogo a /api/productos: el mock sirve los mismos
   16 productos del JSON para que la visita a /tienda no registre 404. */
const CATALOGO = require('../src/data/catalogo.json');

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('ERROR: no hay build. Ejecuta antes: npm run build');
  process.exit(2);
}
if (!fs.existsSync(path.join(DIST, 'videos', 'myks-hero.mp4'))) {
  console.error('ERROR: falta dist/client/videos/myks-hero.mp4 — el vídeo del home no se restauró');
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
const alfaDe = s => { const p = (s.match(/[\d.]+/g) || []).map(Number); return p.length > 3 ? p[3] : 1; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errores = [];
  const rotos = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('response', r => { if (r.status() >= 400) rotos.push(`${r.status()} ${r.url()}`); });
  await page.route('**/api/productos', r => r.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ productos: CATALOGO.productos }),
  }));

  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });

  /* ---------- 1. La portada ocupa una pantalla; las secciones, debajo ---------- */
  const h = await page.evaluate(() => ({
    hay: !!document.querySelector('.home'),
    h1: (document.querySelector('.home h1') || {}).textContent || '',
    cargador: !!document.getElementById('cargador'),
    homeAlto: Math.round(document.querySelector('.home').getBoundingClientRect().height),
    scroll: document.documentElement.scrollHeight,
    viewport: window.innerHeight,
    desborde: document.documentElement.scrollWidth - window.innerWidth,
    islas: document.querySelectorAll('astro-island').length,
  }));
  check('la raíz renderiza el home con su h1', h.hay && h.h1.includes('Pide tus víveres'), h.h1.slice(0, 40));
  check('el home no hereda el cargador de la tienda', h.cargador === false);
  check('el home no carga islas Preact (nada que agregar acá)', h.islas === 0, String(h.islas));
  check('sin desborde horizontal en escritorio', h.desborde <= 1, `${h.desborde}px`);
  check('la portada cabe en una pantalla',
    h.homeAlto <= h.viewport + 2, `portada=${h.homeAlto} / viewport=${h.viewport}`);
  check('la página sigue con secciones debajo de la portada',
    h.scroll > h.viewport, `scroll=${h.scroll} / viewport=${h.viewport}`);

  /* ---------- 2. El vídeo de fondo está de vuelta ---------- */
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
      top: Math.round(el.getBoundingClientRect().top),
      ancho: Math.round(el.getBoundingClientRect().width),
      alto: Math.round(el.getBoundingClientRect().height),
    };
  });
  check('el vídeo está declarado para reproducción automática en silencio',
    v && v.autoplay && v.muted && v.loop && v.playsinline, JSON.stringify(v && { a: v.autoplay, m: v.muted, l: v.loop }));
  check('el vídeo apunta a /videos/myks-hero.mp4 y carga',
    v && v.src.endsWith('/videos/myks-hero.mp4') && v.ready >= 1, `${v && v.src} readyState=${v && v.ready}`);
  check('el vídeo cubre toda la portada a sangre',
    v && v.objeto === 'cover' && v.ancho >= 1400 && v.alto >= 700,
    v && `${v.ancho}x${v.alto} ${v.objeto}`);
  check('el vídeo sale SIN filtro: ni grayscale ni brightness ni tinte',
    v && (v.filter === 'none' || v.filter === ''), v && v.filter);
  check('el vídeo es decorativo para el lector de pantalla', v && v.oculto === 'true');
  check('el vídeo cubre también detrás del rótulo: arranca en el borde superior',
    v && v.top === 0, `top=${v && v.top}`);

  /* ---------- 3. El velo y el contraste AA garantizado ---------- */
  const velo = await page.evaluate(() => {
    const el = document.querySelector('.home-velo');
    const g = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).color : ''; };
    const caja = document.querySelector('.home-der');
    const h1 = document.querySelector('.home h1');
    const sub = document.querySelector('.home-sub');
    const dir = document.querySelector('.marca-dir');
    const home = document.querySelector('.home');
    const centro = e => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return [r.top, r.bottom];
    };
    const hr = home.getBoundingClientRect();
    return {
      bg: el ? getComputedStyle(el).backgroundImage : '',
      homeTop: Math.round(hr.top), homeAlto: Math.round(hr.height),
      h1C: centro(h1), subC: centro(sub), dirC: centro(dir),
      h1: g('.home h1'), sub: g('.home-sub'),
      dirCol: g('.marca-dir'),
      cta: g('.home .btn-primario'),
      ctaBg: (() => { const e = document.querySelector('.home .btn-primario');
        return e ? getComputedStyle(e).backgroundColor : ''; })(),
      cajaX: caja ? Math.round(caja.getBoundingClientRect().x) : -1,
      h1X: h1 ? Math.round(h1.getBoundingClientRect().x) : -1,
      h1Bottom: h1 ? Math.round(h1.getBoundingClientRect().bottom) : -1,
      cajaBottom: caja ? Math.round(caja.getBoundingClientRect().bottom) : -1,
      navTop: Math.round(document.querySelector('.rotulo').getBoundingClientRect().top),
      h1Tam: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
    };
  });

  /* El velo se mide donde vive cada texto, no en promedio: se leen las
     paradas del gradiente y se interpola al centro de cada bloque. */
  const paradas = [];
  const re = /rgba?\(([^)]+)\)\s*([\d.]+)%/g;
  let m;
  while ((m = re.exec(velo.bg)) !== null) {
    const p = m[1].split(',').map(s => parseFloat(s));
    paradas.push({ rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1, pos: parseFloat(m[2]) / 100 });
  }
  const alfaEn = frac => {
    if (!paradas.length) return 0;
    if (frac <= paradas[0].pos) return paradas[0].a;
    for (let i = 1; i < paradas.length; i++) {
      if (frac <= paradas[i].pos) {
        const t = (frac - paradas[i - 1].pos) / (paradas[i].pos - paradas[i - 1].pos || 1);
        return paradas[i - 1].a + (paradas[i].a - paradas[i - 1].a) * t;
      }
    }
    return paradas[paradas.length - 1].a;
  };
  const fracDe = yC => (yC - velo.homeTop) / velo.homeAlto;
  /* Caso límite: el velo sobre el píxel más claro posible (blanco puro,
     el fotograma más brillante que puede traer el vídeo, ya sin filtro).
     Ese es el fondo más brillante contra el que se lee el texto claro. */
  const fondoDe = a => [0, 0, 0].map(c => c * a + 255 * (1 - a));
  /* Peor caso dentro de cada bloque: se muestrea de arriba a abajo y se
     queda con el punto más brillante (alpha más bajo) que hay bajo el
     texto, no con el promedio del bloque. */
  const alphaDeBloque = span => {
    if (!span) return null;
    let min = Infinity;
    for (let i = 0; i <= 8; i++) {
      const y = span[0] + (span[1] - span[0]) * (i / 8);
      const f = fracDe(y);
      if (f < 0 || f > 1) continue;
      min = Math.min(min, alfaEn(f));
    }
    return min === Infinity ? null : min;
  };
  const ratioEn = (span, fg) => {
    const a = alphaDeBloque(span);
    if (a == null || !fg) return 0;
    return contraste(luminancia(aRgb(fg)), luminancia(fondoDe(a)));
  };
  const alphaMin = paradas.length ? Math.min(...paradas.map(p => p.a)) : 0;

  check('el velo existe como gradiente', /linear-gradient/.test(velo.bg));
  check('el velo es negro puro (r=g=b=0 en todas las paradas, sin tinte)',
    paradas.length > 0 && paradas.every(p => p.rgb[0] === 0 && p.rgb[1] === 0 && p.rgb[2] === 0),
    paradas.map(p => p.rgb.join(',')).join(' | '));
  check(`el velo deja pasar el vídeo en el medio (alpha mín=${alphaMin} ≤ .40)`,
    alphaMin <= 0.40, String(alphaMin));
  check('la dirección del rótulo sobre el peor caso del velo: contraste AA (≥4.5:1)',
    ratioEn(velo.dirC, velo.dirCol) >= 4.5,
    `${ratioEn(velo.dirC, velo.dirCol).toFixed(2)}:1 @alpha ${alphaDeBloque(velo.dirC).toFixed(2)}`);
  check('h1 sobre el peor caso del velo: contraste AA (≥4.5:1)',
    ratioEn(velo.h1C, velo.h1) >= 4.5,
    `${ratioEn(velo.h1C, velo.h1).toFixed(2)}:1 @alpha ${alphaDeBloque(velo.h1C).toFixed(2)}`);
  check('subtítulo sobre el peor caso del velo: contraste AA (≥4.5:1)',
    ratioEn(velo.subC, velo.sub) >= 4.5,
    `${ratioEn(velo.subC, velo.sub).toFixed(2)}:1 @alpha ${alphaDeBloque(velo.subC).toFixed(2)}`);
  check('el botón se lee (blanco sobre rojo sello)',
    contraste(luminancia(aRgb(velo.cta)), luminancia(aRgb(velo.ctaBg))) >= 4.5,
    `${velo.cta} sobre ${velo.ctaBg} = ${contraste(luminancia(aRgb(velo.cta)), luminancia(aRgb(velo.ctaBg))).toFixed(2)}:1`);

  /* ---------- 4. El orden de la referencia ---------- */
  check('el nav queda arriba, pegado al borde', velo.navTop === 0, String(velo.navTop));
  check('la oferta va abajo a la izquierda y el bloque de texto a la derecha',
    velo.h1X >= 0 && velo.cajaX > velo.h1X, `h1.x=${velo.h1X} bloque.x=${velo.cajaX}`);
  check('los dos bloques se alinean por abajo (tipo ficha de cine)',
    Math.abs(velo.h1Bottom - velo.cajaBottom) <= 140,
    `h1.bottom=${velo.h1Bottom} bloque.bottom=${velo.cajaBottom}`);
  check('la oferta se muestra en tipo gigante (≥40px)', velo.h1Tam >= 40, `${velo.h1Tam}px`);

  /* ---------- 5. Navbar flotante en cristal oscuro ---------- */
  const nav = await page.evaluate(() => {
    const rot = document.querySelector('.rotulo');
    const cs = rot ? getComputedStyle(rot) : null;
    const pill = document.querySelector('.rotulo-nav');
    const ps = pill ? getComputedStyle(pill) : null;
    const links = Array.from(document.querySelectorAll('.rotulo-nav a')).map(a => ({
      txt: a.textContent.trim(), href: a.getAttribute('href'),
      color: getComputedStyle(a).color,
    }));
    return {
      clase: rot ? rot.className : '',
      barraBg: cs ? cs.backgroundColor : '',
      barraBlur: cs ? (cs.backdropFilter || '') : '',
      pillBg: ps ? ps.backgroundColor : '',
      pillBlur: ps ? (ps.backdropFilter || ps.webkitBackdropFilter || '') : '',
      pillRadio: ps ? parseFloat(ps.borderRadius) : 0,
      pillBorde: ps ? ps.borderTopWidth : '',
      links,
      logo: !!document.querySelector('.marca img'),
      marcaHref: document.querySelector('.marca').getAttribute('href'),
      ctaNav: !!document.querySelector('.rotulo .pedido-btn'),
    };
  });
  check('el rótulo del home lleva la variante sobre el vídeo',
    /rotulo--film/.test(nav.clase), nav.clase);
  check('el nav no es una banda opaca: la barra deja pasar el vídeo',
    alfaDe(nav.barraBg) === 0, nav.barraBg);
  check('los enlaces viven en un pill de cristal oscuro (fondo translúcido + blur)',
    alfaDe(nav.pillBg) > 0 && alfaDe(nav.pillBg) < 1 && /blur/.test(nav.pillBlur),
    `${nav.pillBg} / ${nav.pillBlur || 'sin blur'}`);
  check('el pill tiene forma de cápsula', nav.pillRadio >= 20 && nav.pillBorde !== '0px',
    `radio=${nav.pillRadio} borde=${nav.pillBorde}`);
  check('el pill trae las secciones del home (Cómo funciona y Dónde estamos)',
    nav.links.length >= 2 && nav.links.every(l => l.href.startsWith('#')),
    JSON.stringify(nav.links.map(l => `${l.txt}:${l.href}`)));
  check('el texto de los enlaces es claro sobre el vídeo oscuro',
    nav.links.every(l => luminancia(aRgb(l.color)) >= 0.35),
    JSON.stringify(nav.links.map(l => l.color)));
  check('la navbar del home no repite el CTA (el botón vive en la oferta)',
    nav.ctaNav === false);
  check('la navbar conserva el logo y el logo vuelve al home',
    nav.logo && nav.marcaHref === '/', `${nav.logo} -> ${nav.marcaHref}`);

  /* ---------- 6. La costura home -> tienda ---------- */
  const enlaces = await page.evaluate(() => ({
    cta: document.querySelector('.home .btn-primario').getAttribute('href'),
    ctaTxt: document.querySelector('.home .btn-primario').textContent.trim(),
    botones: document.querySelectorAll('.home .acciones .btn').length,
    direccion: !!document.querySelector('.home .ubicacion'),
    riel: !!document.querySelector('.home-riel'),
    footer: !!document.querySelector('footer'),
    gatillo: !!document.querySelector('.panel-gatillo'),
  }));
  check('la oferta tiene un solo botón: Ir a la tienda',
    enlaces.botones === 1 && enlaces.cta === '/tienda/' && /Ir a la tienda/.test(enlaces.ctaTxt),
    `${enlaces.botones} botón -> ${enlaces.cta}`);
  check('el home no repite la dirección: la oferta va al grano',
    enlaces.direccion === false, String(enlaces.direccion));
  check('sin franja de categorías en el home', enlaces.riel === false);
  check('el home sí lleva el pie: las secciones informativas viven acá',
    enlaces.footer === true);
  check('el home no lleva gatillo flotante del carrito', enlaces.gatillo === false);

  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    page.click('.home .btn-primario'),
  ]);
  const tras = await page.evaluate(() => ({
    url: location.pathname + location.hash,
    tablero: !!document.querySelector('.tablero'),
    precios: !!document.querySelector('.precios'),
    footer: !!document.querySelector('footer'),
    navLinks: Array.from(document.querySelectorAll('.rotulo-nav a')).map(a => a.getAttribute('href')),
    logoCargado: (() => { const i = document.querySelector('.marca img'); return !!i && i.naturalWidth > 0; })(),
  }));
  check('al entrar por el CTA se llega a la tienda con sus precios',
    tras.url.startsWith('/tienda') && tras.precios, tras.url);
  check('la tienda no repite la portada del home', tras.tablero === false);
  check('la tienda sí conserva su footer', tras.footer === true);
  check('la navbar de la tienda sólo ofrece volver al home',
    tras.navLinks.length === 1 && tras.navLinks[0] === '/',
    JSON.stringify(tras.navLinks));
  check('el logo absoluto carga en /tienda (antes era un 404 en ruta anidada)',
    tras.logoCargado === true);

  const navTienda = await page.evaluate(() => {
    const cs = getComputedStyle(document.querySelector('.rotulo'));
    return { bg: cs.backgroundColor, blur: cs.backdropFilter || cs.webkitBackdropFilter || '' };
  });
  check('la navbar de la tienda es de cristal claro sobre el papel',
    alfaDe(navTienda.bg) < 1 && /blur/.test(navTienda.blur),
    `${navTienda.bg} / ${navTienda.blur}`);

  const cargador = await page.evaluate(() => {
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

  /* ---------- 7. Movimiento reducido ---------- */
  const ctxRM = await browser.newContext({ reducedMotion: 'reduce' });
  const pRM = await ctxRM.newPage();
  await pRM.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  const rm = await pRM.evaluate(() => {
    const vid = document.getElementById('homeVideo');
    return {
      display: vid ? getComputedStyle(vid).display : 'AUSENTE',
      h1: !!document.querySelector('.home h1'),
      cargador: !!document.getElementById('cargador'),
    };
  });
  check('con movimiento reducido no se reproduce el vídeo y el home sigue legible',
    rm.display === 'none' && rm.h1 && rm.cargador === false, JSON.stringify(rm));
  await ctxRM.close();

  /* ---------- 8. Móvil ---------- */
  const ctxMovil = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pMovil = await ctxMovil.newPage();
  const rotosMovil = [];
  pMovil.on('response', r => { if (r.status() >= 400) rotosMovil.push(`${r.status()} ${r.url()}`); });
  await pMovil.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  const movil = await pMovil.evaluate(() => {
    const btn = document.querySelector('.home .btn-primario');
    const fila = document.querySelector('.home .acciones');
    const pill = document.querySelector('.rotulo-nav');
    return {
      desborde: document.documentElement.scrollWidth - window.innerWidth,
      btnAncho: Math.round(btn.getBoundingClientRect().width),
      filaAncho: Math.round(fila.getBoundingClientRect().width),
      pillOculto: !pill || getComputedStyle(pill).display === 'none',
      logo: !!document.querySelector('.marca img'),
      h1: !!document.querySelector('.home h1'),
      homeAlto: Math.round(document.querySelector('.home').getBoundingClientRect().height),
      scroll: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
    };
  });
  check('en móvil no hay desborde horizontal', movil.desborde <= 1, `${movil.desborde}px`);
  check('en móvil el CTA ocupa todo el ancho de su fila (target grande)',
    movil.btnAncho >= movil.filaAncho - 2 && movil.btnAncho >= 240,
    `${movil.btnAncho}/${movil.filaAncho}`);
  check('en móvil el pill de enlaces se oculta y quedan logo y oferta',
    movil.pillOculto && movil.logo && movil.h1, JSON.stringify(movil));
  check('en móvil la portada sigue en pantalla sin scroll',
    movil.homeAlto <= movil.viewport + 2, `portada=${movil.homeAlto} / viewport=${movil.viewport}`);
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
