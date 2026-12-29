// Primero la red (para que siempre veas la última versión) y, si no hay, la copia guardada.
const CAJA = 'libreta-v10';
const BASE = ['./', 'estilos.css', 'js/app.js', 'js/plan.js', 'js/cambios.js', 'js/divisas.js', 'js/banca.js', 'js/banca-ui.js', 'js/datos.js', 'js/escena.js', 'js/fiesta.js', 'js/sonido.js', 'js/tres.js', 'js/piscina.js', 'js/remojo.js', 'js/remojo-dice.js', 'js/remojo-voz.js', 'js/logo.js', 'js/logo3d.js', 'lib/three.js',
  'firebase/firebase-app-compat.js', 'firebase/firebase-auth-compat.js', 'firebase/firebase-database-compat.js',
  'fuentes/cinzel-latin-500-normal.woff2', 'fuentes/cinzel-latin-600-normal.woff2',
  'fuentes/cormorant-garamond-latin-500-normal.woff2', 'fuentes/cormorant-garamond-latin-600-normal.woff2', 'fuentes/cormorant-garamond-latin-500-italic.woff2',
  'img/atardecer.jpg', 'img/mascara.png', 'voz/risa.m4a', 'voz/wow.m4a', 'img/cara-0.webp', 'img/cara-1.webp', 'img/cara-2.webp', 'img/cara-3.webp', 'img/cara-4.webp', 'img/remojo-0.webp', 'img/remojo-1.webp', 'img/remojo-2.webp', 'img/remojo-3.webp', 'img/remojo-4.webp', 'img/icono-192.png', 'manifest.webmanifest'];
const FIJOS = /\/(firebase|fuentes|img|voz)\//;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('libreta-') && k !== CAJA).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // Firebase va siempre directo
  e.respondWith((async () => {
    const c = await caches.open(CAJA), copia = await c.match(e.request, { ignoreSearch: true });
    if (copia && FIJOS.test(u.pathname)) return copia;
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!copia) return red;
    red.catch(() => {});
    return Promise.race([red.catch(() => copia), new Promise(r => setTimeout(r, 2500, copia))]);
  })());
});
