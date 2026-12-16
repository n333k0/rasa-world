// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r11';
const CORE = ['./', 'index.html', 'studio.css?r=11', 'js/app.js?v=11', 'js/store.js?v=11', 'js/scenes.js?v=11', 'js/agent.js?v=11', 'js/assist.js?v=11', 'js/accounts.js?v=11', 'js/world.js?v=11', 'js/routes.js?v=11', 'js/bus.js?v=11', 'js/parts.js?v=11', 'js/hq.js?v=11', 'js/portals.js?v=11', 'js/connectors.js?v=11', 'js/ui.js?v=11', 'js/data.js?v=11', 'js/kit.js?v=11', 'js/custom.js?v=11', 'js/crew.js?v=11', 'js/dock.js?v=11', 'img/bg-home.webp', 'img/bg-live.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
