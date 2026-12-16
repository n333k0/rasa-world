// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r7';
const CORE = ['./', 'index.html', 'studio.css?r=7', 'js/app.js?v=7', 'js/store.js?v=7', 'js/scenes.js?v=7', 'js/agent.js?v=7', 'js/assist.js?v=7', 'js/accounts.js?v=7', 'js/world.js?v=7', 'js/routes.js?v=7', 'js/bus.js?v=7', 'js/parts.js?v=7', 'js/hq.js?v=7', 'js/portals.js?v=7', 'js/connectors.js?v=7', 'js/ui.js?v=7', 'js/data.js?v=7', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
