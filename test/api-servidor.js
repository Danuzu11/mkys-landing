/* Contrato del SERVIDOR: levanta el build real (dist/server/entry.mjs)
   contra un Supabase simulado en red y pina el comportamiento que la suite
   de navegador no puede ver: el precio lo calcula el servidor, el 429
   anti-script usa el último salto del X-Forwarded-For, la foto se valida,
   el stock se exige agregado y dist/client no arrastra credenciales.
   No toca el proyecto real: el mock vive en este proceso. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const CATALOGO = require('../src/data/catalogo.json');
const TASA = 932;

/* Contrato de formato del mensaje (S12): los renglones son
   `• <etiqueta><relleno><cifra>` con la cifra arrancando SIEMPRE en la
   columna 34 (2 de «• » + 32 de etiqueta). El relleno es espacio duro
   (U+00A0): WhatsApp/HTML colapsa los espacios seguidos y la columna se
   caería. Espejo de src/lib/pedido.ts (`ANCHO_ETIQUETA`). */
const COL_ETIQUETA = 32;
const COL_CIFRA = COL_ETIQUETA + 2;
const RELL = '\u00a0';

const UUID_OK = '7a9e4d12-5c3b-4e8f-9a1b-2d6c8e0f4a71';
const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const resultados = [];
function check(nombre, cond, detalle) {
  resultados.push({ nombre, ok: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${nombre}  -> ${detalle}`);
}

function libre() {
  return new Promise((resolver) => {
    const s = http.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolver(port));
    });
  });
}

/* ---- Supabase simulado: catálogo, storage y transacciones ---- */
function mockSupabase() {
  const subidos = new Set();
  const inserts = [];      // cuerpo de cada POST /rest/v1/transacciones
  /* La tabla `productos` no existe todavía (el usuario la quitó: por ahora
     la validación de precios es contra el JSON del servidor). El test la
     apaga para probar el respaldo del endpoint. */
  const estado = { catalogoCaido: false };
  const servidor = http.createServer((req, res) => {
    let cuerpo = '';
    req.on('data', (d) => { cuerpo += d; });
    req.on('end', () => {
      const enviar = (estado, obj) => {
        res.writeHead(estado, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(obj));
      };
      if (req.method === 'GET' && req.url.startsWith('/rest/v1/productos')) {
        if (estado.catalogoCaido) {
          return enviar(404, { code: 'PGRST205',
            message: 'relation "public.productos" does not exist' });
        }
        return enviar(200, CATALOGO.productos);
      }
      if (req.method === 'POST' && req.url.startsWith('/storage/v1/object/')) {
        const nombre = req.url.split('/').pop();
        if (subidos.has(nombre)) return enviar(409, { error: 'Duplicate', statusCode: '409' });
        subidos.add(nombre);
        return enviar(200, {});
      }
      if (req.method === 'POST' && req.url.startsWith('/rest/v1/transacciones')) {
        const fila = JSON.parse(cuerpo || '{}');
        if (inserts.some((f) => f.id === fila.id)) {
          return enviar(409, { code: '23505', message: 'duplicate key value' });
        }
        inserts.push(fila);
        return enviar(201, {});
      }
      if (req.method === 'POST' && req.url.startsWith('/functions/v1/factura')) {
        return enviar(404, { error: 'not found' });
      }
      return enviar(404, { error: 'ruta del mock no implementada: ' + req.url });
    });
  });
  return { servidor, subidos, inserts, estado };
}

function pedido(url, campos, archivo, xff) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.append(k, v);
  if (archivo) fd.append('captura', archivo);
  return fetch(url, {
    method: 'POST',
    headers: { 'X-Forwarded-For': xff },
    body: fd,
  });
}

async function main() {
  /* Guardia de frescura: si src/ es más nuevo que el build, este test
     estaría mintiendo contra un dist viejo (hallazgo R3-STALE-DIST). */
  {
    const entrada = path.join(RAIZ, 'dist', 'server', 'entry.mjs');
    if (!fs.existsSync(entrada)) {
      console.error('ERROR: no hay build. Ejecuta antes: npm run build');
      process.exit(2);
    }
    const build = fs.statSync(entrada).mtimeMs;
    let masNuevo = 0;
    let quien = '';
    const caminar = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { caminar(p); continue; }
        if (!/\.(ts|tsx|astro|mjs)$/.test(e.name)) continue;
        const t = fs.statSync(p).mtimeMs;
        if (t > masNuevo) { masNuevo = t; quien = p; }
      }
    };
    caminar(path.join(RAIZ, 'src'));
    const cfgMjs = fs.statSync(path.join(RAIZ, 'astro.config.mjs')).mtimeMs;
    if (cfgMjs > masNuevo) { masNuevo = cfgMjs; quien = 'astro.config.mjs'; }
    check('el build es más nuevo que src/ (sin dist viejo)',
      masNuevo <= build,
      masNuevo <= build ? 'entry.mjs vigente' : `desactualizado: ${path.relative(RAIZ, quien)}`);
    if (masNuevo > build) {
      console.error('Corre "npm run build" antes de test:api.');
      process.exit(1);
    }
  }

  const mock = mockSupabase();
  await new Promise((r) => mock.servidor.listen(0, '127.0.0.1', r));
  const mockUrl = `http://127.0.0.1:${mock.servidor.address().port}`;
  const puerto = await libre();

  const servidor = spawn(process.execPath, ['dist/server/entry.mjs'], {
    cwd: RAIZ,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(puerto),
      PUBLIC_SUPABASE_URL: mockUrl,
      PUBLIC_SUPABASE_ANON_KEY: 'clave-de-prueba',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  servidor.stdout.on('data', (d) => { log += d; });
  servidor.stderr.on('data', (d) => { log += d; });

  const api = `http://127.0.0.1:${puerto}/api`;

  try {
    let listo = false;
    for (let i = 0; i < 80 && !listo; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${puerto}/`);
        listo = r.ok;
      } catch { /* aún no */ }
      if (!listo) await new Promise((r) => setTimeout(r, 250));
    }
    if (!listo) throw new Error(`el servidor no arrancó:\n${log}`);

    /* 1. S2 — el precio lo calcula el servidor: un total_bs manipulado
          en el FormData se ignora y la fila guardada lleva el total de
          la tabla. */
    {
      const r = await pedido(`${api}/pedido`, {
        id: UUID_OK,
        nombre: 'Prueba T6',
        direccion: '',
        nota: '',
        telefono: '0412 123 4567',
        entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
        total_bs: '999999',           // el ataque clásico: se ignora
        tasa_usd: '1',
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '20.0.0.1');
      const b = await r.json();
      const fila = mock.inserts.find((f) => f.id === UUID_OK);
      check('el total_bs manipulado se ignora (servidor calcula 8388)',
        r.status === 200 && b.totalBs === 8388 && fila && fila.total_bs === 8388,
        `status=${r.status} totalBs=${b.totalBs} fila=${fila && fila.total_bs}`);
      /* Pin del mensaje REAL (no del espejo del suite de navegador):
         si cambia el formato de src/lib/whatsapp.ts, falla acá — TASA
         se usa de verdad (hallazgos R3-MOCK-MIRROR / R2-DEAD-TASA). */
      const etiqueta = '1 kg de Carne molida de res';
      const esperado = [
        '*Bodegón MYKS — Pedido*',
        '',
        '*CARNES*',
        `• ${etiqueta}${RELL.repeat(COL_ETIQUETA - etiqueta.length)}Bs. 8.388`,
        '',
        '*Total: Bs. 8.388*',
        `Equivalente: US$ 9.00 (tasa ${TASA} Bs./US$)`,
        'Medios de pago: Cuenta 500000 · Banco Provincial · Cédula/RIF: V-19144828-2 · Número de teléfono: 0412558995',
        'Captura de pago: la adjunto en este chat.',
        '',
        'Entrega: Retiro en el local',
        'Cliente: Prueba T6',
        'Teléfono: 0412 123 4567',
        '',
        'Tu factura (con el estado de tu pedido):',
        b.link,
        '',
        'Pedido enviado desde la página.',
      ].join('\n');
      check('el mensaje REAL coincide exactamente con el formato esperado',
        typeof b.mensaje === 'string' && b.mensaje === esperado,
        b.mensaje === esperado ? 'idéntico' : `distinto:\n${b.mensaje}`);
      /* Contenido que el contrato transaccional no permite perder al
         reestructurar el mensaje (S12): link, tasa y total en Bs. */
      check('el mensaje lleva el link de factura que devuelve el servidor (S13)',
        typeof b.link === 'string' && b.link.includes(`/factura/?i=${UUID_OK}`)
          && b.mensaje.includes(b.link),
        `link=${b.link}`);
      check('el mensaje conserva la tasa y el total en Bs. (contrato S1)',
        b.mensaje.includes(`tasa ${TASA} Bs./US$`)
          && b.mensaje.includes('*Total: Bs. 8.388*')
          && b.mensaje.includes('Equivalente: US$ 9.00'),
        (b.mensaje.match(/Equivalente[\s\S]{0,40}/) || ['sin equivalente'])[0]);
      const renglon = String(b.mensaje).split('\n').find(l => l.startsWith('• ')) || '';
      check('la cifra del renglón arranca en la columna fija (S12)',
        renglon.startsWith(`• ${etiqueta}`) && renglon.lastIndexOf('Bs. ') === COL_CIFRA,
        JSON.stringify(renglon));
      /* S2: el teléfono viaja del formulario a la fila insertada. */
      check('el teléfono del formulario queda guardado en la fila (S2)',
        !!fila && fila.telefono === '0412 123 4567',
        `fila=${fila && fila.telefono}`);
    }

    /* 1b. S2 — el teléfono es un dato EXIGIDO del pedido: sin el campo,
          con menos de 7 dígitos o con caracteres fuera del formato
          (dígitos, espacios, +, - y paréntesis) no pasa, y ningún
          rechazo inserta fila. */
    {
      const casos = [
        { id: '2b7c9d40-5a1e-4c3b-9f21-9a6d0e7b3c11', extra: {},
          nombreCaso: 'sin el campo' },
        { id: '3c8d0e51-6b2f-4d4c-8a32-ab7e1f8c4d22', extra: { telefono: '0412 12' },
          nombreCaso: 'con 6 dígitos' },
        { id: '4d9e1f62-7c3a-4e5d-9b43-bc8f2a9d5e33', extra: { telefono: 'llama al 04121234567' },
          nombreCaso: 'con letras' },
      ];
      const rechazos = [];
      for (let i = 0; i < casos.length; i++) {
        const { id, extra, nombreCaso } = casos[i];
        const r = await pedido(`${api}/pedido`, {
          id,
          nombre: 'Prueba T6',
          entrega: 'retiro',
          items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
          ...extra,
        }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), `20.0.1.${i + 1}`);
        const b = await r.json();
        rechazos.push(`teléfono ${nombreCaso}: status=${r.status} motivo=${b.motivo}`);
        check(`teléfono ${nombreCaso} -> 400 motivo telefono (S2)`,
          r.status === 400 && b.motivo === 'telefono',
          `status=${r.status} motivo=${b.motivo}`);
      }
      const filas = casos.filter(c => mock.inserts.some(f => f.id === c.id));
      check('ningún pedido con teléfono inválido insertó fila (S2)',
        filas.length === 0, `filas=${filas.length}`);
    }

    /* 2. Idempotencia en el servidor: el mismo uuid otra vez no duplica
          la fila (el mock responde 23505 como PostgREST). */
    {
      const antes = mock.inserts.filter((f) => f.id === UUID_OK).length;
      const r = await pedido(`${api}/pedido`, {
        id: UUID_OK,
        nombre: 'Prueba T6',
        telefono: '0412 123 4567',
        entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '20.0.0.2');
      const b = await r.json();
      const despues = mock.inserts.filter((f) => f.id === UUID_OK).length;
      check('el reintento responde ok:true sin duplicar la fila',
        r.status === 200 && b.ok === true && antes === despues && despues === 1,
        `status=${r.status} filas=${despues}`);
    }

    /* 3. S5 — rate limit: presupuesto EXACTO de 10 por minuto por el
          ÚLTIMO salto del X-Forwarded-For. El primer salto (spoofeable)
          no cambia nada: misma IP final con primer salto distinto sigue
          bloqueada; una IP final distinta tiene su propio cubo sano. */
    {
      const estados = [];
      for (let i = 0; i < 10; i++) {
        const r = await fetch(`${api}/pedido`, {
          method: 'POST',
          headers: { 'X-Forwarded-For': '1.2.3.4, 30.0.0.1' },
          body: '',
        });
        estados.push(r.status);
      }
      const once = await fetch(`${api}/pedido`, {
        method: 'POST',
        headers: { 'X-Forwarded-For': '1.2.3.4, 30.0.0.1' },
        body: '',
      });
      const otroPrimerSalto = await fetch(`${api}/pedido`, {
        method: 'POST',
        headers: { 'X-Forwarded-For': '9.9.9.9, 30.0.0.1' },
        body: '',
      });
      const otroUltimoSalto = await fetch(`${api}/pedido`, {
        method: 'POST',
        headers: { 'X-Forwarded-For': '1.2.3.4, 30.0.0.2' },
        body: '',
      });
      check('las primeras 10 pasan (presupuesto exacto)',
        estados.length === 10 && estados.every((s) => s !== 429),
        estados.join(','));
      check('la 11ª con el mismo último salto -> 429',
        once.status === 429, `status=${once.status}`);
      check('un primer salto falsificado NO cambia el presupuesto (30.0.0.1 sigue bloqueada)',
        otroPrimerSalto.status === 429, `status=${otroPrimerSalto.status}`);
      check('otra IP final abre su propio cubo sano (respuesta 400, no un 5xx)',
        otroUltimoSalto.status === 400, `status=${otroUltimoSalto.status}`);
    }

    /* 4. Foto inválida: tipo fuera de la lista, cuerpo sobre el tope del
          Content-Length (413 ANTES de parsear) y archivo sobre el tope de
          archivo (400 después de parsear). */
    {
      const r1 = await pedido(`${api}/pedido`, {
        id: '5f2b8c33-6d4e-4a91-8b7c-3e1f5a9d0c22',
        nombre: 'Prueba T6', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
      }, new File(['hola'], 'nota.txt', { type: 'text/plain' }), '40.0.0.1');
      const b1 = await r1.json();
      const grande = new File([Buffer.alloc(11 * 1024 * 1024)], 'g.png', { type: 'image/png' });
      const r2 = await pedido(`${api}/pedido`, {
        id: '6c3d9a44-7e5f-4b02-9c8d-4f2a6b1e3d55',
        nombre: 'Prueba T6', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
      }, grande, '40.0.0.2');
      const b2 = await r2.json();
      const mediano = new File([Buffer.alloc(10 * 1024 * 1024 + 512 * 1024)], 'm.png', { type: 'image/png' });
      const r3 = await pedido(`${api}/pedido`, {
        id: '7d4e0b55-8f6a-4c23-bd1e-5a3c9e0f6b44',
        nombre: 'Prueba T6', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
      }, mediano, '40.0.0.3');
      const b3 = await r3.json();
      check('archivo que no es imagen -> 400 motivo tipo',
        r1.status === 400 && b1.motivo === 'tipo', `status=${r1.status} motivo=${b1.motivo}`);
      check('cuerpo de 11 MB -> 413 ANTES de parsear (guarda de Content-Length)',
        r2.status === 413 && b2.motivo === 'peso', `status=${r2.status} motivo=${b2.motivo}`);
      check('archivo de 10.5 MB -> 400 motivo peso DESPUÉS de parsear',
        r3.status === 400 && b3.motivo === 'peso', `status=${r3.status} motivo=${b3.motivo}`);
    }

    /* 5. Stock agregado: por separado cada renglón de c3 (stock 3) pasa;
          juntos (2+2) no. */
    {
      const r = await pedido(`${api}/pedido`, {
        id: '8e5f1b66-9a7c-4d13-ae92-6b4d8f2c7e11',
        nombre: 'Prueba T6', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([
          { id: 'c3', modo: 'peso', valor: 2 },
          { id: 'c3', modo: 'peso', valor: 2 },
        ]),
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '50.0.0.1');
      const b = await r.json();
      check('dos renglones de c3 (2+2) contra stock 3 -> 400 stock agregado',
        r.status === 400 && b.motivo === 'stock',
        `status=${r.status} motivo=${b.motivo} msg=${b.msg || ''}`);
    }

    /* 5b. La tabla `productos` no existe todavía: el servidor no puede
          leerla, pero el pedido NO se cae en 502 — valida contra el JSON
          embebido (`src/data/catalogo.json`), que es lo mismo que pinta
          el front. La consulta al upstream se sigue haciendo primero, así
          que cuando vuelva la tabla manda la tabla. */
    {
      const id = 'b1f7d0c4-3a2e-4b96-8c11-2f5e6a7d8b90';
      mock.estado.catalogoCaido = true;
      const r = await pedido(`${api}/pedido`, {
        id,
        nombre: 'Prueba T6', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([{ id: 'c1', modo: 'peso', valor: 1 }]),
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '50.0.0.2');
      const b = await r.json();
      const fila = mock.inserts.find((f) => f.id === id);
      mock.estado.catalogoCaido = false;
      check('catálogo remoto caído -> el pedido sale con el JSON embebido (sin 502)',
        r.status === 200 && b.ok === true && fila && fila.total_bs === 8388,
        `status=${r.status} motivo=${b.motivo || 'ninguno'} total=${fila && fila.total_bs}`);
    }

    /* 6. S1 — el navegador no recibe credenciales: barrido de dist/client. */
    {
      const raiz = path.join(RAIZ, 'dist', 'client');
      const prohibidos = [
        /supabase\.co/, /eyJhbGciOiJIUzI1NiI/, /__MKYS/, /@supabase/, /sb_publishable/,
      ];
      const hallazgos = [];
      const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, e.name);
          if (e.isDirectory()) { walk(p); continue; }
          if (!/\.(html|js|mjs|css|json|map|txt)$/i.test(e.name)) continue;
          const t = fs.readFileSync(p, 'utf8');
          for (const re of prohibidos) {
            if (re.test(t)) hallazgos.push(`${path.relative(raiz, p)} :: ${re}`);
          }
        }
      };
      walk(raiz);
      check('dist/client sin credenciales ni rastros de Supabase (S1)',
        hallazgos.length === 0, hallazgos.length ? hallazgos.join(' | ') : '0 hallazgos');
    }

    /* 7. Chunked sin Content-Length -> 411 ANTES de parsear (CRITICAL
          R4-BODY-CHUNKED: el body chunked no trae CL y se colaba
          directo al formData()). Se manda a mano, en chunked puro. */
    {
      const estado = await new Promise((resolver) => {
        const req = http.request({
          host: '127.0.0.1', port: puerto, method: 'POST', path: '/api/pedido',
          headers: { 'Transfer-Encoding': 'chunked', 'X-Forwarded-For': '60.0.0.1' },
        }, (res) => {
          res.resume();
          res.on('end', () => resolver(res.statusCode));
        });
        req.on('error', () => resolver(0));
        req.write('pedazo-de-body-sin-content-length');
        req.end();
      });
      check('body chunked sin Content-Length -> 411 antes de parsear',
        estado === 411, `status=${estado}`);
    }

    /* 8. Origen: un Origin distinto del Host no llega ni a tocar el
          cuerpo (hallazgo R1-CROSS-ORIGIN-ORDER-POST). */
    {
      const rp = await fetch(`${api}/pedido`, {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'X-Forwarded-For': '60.0.0.2' },
        body: '',
      });
      const rf = await fetch(`${api}/factura`, {
        method: 'POST',
        headers: {
          Origin: 'https://evil.example',
          'Content-Type': 'application/json',
          'X-Forwarded-For': '60.0.0.3',
        },
        body: JSON.stringify({ id: UUID_OK }),
      });
      check('Origin distinto en /api/pedido -> 403 origen',
        rp.status === 403, `status=${rp.status}`);
      check('Origin distinto en /api/factura -> 403 origen',
        rf.status === 403, `status=${rf.status}`);
    }

    /* 9. Contrato de /api/factura — antes sin ninguna aserción
          (R3-ENDPOINTS-UNTESTED). */
    {
      const r1 = await fetch(`${api}/factura`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '60.0.0.4' },
        body: JSON.stringify({ id: 'no-uuid' }),
      });
      const b1 = await r1.json();
      const r2 = await fetch(`${api}/factura`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '60.0.0.5' },
        body: JSON.stringify({ id: '11111111-2222-4333-8444-555555555555' }),
      });
      const r3 = await fetch(`${api}/factura`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '60.0.0.6' },
        body: JSON.stringify({ id: UUID_OK, relleno: 'x'.repeat(8192) }),
      });
      check('factura con id que no es uuid -> 400 motivo id',
        r1.status === 400 && b1.motivo === 'id', `status=${r1.status} motivo=${b1.motivo}`);
      check('factura con uuid inexistente -> 404 (pase de la función simulada)',
        r2.status === 404, `status=${r2.status}`);
      check('factura con cuerpo de 8 KB -> 413 antes de parsear',
        r3.status === 413, `status=${r3.status}`);
    }

    /* 10. Sin credenciales: el endpoint responde el 500 documentado
           (sin-config), que es lo que DEPLOY.md promete. */
    {
      const puerto2 = await libre();
      const sinCfg = spawn(process.execPath, ['dist/server/entry.mjs'], {
        cwd: RAIZ,
        env: {
          ...process.env, HOST: '127.0.0.1', PORT: String(puerto2),
          PUBLIC_SUPABASE_URL: '', PUBLIC_SUPABASE_ANON_KEY: '',
        },
        stdio: ['ignore', 'ignore', 'ignore'],
      });
      try {
        let listo2 = false;
        for (let i = 0; i < 80 && !listo2; i++) {
          try {
            const r = await fetch(`http://127.0.0.1:${puerto2}/`);
            listo2 = r.ok;
          } catch { /* aún no */ }
          if (!listo2) await new Promise((r) => setTimeout(r, 250));
        }
        const r = await fetch(`http://127.0.0.1:${puerto2}/api/pedido`, {
          method: 'POST', body: '',
        });
        const b = await r.json();
        check('sin PUBLIC_* el endpoint responde 500 sin-config',
          r.status === 500 && b.motivo === 'sin-config',
          `status=${r.status} motivo=${b.motivo}`);
      } finally {
        sinCfg.kill();
      }
    }

    /* 11. Un Origin ajeno NO gasta presupuesto: el filtro va antes del
          límite (hallazgos R1-CROSS-ORIGIN-SPENDS-BUDGET / R3-ORIGIN-
          BUDGET / R4-RATE-BEFORE-ORIGIN). */
    {
      for (let i = 0; i < 11; i++) {
        await fetch(`${api}/pedido`, {
          method: 'POST',
          headers: { Origin: 'https://evil.example', 'X-Forwarded-For': '71.0.0.1' },
          body: '',
        });
      }
      const sano = await fetch(`${api}/pedido`, {
        method: 'POST',
        headers: { 'X-Forwarded-For': '71.0.0.1' },
        body: '',
      });
      check('11 cross-origin NO gastan presupuesto (la 12ª sin Origin sigue sana)',
        sano.status === 400, `status=${sano.status}`);
    }

    /* 12. Límite de /api/factura (60/min, documentado) y su guarda de
          cuerpo — antes sin ninguna aserción (R3-FACTURA-LIMIT-UNTESTED). */
    {
      const estados = [];
      for (let i = 0; i < 60; i++) {
        const r = await fetch(`${api}/factura`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '72.0.0.1' },
          body: JSON.stringify({ id: '11111111-2222-4333-8444-555555555555' }),
        });
        estados.push(r.status);
      }
      const once = await fetch(`${api}/factura`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '72.0.0.1' },
        body: JSON.stringify({ id: '11111111-2222-4333-8444-555555555555' }),
      });
      const sinCL = await new Promise((resolver) => {
        const req = http.request({
          host: '127.0.0.1', port: puerto, method: 'POST', path: '/api/factura',
          headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '72.0.0.2' },
        }, (res) => {
          res.resume();
          res.on('end', () => resolver(res.statusCode));
        });
        req.on('error', () => resolver(0));
        req.write('{"id":"x"}');
        req.end();
      });
      check('factura: las primeras 60 pasan el límite',
        estados.length === 60 && estados.every((s) => s !== 429), estados.join(','));
      check('factura: la 61ª -> 429',
        once.status === 429, `status=${once.status}`);
      check('factura sin Content-Length -> 411 antes de parsear',
        sinCL === 411, `status=${sinCL}`);
    }

    /* 13. Divergencia JSON↔DB: el id que el navegador conoce pero la
          tabla no -> 400 motivo producto (R3-CATALOG-DIVERGENCE). */
    {
      const r = await pedido(`${api}/pedido`, {
        id: '9d8e7f60-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
        nombre: 'Prueba T10', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([{ id: 'zzz', modo: 'peso', valor: 1 }]),
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '73.0.0.1');
      const b = await r.json();
      check('id que la base no conoce -> 400 motivo producto',
        r.status === 400 && b.motivo === 'producto',
        `status=${r.status} motivo=${b.motivo}`);
    }

    /* 14. S12 — el mensaje agrupa por categoría del catálogo: una sección
          por categoría en orden de aparición, línea en blanco ENTRE
          secciones, sin sección repetida (c2 vuelve a Carnes después de
          Bebidas) y todas las cifras — incluida la del modo monto, que va
          sin repetir el dinero — en la misma columna. */
    {
      const r = await pedido(`${api}/pedido`, {
        id: '3f6a1b7c-9d2e-4a58-b1c4-0e7f8a9b6c5d',
        nombre: 'Prueba S12', telefono: '0412 123 4567', entrega: 'retiro',
        items: JSON.stringify([
          { id: 'c1', modo: 'peso', valor: 1 },
          { id: 'v1', modo: 'unidad', valor: 2 },
          { id: 'b1', modo: 'unidad', valor: 1 },
          { id: 'c2', modo: 'peso', valor: 0.5 },
          { id: 'f1', modo: 'monto', valor: 500 },
        ]),
      }, new File([PNG_1x1], 'p.png', { type: 'image/png' }), '74.0.0.1');
      const b = await r.json();
      const lineas = String(b.mensaje || '').split('\n');
      const cabeceras = lineas.filter(l => /^\*[A-ZÁÉÍÓÚÑ ]+\*$/.test(l) && l !== '*Bodegón MYKS — Pedido*');
      check('secciones en el orden de aparición, sin repetir la categoría',
        r.status === 200
          && JSON.stringify(cabeceras)
            === JSON.stringify(['*CARNES*', '*VÍVERES*', '*BEBIDAS*', '*FIAMBRES*']),
        JSON.stringify(cabeceras));
      const blancos = cabeceras.every(h => {
        const i = lineas.indexOf(h);
        return i > 0 && lineas[i - 1] === '';
      });
      check('hay línea en blanco justo antes de cada sección (S12)',
        blancos, JSON.stringify(lineas.slice(0, 8)));
      const renglones = lineas.filter(l => l.startsWith('• '));
      const columnas = renglones.map(l => l.lastIndexOf('Bs. '));
      check('todos los renglones dejan la cifra en la columna 34 (S12)',
        renglones.length === 5 && columnas.every(c => c === COL_CIFRA),
        JSON.stringify(columnas));
      const monto = renglones.find(l => l.includes('0.05 kg')) || '';
      check('el renglón de modo monto lleva el dinero UNA sola vez, en su columna (S12)',
        monto.endsWith('Bs. 500') && monto.indexOf('Bs. 500') === monto.lastIndexOf('Bs. 500')
          && monto.lastIndexOf('Bs. 500') === COL_CIFRA,
        JSON.stringify(monto));
      check('el mensaje agrupado sigue en Bs. con su tasa y su link (S12/S13)',
        b.mensaje.includes('*Total: Bs. 18.143*')
          && b.mensaje.includes(`tasa ${TASA} Bs./US$`)
          && b.mensaje.includes(`/factura/?i=${b.id}`),
        (b.mensaje.match(/Total[^\n]*/) || ['sin total'])[0]);
    }
  } finally {
    servidor.kill();
    mock.servidor.close();
  }

  const fallos = resultados.filter((x) => !x.ok).length;
  console.log('='.repeat(60));
  if (fallos === 0) {
    console.log(`${resultados.length}/${resultados.length} comprobaciones de servidor OK`);
    process.exit(0);
  }
  console.log(`FALLOS: ${fallos} de ${resultados.length}`);
  process.exit(1);
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
