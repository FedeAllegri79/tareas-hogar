// Todos los cálculos de puntos, competencia y métricas. Funciones puras (sin DOM ni almacenamiento): se prueban con Node.
// d = { tareas, faltas, registros, retos, meses } sin lápidas (store.db()).
import { D } from './util.js';
import { LOGROS } from './catalogo.js';

export const PERSONAS = ['fede', 'april'];

/** Puntos con signo de un registro: tarea suma, falta resta. Los puntos se copian al registrar,
    así cambiar el catálogo no reescribe la historia. */
export const valor = (r) => (r.tipo === 'falta' ? -1 : 1) * (Number(r.puntos) || 0) * (Number(r.cant) || 1);
const cant = (r) => Number(r.cant) || 1;

export const finMes = (ym) => D.dateIn(ym, 31);
export const inicioMes = (ym) => `${ym}-01`;

export function regsDe(persona, desde, hasta, d) {
  return d.registros.filter((r) => (!persona || r.persona === persona) && r.fecha >= desde && r.fecha <= hasta);
}

/** Resumen de una persona entre dos fechas (inclusive). */
export function resumen(persona, desde, hasta, d) {
  const o = { tareas: 0, faltas: 0, nTareas: 0, nFaltas: 0, porCat: {}, porTarea: {}, porFalta: {} };
  for (const r of regsDe(persona, desde, hasta, d)) {
    const v = Math.abs(valor(r)), n = cant(r);
    if (r.tipo === 'falta') {
      o.faltas += v; o.nFaltas += n;
      const x = (o.porFalta[r.refId] ||= { n: 0, pts: 0, nombre: r.nombre });
      x.n += n; x.pts += v;
    } else {
      o.tareas += v; o.nTareas += n;
      const c = (o.porCat[r.categoria || 'otros'] ||= { n: 0, pts: 0 });
      c.n += n; c.pts += v;
      const x = (o.porTarea[r.refId] ||= { n: 0, pts: 0, nombre: r.nombre });
      x.n += n; x.pts += v;
    }
  }
  o.neto = o.tareas - o.faltas;
  return o;
}

/** Cuántas veces hizo cada uno lo que pide un reto en su semana, y quién se lleva el bonus (todos los que lo cumplen). */
export function retoEstado(reto, d) {
  const desde = reto.semana, hasta = D.addDays(reto.semana, 6);
  const conteo = {}, bonus = {}, cumplido = {};
  for (const p of PERSONAS) {
    conteo[p] = regsDe(p, desde, hasta, d)
      .filter((r) => r.tipo !== 'falta' && (reto.tareaId ? r.refId === reto.tareaId : reto.categoria ? r.categoria === reto.categoria : true))
      .reduce((a, r) => a + cant(r), 0);
    cumplido[p] = conteo[p] >= (Number(reto.cantidad) || 1);
    bonus[p] = cumplido[p] ? Number(reto.bonus) || 0 : 0;
  }
  return { conteo, cumplido, bonus };
}

/** Bonus de retos cuya semana empieza entre dos fechas (un reto cuenta en el mes de su lunes). */
export function bonus(persona, desde, hasta, d) {
  return d.retos.filter((x) => x.semana >= desde && x.semana <= hasta).reduce((a, x) => a + retoEstado(x, d).bonus[persona], 0);
}

/** Días seguidos con al menos una tarea, terminando en `hoy` (si hoy todavía no hizo nada, la racha sigue viva desde ayer). */
export function racha(persona, hoy, d) {
  const dias = new Set(d.registros.filter((r) => r.persona === persona && r.tipo !== 'falta').map((r) => r.fecha));
  let f = dias.has(hoy) ? hoy : D.addDays(hoy, -1), n = 0;
  while (dias.has(f)) { n++; f = D.addDays(f, -1); }
  return n;
}
export function rachaMax(persona, desde, hasta, d) {
  const dias = new Set(regsDe(persona, desde, hasta, d).filter((r) => r.tipo !== 'falta').map((r) => r.fecha));
  let best = 0, cur = 0;
  for (let f = desde; f <= hasta; f = D.addDays(f, 1)) { cur = dias.has(f) ? cur + 1 : 0; best = Math.max(best, cur); }
  return best;
}

/** Semana que empieza en `lunes`: neto por día y totales. */
export function semana(lunes, d) {
  const out = {};
  for (const p of PERSONAS) {
    const dias = Array.from({ length: 7 }, (_, i) => resumen(p, D.addDays(lunes, i), D.addDays(lunes, i), d).neto);
    const r = resumen(p, lunes, D.addDays(lunes, 6), d);
    const b = bonus(p, lunes, lunes, d);
    out[p] = { dias, ...r, bonus: b, total: r.neto + b };
  }
  return out;
}

/** Mes 'YYYY-MM': por persona tareas, restas, bonus, total, racha máxima, semanas y logros. `hoy` limita la proyección. */
export function mes(ym, d, hoy = D.today()) {
  const desde = inicioMes(ym), hasta = finMes(ym), out = {};
  const dm = D.daysInMonth(ym);
  const transcurridos = hoy < desde ? 0 : hoy > hasta ? dm : D.day(hoy);
  for (const p of PERSONAS) {
    const r = resumen(p, desde, hasta, d);
    const b = bonus(p, desde, hasta, d);
    const total = r.neto + b;
    const semanas = [];
    for (let l = D.lunes(desde); l <= hasta; l = D.addDays(l, 7)) {
      const a = l < desde ? desde : l, z = D.addDays(l, 6) > hasta ? hasta : D.addDays(l, 6);
      semanas.push({ lunes: l, total: resumen(p, a, z, d).neto + bonus(p, l, l, d) * (l >= desde ? 1 : 0) });
    }
    const m = { ...r, bonus: b, total, semanas, rachaMax: rachaMax(p, desde, hasta, d) };
    m.proyeccion = transcurridos > 0 && transcurridos < dm ? Math.round((total * dm) / transcurridos) : total;
    m.logros = logros(m);
    out[p] = m;
  }
  return out;
}

export function logros(m) {
  const veces = (id) => m.porTarea[id]?.n || 0;
  return LOGROS.map((l) => ({ ...l, logrado: !!l.ok({ ...m, veces }) }));
}

/** Quién va ganando: 'fede' | 'april' | 'empate'. */
export function ganador(tot) {
  const [a, b] = PERSONAS.map((p) => tot[p]?.total ?? 0);
  return a === b ? 'empate' : a > b ? PERSONAS[0] : PERSONAS[1];
}

/** Parte del trabajo (puntos de tareas, sin restas ni bonus) que hizo cada uno. */
export function reparto(desde, hasta, d) {
  const pts = Object.fromEntries(PERSONAS.map((p) => [p, resumen(p, desde, hasta, d).tareas]));
  const tot = PERSONAS.reduce((a, p) => a + pts[p], 0);
  return Object.fromEntries(PERSONAS.map((p) => [p, tot ? pts[p] / tot : null]));
}

/** Foto del mes para guardar al cerrarlo: después, editar registros viejos no cambia al ganador ya anunciado. */
export function cierre(ym, d, ahora = new Date().toISOString()) {
  const m = mes(ym, d, finMes(ym));
  const totales = Object.fromEntries(PERSONAS.map((p) => [p, { tareas: m[p].tareas, faltas: m[p].faltas, bonus: m[p].bonus, total: m[p].total, nTareas: m[p].nTareas, nFaltas: m[p].nFaltas, logros: m[p].logros.filter((l) => l.logrado).map((l) => l.id) }]));
  return { cerrado: true, ganador: ganador(totales), totales, cerradoEn: ahora };
}

/** Meses con actividad anteriores a `ymActual`, del más nuevo al más viejo, con su ganador (de la foto si se cerró). */
export function palmares(d, ymActual) {
  const yms = new Set(d.registros.map((r) => r.fecha.slice(0, 7)).filter((x) => x < ymActual));
  for (const m of d.meses) if (m.cerrado && m.id < ymActual) yms.add(m.id);
  return [...yms].sort().reverse().map((ym) => {
    const foto = d.meses.find((x) => x.id === ym && x.cerrado);
    if (foto) return { ym, ...foto };
    const m = mes(ym, d, finMes(ym));
    return { ym, cerrado: false, ganador: ganador(m), totales: Object.fromEntries(PERSONAS.map((p) => [p, { total: m[p].total, tareas: m[p].tareas, faltas: m[p].faltas, bonus: m[p].bonus }])) };
  });
}

/** Copas ganadas en meses cerrados. */
export function copas(d) {
  const o = Object.fromEntries(PERSONAS.map((p) => [p, 0]));
  for (const m of d.meses) if (m.cerrado && o[m.ganador] != null) o[m.ganador]++;
  return o;
}

/** Totales de los últimos n meses terminando en ymFin, para el gráfico de tendencia. */
export function tendencia(ymFin, n, d) {
  const yms = Array.from({ length: n }, (_, i) => D.addMonths(ymFin, i - n + 1));
  return { yms, ...Object.fromEntries(PERSONAS.map((p) => [p, yms.map((ym) => { const r = resumen(p, inicioMes(ym), finMes(ym), d); return r.neto + bonus(p, inicioMes(ym), finMes(ym), d); })])) };
}

/** Tareas más usadas por una persona en los últimos `dias` días (para los atajos de la pantalla Hoy). */
export function masUsadas(persona, hoy, d, dias = 30, n = 8) {
  const c = {};
  for (const r of regsDe(persona, D.addDays(hoy, -dias), hoy, d)) if (r.tipo !== 'falta') c[r.refId] = (c[r.refId] || 0) + cant(r);
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id);
}

/** Construye el registro a partir de una tarea o falta del catálogo. */
export function nuevoRegistro(item, tipo, persona, fecha, extra = {}) {
  return { persona, fecha, tipo, refId: item.id, nombre: item.nombre, categoria: tipo === 'tarea' ? item.categoria : null, emoji: item.emoji, puntos: Number(item.puntos) || 0, cant: 1, ...extra };
}
