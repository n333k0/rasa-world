// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r12';
const CORE = ['./', 'index.html', 'studio.css?r=12', 'js/app.js?v=12', 'js/store.js?v=12', 'js/scenes.js?v=12', 'js/agent.js?v=12', 'js/assist.js?v=12', 'js/accounts.js?v=12', 'js/world.js?v=12', 'js/routes.js?v=12', 'js/bus.js?v=12', 'js/parts.js?v=12', 'js/hq.js?v=12', 'js/portals.js?v=12', 'js/connectors.js?v=12', 'js/ui.js?v=12', 'js/data.js?v=12', 'js/kit.js?v=12', 'js/custom.js?v=12', 'js/crew.js?v=12', 'js/dock.js?v=12', 'js/tabulah.js?v=12', 'js/find.js?v=12', 'js/voice.js?v=12', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== STT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
