// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r14';
const CORE = ['./', 'index.html', 'studio.css?r=14', 'js/app.js?v=14', 'js/store.js?v=14', 'js/scenes.js?v=14', 'js/agent.js?v=14', 'js/assist.js?v=14', 'js/accounts.js?v=14', 'js/world.js?v=14', 'js/routes.js?v=14', 'js/bus.js?v=14', 'js/parts.js?v=14', 'js/hq.js?v=14', 'js/portals.js?v=14', 'js/connectors.js?v=14', 'js/ui.js?v=14', 'js/data.js?v=14', 'js/kit.js?v=14', 'js/custom.js?v=14', 'js/crew.js?v=14', 'js/dock.js?v=14', 'js/tabulah.js?v=14', 'js/find.js?v=14', 'js/voice.js?v=14', 'js/speak.js?v=14', 'js/talk.js?v=14', 'js/guide.js?v=14', 'js/tips.js?v=14', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== STT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
