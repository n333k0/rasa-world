// Offline shell: Studio's own files are cached so Live mode keeps working without signal.
const V = 'studio-r21';
const CORE = ['./', 'index.html', 'studio.css?r=21', 'tour.css?r=21', 'js/app.js?v=21', 'js/store.js?v=21', 'js/scenes.js?v=21', 'js/agent.js?v=21', 'js/assist.js?v=21', 'js/accounts.js?v=21', 'js/world.js?v=21', 'js/routes.js?v=21', 'js/bus.js?v=21', 'js/parts.js?v=21', 'js/hq.js?v=21', 'js/portals.js?v=21', 'js/connectors.js?v=21', 'js/ui.js?v=21', 'js/data.js?v=21', 'js/kit.js?v=21', 'js/tour.js?v=21', 'js/tourkit.js?v=21', 'js/clips.js?v=21', 'js/custom.js?v=21', 'js/look.js?v=21', 'js/crew.js?v=21', 'js/dock.js?v=21', 'js/tabulah.js?v=21', 'js/find.js?v=21', 'js/voice.js?v=21', 'js/speak.js?v=21', 'js/talk.js?v=21', 'js/tts-worker.js?v=21', 'js/guide.js?v=21', 'js/tips.js?v=21', 'img/bg-home.webp', 'img/bg-live.webp'];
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
