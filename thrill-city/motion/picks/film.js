// The two approved presale flyers, Loop and Marquee, in motion. The flyer itself is the studio's (see index.html);
// this file only moves it: the park is dark, a light runs the logo's coaster track, the sign strikes on, the words arrive.
// One clock: everything is a function of t (GSAP timeline is paused and seeked; the logo is set from t directly).
import { mountLogo } from '/thrill-city/motion/shared/logo2d.js';
import { score } from '/thrill-city/motion/shared/sound.js';

const Q = new URLSearchParams(location.search);
const piece = Q.get('only') || 'p-loop', story = Q.get('fmt') === 'story', marq = piece === 'p-marq';
const S = { width: 1080, height: story ? 1920 : 1350, fps: 30, duration: 8 };
const cl = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - Math.pow(1 - cl(x), 3);

// hit list (seconds): the picture and the sound both read it
const H = marq
  ? { word: 0.25, tr0: 0.7, tr1: 2.7, f1: 2.78, f2: 2.92, strike: 3.1, city: 3.95, corners: 4.5, cta: 4.75 }
  : { tr0: 0.35, tr1: 2.75, f1: 2.84, f2: 2.98, strike: 3.15, city: 4.0, head: 4.65, corners: 5.0, cta: 5.3, rl: 5.55 };

const ready = (async () => {
  await document.fonts.ready;
  const ab = document.querySelector('.ab');
  await Promise.all([...ab.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  // the logo: same box as the studio's <img class="lg">, drawn by the shared lit-logo helper
  const img = ab.querySelector('.lg'), cv = document.createElement('canvas'); cv.className = 'lg';
  img.replaceWith(cv);
  const logo = await mountLogo(cv, { off: 0.12 });
  await document.fonts.load('400 100px "Instrument Serif"');

  const $ = (s) => ab.querySelector(s);
  const bg = $('.bg'), back = $('.back'), tl = gsap.timeline({ paused: true });
  const P4 = 'power4.out';
  // from behind a line: the element rises while its own clip opens, so it appears out of nothing, never fades
  const rise = (el, at, d = 0.6) => { if (!el) return;
    tl.fromTo(el, { yPercent: 105, clipPath: 'inset(-40% -10% 100% -10%)' }, { yPercent: 0, clipPath: 'inset(-40% -10% -40% -10%)', duration: d, ease: P4, immediateRender: true }, at); };
  const from = (el, at, vars, d = 0.5) => { if (!el) return; tl.from(el, { ...vars, duration: d, ease: P4, immediateRender: true }, at); };
  // the picture: a slow pull back for the whole film, dark until the sign strikes
  tl.fromTo(bg, { scale: 1.12 }, { scale: 1, duration: S.duration, ease: 'none', immediateRender: true }, 0);
  if (marq) {
    rise($('.word'), H.word, 0.75);
    from($('.c.bl'), H.corners, { x: -S.width * 0.5 });
    from($('.c.br'), H.cta, { x: S.width * 0.5 });
  } else {
    rise($('.city'), H.head, 0.65);
    from($('.c.tl'), H.corners, { x: -S.width * 0.5 });
    from($('.c.tr'), H.corners + 0.06, { x: S.width * 0.5 });
    from($('.foot .cta'), H.cta, { y: S.height * 0.3 });
    const rl = $('.foot .rl'); if (rl) from(rl, H.rl, story ? { y: -S.height * 0.2 } : { y: S.height * 0.2 });
    const arrow = $('.foot .cta i');            // the arrow nudges twice once everything is in: "tap"
    if (arrow) [6.4, 7.1].forEach((t) => tl.fromTo(arrow, { x: 0, y: 0 }, { x: '0.5em', y: '-0.5em', duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1 }, t));
  }

  const flash = (t, at) => (t >= at && t < at + 2 / S.fps ? 1 : 0);
  function seek(t) {
    t = Math.max(0, Math.min(S.duration, t));
    tl.time(t);
    const tr = cl((t - H.tr0) / (H.tr1 - H.tr0));
    const pre = Math.max(flash(t, H.f1), flash(t, H.f2));                    // two false starts
    const on = t >= H.strike;
    const sc = on ? ease((t - H.strike) / 0.42) : pre ? 1 : 0;
    const buzz = on && t < H.strike + 0.5 ? 0.82 + 0.18 * Math.sin(t * 190) : 1;
    logo.set({ track: t < H.tr0 ? 0 : tr, train: t >= H.tr0 && tr < 1 ? tr : -1, script: sc, city: cl((t - H.city) / 0.45),
      flick: [1, on ? buzz : 0.55, 1] });
    // the sign is the light: the picture sits at 46% until the strike, jumps with each false start, then holds at 100%
    const lit = on ? 0.46 + 0.54 * ease((t - H.strike) / 0.3) : 0.46 + pre * 0.22 + 0.06 * tr;
    bg.style.filter = `brightness(${lit.toFixed(3)})`;
    if (back) back.style.filter = `blur(${(S.width * 0.05).toFixed(1)}px) brightness(${(0.55 * lit).toFixed(3)}) saturate(1.2)`;
  }
  return { seek, logo };
})();

let api;
window.studio = {
  ...S, hits: Object.values(H),
  ready: ready.then((a) => { api = a; }),
  seek(t) { api.seek(t); },
  wav: () => score(S.duration, (k) => {
    k.air(0, S.duration, 0.5);
    if (marq) k.whoosh(H.word - 0.05, 0.5, 0.45, 1);
    const n = 9; for (let i = 0; i < n; i++) k.spark(H.tr0 + (H.tr1 - H.tr0) * (i / (n - 1)), 0.32 + 0.2 * (i / n), 0.16, -0.5 + i / (n - 1));
    k.riser(H.tr0 + 0.6, H.strike, 0.42);
    k.spark(H.f1, 0.7, 0.06); k.spark(H.f2, 0.8, 0.06);
    k.thunk(H.strike, 0.9); k.hum(H.strike, S.duration, 0.5, 0.04); k.chord(H.strike, ['D3', 'A3', 'F4', 'C5'], S.duration - H.strike, 0.55);
    ['D5', 'F5', 'A5', 'D6'].forEach((nt, i) => k.ping(H.city + i * 0.1125, nt, 0.34, -0.3 + i * 0.2));
    if (!marq) k.whoosh(H.head - 0.08, 0.5, 0.4, 1);
    k.tap(H.corners, 0.5, -0.5); k.tap(H.corners + 0.06, 0.5, 0.5); k.tap(H.cta, 0.6);
    // the night starts: four on the floor from the first bar after the strike, 124 bpm
    const beat = 60 / 124; let b = 0;
    for (let t = H.strike + beat * 2; t < S.duration - 0.05; t += beat, b++) { k.kick(t, 0.62); k.hat(t + beat / 2, 0.22); if (b % 2 === 0) k.bass(t, 'D1', beat * 0.9, 0.5); else k.bass(t + beat / 2, 'D1', beat * 0.4, 0.4); }
  }, { seed: marq ? 11 : 5 }),
};
await window.studio.ready;
if (Q.has('t')) window.studio.seek(parseFloat(Q.get('t')));
else if (Q.has('shoot')) window.studio.seek(0);
else { const t0 = performance.now(); const loop = (n) => { window.studio.seek(((n - t0) / 1000) % (S.duration + 1)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
