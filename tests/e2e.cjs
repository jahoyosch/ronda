// Prueba de extremo a extremo: facilitador en escritorio y participante en móvil, en tiempo real.
// Uso: `npm run dev` en otra terminal y luego `npm run e2e` (BASE_URL por defecto http://127.0.0.1:8787).
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787';
const SHOTS = process.env.SHOTS_DIR || path.join(__dirname, '..', 'test-results');
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0;
function check(cond, msg) {
  if (cond) console.log(`  ✓ ${msg}`);
  else {
    failures++;
    console.log(`  ✗ ${msg}`);
  }
}

async function axe(page, label) {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js', { paths: [path.join(__dirname, '..')] }) });
  const res = await page.evaluate(async () => {
    // eslint-disable-next-line no-undef
    const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] });
    return r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`);
  });
  check(res.length === 0, `axe sin infracciones WCAG en ${label}${res.length ? `\n      ${res.join('\n      ')}` : ''}`);
}

/** Arrastre táctil real: pulsación larga y movimiento con eventos de toque de Chrome. */
async function touchDrag(page, from, to) {
  const cdp = await page.context().newCDPSession(page);
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  const x0 = a.x + a.width / 2;
  const y0 = a.y + 12;
  const x1 = b.x + b.width / 2;
  const y1 = b.y + b.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  await page.waitForTimeout(500);
  for (let i = 1; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y: y0 + ((y1 - y0) * i) / 12 }]
    });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

(async () => {
  const browser = await chromium.launch();
  const fac = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-ES', bypassCSP: true });
  const mob = await browser.newContext({ ...devices['iPhone 13'], locale: 'es-ES', bypassCSP: true });
  const F = await fac.newPage();
  const M = await mob.newPage();
  for (const p of [F, M]) p.on('pageerror', (e) => check(false, `sin errores de JS: ${e.message}`));

  console.log('Crear y compartir');
  await F.goto(BASE);
  await axe(F, 'la portada');
  await F.screenshot({ path: `${SHOTS}/1-portada.png` });
  check((await F.getByRole('textbox', { name: /^Nombre de la columna/ }).count()) === 4, 'las columnas de la plantilla se ven y se editan antes de crear');
  await F.getByLabel('Nombre del tablero').fill('Retro del sprint 42');
  await F.getByRole('button', { name: 'Crear tablero' }).click();
  const share = F.getByRole('dialog', { name: 'Invita a tu equipo' });
  await share.waitFor();
  check(true, 'se abre "Invita a tu equipo" al crear');
  const editUrl = await share.getByLabel('Enlace de edición').inputValue();
  check(/\/b\/[\w-]{22}#k=[\w-]{22}$/.test(editUrl), 'el enlace de edición lleva una clave de 128 bits en el fragmento');
  check((await share.getByRole('img', { name: /QR/ }).count()) === 1, 'muestra el QR');
  check((await share.getByRole('heading', { name: 'Guarda tu enlace de facilitador' }).count()) === 1, 'avisa de guardar el enlace de facilitador');
  await share.getByRole('button', { name: 'Cerrar' }).click();
  await F.waitForTimeout(100);
  check((await F.evaluate(() => document.activeElement?.textContent?.trim() ?? '')).startsWith('Añadir nota en'), 'al cerrar "Invita a tu equipo" el foco va al "+" de la primera sección');
  check((await F.getByRole('dialog', { name: '¿Cómo te verán los demás?' }).count()) === 0 || !(await F.getByRole('dialog', { name: '¿Cómo te verán los demás?' }).isVisible()), 'quien crea el tablero entra directo, sin preguntarle el nombre');

  console.log('Unirse desde el móvil');
  await M.goto(editUrl.replace(/^https?:\/\/[^/]+/, BASE));
  await M.getByRole('dialog', { name: '¿Cómo te verán los demás?' }).waitFor();
  check((await M.locator('form.draft').count()) === 0, 'la hoja de entrada no deja ver ninguna nota a medio escribir detrás');
  await M.getByLabel('Tu nombre en este tablero').fill('Nuria A.');
  await M.getByRole('button', { name: 'Entrar al tablero' }).click();
  check((await M.locator('form.composer').count()) === 0, 'el móvil no tiene una caja fija para escribir que tape el tablero');
  await M.getByRole('button', { name: 'Añadir nota en Qué fue bien' }).click();
  const draft = M.locator('section[data-column]', { hasText: 'Qué fue bien' }).locator('form.draft textarea');
  check(await draft.evaluate((el) => el === document.activeElement), 'el "+" pone una nota en blanco dentro de la sección, lista para escribir');
  await M.keyboard.press('Escape');
  check((await M.locator('form.draft').count()) === 0, 'Escape quita la nota en blanco');
  await F.getByText('2 conectados').waitFor();
  check(true, 'presencia: el facilitador ve 2 conectados');

  // Añadir desde el móvil: "+" de la sección, escribir en la nota y "Añadir".
  async function mAdd(text) {
    const ta = M.locator('form.draft textarea');
    if (!(await ta.count())) await M.getByRole('button', { name: 'Añadir nota en Qué mejorar' }).click();
    await ta.fill(text);
    await M.locator('form.draft').getByRole('button', { name: 'Añadir', exact: true }).click();
  }

  console.log('Notas ocultas hasta revelar');
  await F.getByRole('button', { name: 'Ocultar notas' }).click();
  await M.getByRole('button', { name: /^Qué mejorar/ }).click();
  await mAdd('Las revisiones de código tardan más de 2 días');
  await M.getByText('Tu nota. Los demás la verán al revelar.').waitFor();
  await F.getByRole('article', { name: 'Nota oculta' }).waitFor();
  const facHtml = await F.content();
  check(!facHtml.includes('revisiones de código'), 'el texto de la nota oculta no llega al navegador del facilitador');
  await F.getByText(/1 nota sigue oculta/).waitFor();
  await F.getByRole('button', { name: 'Revelar notas' }).click();
  await F.getByText('Las revisiones de código tardan más de 2 días').waitFor();
  check(true, 'al revelar, el facilitador ve la nota');

  console.log('Votos limitados');
  await F.getByLabel('Nombre del tablero', { exact: true }).count(); // no-op
  for (const text of ['Demasiadas reuniones el lunes', 'El entorno de pruebas se cae']) {
    await mAdd(text);
  }
  await M.getByText('El entorno de pruebas se cae').waitFor();
  await M.getByRole('button', { name: /^Votar/ }).first().click();
  await F.getByRole('button', { name: 'Votar. 1 voto' }).waitFor();
  check(true, 'el voto del móvil llega al facilitador');
  await M.locator('.votes-pill').getByText('Te quedan 2 votos').waitFor({ state: 'attached' });
  check(true, 'el móvil ve "Te quedan 2 votos"');

  console.log('Acciones');
  await F.locator('section[data-column]', { hasText: 'Acciones' }).getByRole('button', { name: /^Añadir nota en/ }).click();
  await F.keyboard.type('Revisar PR en 24 h');
  await F.getByLabel('Responsable (opcional)').fill('Nuria');
  await F.keyboard.press('Enter');
  await F.waitForTimeout(100);
  check((await F.evaluate(() => document.activeElement?.tagName)) === 'TEXTAREA', 'tras añadir una acción el foco vuelve al texto de la nota');
  await F.keyboard.press('Escape');

  console.log('Filtrar por categoría');
  await F.getByRole('button', { name: /^Qué mejorar/ }).click();
  check((await F.getByRole('button', { name: /^Qué mejorar/ }).getAttribute('aria-pressed')) === 'true', 'el botón de la columna queda pulsado');
  check((await F.locator('section[data-column]').count()) === 1, 'solo se ve la columna elegida');
  await F.getByText('Mostrando solo Qué mejorar, 3 notas.').waitFor();
  check(true, 'aviso "Mostrando solo Qué mejorar, 3 notas."');
  check(new URL(F.url()).searchParams.get('col') !== null, 'la URL lleva la columna para compartir la vista');
  await F.getByRole('searchbox').fill('reuniones');
  await F.getByText('1 de 3').first().waitFor();
  await F.getByRole('status').filter({ hasText: '1 nota coincide.' }).waitFor();
  check(true, 'el lector de pantalla oye "1 nota coincide."');
  check(true, 'el filtro de texto se combina con la columna y el contador pasa a "1 de 3"');
  await axe(F, 'el tablero filtrado');
  await F.screenshot({ path: `${SHOTS}/3-escritorio-filtrado.png` });
  await F.getByRole('searchbox').fill('');
  await F.keyboard.press('Escape');
  await F.getByRole('button', { name: /^Todas/ }).click();
  check((await F.locator('section[data-column]').count()) === 4, 'Todas vuelve a mostrar las 4 columnas');

  console.log('Mover notas');
  const note = F.locator('[data-note-id]', { hasText: 'Demasiadas reuniones' });
  const target = F.locator('section[data-column]', { hasText: 'Ideas' }).locator('[data-drop-column]');
  await note.hover();
  const a = await note.boundingBox();
  const b = await target.boundingBox();
  await F.mouse.down();
  await F.mouse.move(a.x + 40, a.y + 40, { steps: 3 });
  await F.mouse.move(b.x + b.width / 2, b.y + 20, { steps: 10 });
  await F.mouse.up();
  await M.getByRole('button', { name: /^Ideas 1/ }).waitFor();
  check(true, 'arrastrar con el ratón mueve la nota y el móvil lo ve en directo');

  // Teclado: Alt + flecha derecha la lleva a Acciones.
  await F.locator('[data-note-id]', { hasText: 'Demasiadas reuniones' }).focus();
  if (process.env.DEBUG_E2E) console.log('activo:', await F.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)));
  await F.keyboard.press('Alt+ArrowRight');
  if (process.env.DEBUG_E2E) { await F.waitForTimeout(500); console.log('columnas:', await F.locator('section[data-column]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))); }
  await M.getByRole('button', { name: /^Acciones 2/ }).waitFor();
  check(true, 'Alt + flecha mueve la nota con el teclado');

  // Táctil: en el móvil, con la vista Todas, arrastrar una nota a Qué fue bien.
  await M.getByRole('button', { name: /^Todas/ }).click();
  const mNote = M.locator('[data-note-id]', { hasText: 'El entorno de pruebas' });
  // El compositor fijo tapa la parte de abajo: centramos la nota en pantalla.
  await mNote.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const mTarget = M.getByRole('button', { name: /^Qué fue bien/ });
  await touchDrag(M, mNote, mTarget);
  await F.locator('section[data-column]', { hasText: 'Qué fue bien' }).getByText('El entorno de pruebas').waitFor({ timeout: 5000 }).then(
    () => check(true, 'arrastrar con el dedo (pulsación larga) mueve la nota a otra columna'),
    () => check(false, 'arrastrar con el dedo (pulsación larga) mueve la nota a otra columna')
  );

  console.log('Borrar con deshacer');
  await M.locator('[data-note-id]', { hasText: 'Las revisiones' }).getByRole('button', { name: 'Opciones de la nota' }).click();
  await M.getByRole('dialog', { name: 'Opciones de la nota' }).getByRole('button', { name: 'Borrar' }).click();
  await M.getByRole('button', { name: 'Deshacer' }).click();
  await M.getByText('Las revisiones de código').waitFor();
  check(true, 'Deshacer recupera la nota borrada');

  await M.getByRole('button', { name: /^Qué mejorar/ }).click();
  await axe(M, 'el tablero en el móvil');
  await M.screenshot({ path: `${SHOTS}/4-movil.png` });
  await M.getByRole('button', { name: /^Todas/ }).click();
  await M.screenshot({ path: `${SHOTS}/5-movil-todas.png`, fullPage: true });

  console.log('Modo presentación');
  await F.getByRole('button', { name: 'Facilitar' }).click();
  await F.getByRole('button', { name: 'Modo presentación' }).click();
  await F.getByRole('complementary', { name: 'Escanea para participar' }).waitFor();
  check((await F.locator('.tools').isVisible()) === false, 'el modo presentación deja solo el tablero y el QR');
  await axe(F, 'el modo presentación');
  await F.screenshot({ path: `${SHOTS}/7-presentacion.png` });
  await F.getByRole('button', { name: 'Salir del modo presentación' }).click();

  console.log('Bloquear y cambiar enlace');
  await F.getByRole('button', { name: 'Facilitar' }).click();
  await F.getByRole('button', { name: 'Bloquear tablero' }).click();
  await F.keyboard.press('Escape');
  await M.getByText('El facilitador ha bloqueado el tablero. Puedes leerlo y exportarlo.').waitFor();
  check((await M.getByRole('button', { name: /^Añadir nota en/ }).count()) === 0, 'con el tablero bloqueado el móvil no puede escribir');
  await F.screenshot({ path: `${SHOTS}/2-escritorio.png` });
  await F.getByRole('button', { name: 'Compartir' }).click();
  await F.getByRole('dialog', { name: 'Invita a tu equipo' }).getByRole('button', { name: 'Cambiar enlace' }).click();
  await M.getByText('El facilitador ha cambiado el enlace. Pídele el nuevo para seguir.').waitFor();
  check(true, 'cambiar el enlace expulsa a quien usaba el antiguo');

  console.log('Idiomas');
  const en = await browser.newContext({ ...devices['iPhone 13'], locale: 'en-US', bypassCSP: true });
  const E = await en.newPage();
  await E.goto(BASE);
  await E.screenshot({ path: `${SHOTS}/8-portada-movil.png` });
  const heroCta = E.getByRole('link', { name: 'Create a free board' }).first();
  check(await heroCta.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }), '"Crear un tablero gratis" se ve sin desplazarse en el móvil');
  check((await E.getByRole('heading', { level: 1 }).innerText()).replace(/\s+/g, ' ') === 'Think together. No accounts needed.', 'portada en inglés según el navegador');
  await heroCta.click();
  await E.waitForTimeout(800);
  check(await E.evaluate(() => document.activeElement?.id === 'board-title'), 'el botón del hero lleva al formulario con el cursor en el nombre');
  await E.locator('label.tpl', { hasText: 'Pros and cons' }).click();
  await E.getByRole('textbox', { name: 'Column 3 name' }).fill('Risks');
  await E.getByRole('button', { name: 'Add column' }).click();
  await E.keyboard.type('Decision');
  await axe(E, 'el formulario de creación en el móvil');
  await E.screenshot({ path: `${SHOTS}/6-crear-movil.png`, fullPage: true });
  await E.getByRole('button', { name: 'Create board' }).click();
  await E.getByRole('dialog', { name: 'Invite your team' }).getByRole('button', { name: 'Close' }).click();
  const chips = await E.getByRole('group', { name: 'View columns' }).getByRole('button').allInnerTexts();
  check(chips.map((c) => c.replace(/\s*\d+$/, '').trim()).join('|') === 'All|Pros|Cons|Risks|Decision', 'el tablero se crea con las columnas editadas en el formulario');

  await browser.close();
  console.log(failures ? `\n${failures} comprobaciones fallaron` : '\nTodo correcto');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
