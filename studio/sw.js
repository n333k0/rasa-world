// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r26';
const CORE = ['./', 'index.html', 'studio.css?r=26', 'tour.css?r=26', 'js/app.js?v=26', 'js/store.js?v=26', 'js/scenes.js?v=26', 'js/agent.js?v=26', 'js/assist.js?v=26', 'js/accounts.js?v=26', 'js/world.js?v=26', 'js/routes.js?v=26', 'js/bus.js?v=26', 'js/parts.js?v=26', 'js/hq.js?v=26', 'js/portals.js?v=26', 'js/connectors.js?v=26', 'js/ui.js?v=26', 'js/data.js?v=26', 'js/kit.js?v=26', 'js/tour.js?v=26', 'js/tourkit.js?v=26', 'js/clips.js?v=26', 'js/docs.js?v=26', 'js/custom.js?v=26', 'js/look.js?v=26', 'js/crew.js?v=26', 'js/dock.js?v=26', 'js/tabulah.js?v=26', 'js/find.js?v=26', 'js/voice.js?v=26', 'js/speak.js?v=26', 'js/talk.js?v=26', 'js/tts-worker.js?v=26', 'js/guide.js?v=26', 'js/tips.js?v=26', 'js/adapt.js?v=26', 'js/library.js?v=26', 'js/models.js?v=26', 'js/showcase.js?v=26', 'img/bg-home.webp', 'img/bg-live.webp'];
const STT = 'studio-stt-1';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('studio-r') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // the voice model is cached by the voice itself (and kept across versions): don't copy 90 MB twice
  if (e.request.url.includes('/vendor/tts/')) return;
  // videos stream in ranges straight from the network
  if (e.request.url.includes('/vid/')) return;
  if (e.request.url.includes('/vendor/stt/')) return e.respondWith(caches.open(STT).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
