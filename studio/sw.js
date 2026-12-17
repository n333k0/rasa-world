// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r18';
const CORE = ['./', 'index.html', 'studio.css?r=18', 'tour.css?r=18', 'js/app.js?v=18', 'js/store.js?v=18', 'js/scenes.js?v=18', 'js/agent.js?v=18', 'js/assist.js?v=18', 'js/accounts.js?v=18', 'js/world.js?v=18', 'js/routes.js?v=18', 'js/bus.js?v=18', 'js/parts.js?v=18', 'js/hq.js?v=18', 'js/portals.js?v=18', 'js/connectors.js?v=18', 'js/ui.js?v=18', 'js/data.js?v=18', 'js/kit.js?v=18', 'js/tour.js?v=18', 'js/tourkit.js?v=18', 'js/custom.js?v=18', 'js/look.js?v=18', 'js/crew.js?v=18', 'js/dock.js?v=18', 'js/tabulah.js?v=18', 'js/find.js?v=18', 'js/voice.js?v=18', 'js/speak.js?v=18', 'js/talk.js?v=18', 'js/tts-worker.js?v=18', 'js/guide.js?v=18', 'js/tips.js?v=18', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('studio-r') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // the voice model is cached by the voice itself (and kept across versions): don't copy 90 MB twice
  if (e.request.url.includes('/vendor/tts/')) return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
