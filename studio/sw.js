// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r19';
const CORE = ['./', 'index.html', 'studio.css?r=19', 'tour.css?r=19', 'js/app.js?v=19', 'js/store.js?v=19', 'js/scenes.js?v=19', 'js/agent.js?v=19', 'js/assist.js?v=19', 'js/accounts.js?v=19', 'js/world.js?v=19', 'js/routes.js?v=19', 'js/bus.js?v=19', 'js/parts.js?v=19', 'js/hq.js?v=19', 'js/portals.js?v=19', 'js/connectors.js?v=19', 'js/ui.js?v=19', 'js/data.js?v=19', 'js/kit.js?v=19', 'js/tour.js?v=19', 'js/tourkit.js?v=19', 'js/clips.js?v=19', 'js/custom.js?v=19', 'js/look.js?v=19', 'js/crew.js?v=19', 'js/dock.js?v=19', 'js/tabulah.js?v=19', 'js/find.js?v=19', 'js/voice.js?v=19', 'js/speak.js?v=19', 'js/talk.js?v=19', 'js/tts-worker.js?v=19', 'js/guide.js?v=19', 'js/tips.js?v=19', 'img/bg-home.webp', 'img/bg-live.webp'];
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
