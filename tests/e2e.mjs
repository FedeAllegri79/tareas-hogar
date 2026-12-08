// Prueba de punta a punta en Chromium (Playwright): registra tareas y restas, retos, cierre de mes,
// edita el catálogo y recorre todas las pantallas sin errores. SHOTS=carpeta guarda capturas.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

// require (no import) para que también encuentre un Playwright instalado globalmente (NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../app', import.meta.url));
const PORT = 8798;
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(800);
const errores = [];
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const pad = (n) => String(n).padStart(2, '0');
const hoy = new Date(), ymAnt = (() => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 15); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; })();
let b;
try {
  b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  pg.on('pageerror', (e) => errores.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  pg.on('dialog', (d) => d.accept());
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.waitForSelector('nav.tabs');
  await wait(300);
  const sheet = () => pg.locator('.sheet.open').last();
  const save = async () => { await sheet().locator('.hd .r').click(); await wait(350); };
  const fill = async (k, v) => { const l = sheet().locator(`[data-k="${k}"]`).first(); await l.fill(String(v)); await l.dispatchEvent('change'); };
  const main = async () => (await pg.innerText('main')).toLowerCase(); // los títulos de tarjeta van en mayúsculas por CSS
  const shot = async (n) => { if (SHOTS) await pg.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }); };

  // Hoy: el catálogo base está sembrado y hay atajos
  assert.ok((await main()).includes('atajos'));
  assert.ok((await main()).includes('no está sincronizando'), 'aviso de sincronización apagada');
  assert.ok(await pg.locator('[data-reg="t-platos"]').count(), 'atajo de platos');

  // Fede lava los platos (+8) y pasea a India (+6) con un toque
  await pg.click('[data-persona="fede"]');
  await pg.locator('[data-reg="t-platos"]').first().click(); await wait(200);
  await pg.locator('.card [data-reg="t-india-paseo"]').first().click(); await wait(200);
  // y deja botellas sin tirar (−3)
  await pg.locator('[data-reg="f-botellas"]').first().click(); await wait(300);
  assert.ok((await main()).includes('+11'), 'neto del día de Fede = 8 + 6 − 3');

  // Deshacer el último registro
  await pg.locator('[data-reg="t-basura"]').first().click(); await wait(150);
  await pg.click('.toast .undo'); await wait(300);
  assert.ok((await main()).includes('+11'), 'deshacer');

  // April, desde el selector completo: limpiar el baño (+18)
  await pg.click('#fab'); await sheet().locator('[data-per="april"]').click();
  await sheet().locator('#q').fill('baño'); await wait(150);
  await sheet().locator('[data-reg="t-bano"]').click(); await wait(300);
  assert.ok((await main()).includes('+18'), 'baño de April');
  await shot('01-hoy');

  // Registro con fecha del mes pasado y cantidad: April pasea 3 veces (+18) → para el cierre
  await pg.click('#fab'); await sheet().locator('[data-otro]').click(); await wait(200);
  await sheet().locator('[data-segk="persona"][data-val="april"]').click();
  await fill('fecha', `${ymAnt}-10`);
  await sheet().locator('select[data-k="refId"]').selectOption('t-india-paseo'); await wait(100);
  await fill('cant', 3); await save();

  // Historial de la semana
  await pg.click('[data-tab="historial"]'); await wait(200);
  assert.ok((await main()).includes('limpiar el baño'));
  await shot('02-historial');

  // Competencia: crear un reto desde una idea y verlo
  await pg.click('[data-tab="competencia"]'); await wait(200);
  assert.ok((await main()).includes('va ganando') || (await main()).includes('empatados'));
  await pg.locator('[data-idea="0"]').click(); await wait(200); await save();
  assert.ok((await main()).includes('paseos a india'), 'reto creado');
  await shot('03-competencia');

  // Mes pasado: cerrar y anunciar ganador
  await pg.click('#dbar [data-d="-1"]'); await wait(200);
  await pg.click('[data-cerrar]'); await wait(400);
  const txt = await main();
  assert.ok(txt.includes('ganador de') && txt.includes('april'), 'cierre con ganadora');
  await shot('04-cierre');

  // Métricas del mes actual
  await pg.click('#dlabel'); await pg.click('[data-tab="metricas"]'); await wait(200);
  assert.ok((await main()).includes('quién sostiene la casa'));
  await shot('05-metricas');

  // Más → Tareas: cambiar puntos de los platos a 10; lo ya registrado no cambia
  await pg.click('[data-tab="mas"]'); await pg.click('[data-go="tareas"]');
  await pg.click('[data-t="t-platos"]'); await fill('puntos', 10); await save();
  assert.ok((await main()).includes('+10'));
  await pg.click('[data-tab="hoy"]'); await wait(200);
  assert.ok((await main()).includes('+11'), 'historia intacta');

  // Resta nueva desde el catálogo
  await pg.click('[data-tab="mas"]'); await pg.click('[data-go="faltas"]'); await pg.click('#fab');
  await fill('nombre', 'Dejar el mate sin lavar'); await fill('puntos', 2); await save();
  assert.ok((await main()).includes('mate'));

  // Resto de pantallas sin errores
  for (const v of ['retos', 'premios', 'ajustes']) { await pg.click('[data-tab="mas"]'); await pg.click(`[data-go="${v}"]`); await wait(150); assert.ok(!(await main()).includes('algo falló'), v); }
  await shot('06-ajustes');
  // Tema oscuro
  await pg.click('[data-theme="dark"]'); await pg.click('[data-tab="hoy"]'); await wait(200); await shot('07-hoy-oscuro');

  assert.deepEqual(errores, [], 'errores en consola');
  console.log('e2e OK');
} finally {
  await b?.close();
  srv.kill();
}
