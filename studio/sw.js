// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r2';
const CORE = ['./', 'index.html', 'studio.css?r=2', 'js/app.js', 'js/store.js', 'js/scenes.js', 'js/agent.js', 'js/assist.js', 'js/accounts.js', 'js/world.js', 'js/routes.js', 'js/bus.js', 'js/parts.js', 'js/hq.js', 'js/portals.js', 'js/connectors.js', 'js/ui.js', 'js/data.js', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
