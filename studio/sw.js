// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r6';
const CORE = ['./', 'index.html', 'studio.css?r=6', 'js/app.js?v=6', 'js/store.js?v=6', 'js/scenes.js?v=6', 'js/agent.js?v=6', 'js/assist.js?v=6', 'js/accounts.js?v=6', 'js/world.js?v=6', 'js/routes.js?v=6', 'js/bus.js?v=6', 'js/parts.js?v=6', 'js/hq.js?v=6', 'js/portals.js?v=6', 'js/connectors.js?v=6', 'js/ui.js?v=6', 'js/data.js?v=6', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
