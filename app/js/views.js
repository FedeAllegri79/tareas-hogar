// Pantallas de la app.
import { state, live, byId, upsert, P, PERSONAS, PERRO, whoAmI, setConfig, db, syncPayload, replaceState, emptyState } from './store.js';
import { ctx } from './ctx.js';
import { D, esc, fmt } from './util.js';
import { svg, toast, progress, lineChart, barChart, donut } from './ui.js';
import { CATEGORIAS, CAT } from './catalogo.js';
import * as C from './calc.js';
import * as F from './forms.js';
import { syncCfg, syncStatus, syncNow, link, unlink } from './sync.js';

const COLOR = { fede: 'var(--c-fede)', april: 'var(--c-april)' };
const HEX = { fede: '#8fc3e0', april: '#e7a3b8' };
const back = () => `<button class="linkbtn" data-back style="margin:4px 2px 0">${svg('left')} Volver</button>`;
const bindBack = (el) => el.querySelector('[data-back]')?.addEventListener('click', () => ctx.back());
const n0 = (x) => fmt.n(x, 0);
const { txt, pts, catLabel } = F;
const otro = (p) => PERSONAS.find((x) => x !== p);
const personaSeg = (extra = '') => `<div class="seg" id="pseg" style="margin:4px 0 8px">${extra}${PERSONAS.map((p) => `<button data-persona="${p}" class="${ctx.persona === p ? 'on' : ''}">${esc(P(p))}</button>`).join('')}</div>`;
const bindPersona = (el) => el.querySelector('#pseg')?.addEventListener('click', (e) => { const b = e.target.closest('[data-persona]'); if (b) { ctx.persona = b.dataset.persona; ctx.render(); } });
const corona = (g, p) => (g === p ? ' 👑' : '');
const menos = (x) => (x ? `−${n0(x)}` : '0');
const veces = (n) => `${n} ${n === 1 ? 'vez' : 'veces'}`;

/** Fila de un registro (tarea o resta). */
function regLi(r, conPersona = true) {
  const v = C.valor(r), cat = r.tipo === 'falta' ? null : CAT[r.categoria] || CAT.otros;
  const autor = r.by && r.by !== r.persona && PERSONAS.includes(r.by) ? ` · cargó ${esc(P(r.by))}` : '';
  return `<li class="li" data-reg-id="${esc(r.id)}"><div class="ic" style="background:${r.tipo === 'falta' ? 'var(--c-falta)' : cat.color}">${esc(r.emoji || cat?.emoji || '⚠️')}</div>
    <div class="grow"><div class="t">${esc(txt(r.nombre))}${(Number(r.cant) || 1) > 1 ? ` ×${r.cant}` : ''}</div><div class="d">${conPersona ? `<span class="pdot" style="background:${COLOR[r.persona]}"></span>${esc(P(r.persona))}` : ''}${r.tipo === 'falta' ? ' · resta' : ''}${autor}${r.nota ? ' · ' + esc(r.nota) : ''}</div></div>
    <div class="amt ${v < 0 ? 'neg' : 'pos'}">${pts(v, true)}</div></li>`;
}

/* ===================== Hoy ===================== */
export function vHoy(el) {
  const d = db(), f = ctx.fecha, p = ctx.persona, ym = f.slice(0, 7), hoy = D.today();
  const m = C.mes(ym, d, hoy), gm = C.ganador(m);
  const delDia = Object.fromEntries(PERSONAS.map((x) => [x, C.resumen(x, f, f, d)]));
  const favs = live('tareas').filter((x) => x.favorita && x.activa !== false);
  const usadas = C.masUsadas(p, hoy, d).map((id) => byId('tareas', id)).filter((x) => x && x.activa !== false);
  const atajos = [...new Map([...usadas, ...favs].map((x) => [x.id, x])).values()].slice(0, 9);
  const india = live('tareas').filter((x) => x.categoria === 'india' && x.activa !== false);
  const indiaHoy = d.registros.filter((r) => r.fecha === f && r.categoria === 'india');
  const cuenta = (id) => indiaHoy.filter((r) => r.refId === id).reduce((a, r) => a + (Number(r.cant) || 1), 0);
  const restasFav = live('faltas').filter((x) => x.activa !== false).sort((a, b) => b.puntos - a.puntos).slice(0, 4);
  const regs = d.registros.filter((r) => r.fecha === f).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  // Sin sincronizar, cada teléfono ve solo lo suyo: se avisa arriba de todo
  const avisoSync = !syncCfg.ok ? `<div class="callout pending"><b>Este teléfono no está sincronizando.</b> Lo que cargues no lo ve ${esc(P(otro(whoAmI())))}. <button class="linkbtn" data-go="ajustes">Conectar ›</button></div>`
    : syncStatus.state === 'error' ? `<div class="callout pending"><b>No se pudo sincronizar.</b> ${esc(syncStatus.error || '')} <button class="linkbtn" data-go="ajustes">Ajustes ›</button></div>` : '';
  el.innerHTML = `${avisoSync}
    <div class="duo">${PERSONAS.map((x) => `<div class="kpi" style="border-left:4px solid ${COLOR[x]}"><div class="l">${esc(P(x))}${corona(gm, x)}</div>
      <div class="v num">${pts(delDia[x].neto, true)} <span class="small mut">hoy</span></div>
      <div class="s">${n0(m[x].total)} en ${esc(D.monthLabel(ym).split(' ')[0])}${C.racha(x, hoy, d) ? ` · <span class="streak">🔥 ${C.racha(x, hoy, d)}</span>` : ''}</div></div>`).join('')}</div>
    <div class="small mut" style="margin:10px 4px 0">Registrar como</div>
    ${personaSeg()}
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-hoy)"></span>Atajos<span class="sp"></span><a data-todo>Todas ›</a></h3>
      ${atajos.length ? `<div class="tiles">${atajos.map((x) => F.tile(x, 'tarea')).join('')}</div>` : '<div class="note">Marcá tareas como “Atajo en Hoy” en Más → Tareas.</div>'}
    </div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-india)"></span>🐕 ${esc(PERRO())} hoy</h3>
      <div class="row small" style="gap:14px;margin-bottom:8px"><span>Paseos: <b>${cuenta('t-india-paseo') + cuenta('t-india-paseo-largo')}</b></span><span>Comidas: <b>${cuenta('t-india-comida')}</b></span>${PERSONAS.map((x) => `<span><span class="pdot" style="background:${COLOR[x]}"></span>${esc(P(x))} ${indiaHoy.filter((r) => r.persona === x).length}</span>`).join('')}</div>
      <div class="tiles">${india.sort((a, b) => (b.favorita ? 1 : 0) - (a.favorita ? 1 : 0)).slice(0, 6).map((x) => F.tile(x, 'tarea')).join('')}</div>
    </div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-falta)"></span>Algo que molestó<span class="sp"></span><a data-restas>Todas ›</a></h3>
      <div class="tiles">${restasFav.map((x) => F.tile(x, 'falta')).join('')}</div>
      <div class="note">Resta a la persona elegida arriba (${esc(P(p))}).</div>
    </div>
    <div class="card"><h3>${f === hoy ? 'Hoy' : esc(D.dayLabel(f))}<span class="sp"></span><span class="small mut" style="text-transform:none;letter-spacing:0">${PERSONAS.map((x) => `${esc(P(x))} ${pts(delDia[x].neto, true)}`).join(' · ')}</span></h3>
      ${regs.length ? `<ul class="list">${regs.map((r) => regLi(r)).join('')}</ul>` : `<div class="empty small"><b>Nada todavía</b>Tocá un atajo o el botón +.</div>`}
    </div>`;
  bindPersona(el);
  el.onclick = (e) => {
    const g = e.target.closest('[data-go]'); if (g) return ctx.go(g.dataset.go);
    if (e.target.closest('[data-todo]')) return F.elegir('tarea');
    if (e.target.closest('[data-restas]')) return F.elegir('falta');
    const b = e.target.closest('[data-reg]');
    if (b) { const item = byId(b.dataset.t === 'falta' ? 'faltas' : 'tareas', b.dataset.reg); if (item) F.registrarRapido(item, b.dataset.t, ctx.persona, ctx.fecha); return; }
    const r = e.target.closest('[data-reg-id]'); if (r) return F.formRegistro(byId('registros', r.dataset.regId));
  };
}

/* ===================== Historial (semana) ===================== */
export function vHistorial(el) {
  const d = db(), lunes = D.lunes(ctx.fecha), filtro = ctx.params.filtro || 'todos';
  const s = C.semana(lunes, d);
  const regs = d.registros.filter((r) => r.fecha >= lunes && r.fecha <= D.addDays(lunes, 6) && (filtro === 'todos' || r.persona === filtro));
  const dias = Array.from({ length: 7 }, (_, i) => D.addDays(lunes, 6 - i));
  el.innerHTML = `
    <div class="duo">${PERSONAS.map((x) => `<div class="kpi" style="border-left:4px solid ${COLOR[x]}"><div class="l">${esc(P(x))}${corona(C.ganador(s), x)}</div><div class="v num">${n0(s[x].total)}</div><div class="s">${n0(s[x].nTareas)} tareas · ${menos(s[x].faltas)} restas${s[x].bonus ? ` · +${n0(s[x].bonus)} retos` : ''}</div></div>`).join('')}</div>
    <div class="card">${barChart({ labels: D.DIAS, series: PERSONAS.map((x) => ({ name: P(x), color: HEX[x], values: s[x].dias })), fmtY: n0 })}
      <div class="legend">${PERSONAS.map((x) => `<span><i style="background:${HEX[x]}"></i>${esc(P(x))}</span>`).join('')}</div></div>
    <div class="filters">${[['todos', 'Los dos'], ...PERSONAS.map((x) => [x, P(x)])].map(([k, l]) => `<button data-f="${k}" class="${filtro === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
    ${regs.length ? dias.map((f) => { const rs = regs.filter((r) => r.fecha === f).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)); return rs.length ? `<div class="day-h">${esc(D.dayLabel(f))}</div><div class="card" style="margin-top:4px;padding:2px 14px"><ul class="list">${rs.map((r) => regLi(r, filtro === 'todos')).join('')}</ul></div>` : ''; }).join('') : '<div class="empty"><b>Semana sin registros</b>Lo que carguen aparece acá, día por día.</div>'}`;
  el.onclick = (e) => {
    const fb = e.target.closest('[data-f]'); if (fb) { ctx.params = { filtro: fb.dataset.f }; return ctx.render(); }
    const r = e.target.closest('[data-reg-id]'); if (r) return F.formRegistro(byId('registros', r.dataset.regId));
  };
}

/* ===================== Competencia (mes) ===================== */
export function vCompetencia(el) {
  const d = db(), hoy = D.today(), ym = ctx.fecha.slice(0, 7), lunes = ctx.fecha.slice(0, 7) === hoy.slice(0, 7) ? D.lunes(hoy) : (() => { const l = D.lunes(ctx.fecha); return l < `${ctx.fecha.slice(0, 7)}-01` ? D.addDays(l, 7) : l; })();
  const terminado = ym < hoy.slice(0, 7), mrec = byId('meses', ym);
  const foto = mrec?.cerrado ? mrec : null;
  const m = C.mes(ym, d, hoy);
  const tot = foto ? foto.totales : m;
  const g = C.ganador(tot);
  const max = Math.max(1, ...PERSONAS.map((x) => Math.max(0, tot[x].total)));
  const dif = Math.abs(tot.fede.total - tot.april.total);
  const quedan = terminado ? 0 : D.daysInMonth(ym) - (ym === hoy.slice(0, 7) ? D.day(hoy) : 0);
  const premio = mrec?.premio ?? state.config.premio, prenda = mrec?.prenda ?? state.config.prenda;
  const retos = live('retos').filter((x) => x.semana === lunes);
  const pal = C.palmares(d, hoy.slice(0, 7)).slice(0, 12), copas = C.copas(d);
  el.innerHTML = `
    ${foto ? `<div class="card winner"><div class="big">🏆</div><div class="grow"><div class="lbl">Ganador de ${esc(D.monthLabel(ym))}</div><div class="w">${g === 'empate' ? 'Empate' : esc(P(g))}</div>
        <div class="small">${g === 'empate' ? 'Premio compartido' : `${esc(P(g))}: ${esc(premio)} · ${esc(P(otro(g)))}: ${esc(prenda)}`}</div></div></div>` : ''}
    <div class="card hero"><div class="lbl">${esc(D.monthLabel(ym))}${foto ? ' · cerrado' : terminado ? ' · terminado, falta cerrarlo' : ` · quedan ${quedan} día${quedan === 1 ? '' : 's'}`}</div>
      <div class="race">${PERSONAS.map((x) => `<div class="lane"><div class="row"><b class="grow">${esc(P(x))}${corona(g, x)}</b><span class="num big2">${n0(tot[x].total)}</span></div>
        ${progress(Math.max(0, tot[x].total) / max, HEX[x])}
        <div class="tiny mut">+${n0(tot[x].tareas)} tareas · ${menos(tot[x].faltas)} restas${tot[x].bonus ? ` · +${n0(tot[x].bonus)} retos` : ''}${!foto && !terminado ? ` · proyección ${n0(m[x].proyeccion)}` : ''}</div></div>`).join('')}</div>
      <div class="small" style="margin-top:8px">${g === 'empate' ? 'Van empatados.' : `${esc(P(g))} ${foto || terminado ? 'ganó' : 'va ganando'} por <b>${n0(dif)}</b> punto${dif === 1 ? '' : 's'}.`}</div>
    </div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-premios)"></span>Premio del mes<span class="sp"></span>${foto ? '' : '<a data-premio>Editar ›</a>'}</h3>
      <div class="row small" style="padding:3px 0"><span>🥇</span><span class="grow">El que gana: <b>${esc(premio || '—')}</b></span></div>
      <div class="row small" style="padding:3px 0"><span>🙈</span><span class="grow">El que pierde: <b>${esc(prenda || '—')}</b></span></div>
      ${foto ? `<div class="note">Cerrado el ${esc(D.fmt(foto.cerradoEn.slice(0, 10)))}. Los totales quedaron congelados. <button class="linkbtn" data-reabrir>Reabrir</button></div>`
        : terminado ? '<button class="btn" data-cerrar>Cerrar el mes y anunciar al ganador</button><div class="note">Congela los totales: si después se edita algo de este mes, el ganador no cambia.</div>'
        : `<div class="note">El 1.° de ${esc(D.monthLabel(D.addMonths(ym, 1)).split(' ')[0])} aparece el botón para cerrar el mes.</div>`}
    </div>
    <div class="card"><h3>Por semana</h3>${barChart({ labels: m.fede.semanas.map((s) => D.fmt(s.lunes).slice(0, 5)), series: PERSONAS.map((x) => ({ name: P(x), color: HEX[x], values: m[x].semanas.map((s) => s.total) })), fmtY: n0 })}
      <div class="legend">${PERSONAS.map((x) => `<span><i style="background:${HEX[x]}"></i>${esc(P(x))}</span>`).join('')}</div></div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-retos)"></span>Retos de la semana del ${esc(D.fmt(lunes).slice(0, 5))}<span class="sp"></span><a data-reto-new>+ Nuevo</a></h3>
      ${retos.length ? `<ul class="list">${retos.map((x) => { const r = C.retoEstado(x, d); return `<li class="li" data-reto="${esc(x.id)}"><div class="ic" style="background:var(--c-retos)">${svg('retos')}</div><div class="grow"><div class="t">${esc(txt(x.titulo))}</div><div class="d">${PERSONAS.map((p) => `${esc(P(p))} ${r.conteo[p]}/${x.cantidad}${r.cumplido[p] ? ' ✅' : ''}`).join(' · ')}</div></div><div class="amt small">+${n0(x.bonus)}</div></li>`; }).join('')}</ul>`
        : `<div class="note">Sin retos esta semana. Ideas:</div><div class="suggest" style="padding:0">${F.IDEAS_RETOS.map((x, i) => `<button data-idea="${i}">${esc(txt(x.titulo))} · +${x.bonus}</button>`).join('')}</div>`}
    </div>
    <div class="card"><h3>Logros del mes</h3>
      ${PERSONAS.map((x) => { const ls = (foto ? null : m[x].logros); const ok = foto ? new Set(foto.totales[x].logros || []) : new Set(ls.filter((l) => l.logrado).map((l) => l.id)); return `<div class="small" style="margin:6px 0 4px"><b>${esc(P(x))}</b> · ${ok.size} de ${m[x].logros.length}</div><div class="medals">${m[x].logros.map((l) => `<span class="medal ${ok.has(l.id) ? 'on' : ''}" title="${esc(txt(l.desc))}"><span>${l.emoji}</span>${esc(txt(l.nombre))}</span>`).join('')}</div>`; }).join('')}
      <div class="note">Tocá una medalla para ver qué pide. Los logros no suman puntos: son para presumir.</div>
    </div>
    <div class="card"><h3>Palmarés</h3>
      <div class="duo">${PERSONAS.map((x) => `<div class="kpi"><div class="l">${esc(P(x))}</div><div class="v num">${'🏆'.repeat(Math.min(copas[x], 5))}${copas[x] > 5 ? ' ×' + copas[x] : copas[x] ? '' : '—'}</div><div class="s">${copas[x]} mes${copas[x] === 1 ? '' : 'es'} ganado${copas[x] === 1 ? '' : 's'}</div></div>`).join('')}</div>
      ${pal.length ? `<table class="tbl" style="margin-top:8px"><tr><th>Mes</th>${PERSONAS.map((x) => `<th class="r">${esc(P(x))}</th>`).join('')}<th class="r">Ganó</th></tr>${pal.map((r) => `<tr><td>${esc(D.monthLabel(r.ym, true))}${r.cerrado ? '' : ' <span class="tiny mut">(sin cerrar)</span>'}</td>${PERSONAS.map((x) => `<td class="r num">${n0(r.totales[x].total)}</td>`).join('')}<td class="r">${r.ganador === 'empate' ? 'empate' : esc(P(r.ganador))}</td></tr>`).join('')}</table>` : '<div class="note">Todavía no hay meses terminados.</div>'}
    </div>
    <div class="callout"><b>Cómo se puntúa.</b> Cada tarea suma sus puntos y cada cosa que molesta resta. Los retos semanales dan un bonus a cada uno que los cumple y cuentan en el mes de su lunes. Gana el mes quien tenga más puntos. Los puntos se pueden cambiar en Más → Tareas y Más → Restas; lo ya registrado conserva los puntos que tenía.</div>`;
  el.onclick = (e) => {
    if (e.target.closest('[data-premio]')) return F.formPremio(ym);
    if (e.target.closest('[data-cerrar]')) { if (!confirm(`¿Cerrar ${D.monthLabel(ym)}? Se congelan los totales.`)) return; const fo = F.cerrarMes(ym); toast(fo.ganador === 'empate' ? '¡Empate!' : `🏆 ¡Ganó ${P(fo.ganador)}!`, 3500); return; }
    if (e.target.closest('[data-reabrir]')) { if (confirm('¿Reabrir el mes? Los totales vuelven a calcularse con los registros actuales.')) F.reabrirMes(ym); return; }
    if (e.target.closest('[data-reto-new]')) return F.formReto({ semana: lunes });
    const i = e.target.closest('[data-idea]'); if (i) { const x = F.IDEAS_RETOS[i.dataset.idea]; return F.formReto({ ...x, titulo: txt(x.titulo), semana: lunes }); }
    const r = e.target.closest('[data-reto]'); if (r) return F.formReto(byId('retos', r.dataset.reto));
    const md = e.target.closest('.medal'); if (md) return toast(md.title);
  };
}

/* ===================== Métricas (mes) ===================== */
export function vMetricas(el) {
  const d = db(), ym = ctx.fecha.slice(0, 7), desde = C.inicioMes(ym), hasta = C.finMes(ym), hoy = D.today();
  const R = Object.fromEntries(PERSONAS.map((x) => [x, C.resumen(x, desde, hasta, d)]));
  const rep = C.reparto(desde, hasta, d);
  const tr = C.tendencia(ym, 6, d);
  const cats = CATEGORIAS.filter((c) => PERSONAS.some((x) => R[x].porCat[c.id]));
  const indiaN = (x) => R[x].porCat.india?.n || 0;
  const paseos = (x) => (R[x].porTarea['t-india-paseo']?.n || 0) + (R[x].porTarea['t-india-paseo-largo']?.n || 0);
  const top = (x) => Object.entries(R[x].porTarea).sort((a, b) => b[1].pts - a[1].pts).slice(0, 5);
  const faltas = PERSONAS.flatMap((x) => Object.entries(R[x].porFalta).map(([id, v]) => ({ x, id, ...v }))).sort((a, b) => b.pts - a.pts);
  const sinDatos = !PERSONAS.some((x) => R[x].nTareas || R[x].nFaltas);
  el.innerHTML = sinDatos ? `<div class="empty"><b>Sin registros en ${esc(D.monthLabel(ym))}</b>Cuando carguen tareas aparecen acá el reparto, las categorías y la tendencia.</div>` : `
    <div class="card"><h3>Quién sostiene la casa</h3>
      ${donut(PERSONAS.map((x) => ({ l: P(x), v: R[x].tareas, color: HEX[x] })), { centro: n0(R.fede.tareas + R.april.tareas), sub: 'pts de tareas' })}
      <div class="note">Reparto de los puntos de tareas (sin restas ni retos). Parejo = 50 %. ${rep.fede != null ? `Hoy: ${PERSONAS.map((x) => `${esc(P(x))} ${fmt.pct(rep[x], 0)}`).join(' · ')}.` : ''}</div>
    </div>
    <div class="card"><h3>Por categoría (puntos)</h3>
      ${barChart({ labels: cats.map((c) => c.emoji), series: PERSONAS.map((x) => ({ name: P(x), color: HEX[x], values: cats.map((c) => R[x].porCat[c.id]?.pts || 0) })), fmtY: n0 })}
      <table class="tbl" style="margin-top:6px"><tr><th>Categoría</th>${PERSONAS.map((x) => `<th class="r">${esc(P(x))}</th>`).join('')}</tr>${cats.map((c) => `<tr><td>${c.emoji} ${esc(catLabel(c.id))}</td>${PERSONAS.map((x) => `<td class="r num">${n0(R[x].porCat[c.id]?.pts || 0)} <span class="tiny mut">(${R[x].porCat[c.id]?.n || 0})</span></td>`).join('')}</tr>`).join('')}</table>
    </div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-india)"></span>🐕 ${esc(PERRO())}</h3>
      <div class="duo">${PERSONAS.map((x) => `<div class="kpi"><div class="l">${esc(P(x))}</div><div class="v num">${paseos(x)} <span class="small mut">paseos</span></div><div class="s">${indiaN(x)} tareas · ${n0(R[x].porCat.india?.pts || 0)} pts</div></div>`).join('')}</div>
      <div class="note">${(() => { const t = paseos('fede') + paseos('april'), dias = ym === hoy.slice(0, 7) ? D.day(hoy) : D.daysInMonth(ym); return t ? `${n0(t)} paseo${t === 1 ? '' : 's'} en ${dias} día${dias === 1 ? '' : 's'}: ${fmt.n(t / dias, 1)} por día.` : 'Sin paseos registrados este mes.'; })()}</div>
    </div>
    <div class="card"><h3>Lo que más hizo cada uno</h3>
      ${PERSONAS.map((x) => `<div class="small" style="margin:6px 0 2px"><b>${esc(P(x))}</b></div>${top(x).length ? top(x).map(([, v]) => `<div class="row small" style="padding:3px 0"><span class="grow">${esc(txt(v.nombre))}</span><span class="mut">×${v.n}</span><span class="num" style="min-width:42px;text-align:right">${n0(v.pts)}</span></div>`).join('') : '<div class="small mut">Nada este mes.</div>'}`).join('')}
    </div>
    <div class="card"><h3><span class="sect-dot" style="background:var(--c-falta)"></span>Restas del mes</h3>
      ${faltas.length ? faltas.map((v) => `<div class="row small" style="padding:3px 0"><span class="pdot" style="background:${COLOR[v.x]}"></span><span class="grow">${esc(txt(v.nombre))}</span><span class="mut">×${v.n}</span><span class="num neg" style="min-width:42px;text-align:right">−${n0(v.pts)}</span></div>`).join('') : '<div class="note">Ninguna resta este mes. 👏</div>'}
      <div class="duo" style="margin-top:8px">${PERSONAS.map((x) => `<div class="kpi"><div class="l">${esc(P(x))}</div><div class="v num ${R[x].faltas ? 'neg' : ''}">${menos(R[x].faltas)}</div><div class="s">${veces(R[x].nFaltas)}</div></div>`).join('')}</div>
    </div>
    <div class="card"><h3>Últimos 6 meses</h3>
      ${lineChart({ labels: tr.yms.map((x) => D.monthLabel(x, true)), series: PERSONAS.map((x) => ({ name: P(x), color: HEX[x], values: tr[x] })), fmtY: n0 })}
      <div class="legend">${PERSONAS.map((x) => `<span><i style="background:${HEX[x]}"></i>${esc(P(x))}</span>`).join('')}</div>
    </div>`;
}

/* ===================== Más ===================== */
const MENU = [
  ['tareas', 'Tareas', 'Catálogo y puntos', 'tareas', 'hoy'],
  ['faltas', 'Restas', 'Lo que molesta y cuánto resta', 'faltas', 'falta'],
  ['retos', 'Retos', 'Bonus semanales', 'retos', 'retos'],
  ['premios', 'Premios', 'Premio y prenda de cada mes', 'premios', 'premios'],
  ['ajustes', 'Ajustes', 'Sincronización, nombres, backup', 'config', 'config'],
];
export function vMas(el) {
  el.innerHTML = `<div class="grid-menu">${MENU.map(([v, t, s, ic, col]) => `<button data-go="${v}"><span class="ico" style="background:var(--c-${col})">${svg(ic)}</span><b>${t}</b><span>${s}</span></button>`).join('')}</div>
    <div class="callout">Los dos ven y pueden cargar todo. Cada registro guarda quién lo cargó, así una resta puesta por el otro queda a la vista.</div>`;
  el.onclick = (e) => { const g = e.target.closest('[data-go]'); if (g) ctx.go(g.dataset.go); };
}
export function vTareas(el) {
  const xs = live('tareas');
  el.innerHTML = `${back()}<div class="note">Tocá una tarea para cambiar puntos, nombre o si aparece como atajo. ⭐ = atajo en Hoy.</div>
    ${CATEGORIAS.map((c) => { const ts = xs.filter((x) => (x.categoria || 'otros') === c.id).sort((a, b) => b.puntos - a.puntos); return ts.length ? `<div class="day-h">${c.emoji} ${esc(catLabel(c.id))}</div><div class="card" style="margin-top:4px;padding:2px 14px"><ul class="list">${ts.map((x) => `<li class="li ${x.activa === false ? 'off' : ''}" data-t="${esc(x.id)}"><div class="ic" style="background:${c.color}">${esc(x.emoji || c.emoji)}</div><div class="grow"><div class="t">${esc(txt(x.nombre))}</div><div class="d">${x.favorita ? '⭐ atajo' : ''}${x.activa === false ? ' inactiva' : ''}</div></div><div class="amt pos">+${n0(x.puntos)}</div></li>`).join('')}</ul></div>` : ''; }).join('')}`;
  bindBack(el);
  el.onclick = (e) => { if (e.target.closest('[data-back]')) return; const t = e.target.closest('[data-t]'); if (t) F.formTarea(byId('tareas', t.dataset.t)); };
}
export function vFaltas(el) {
  const xs = live('faltas').sort((a, b) => b.puntos - a.puntos);
  el.innerHTML = `${back()}<div class="note">Cosas que al otro le molestan. Restan puntos a quien las hace; las puede cargar cualquiera de los dos.</div>
    <div class="card" style="padding:2px 14px"><ul class="list">${xs.map((x) => `<li class="li ${x.activa === false ? 'off' : ''}" data-f="${esc(x.id)}"><div class="ic" style="background:var(--c-falta)">${esc(x.emoji || '⚠️')}</div><div class="grow"><div class="t">${esc(txt(x.nombre))}</div>${x.activa === false ? '<div class="d">inactiva</div>' : ''}</div><div class="amt neg">−${n0(x.puntos)}</div></li>`).join('')}</ul></div>`;
  bindBack(el);
  el.onclick = (e) => { const t = e.target.closest('[data-f]'); if (t) F.formFalta(byId('faltas', t.dataset.f)); };
}
export function vRetos(el) {
  const d = db(), xs = live('retos').sort((a, b) => (a.semana < b.semana ? 1 : -1));
  el.innerHTML = `${back()}<div class="note">Un reto da un bonus a cada uno que lo cumpla en su semana (de lunes a domingo).</div>
    ${xs.length ? `<div class="card" style="padding:2px 14px"><ul class="list">${xs.map((x) => { const r = C.retoEstado(x, d); return `<li class="li" data-r="${esc(x.id)}"><div class="ic" style="background:var(--c-retos)">${svg('retos')}</div><div class="grow"><div class="t">${esc(txt(x.titulo))}</div><div class="d">Semana del ${esc(D.fmt(x.semana))} · ${PERSONAS.map((p) => `${esc(P(p))} ${r.conteo[p]}/${x.cantidad}${r.cumplido[p] ? ' ✅' : ''}`).join(' · ')}</div></div><div class="amt small">+${n0(x.bonus)}</div></li>`; }).join('')}</ul></div>` : '<div class="empty"><b>Sin retos</b>Creá uno con el botón +.</div>'}`;
  bindBack(el);
  el.onclick = (e) => { const t = e.target.closest('[data-r]'); if (t) F.formReto(byId('retos', t.dataset.r)); };
}
export function vPremios(el) {
  const hoy = D.today(), ym = hoy.slice(0, 7);
  const yms = [D.addMonths(ym, 1), ym, ...C.palmares(db(), ym).map((x) => x.ym)];
  el.innerHTML = `${back()}
    <div class="card"><h3>Por defecto</h3><div class="small">🥇 ${esc(state.config.premio || '—')}</div><div class="small">🙈 ${esc(state.config.prenda || '—')}</div><div class="note">Se usa en los meses sin premio propio. Para cambiarlo, editá un mes y activá “Usar también para los meses que vienen”.</div></div>
    <div class="card" style="padding:2px 14px"><ul class="list">${yms.map((x) => { const m = byId('meses', x); return `<li class="li" data-ym="${x}"><div class="ic" style="background:var(--c-premios)">${m?.cerrado ? '🏆' : '🎁'}</div><div class="grow"><div class="t" style="text-transform:capitalize">${esc(D.monthLabel(x))}</div><div class="d">${esc(m?.premio ?? state.config.premio)} · ${esc(m?.prenda ?? state.config.prenda)}</div></div><div class="amt small">${m?.cerrado ? (m.ganador === 'empate' ? 'empate' : esc(P(m.ganador))) : ''}</div></li>`; }).join('')}</ul></div>`;
  bindBack(el);
  el.onclick = (e) => { const t = e.target.closest('[data-ym]'); if (t && !byId('meses', t.dataset.ym)?.cerrado) F.formPremio(t.dataset.ym); };
}

/* ===================== Ajustes ===================== */
export function vAjustes(el) {
  const st = syncStatus;
  el.innerHTML = `${back()}
    <div class="card"><h3>Este teléfono es de</h3>
      <div class="seg">${PERSONAS.map((p) => `<button data-yo="${p}" class="${whoAmI() === p ? 'on' : ''}">${esc(P(p))}</button>`).join('')}</div>
      <div class="note">Es la persona que aparece elegida al abrir y la que queda como autora de lo que se carga.</div></div>
    <div class="card"><h3><span class="sync-dot ${st.state}"></span> Sincronización cifrada</h3>
      ${syncCfg.ok ? `<div class="small">Estado: <b>${{ ok: 'sincronizado', syncing: 'sincronizando…', error: 'error', offline: 'sin conexión', off: 'apagada' }[st.state] || st.state}</b>${st.at ? ` · ${new Date(st.at).toLocaleString('es-AR')}` : ''}</div>${st.error ? `<div class="small neg">${esc(st.error)}</div>` : ''}
        <div class="small mut" style="margin-top:4px">Repositorio privado: <code>${esc(syncCfg.repo)}</code> · datos cifrados con tu contraseña (AES-256)</div>
        <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" data-act="sync">Sincronizar ahora</button><button class="btn sm ghost" data-act="unsync">Desconectar</button></div>`
      : `<div class="note">Comparte los datos entre los dos teléfonos a través de un repositorio <b>privado</b> de GitHub. Se cifran en el teléfono: GitHub solo guarda texto ilegible.</div>
        <div class="field"><label>Repositorio</label><div class="ctl"><input id="repo" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(syncCfg.repo)}"></div></div>
        <div class="field"><label>Token</label><div class="ctl"><input id="tok" class="secreto" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="github_pat_…" value="${esc(syncCfg.token)}"></div></div>
        <div class="field"><label>Contraseña de datos</label><div class="ctl"><input id="pass" class="secreto" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="mín. 10 caracteres"></div></div>
        <div class="note">Usá una contraseña distinta de la de finanzas y nutrición. No se puede recuperar.</div>
        <button class="btn" data-act="connect">Conectar</button>`}</div>
    <div class="card"><h3>Nombres</h3><div class="field"><label>Pareja y perra</label><div class="ctl"><button class="linkbtn" data-act="nombres">${esc(P('fede'))}, ${esc(P('april'))} y ${esc(PERRO())} ›</button></div></div></div>
    <div class="card"><h3>Apariencia</h3><div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, l]) => `<button data-theme="${k}" class="${(localStorage.getItem('tar.theme') || 'auto') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="card"><h3>Datos</h3>
      <button class="btn ghost" data-act="export">Descargar backup (JSON)</button>
      <label class="btn ghost" style="text-align:center">Restaurar backup<input type="file" id="imp" accept=".json,application/json" hidden></label>
      <button class="btn danger" data-act="wipe">Borrar todo en este teléfono</button>
      <div class="note">Versión ${window.APP_VERSION || ''}.</div></div>`;
  bindBack(el);
  el.querySelector('#imp').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (!confirm('¿Reemplazar los datos de este teléfono por el backup?')) return; replaceState(j); toast('Backup restaurado'); } catch { toast('Archivo inválido'); }
  };
  el.onclick = async (e) => {
    const yo = e.target.closest('[data-yo]'); if (yo) { localStorage.setItem('tar.yo', yo.dataset.yo); ctx.persona = yo.dataset.yo; return ctx.render(); }
    const th = e.target.closest('[data-theme]'); if (th) { localStorage.setItem('tar.theme', th.dataset.theme); window.applyTheme(); return ctx.render(); }
    const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
    if (a === 'nombres') return F.formNombres();
    if (a === 'connect') {
      const pass = el.querySelector('#pass').value;
      syncCfg.repo = el.querySelector('#repo').value.trim(); syncCfg.token = el.querySelector('#tok').value.trim();
      if (!syncCfg.token) return toast('Pegá el token');
      if (pass.length < 10) return toast('La contraseña debe tener al menos 10 caracteres');
      syncCfg.pass = pass;
      try {
        let r = await link({ crearSiFalta: false });
        if (r === 'falta') {
          if (!confirm('Todavía no hay datos en el repositorio. ¿Crear el archivo cifrado con ESTA contraseña? (Solo en el PRIMER teléfono)')) { syncCfg.pass = ''; return; }
          if (prompt('Repetí la contraseña para confirmar') !== pass) { syncCfg.pass = ''; return toast('Las contraseñas no coinciden'); }
          r = await link({ crearSiFalta: true });
        }
        toast(r === 'creado' ? 'Listo: datos cifrados creados' : 'Conectado y sincronizado'); ctx.render();
      } catch (err) { syncCfg.pass = ''; toast(err.message, 4500); }
    }
    if (a === 'sync') { await syncNow(); ctx.render(); toast(syncStatus.state === 'ok' ? 'Sincronizado' : syncStatus.error || 'Error'); }
    if (a === 'unsync' && confirm('¿Desconectar este teléfono? Los datos locales se mantienen.')) { unlink(); ctx.render(); }
    if (a === 'export') { const x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([JSON.stringify(syncPayload())], { type: 'application/json' })); x.download = `tareas-backup-${D.today()}.json`; document.body.appendChild(x); x.click(); setTimeout(() => x.remove(), 500); }
    if (a === 'wipe' && confirm('¿Borrar TODOS los datos de este teléfono? (El repositorio no se toca)') && confirm('¿Seguro?')) { unlink(); replaceState(emptyState()); toast('Datos borrados'); }
  };
}
export { upsert, setConfig };
