// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r10';
const CORE = ['./', 'index.html', 'studio.css?r=10', 'js/app.js?v=10', 'js/store.js?v=10', 'js/scenes.js?v=10', 'js/agent.js?v=10', 'js/assist.js?v=10', 'js/accounts.js?v=10', 'js/world.js?v=10', 'js/routes.js?v=10', 'js/bus.js?v=10', 'js/parts.js?v=10', 'js/hq.js?v=10', 'js/portals.js?v=10', 'js/connectors.js?v=10', 'js/ui.js?v=10', 'js/data.js?v=10', 'js/kit.js?v=10', 'js/custom.js?v=10', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
