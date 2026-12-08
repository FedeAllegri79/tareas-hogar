// Arranque, navegación y estructura general (misma estructura que finanzas-hogar y nutricion-hogar).
import { load, onChange } from './store.js';
import { ctx } from './ctx.js';
import { D, esc } from './util.js';
import { svg } from './ui.js';
import { startAutoSync, onSyncStatus, syncStatus } from './sync.js';
import * as V from './views.js';
import * as F from './forms.js';

window.APP_VERSION = '0.1.2';

// modo de la barra superior: dia | semana | mes
const VIEWS = {
  hoy: { t: 'Hoy', f: V.vHoy, barra: 'dia', tab: 'hoy' },
  historial: { t: 'Historial', f: V.vHistorial, barra: 'semana', tab: 'historial' },
  competencia: { t: 'Competencia', f: V.vCompetencia, barra: 'mes', tab: 'competencia' },
  metricas: { t: 'Métricas', f: V.vMetricas, barra: 'mes', tab: 'metricas' },
  mas: { t: 'Más', f: V.vMas, tab: 'mas' },
  tareas: { t: 'Tareas', f: V.vTareas, tab: 'mas' },
  faltas: { t: 'Restas', f: V.vFaltas, tab: 'mas' },
  retos: { t: 'Retos', f: V.vRetos, tab: 'mas' },
  premios: { t: 'Premios', f: V.vPremios, tab: 'mas' },
  ajustes: { t: 'Ajustes', f: V.vAjustes, tab: 'mas' },
};
const TABS = [['hoy', 'Hoy', 'hoy'], ['historial', 'Historial', 'historial'], ['competencia', 'Competencia', 'competencia'], ['metricas', 'Métricas', 'metricas'], ['mas', 'Más', 'mas']];
const SIN_FAB = ['mas', 'ajustes', 'premios', 'metricas'];

// Qué crea el botón "+" según la pantalla
function fab() {
  const v = ctx.view;
  if (v === 'tareas') return F.formTarea();
  if (v === 'faltas') return F.formFalta();
  if (v === 'retos' || v === 'competencia') return F.formReto();
  return F.elegir('tarea');
}

function shell() {
  document.body.innerHTML = `
    <header class="top"><div class="row1"><h1 id="title"></h1><span class="sync-dot" id="sdot" title="Sincronización"></span></div>
      <div class="monthbar" id="dbar"><button class="iconbtn" data-d="-1" aria-label="Anterior">${svg('left')}</button><div class="m" id="dlabel"></div><button class="iconbtn" data-d="1" aria-label="Siguiente">${svg('right')}</button></div></header>
    <main id="main"></main>
    <button class="fab" id="fab" aria-label="Agregar">${svg('plus')}</button>
    <nav class="tabs">${TABS.map(([id, l, ic]) => `<button data-tab="${id}">${svg(ic)}<span>${l}</span></button>`).join('')}</nav>`;
  document.querySelector('nav.tabs').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { ctx.stack = []; ctx.go(b.dataset.tab, {}, false); } };
  document.getElementById('dbar').onclick = (e) => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    const n = Number(b.dataset.d), modo = (VIEWS[ctx.view] || {}).barra;
    if (modo === 'mes') { const ym = D.addMonths(ctx.fecha.slice(0, 7), n); ctx.fecha = ym === D.thisMonth() ? D.today() : `${ym}-01`; }
    else ctx.fecha = D.addDays(ctx.fecha, n * (modo === 'semana' ? 7 : 1));
    render();
  };
  document.getElementById('dlabel').onclick = () => { ctx.fecha = D.today(); render(); };
  document.getElementById('fab').onclick = fab;
  onSyncStatus(paintSync);
}
function paintSync() { const d = document.getElementById('sdot'); if (d) d.className = 'sync-dot ' + (syncStatus.state || ''); }

function etiquetaFecha(modo) {
  const hoy = D.today(), volver = ' <span class="tiny mut">· volver a hoy</span>';
  if (modo === 'mes') { const ym = ctx.fecha.slice(0, 7); return `${esc(D.monthLabel(ym))}${ym !== D.thisMonth() ? volver : ''}`; }
  if (modo === 'semana') { const l = D.lunes(ctx.fecha); return `Semana del ${D.fmt(l).slice(0, 5)} al ${D.fmt(D.addDays(l, 6)).slice(0, 5)}${l !== D.lunes(hoy) ? volver : ''}`; }
  const rel = ctx.fecha === hoy ? 'Hoy, ' : ctx.fecha === D.addDays(hoy, -1) ? 'Ayer, ' : '';
  return `${rel}${esc(D.dayLabel(ctx.fecha))}${ctx.fecha !== hoy ? volver : ''}`;
}

function render() {
  const Vw = VIEWS[ctx.view] || VIEWS.hoy;
  document.getElementById('title').textContent = Vw.t;
  document.getElementById('dbar').style.display = Vw.barra ? '' : 'none';
  document.getElementById('dlabel').innerHTML = etiquetaFecha(Vw.barra);
  document.querySelectorAll('nav.tabs [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === Vw.tab));
  document.getElementById('fab').style.display = SIN_FAB.includes(ctx.view) ? 'none' : '';
  const main = document.getElementById('main');
  try { Vw.f(main); } catch (e) { console.error(e); main.innerHTML = `<div class="card"><b>Algo falló al mostrar esta pantalla.</b><div class="small mut">${esc(e.message)}</div></div>`; }
  paintSync();
}
ctx.render = render;

window.applyTheme = () => {
  const t = localStorage.getItem('tar.theme') || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d0e12' : '#f4f5f8');
};

// iOS ignora user-scalable=no: se bloquea el pellizco y el doble toque a mano
function sinZoom() {
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) { document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }); window.addEventListener(ev, (e) => e.preventDefault(), { passive: false }); }
  document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  let ultimo = 0;
  document.addEventListener('touchend', (e) => { const t = Date.now(); if (t - ultimo < 300 && !e.target.closest('input,select,textarea')) e.preventDefault(); ultimo = t; }, { passive: false });
}

async function init() {
  sinZoom();
  window.applyTheme();
  shell();
  await load();
  render();
  let t; onChange(() => { clearTimeout(t); t = setTimeout(render, 60); });
  startAutoSync();
  // Al volver a la app otro día, se pasa solo a "hoy"
  let abierto = D.today();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D.today() !== abierto) { if (ctx.fecha === abierto) ctx.fecha = D.today(); abierto = D.today(); render(); } });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const habia = !!navigator.serviceWorker.controller;
    let recargado = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; location.reload(); } });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  }
}
init();
