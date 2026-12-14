// Tablero denso: crea un tablero de 5 secciones con 48 notas y votos, y hace capturas en escritorio y móvil.
// Uso: `npm run dev` en otra terminal y luego `node tests/dense.cjs [prefijo]`.
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787';
const OUT = process.env.SHOTS_DIR || path.join(__dirname, '..', 'test-results');
const PREFIX = process.argv[2] || 'denso';
fs.mkdirSync(OUT, { recursive: true });

const rid = () => crypto.randomBytes(12).toString('base64url');

const COLUMNS = [
  { title: 'Compromisos', notes: ['Participar en las mesas de trabajo del sector', 'Capacidad de innovación con evidencias sólidas', 'Organización incluyente y respetuosa de la diversidad', 'Nuevos negocios en energía', 'Revisar acuerdos con proveedores'] },
  { title: 'Promesa de valor', notes: ['Fortalecer la gestión de proyectos', 'Planes tácticos alineados a cada asunto', 'Fortalecer la gestión de activos', 'Cumplir con calidad, oportunidad y costo', 'Planes de activos alineados con la estrategia', 'Desarrollo ágil por oleadas', 'Implementación de operación avanzada', 'Capacidades y competencias del equipo para el próximo ciclo', 'Operación y mantenimiento 4.0', 'Nueva herramienta para documentar procesos', 'Intervenciones en áreas y procesos clave', 'Seguridad y salud para trabajadores y contratistas', 'Prácticas para reconocer los comportamientos asociados a las capacidades', 'Incorporar la estrategia a los procesos'] },
  { title: 'Cambio climático', notes: ['Sedes y subestaciones verdes', 'Teletrabajo', 'Programa En Movimiento', 'Líneas sostenibles', 'Conexión con el territorio', 'Corredores de transmisión', 'Gestión integral del cambio climático', 'Control de emisiones de gases', 'Almacenamiento de energía', 'Transformación digital', 'Proyecto Mercurio'] },
  { title: 'Impacto ambiental', notes: ['Sedes y subestaciones verdes', 'Líneas sostenibles', 'Implementación de líneas sostenibles', 'Teletrabajo', 'Gestión de proyectos', 'Programa En Movimiento', 'Franjas de servidumbre sostenibles', 'Correos sin papel'] },
  { title: 'Biodiversidad', notes: ['Líneas sostenibles', 'Portafolio de compensaciones bióticas', 'Conexión con el territorio', 'Sedes y subestaciones verdes', 'Compensación de emisiones: un indicador que exige gestión en agua, energía y residuos', 'Corredores biológicos', 'Viveros comunitarios', 'Monitoreo de fauna', 'Alianzas con universidades', 'Restauración de riberas'] }
];

async function seed() {
  const colors = ['sky', 'mint', 'yellow', 'lavender', 'peach'];
  const res = await fetch(`${BASE}/api/boards`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Iniciativas por asunto material',
      template: 'blank',
      lang: 'es',
      columns: COLUMNS.map((c, i) => ({ title: c.title, color: colors[i] }))
    })
  });
  if (!res.ok) throw new Error(`crear: ${res.status} ${await res.text()}`);
  const b = await res.json();
  const ws = new WebSocket(`${BASE.replace('http', 'ws')}/api/boards/${b.id}/ws`);
  let state;
  const waitState = () => new Promise((r) => { const f = (e) => { const m = JSON.parse(e.data); if (m.type === 'state') { state = m.board ?? m.view ?? m; ws.removeEventListener('message', f); r(); } }; ws.addEventListener('message', f); });
  await new Promise((r) => ws.addEventListener('open', r));
  const first = waitState();
  ws.send(JSON.stringify({ type: 'hello', key: b.facilitatorKey, pid: rid(), name: 'Ana' }));
  await first;
  const cols = (state.columns ?? state.board?.columns);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let total = 0;
  const ids = [];
  for (let i = 0; i < COLUMNS.length; i++) {
    for (const text of COLUMNS[i].notes) {
      const id = rid();
      ids.push(id);
      ws.send(JSON.stringify({ type: 'op', opId: rid(), op: { t: 'addNote', id, columnId: cols[i].id, text } }));
      total++;
      await sleep(120);
    }
  }
  for (const id of ids.filter((_, i) => i % 3 === 0).slice(0, 5)) {
    ws.send(JSON.stringify({ type: 'op', opId: rid(), op: { t: 'vote', id, on: true } }));
    await sleep(120);
  }
  await sleep(500);
  ws.close();
  console.log(`tablero ${b.id} con ${total} notas`);
  return { ...b, total };
}

(async () => {
  const b = await seed();
  const url = `${BASE}/b/${b.id}#k=${b.editKey}`;
  const browser = await chromium.launch();
  for (const [name, opts] of [
    ['escritorio', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
    ['movil', { ...devices['iPhone 13'] }]
  ]) {
    const ctx = await browser.newContext({ ...opts, locale: 'es-ES', bypassCSP: true, colorScheme: process.env.DARK ? 'dark' : 'light' });
    await ctx.addInitScript(() => localStorage.setItem('ronda:lastName', JSON.stringify('Bea')));
    const p = await ctx.newPage();
    await p.goto(url);
    const join = p.getByRole('button', { name: /Entrar|Unirme|Continuar/ });
    await p.waitForTimeout(1200);
    if (await join.isVisible().catch(() => false)) {
      const nameInput = p.getByRole('textbox').first();
      if (await nameInput.isVisible().catch(() => false)) await nameInput.fill('Bea');
      await join.click();
    }
    await p.locator('[data-note-id]').first().waitFor();
    await p.waitForTimeout(600);
    const visible = await p.evaluate(() =>
      [...document.querySelectorAll('[data-note-id]')].filter((n) => {
        const r = n.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
      }).length
    );
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    console.log(`${name}: ${visible} notas enteras a la vista; desbordamiento horizontal: ${overflow}`);
    await p.screenshot({ path: path.join(OUT, `${PREFIX}-${name}.png`) });
    if (process.env.NEW_NOTE) {
      await p.getByRole('button', { name: 'Añadir nota en Compromisos' }).click();
      await p.keyboard.type('Medir el avance cada trimestre');
      await p.waitForTimeout(200);
      await p.screenshot({ path: path.join(OUT, `${PREFIX}-${name}-nueva.png`) });
      await p.keyboard.press('Escape');
    }
    if (name === 'movil') {
      await p.evaluate(() => scrollTo(0, document.querySelectorAll('section[data-column]')[1].offsetTop - 130));
      await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(OUT, `${PREFIX}-${name}-desplazado.png`) });
    }
    if (name === 'escritorio' && process.env.NAV) {
      const texts = async () => p.evaluate(() => document.activeElement?.querySelector('.text')?.textContent);
      await p.locator('[data-note-id]').first().focus();
      await p.keyboard.press('ArrowRight');
      const r = await texts();
      await p.keyboard.press('ArrowDown');
      const d = await texts();
      console.log(`flechas: derecha → "${r}", abajo → "${d}"`);
      await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js', { paths: [path.join(__dirname, '..')] }) });
      const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.length}`));
      console.log('axe:', v.length ? v.join(', ') : 'sin infracciones');
    }
    await ctx.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
