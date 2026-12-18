// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r25';
const CORE = ['./', 'index.html', 'studio.css?r=25', 'tour.css?r=25', 'js/app.js?v=25', 'js/store.js?v=25', 'js/scenes.js?v=25', 'js/agent.js?v=25', 'js/assist.js?v=25', 'js/accounts.js?v=25', 'js/world.js?v=25', 'js/routes.js?v=25', 'js/bus.js?v=25', 'js/parts.js?v=25', 'js/hq.js?v=25', 'js/portals.js?v=25', 'js/connectors.js?v=25', 'js/ui.js?v=25', 'js/data.js?v=25', 'js/kit.js?v=25', 'js/tour.js?v=25', 'js/tourkit.js?v=25', 'js/clips.js?v=25', 'js/docs.js?v=25', 'js/custom.js?v=25', 'js/look.js?v=25', 'js/crew.js?v=25', 'js/dock.js?v=25', 'js/tabulah.js?v=25', 'js/find.js?v=25', 'js/voice.js?v=25', 'js/speak.js?v=25', 'js/talk.js?v=25', 'js/tts-worker.js?v=25', 'js/guide.js?v=25', 'js/tips.js?v=25', 'js/adapt.js?v=25', 'js/library.js?v=25', 'js/models.js?v=25', 'js/showcase.js?v=25', 'img/bg-home.webp', 'img/bg-live.webp'];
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
