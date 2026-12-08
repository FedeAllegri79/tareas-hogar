// Formularios (hojas inferiores): registrar tareas y restas, catálogo, retos, premio del mes, nombres.
import { state, live, byId, upsert, remove, P, PERSONAS, PERRO, setConfig, db } from './store.js';
import { ctx } from './ctx.js';
import { D, esc, fmt } from './util.js';
import { openForm, openSheet, toast, toastUndo } from './ui.js';
import { CATEGORIAS, CAT } from './catalogo.js';
import * as C from './calc.js';

const personaOpts = () => PERSONAS.map((p) => ({ v: p, l: P(p) }));
/** Reemplaza "India" por el nombre configurado de la perra en los textos del catálogo. */
export const txt = (s) => String(s ?? '').replace(/\bIndia\b/g, PERRO());
export const catLabel = (id) => (id === 'india' ? PERRO() : CAT[id]?.l || 'Otros');
export const pts = (n, signo = false) => `${signo && n > 0 ? '+' : n < 0 ? '−' : ''}${fmt.n(Math.abs(n), 0)}`;

const tareasOpts = () => CATEGORIAS.map((c) => ({ group: `${c.emoji} ${catLabel(c.id)}`, items: live('tareas').filter((x) => (x.categoria || 'otros') === c.id && x.activa !== false).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((x) => ({ v: x.id, l: `${txt(x.nombre)} · ${x.puntos}` })) })).filter((g) => g.items.length);
const faltasOpts = () => live('faltas').filter((x) => x.activa !== false).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((x) => ({ v: x.id, l: `${txt(x.nombre)} · −${x.puntos}` }));

/** Registro de un toque: suma (o resta) y ofrece deshacer. */
export function registrarRapido(item, tipo, persona = ctx.persona, fecha = ctx.fecha) {
  const r = upsert('registros', C.nuevoRegistro(item, tipo, persona, fecha));
  const signo = tipo === 'falta' ? '−' : '+';
  toastUndo(`${P(persona)}: ${signo}${item.puntos} · ${txt(item.nombre)}`, () => remove('registros', r.id));
  try { navigator.vibrate?.(15); } catch { /* sin vibración */ }
  return r;
}

/** Formulario completo de un registro (para editar, o para cargar con fecha, cantidad o nota). */
export function formRegistro(rec = {}) {
  const nuevo = !rec.id;
  const r = { tipo: 'tarea', persona: ctx.persona, fecha: ctx.fecha, cant: 1, ...rec, puntosEdit: rec.id ? rec.puntos : '' };
  openForm({
    title: nuevo ? (r.tipo === 'falta' ? 'Restar puntos' : 'Registrar tarea') : 'Editar registro',
    rec: r,
    groups: [
      { fields: [
        { k: 'tipo', type: 'seg', opts: [{ v: 'tarea', l: '＋ Tarea' }, { v: 'falta', l: '− Algo que molestó' }], onChange: (v) => { v.refId = ''; v.puntosEdit = ''; } },
        { k: 'persona', label: 'Quién', type: 'seg', opts: personaOpts },
        { k: 'fecha', label: 'Fecha', type: 'date' },
      ] },
      { fields: [
        { k: 'refId', label: 'Qué', type: 'select', opts: (v) => (v.tipo === 'falta' ? faltasOpts() : tareasOpts()), empty: 'Elegir…', required: true, rerender: true, onChange: (v) => { v.puntosEdit = ''; } },
        { k: 'cant', label: 'Veces', type: 'num', placeholder: '1' },
        { k: 'puntosEdit', label: 'Puntos c/u', type: 'num', placeholder: 'del catálogo', hint: 'Vacío = los del catálogo. Si lo cambiás, vale solo para este registro.' },
        { k: 'nota', label: 'Nota', placeholder: 'opcional' },
      ] },
    ],
    onSave: (v) => {
      const item = byId(v.tipo === 'falta' ? 'faltas' : 'tareas', v.refId) || (v.refId === rec.refId ? { id: rec.refId, nombre: rec.nombre, categoria: rec.categoria, emoji: rec.emoji, puntos: rec.puntos } : null);
      if (!item) { toast('Elegí qué se hizo'); return false; }
      const base = C.nuevoRegistro(item, v.tipo, v.persona, v.fecha || ctx.fecha, { nota: v.nota || '' });
      const puntos = v.puntosEdit === '' || v.puntosEdit == null ? item.puntos : Number(v.puntosEdit);
      upsert('registros', { ...(nuevo ? {} : { id: rec.id }), ...base, puntos: Math.abs(puntos) || 0, cant: Math.max(1, Math.round(Number(v.cant) || 1)) });
      toast(nuevo ? 'Registrado' : 'Guardado');
    },
    onDelete: (x) => remove('registros', x.id),
  });
}

/** Selector completo: todas las tareas por categoría (y las restas), con búsqueda. Un toque registra. */
export function elegir(tipoInicial = 'tarea') {
  let tipo = tipoInicial, q = '', persona = ctx.persona;
  const wrap = document.createElement('div');
  const render = () => {
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const match = (x) => !q || norm(txt(x.nombre)).includes(norm(q));
    let html = `<div class="seg" style="margin-bottom:8px">${PERSONAS.map((p) => `<button data-per="${p}" class="${persona === p ? 'on' : ''}">${esc(P(p))}</button>`).join('')}</div>
      <div class="seg" style="margin-bottom:8px"><button data-tipo="tarea" class="${tipo === 'tarea' ? 'on' : ''}">＋ Tareas</button><button data-tipo="falta" class="${tipo === 'falta' ? 'on' : ''}">− Restas</button></div>
      <div class="search"><input id="q" placeholder="Buscar…" value="${esc(q)}" autocomplete="off"></div>
      <div class="small mut" style="margin:2px 4px 6px">${esc(D.dayLabel(ctx.fecha))} · un toque registra</div>`;
    if (tipo === 'tarea') {
      for (const c of CATEGORIAS) {
        const xs = live('tareas').filter((x) => (x.categoria || 'otros') === c.id && x.activa !== false && match(x)).sort((a, b) => b.puntos - a.puntos);
        if (!xs.length) continue;
        html += `<div class="day-h">${c.emoji} ${esc(catLabel(c.id))}</div><div class="tiles">${xs.map((x) => tile(x, 'tarea')).join('')}</div>`;
      }
    } else {
      const xs = live('faltas').filter((x) => x.activa !== false && match(x)).sort((a, b) => b.puntos - a.puntos);
      html += `<div class="note">Restan a <b>${esc(P(persona))}</b>. Se puede cargar lo propio o lo del otro: queda anotado quién lo cargó.</div><div class="tiles">${xs.map((x) => tile(x, 'falta')).join('')}</div>`;
    }
    html += `<button class="btn ghost" data-otro>Con fecha, cantidad o nota…</button>`;
    wrap.innerHTML = html;
    const inp = wrap.querySelector('#q');
    inp.oninput = () => { q = inp.value; const pos = inp.selectionStart; render(); const n = wrap.querySelector('#q'); n.focus(); n.setSelectionRange(pos, pos); };
  };
  render();
  const sh = openSheet({ title: 'Registrar', body: wrap, left: 'Cerrar' });
  wrap.addEventListener('click', (e) => {
    const p = e.target.closest('[data-per]'); if (p) { persona = p.dataset.per; return render(); }
    const tp = e.target.closest('[data-tipo]'); if (tp) { tipo = tp.dataset.tipo; return render(); }
    if (e.target.closest('[data-otro]')) { sh.close(); return formRegistro({ tipo, persona }); }
    const b = e.target.closest('[data-reg]');
    if (b) { const item = byId(b.dataset.t === 'falta' ? 'faltas' : 'tareas', b.dataset.reg); if (item) { registrarRapido(item, b.dataset.t, persona); sh.close(); } }
  });
}
export const tile = (x, t) => `<button class="tile ${t === 'falta' ? 'neg' : ''}" data-reg="${esc(x.id)}" data-t="${t}"><span class="e">${esc(x.emoji || (t === 'falta' ? '⚠️' : '✅'))}</span><span class="n">${esc(txt(x.nombre))}</span><span class="p">${t === 'falta' ? '−' : '+'}${esc(x.puntos)}</span></button>`;

/* ---------- Catálogo ---------- */
export function formTarea(rec = {}) {
  openForm({
    title: rec.id ? 'Editar tarea' : 'Nueva tarea',
    rec: { categoria: 'limpieza', activa: true, puntos: 5, ...rec },
    groups: [{ fields: [
      { k: 'nombre', label: 'Tarea', placeholder: 'Ej.: Limpiar vidrios', required: true },
      { k: 'categoria', label: 'Categoría', type: 'select', empty: false, opts: CATEGORIAS.map((c) => ({ v: c.id, l: `${c.emoji} ${catLabel(c.id)}` })) },
      { k: 'puntos', label: 'Puntos', type: 'num', required: true, hint: 'Guía: 1 punto cada 2 o 3 minutos, más si nadie la quiere hacer.' },
      { k: 'emoji', label: 'Emoji', placeholder: '🧽' },
      { k: 'favorita', label: 'Atajo en Hoy', type: 'switch' },
      { k: 'activa', label: 'Activa', type: 'switch' },
    ] }],
    onSave: (v) => { upsert('tareas', { ...v, nombre: v.nombre.trim(), puntos: Math.abs(Number(v.puntos)) || 1 }); toast('Guardada'); },
    onDelete: (x) => remove('tareas', x.id),
    deleteLabel: 'Eliminar tarea (los registros viejos se mantienen)',
  });
}
export function formFalta(rec = {}) {
  openForm({
    title: rec.id ? 'Editar resta' : 'Nueva resta',
    rec: { activa: true, puntos: 2, ...rec },
    groups: [{ fields: [
      { k: 'nombre', label: 'Qué molesta', placeholder: 'Ej.: Dejar el mate sin lavar', required: true },
      { k: 'puntos', label: 'Resta', type: 'num', unit: 'pts', required: true, hint: 'Conviene que sean chicas (1 a 5) para que el mes lo definan las tareas.' },
      { k: 'emoji', label: 'Emoji', placeholder: '🙄' },
      { k: 'activa', label: 'Activa', type: 'switch' },
    ] }],
    onSave: (v) => { upsert('faltas', { ...v, nombre: v.nombre.trim(), puntos: Math.abs(Number(v.puntos)) || 1 }); toast('Guardada'); },
    onDelete: (x) => remove('faltas', x.id),
    deleteLabel: 'Eliminar (los registros viejos se mantienen)',
  });
}

/* ---------- Retos semanales ---------- */
export function formReto(rec = {}) {
  openForm({
    title: rec.id ? 'Editar reto' : 'Nuevo reto semanal',
    rec: { semana: D.lunes(ctx.fecha), cantidad: 3, bonus: 15, por: rec.categoria ? 'categoria' : 'tarea', ...rec },
    groups: [{ fields: [
      { k: 'titulo', label: 'Reto', placeholder: `Ej.: 5 paseos a ${PERRO()}`, required: true },
      { k: 'semana', label: 'Semana del lunes', type: 'date', hint: 'Se ajusta al lunes de esa semana.' },
      { k: 'por', type: 'seg', opts: [{ v: 'tarea', l: 'Una tarea' }, { v: 'categoria', l: 'Una categoría' }] },
      { k: 'tareaId', label: 'Tarea', type: 'select', opts: tareasOpts, show: (v) => v.por !== 'categoria' },
      { k: 'categoria', label: 'Categoría', type: 'select', opts: CATEGORIAS.map((c) => ({ v: c.id, l: `${c.emoji} ${catLabel(c.id)}` })), show: (v) => v.por === 'categoria' },
      { k: 'cantidad', label: 'Veces en la semana', type: 'num', required: true },
      { k: 'bonus', label: 'Bonus', type: 'num', unit: 'pts', required: true, hint: 'Se lo lleva cada uno que lo cumpla.' },
    ] }],
    onSave: (v) => {
      const out = { ...v, semana: D.lunes(v.semana || ctx.fecha), cantidad: Math.max(1, Math.round(Number(v.cantidad) || 1)), bonus: Math.abs(Number(v.bonus)) || 0 };
      if (v.por === 'categoria') { out.tareaId = ''; if (!out.categoria) { toast('Elegí la categoría'); return false; } } else { out.categoria = ''; if (!out.tareaId) { toast('Elegí la tarea'); return false; } }
      delete out.por;
      upsert('retos', out); toast('Reto guardado');
    },
    onDelete: (x) => remove('retos', x.id),
  });
}
export const IDEAS_RETOS = [
  { titulo: `5 paseos a ${'India'}`, tareaId: 't-india-paseo', cantidad: 5, bonus: 15 },
  { titulo: 'Cocinar 4 veces', tareaId: 't-cocinar', cantidad: 4, bonus: 15 },
  { titulo: 'Platos 5 días', tareaId: 't-platos', cantidad: 5, bonus: 10 },
  { titulo: '8 tareas de limpieza', categoria: 'limpieza', cantidad: 8, bonus: 20 },
];

/* ---------- Premio del mes ---------- */
export function formPremio(ym) {
  const m = byId('meses', ym) || { id: ym };
  openForm({
    title: `Premio de ${D.monthLabel(ym)}`,
    rec: { premio: m.premio ?? state.config.premio, prenda: m.prenda ?? state.config.prenda },
    groups: [{ fields: [
      { k: 'premio', label: 'El que gana…', type: 'textarea', placeholder: 'Ej.: elige la salida del finde' },
      { k: 'prenda', label: 'El que pierde…', type: 'textarea', placeholder: 'Ej.: invita la cena' },
    ], note: 'Ideas: elegir la peli de la semana, un masaje, desayuno en la cama, una semana sin lavar platos, elegir el próximo viaje corto.' },
    { fields: [{ k: 'defecto', label: 'Usar también para los meses que vienen', type: 'switch' }] }],
    onSave: (v) => {
      upsert('meses', { ...m, id: ym, premio: v.premio.trim(), prenda: v.prenda.trim() });
      if (v.defecto) setConfig({ premio: v.premio.trim(), prenda: v.prenda.trim() });
      toast('Premio guardado');
    },
  });
}
export function cerrarMes(ym) {
  const foto = C.cierre(ym, db());
  const m = byId('meses', ym) || { id: ym, premio: state.config.premio, prenda: state.config.prenda };
  upsert('meses', { ...m, id: ym, ...foto });
  return foto;
}
export function reabrirMes(ym) {
  const m = byId('meses', ym); if (!m) return;
  upsert('meses', { id: ym, premio: m.premio, prenda: m.prenda, cerrado: false });
}

export function formNombres() {
  openForm({
    title: 'Nombres',
    rec: { fede: P('fede'), april: P('april'), perro: PERRO() },
    groups: [{ fields: [
      { k: 'fede', label: 'Persona 1', required: true },
      { k: 'april', label: 'Persona 2', required: true },
      { k: 'perro', label: 'Perra', required: true },
    ] }],
    onSave: (v) => setConfig({ personas: { fede: v.fede.trim(), april: v.april.trim() }, perro: v.perro.trim() }),
  });
}
