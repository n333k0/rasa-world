// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r13';
const CORE = ['./', 'index.html', 'studio.css?r=13', 'js/app.js?v=13', 'js/store.js?v=13', 'js/scenes.js?v=13', 'js/agent.js?v=13', 'js/assist.js?v=13', 'js/accounts.js?v=13', 'js/world.js?v=13', 'js/routes.js?v=13', 'js/bus.js?v=13', 'js/parts.js?v=13', 'js/hq.js?v=13', 'js/portals.js?v=13', 'js/connectors.js?v=13', 'js/ui.js?v=13', 'js/data.js?v=13', 'js/kit.js?v=13', 'js/custom.js?v=13', 'js/crew.js?v=13', 'js/dock.js?v=13', 'js/tabulah.js?v=13', 'js/find.js?v=13', 'js/voice.js?v=13', 'js/guide.js?v=13', 'js/tips.js?v=13', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== STT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
