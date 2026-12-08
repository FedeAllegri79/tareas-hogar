// Pruebas de cálculo (Node 18+, sin dependencias). Datos ficticios.
import assert from 'node:assert/strict';
import * as C from '../app/js/calc.js';
import { TAREAS_BASE, FALTAS_BASE, CATEGORIAS } from '../app/js/catalogo.js';
import { encryptJSON, decryptJSON } from '../app/js/crypto.js';

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

const T = Object.fromEntries(TAREAS_BASE.map((x) => [x.id, x]));
const F = Object.fromEntries(FALTAS_BASE.map((x) => [x.id, x]));
let k = 0;
const reg = (item, tipo, persona, fecha, extra) => ({ id: 'r' + ++k, ...C.nuevoRegistro(item, tipo, persona, fecha, extra) });
const base = () => ({ tareas: TAREAS_BASE, faltas: FALTAS_BASE, registros: [], retos: [], meses: [] });

t('catálogo: ids únicos, puntos positivos, categorías válidas', () => {
  const ids = [...TAREAS_BASE, ...FALTAS_BASE].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  const cats = new Set(CATEGORIAS.map((c) => c.id));
  for (const x of TAREAS_BASE) { assert.ok(x.puntos > 0); assert.ok(cats.has(x.categoria), x.id); }
  for (const x of FALTAS_BASE) assert.ok(x.puntos > 0);
  assert.ok(TAREAS_BASE.filter((x) => x.categoria === 'india').length >= 5, 'tareas de India');
  assert.ok(F['f-botellas'], 'botellas de plástico');
});

t('valor: tarea suma, falta resta, cantidad multiplica', () => {
  assert.equal(C.valor(reg(T['t-platos'], 'tarea', 'fede', '2026-12-01')), 8);
  assert.equal(C.valor(reg(F['f-botellas'], 'falta', 'fede', '2026-12-01')), -3);
  assert.equal(C.valor(reg(T['t-india-paseo'], 'tarea', 'fede', '2026-12-01', { cant: 2 })), 12);
});

t('los puntos se copian al registrar: cambiar el catálogo no cambia la historia', () => {
  const tarea = { ...T['t-bano'] };
  const r = reg(tarea, 'tarea', 'april', '2026-12-02');
  tarea.puntos = 99;
  assert.equal(C.valor(r), 18);
});

t('resumen: tareas, restas, neto, por categoría y por tarea', () => {
  const d = base();
  d.registros.push(reg(T['t-platos'], 'tarea', 'fede', '2026-12-01'), reg(T['t-india-paseo'], 'tarea', 'fede', '2026-12-01'),
    reg(T['t-india-paseo'], 'tarea', 'fede', '2026-12-02'), reg(F['f-botellas'], 'falta', 'fede', '2026-12-02'),
    reg(T['t-bano'], 'tarea', 'april', '2026-12-01'));
  const r = C.resumen('fede', '2026-12-01', '2026-12-31', d);
  assert.equal(r.tareas, 8 + 6 + 6); assert.equal(r.faltas, 3); assert.equal(r.neto, 17);
  assert.equal(r.nTareas, 3); assert.equal(r.nFaltas, 1);
  assert.deepEqual(r.porCat.india, { n: 2, pts: 12 });
  assert.equal(r.porTarea['t-india-paseo'].n, 2);
  assert.equal(r.porFalta['f-botellas'].pts, 3);
});

t('reto semanal: bonus a cada uno que lo cumple, cuenta en el mes de su lunes', () => {
  const d = base();
  const lunes = '2026-11-30'; // la semana cruza a diciembre; el reto cuenta en noviembre
  d.retos.push({ id: 'x', semana: lunes, titulo: '3 paseos', tareaId: 't-india-paseo', cantidad: 3, bonus: 10 });
  for (const f of ['2026-11-30', '2026-12-01', '2026-12-03']) d.registros.push(reg(T['t-india-paseo'], 'tarea', 'april', f));
  d.registros.push(reg(T['t-india-paseo'], 'tarea', 'fede', '2026-12-01', { cant: 2 }));
  const e = C.retoEstado(d.retos[0], d);
  assert.deepEqual(e.conteo, { fede: 2, april: 3 });
  assert.deepEqual(e.bonus, { fede: 0, april: 10 });
  assert.equal(C.mes('2026-11', d, '2026-12-08').april.bonus, 10);
  assert.equal(C.mes('2026-12', d, '2026-12-08').april.bonus, 0);
  // reto por categoría
  d.retos.push({ id: 'y', semana: lunes, titulo: 'India', categoria: 'india', cantidad: 2, bonus: 5 });
  assert.equal(C.retoEstado(d.retos[1], d).bonus.fede, 5);
});

t('racha: días seguidos con tareas; sigue viva si hoy todavía no hizo nada; las restas no cuentan', () => {
  const d = base();
  for (const f of ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) d.registros.push(reg(T['t-cama'], 'tarea', 'fede', f));
  d.registros.push(reg(F['f-luces'], 'falta', 'fede', '2026-12-07'));
  assert.equal(C.racha('fede', '2026-12-07', d), 4);
  assert.equal(C.racha('fede', '2026-12-08', d), 0);
  assert.equal(C.rachaMax('fede', '2026-12-01', '2026-12-31', d), 4);
});

t('mes: total = tareas − restas + bonus; ganador, empate y proyección', () => {
  const d = base();
  d.registros.push(reg(T['t-cocinar'], 'tarea', 'fede', '2026-12-01'), reg(T['t-bano'], 'tarea', 'april', '2026-12-02'),
    reg(F['f-botellas'], 'falta', 'fede', '2026-12-03'));
  const m = C.mes('2026-12', d, '2026-12-10');
  assert.equal(m.fede.total, 12 - 3); assert.equal(m.april.total, 18);
  assert.equal(C.ganador(m), 'april');
  assert.equal(m.april.proyeccion, Math.round((18 * 31) / 10));
  assert.equal(C.ganador({ fede: { total: 5 }, april: { total: 5 } }), 'empate');
  const sem = m.april.semanas.reduce((a, s) => a + s.total, 0);
  assert.equal(sem, m.april.total, 'las semanas suman el mes');
});

t('reparto del trabajo: solo puntos de tareas', () => {
  const d = base();
  d.registros.push(reg(T['t-bano'], 'tarea', 'april', '2026-12-02'), reg(T['t-tender'], 'tarea', 'fede', '2026-12-02'), reg(F['f-papel'], 'falta', 'fede', '2026-12-02'));
  const r = C.reparto('2026-12-01', '2026-12-31', d);
  assert.ok(Math.abs(r.april - 18 / 23) < 1e-12);
  assert.equal(C.reparto('2027-01-01', '2027-01-31', d).fede, null);
});

t('logros: paseador, mes impecable y centena', () => {
  const d = base();
  for (let i = 1; i <= 15; i++) d.registros.push(reg(T['t-india-paseo'], 'tarea', 'fede', `2026-12-${String(i).padStart(2, '0')}`));
  const l = Object.fromEntries(C.mes('2026-12', d).fede.logros.map((x) => [x.id, x.logrado]));
  assert.equal(l.paseador, true); assert.equal(l.impecable, true); assert.equal(l.racha7, true); assert.equal(l.cien, false);
  d.registros.push(reg(F['f-luces'], 'falta', 'fede', '2026-12-20'));
  assert.equal(C.mes('2026-12', d).fede.logros.find((x) => x.id === 'impecable').logrado, false);
});

t('cierre: la foto conserva al ganador aunque después se edite el mes', () => {
  const d = base();
  d.registros.push(reg(T['t-cocinar'], 'tarea', 'fede', '2026-11-10'));
  const foto = C.cierre('2026-11', d, '2026-12-01T10:00:00Z');
  assert.equal(foto.ganador, 'fede'); assert.equal(foto.totales.fede.total, 12);
  d.meses.push({ id: '2026-11', ...foto });
  d.registros.push(reg(T['t-bano'], 'tarea', 'april', '2026-11-11'));
  const p = C.palmares(d, '2026-12');
  assert.equal(p[0].ym, '2026-11'); assert.equal(p[0].ganador, 'fede');
  assert.deepEqual(C.copas(d), { fede: 1, april: 0 });
});

t('tendencia y más usadas', () => {
  const d = base();
  d.registros.push(reg(T['t-basura'], 'tarea', 'april', '2026-10-05'), reg(T['t-basura'], 'tarea', 'april', '2026-12-05'), reg(T['t-basura'], 'tarea', 'april', '2026-12-06'), reg(T['t-plantas'], 'tarea', 'april', '2026-12-06'));
  const tr = C.tendencia('2026-12', 3, d);
  assert.deepEqual(tr.yms, ['2026-10', '2026-11', '2026-12']);
  assert.deepEqual(tr.april, [3, 0, 9]);
  assert.deepEqual(C.masUsadas('april', '2026-12-08', d), ['t-basura', 't-plantas']);
});

// Cifrado: ida y vuelta, y contraseña incorrecta rechazada
const datos = { registros: [{ id: 'x', nombre: 'Pasear a India', puntos: 6 }] };
const env = await encryptJSON(datos, 'contraseña-de-prueba');
assert.equal(env.formato, 'tareas-hogar/cifrado'); assert.ok(!JSON.stringify(env).includes('India'));
assert.deepEqual(await decryptJSON(env, 'contraseña-de-prueba'), datos);
await assert.rejects(decryptJSON(env, 'otra-contraseña'), /Contraseña incorrecta/);
n++; console.log('ok - cifrado AES-GCM: ida y vuelta, contraseña incorrecta rechazada');

console.log(`\n${n} pruebas OK`);
