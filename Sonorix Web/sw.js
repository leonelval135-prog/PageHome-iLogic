/* Sonorix Web · sw.js — caché de la interfaz para abrir sin conexión (la música y las APIs nunca se cachean aquí) */
const V = 'sonorix-web-1.9.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/layout.css', 'css/screens.css', 'css/player.css', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/favicon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
