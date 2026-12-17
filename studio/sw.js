// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r24';
const CORE = ['./', 'index.html', 'studio.css?r=24', 'tour.css?r=24', 'js/app.js?v=24', 'js/store.js?v=24', 'js/scenes.js?v=24', 'js/agent.js?v=24', 'js/assist.js?v=24', 'js/accounts.js?v=24', 'js/world.js?v=24', 'js/routes.js?v=24', 'js/bus.js?v=24', 'js/parts.js?v=24', 'js/hq.js?v=24', 'js/portals.js?v=24', 'js/connectors.js?v=24', 'js/ui.js?v=24', 'js/data.js?v=24', 'js/kit.js?v=24', 'js/tour.js?v=24', 'js/tourkit.js?v=24', 'js/clips.js?v=24', 'js/docs.js?v=24', 'js/custom.js?v=24', 'js/look.js?v=24', 'js/crew.js?v=24', 'js/dock.js?v=24', 'js/tabulah.js?v=24', 'js/find.js?v=24', 'js/voice.js?v=24', 'js/speak.js?v=24', 'js/talk.js?v=24', 'js/tts-worker.js?v=24', 'js/guide.js?v=24', 'js/tips.js?v=24', 'js/adapt.js?v=24', 'js/library.js?v=24', 'js/models.js?v=24', 'js/showcase.js?v=24', 'img/bg-home.webp', 'img/bg-live.webp'];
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
