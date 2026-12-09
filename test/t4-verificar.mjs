/* Verificación T4: estilos de la referencia + transición de apertura
   en ambos sentidos (home ↔ tienda). Sale con código !=0 si algo falla. */
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:4321';
const RM = 'C:/Users/AMD/AppData/Local/Temp';
let fallos = 0;
const ok = (nombre, cond, detalle) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${nombre} -> ${detalle ?? ''}`);
  if (!cond) fallos++;
};

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errores = [];
page.on('pageerror', e => errores.push(e.message));

/* ---------- 1. HOME: cargador de apertura al entrar ---------- */
await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
const c0 = await page.evaluate(() => ({
  tiene: !!document.getElementById('cargador'),
  clase: document.documentElement.className,
  display: document.getElementById('cargador')
    ? getComputedStyle(document.getElementById('cargador')).display : 'n/a',
}));
ok('home: el cargador existe y se activa antes del primer pintado',
  c0.tiene && c0.clase.includes('cargando') && c0.display === 'block',
  JSON.stringify(c0));

await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
ok('home: el cargador se retira solo', true, 'retirado');

/* Estilos computados del home contra la referencia */
const home = await page.evaluate(() => {
  const cs = el => el ? getComputedStyle(el) : null;
  const body = cs(document.body);
  const h1 = cs(document.querySelector('.home h1'));
  const rot = cs(document.querySelector('.rotulo'));
  return {
    bodyFuente: body.fontFamily, bodyTam: body.fontSize, bodyFondo: body.backgroundColor,
    h1Fuente: h1.fontFamily, h1Tam: h1.fontSize,
    rotFondo: rot.backgroundColor, rotBorde: rot.borderBottomWidth + ' ' + rot.borderBottomColor,
  };
});
ok('home: cuerpo en Inter 15px', /Inter/.test(home.bodyFuente) && home.bodyTam === '15px',
  `${home.bodyFuente.split(',')[0]} ${home.bodyTam}`);
ok('home: fondo de página #F1F8F3 (ref --bg)', home.bodyFondo === 'rgb(241, 248, 243)', home.bodyFondo);
ok('home: h1 en Anton', /Anton/.test(home.h1Fuente), home.h1Fuente.split(',')[0]);
ok('home: rótulo en variante film (transparente sobre el vídeo)',
  home.rotFondo === 'rgba(0, 0, 0, 0)', home.rotFondo);

await page.screenshot({ path: `${RM}/t4-home.png` });

/* ---------- 2. HOME → TIENDA: la apertura también juega ---------- */
const t1 = Date.now();
await page.click('a[href="/tienda/"]');
await page.waitForFunction(() => document.documentElement.className.includes('cargando'),
  null, { timeout: 3000 }).catch(() => {});
const enTransito = await page.evaluate(() => ({
  url: location.pathname,
  clase: document.documentElement.className,
  puertas: !!document.getElementById('cargador'),
}));
const ms1 = Date.now() - t1;
ok('home → tienda: la apertura se activa en la navegación',
  enTransito.url.includes('tienda') && enTransito.puertas,
  JSON.stringify(enTransito));
await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
const ms1total = Date.now() - t1;
ok('home → tienda: termina suave (< 4 s incluida la navegación)', ms1total < 4000,
  `${ms1total} ms (pintado+puertas)`);

/* ---------- 3. TIENDA: estilos de la tarjeta vs referencia ---------- */
const tienda = await page.evaluate(() => {
  const cs = el => el ? getComputedStyle(el) : null;
  const tarjeta = document.querySelector('.etiqueta');
  const precio = cs(document.querySelector('.et-precio'));
  const cat = cs(document.querySelector('.et-cat'));
  const nom = cs(document.querySelector('.et-nom'));
  const btn = cs(document.querySelector('.agregar'));
  /* El primer chip está activo (pressed = verde, ref .chip.on): el
     inactivo es el que debe ser píldora --m. */
  const chips = [...document.querySelectorAll('.filtro')];
  const chipOff = cs(chips.find(c => c.getAttribute('aria-pressed') !== 'true'));
  const chipOn = cs(chips.find(c => c.getAttribute('aria-pressed') === 'true'));
  const rot = cs(document.querySelector('.rotulo'));
  const buscador = cs(document.querySelector('.buscador-campo'));
  const t = tarjeta ? cs(tarjeta) : null;
  return {
    tarjetaFondo: t?.backgroundColor, tarjetaRadio: t?.borderRadius,
    precioFuente: precio?.fontFamily, precioTam: parseFloat(precio?.fontSize || 0),
    precioColor: precio?.color,
    catFuente: cat?.fontFamily, nomFuente: nom?.fontFamily,
    btnRadio: btn?.borderRadius, btnBg: btn?.backgroundColor, btnTam: btn?.minHeight,
    rotFondo: rot?.backgroundColor, rotBorde: rot?.borderBottomWidth + ' ' + rot?.borderBottomColor,
    chipOffRadio: chipOff?.borderRadius, chipOffBg: chipOff?.backgroundColor,
    chipOnBg: chipOn?.backgroundColor,
    buscadorRadio: buscador?.borderRadius, buscadorFondo: buscador?.backgroundColor,
    riel: !!document.querySelector('.etiqueta') &&
      getComputedStyle(document.querySelector('.etiqueta'), '::before').backgroundImage.includes('gradient'),
  };
});
ok('tienda: tarjeta en papel #FFF8E6 (ref --pa)', tienda.tarjetaFondo === 'rgb(255, 248, 230)',
  tienda.tarjetaFondo);
ok('tienda: tarjeta con radio 6px (ref .t)', tienda.tarjetaRadio === '6px', tienda.tarjetaRadio);
ok('tienda: precio en Barlow Condensed ≥32px', /Barlow Condensed/.test(tienda.precioFuente)
  && tienda.precioTam >= 32, `${tienda.precioFuente.split(',')[0]} ${tienda.precioTam}px`);
ok('tienda: precio en verde #1F6B3A (ref --g)', tienda.precioColor === 'rgb(31, 107, 58)',
  tienda.precioColor);
ok('tienda: categoría en IBM Plex Mono', /IBM Plex Mono/.test(tienda.catFuente),
  tienda.catFuente.split(',')[0]);
ok('tienda: nombre en Barlow Condensed', /Barlow Condensed/.test(tienda.nomFuente),
  tienda.nomFuente.split(',')[0]);
ok('tienda: botón radio 10px verde (ref .bt.f)', tienda.btnRadio === '10px'
  && tienda.btnBg === 'rgb(31, 107, 58)', `${tienda.btnRadio} / ${tienda.btnBg}`);
ok('tienda: cabecera blanca sólida con regla 1px (ref .hd)',
  tienda.rotFondo === 'rgb(255, 255, 255)' && tienda.rotBorde.startsWith('1px'),
  `${tienda.rotFondo} / ${tienda.rotBorde}`);
ok('tienda: chips píldora (ref .chip) y activo en verde (ref .chip.on)',
  tienda.chipOffRadio === '999px' && tienda.chipOffBg === 'rgb(232, 243, 234)'
  && tienda.chipOnBg === 'rgb(31, 107, 58)',
  `off:${tienda.chipOffRadio}/${tienda.chipOffBg} on:${tienda.chipOnBg}`);
ok('tienda: buscador píldora (ref .sr input)', tienda.buscadorRadio === '999px'
  && tienda.buscadorFondo === 'rgb(232, 243, 234)', `${tienda.buscadorRadio} / ${tienda.buscadorFondo}`);
ok('tienda: cada ticket cuelga de su pieza de riel', tienda.riel, String(tienda.riel));

await page.screenshot({ path: `${RM}/t4-tienda.png` });

/* ---------- 4. TIENDA → HOME: la apertura también juega ---------- */
await page.click('a[href="/"]');
await page.waitForFunction(() => document.documentElement.className.includes('cargando'),
  null, { timeout: 3000 }).catch(() => {});
const vuelta = await page.evaluate(() => ({
  url: location.pathname, puertas: !!document.getElementById('cargador'),
}));
ok('tienda → home: la apertura se activa en la navegación',
  vuelta.url === '/' && vuelta.puertas, JSON.stringify(vuelta));
await page.waitForFunction(() => !document.getElementById('cargador'), null, { timeout: 9000 });
ok('tienda → home: termina suave', true, 'retirado');

/* ---------- 5. FACTURA: papel + tipografías ---------- */
await page.goto(`${BASE}/factura/`, { waitUntil: 'domcontentloaded' }).catch(() => {});
await page.waitForTimeout(600);
const factura = await page.evaluate(() => {
  const vacia = document.querySelector('.factura-vacia, .factura-hoja');
  const cs = vacia ? getComputedStyle(vacia) : null;
  return { fondo: cs?.backgroundColor, radio: cs?.borderRadius };
});
ok('factura: hoja en papel con radio 10px (ref .md)',
  factura.fondo === 'rgb(255, 248, 230)' && factura.radio === '10px',
  `${factura.fondo} / ${factura.radio}`);

/* ---------- 6. Movimiento reducido: sin cargador ---------- */
const ctxRM = await b.newContext({ reducedMotion: 'reduce' });
const pRM = await ctxRM.newPage();
await pRM.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
const rm = await pRM.evaluate(() => {
  const c = document.getElementById('cargador');
  return { display: c ? getComputedStyle(c).display : 'ausente',
           clase: document.documentElement.className };
});
ok('movimiento reducido: sin cargador en el home',
  (rm.display === 'none' || rm.display === 'ausente') && !rm.clase.includes('cargando'),
  JSON.stringify(rm));
await ctxRM.close();

ok('sin excepciones de JavaScript', errores.length === 0, errores.join(' | ') || 'ninguna');

await b.close();
console.log(fallos === 0 ? '\nTODO OK' : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
