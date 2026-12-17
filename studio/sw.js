// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r15';
const CORE = ['./', 'index.html', 'studio.css?r=15', 'js/app.js?v=15', 'js/store.js?v=15', 'js/scenes.js?v=15', 'js/agent.js?v=15', 'js/assist.js?v=15', 'js/accounts.js?v=15', 'js/world.js?v=15', 'js/routes.js?v=15', 'js/bus.js?v=15', 'js/parts.js?v=15', 'js/hq.js?v=15', 'js/portals.js?v=15', 'js/connectors.js?v=15', 'js/ui.js?v=15', 'js/data.js?v=15', 'js/kit.js?v=15', 'js/custom.js?v=15', 'js/look.js?v=15', 'js/crew.js?v=15', 'js/dock.js?v=15', 'js/tabulah.js?v=15', 'js/find.js?v=15', 'js/voice.js?v=15', 'js/speak.js?v=15', 'js/talk.js?v=15', 'js/tts-worker.js?v=15', 'js/guide.js?v=15', 'js/tips.js?v=15', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== STT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
