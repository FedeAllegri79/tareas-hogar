// Service worker: guarda la app para que funcione sin internet.
// La API de GitHub (sincronización) siempre va a la red.
const VERSION = 'tar-v0.1.3'; // subir en cada versión para que los teléfonos tomen los cambios
const SHELL = [
  './',
  'css/app.css',
  'icons/apple-touch-icon-oscuro.png',
  'icons/icon-oscuro-192.png',
  'icons/icon.svg',
  'index.html',
  'js/app.js',
  'js/calc.js',
  'js/catalogo.js',
  'js/crypto.js',
  'js/ctx.js',
  'js/forms.js',
  'js/store.js',
  'js/sync.js',
  'js/ui.js',
  'js/util.js',
  'js/views.js',
  'manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Red primero (para recibir actualizaciones), caché si no hay conexión
  e.respondWith(fetch(new Request(e.request, { cache: 'no-cache' })).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
