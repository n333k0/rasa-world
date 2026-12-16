// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r8';
const CORE = ['./', 'index.html', 'studio.css?r=8', 'js/app.js?v=8', 'js/store.js?v=8', 'js/scenes.js?v=8', 'js/agent.js?v=8', 'js/assist.js?v=8', 'js/accounts.js?v=8', 'js/world.js?v=8', 'js/routes.js?v=8', 'js/bus.js?v=8', 'js/parts.js?v=8', 'js/hq.js?v=8', 'js/portals.js?v=8', 'js/connectors.js?v=8', 'js/ui.js?v=8', 'js/data.js?v=8', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
