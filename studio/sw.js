// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r4';
const CORE = ['./', 'index.html', 'studio.css?r=4', 'js/app.js?v=4', 'js/store.js?v=4', 'js/scenes.js?v=4', 'js/agent.js?v=4', 'js/assist.js?v=4', 'js/accounts.js?v=4', 'js/world.js?v=4', 'js/routes.js?v=4', 'js/bus.js?v=4', 'js/parts.js?v=4', 'js/hq.js?v=4', 'js/portals.js?v=4', 'js/connectors.js?v=4', 'js/ui.js?v=4', 'js/data.js?v=4', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
