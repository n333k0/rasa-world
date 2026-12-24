// Thrill City loops: shared clock. Every piece is a pure function of time, so one frame can be asked for exactly.
//   page.html            plays live, looping
//   page.html?t=2.4      draws the frame at 2.4 s, then sets window.__noready and the "ready" class
//   window.__seek(t)     the same frame without a reload (tools/render.mjs uses it between frames)
export const Q = new URLSearchParams(location.search);
export const FIXED = Q.has('t');
if (FIXED) document.documentElement.classList.add('cap');

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));           // 0..1 between two times
export const outP4 = (k) => 1 - Math.pow(1 - clamp(k), 4);            // whip in: fast, then lands
export const outP5 = (k) => 1 - Math.pow(1 - clamp(k), 5);
export const inP3 = (k) => Math.pow(clamp(k), 3);
export const inP2 = (k) => Math.pow(clamp(k), 2);
export const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
// stable pseudo-random numbers: the same input always gives the same value, so frames are repeatable
export const hash = (n) => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
export const hash2 = (a, b) => hash(Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

export const FPS = 30;
export const BEAT = 60 / 124;                                         // 124 bpm
export const beatFrame = (b) => Math.round(b * BEAT * FPS);           // a beat, snapped to a video frame
export const beatT = (b) => beatFrame(b) / FPS;

export const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'sync'; i.onload = () => (i.decode ? i.decode().then(() => res(i), () => res(i)) : res(i)); i.onerror = () => rej(new Error('missing image ' + src)); i.src = src; });
export async function loadFonts(list) { await Promise.all(list.map((f) => document.fonts.load(f, 'Thrill City 0123456789'))); await document.fonts.ready; }
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

// play({ dur, draw }) : draw(t) paints the frame for time t (seconds, 0 <= t < dur). It may be async.
export function play({ dur, draw, onResize }) {
  // wait for the browser to present the frame, but never hang on it: a page nobody is looking at may not get frames
  const raf = () => new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 80); });
  const done = () => { document.documentElement.classList.add('ready'); window.__noready = true; };
  const wrap = (t) => ((t % dur) + dur) % dur;
  window.__dur = dur;
  let chain = Promise.resolve();
  window.__seek = (t) => (chain = chain.then(async () => { await draw(wrap(+t)); await raf(); await raf(); return true; }));
  if (FIXED) { window.__seek(+Q.get('t') || 0).then(done); return; }
  let t0 = performance.now(), first = true;
  const tick = async () => {
    if (!document.hidden) { await draw(wrap((performance.now() - t0) / 1000)); if (first) { first = false; done(); } }
    requestAnimationFrame(tick);
  };
  if (onResize) { let k; addEventListener('resize', () => { clearTimeout(k); k = setTimeout(onResize, 120); }); }
  tick();
}
