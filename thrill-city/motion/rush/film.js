// Thrill City, "Rush": a hype cut of the campaign pictures on the beat of the house kit (124 bpm).
// Every cut sits on a beat (Math.round(beat(n) * 30) frames). Each picture moves: fast push-ins, whip pans with
// directional blur, zoom punches on the kick, colour split on hits, a strobe passage, then a four-beat break where the
// kick stops (slow push on the scream), the drop, the fastest run, and the real logo on a dark picture.
// One clock: cam(t) is a pure function of t, seek(t) only draws it. No Date, no random, nothing carried between frames.
import { score } from '../shared/sound.js';
import { B, beat, groove, roll, drop } from '../shared/house.js';
import { q, FPS, clamp, makeStage, quad, loadImg, tex, bind, cover, makeWords, makeEnd, run } from './kit.js';

const FMT = {     // u: type unit in px; logo: share of the width; logoY, place, cta: share of the height; stack: words as two wall-to-wall lines
  story: { w: 1080, h: 1920, u: 10.8, logo: 0.8, logoY: 0.4, place: 0.655, cta: 0.735, stack: true, low: 0.73 },
  feed:  { w: 1080, h: 1350, u: 10.8, logo: 0.78, logoY: 0.365, place: 0.725, cta: 0.84, stack: true, low: 0.77 },
  wide:  { w: 1920, h: 1080, u: 10.4, logo: 0.36, logoY: 0.385, place: 0.755, cta: 0.875, stack: false, low: 0.74 },
};
const { F, W, H, gl, S } = makeStage(FMT, 15.5);
const STROBE = q.get('strobe') !== '0', NF = Math.round(S.duration * FPS);

// ---------- the cut, in beats ----------
const C = { grip: 0, helmet: 2, speaker: 4, dogs: 5, ferris: 6, swing: 7, loop: 8, couple: 10,
  BREAK: 12, STROBE: 15, DROP: 16, prism: 18, bumper: 19, snake: 19.5, moth: 20, cherries: 20.5, phones: 21, boots: 21.5, FLURRY: 22, la: 24,
  END: 26, PLACE: 26.75, CTA: 27.25, TOTAL: 32 };
const fr = (b) => Math.round(beat(b) * FPS), at = (b) => fr(b) / FPS;

// img; b: first beat; f: the point of the picture the lens holds; z: zoom from, to; whip: the side the camera whips in from;
// spin: radians the picture turns in from; rv: turn per second; zb: zoom blur; pop: zoom punch on the cut; slow: an even push
const SHOTS = [
  { img: 'chrome-grip', b: C.grip, f: [0.44, 0.43], z: [1.0, 1.55], zb: 0.06 },
  { img: 'helmet', b: C.helmet, f: [0.58, 0.36], z: [1.55, 1.15], whip: [1, 0] },
  { img: 'speaker-coaster', b: C.speaker, f: [0.44, 0.68], z: [1.0, 1.6], zb: 0.07, pop: 1.6 },
  { img: 'dogs', b: C.dogs, f: [0.42, 0.52], z: [1.4, 1.12], whip: [0, 1] },
  { img: 'ferris-vinyl', b: C.ferris, f: [0.5, 0.41], z: [1.2, 1.5], spin: -0.9, rv: 0.55 },
  { img: 'fairy-swing', b: C.swing, f: [0.5, 0.44], z: [1.35, 1.1], whip: [-1, 0] },
  { img: 'neon-loop-moon', b: C.loop, f: [0.56, 0.4], z: [1.0, 2.0], zb: 0.07 },
  { img: 'couple', b: C.couple, f: [0.5, 0.4], z: [1.0, 1.06], pop: 1.5 },
  { img: 'couple', b: C.couple + 0.5, f: [0.36, 0.3], z: [1.5, 1.58], pop: 1.5 },
  { img: 'couple', b: C.couple + 1, f: [0.62, 0.36], z: [1.9, 2.0], pop: 1.5 },
  { img: 'couple', b: C.couple + 1.5, f: [0.5, 0.33], z: [1.25, 1.32], pop: 2 },
  { img: 'scream', b: C.BREAK, f: [0.52, 0.42], z: [1.0, 1.34], slow: true, brk: true },
  { img: 'crowd-rainbow', b: C.DROP, f: [0.5, 0.45], z: [1.75, 1.05], drop: true },
  { img: 'crowd-rainbow', b: C.DROP + 1, f: [0.5, 0.6], z: [1.45, 1.62], pop: 2 },
  { img: 'prism-rider', b: C.prism, f: [0.55, 0.4], z: [1.0, 1.4], zb: 0.03, pop: 1.5 },
  { img: 'bumper-car', b: C.bumper, f: [0.5, 0.45], z: [1.4, 1.2], whip: [1, 0] },
  { img: 'snake', b: C.snake, f: [0.52, 0.42], z: [1.15, 1.35], spin: 0.8 },
  { img: 'moth', b: C.moth, f: [0.5, 0.42], z: [1.7, 1.15], pop: 2 },
  { img: 'cherries-red', b: C.cherries, f: [0.5, 0.52], z: [1.3, 1.15], whip: [0, -1] },
  { img: 'headphones', b: C.phones, f: [0.5, 0.42], z: [1.0, 1.28], zb: 0.05, pop: 1.5 },
  { img: 'red-boots', b: C.boots, f: [0.56, 0.42], z: [1.35, 1.15], whip: [-1, 0] },
  // the flurry: eight quarter-beat flashes, tight on details of pictures already seen (teeth, visor, fangs, hub, mouth, fist, wings, moon)
  { img: 'dogs', b: C.FLURRY, f: [0.62, 0.72], z: [2.2, 2.45], fl: 1 },
  { img: 'helmet', b: C.FLURRY + 0.25, f: [0.55, 0.3], z: [2.0, 2.25], fl: 1 },
  { img: 'snake', b: C.FLURRY + 0.5, f: [0.62, 0.2], z: [2.3, 2.6], fl: 1 },
  { img: 'ferris-vinyl', b: C.FLURRY + 0.75, f: [0.5, 0.41], z: [2.3, 2.8], fl: 1, rv: 2 },
  { img: 'scream', b: C.FLURRY + 1, f: [0.6, 0.38], z: [2.0, 2.25], fl: 1 },
  { img: 'chrome-grip', b: C.FLURRY + 1.25, f: [0.42, 0.42], z: [1.9, 2.15], fl: 1 },
  { img: 'moth', b: C.FLURRY + 1.5, f: [0.5, 0.4], z: [1.8, 2.05], fl: 1 },
  { img: 'neon-loop-moon', b: C.FLURRY + 1.75, f: [0.56, 0.47], z: [2.2, 2.7], fl: 1 },
  { img: 'poppy-la', b: C.la, f: [0.45, 0.36], z: [1.0, 1.22], pop: 2 },
  { img: 'poppy-la', b: C.la + 1, f: [0.5, 0.84], z: [1.5, 2.0], zb: 0.035, pop: 2 },
  { img: 'w-galaxy', b: C.END, f: [0.5, 0.5], z: [1.3, 1.75], rv: 0.11, slow: true, end: true },
].map((s) => ({ ...s, f0: fr(s.b) }));

// ---------- load ----------
const names = [...new Set(SHOTS.map((s) => s.img))];
const pics = Object.fromEntries(await Promise.all(names.map(async (n) => { const im = await loadImg(n); await im.decode().catch(() => {}); return [n, { t: tex(gl, im), a: im.naturalWidth / im.naturalHeight }]; })));
const words = await makeWords(W, H), end = await makeEnd(F, W, H);
const T = (b) => at(b);
const two = (a, ta, b2, tb, out, o = {}) => words.block(F.stack && !o.line ? [[[a, T(ta)]], [[b2, T(tb)]]] : [[[a, T(ta)], [b2, T(tb)]]],
  { cy: o.line ? F.low : 0.5, out: T(out), maxH: F.stack ? (F.h > 1500 ? 0.56 : 0.72) : 1, maxCap: F.stack ? (o.line ? 0.2 : 1) : (o.line ? 0.24 : 0.42) });
two('Hold', 1, 'Tight', 2, 3);
two('After', C.loop, 'Dark', C.loop + 1, C.couple);
two('Let', C.BREAK + 1, 'Go', C.BREAK + 2, C.DROP, { line: true });
two('All', C.DROP, 'Night', C.DROP + 1, C.prism);
two('Los', C.la, 'Angeles', C.la + 1, C.END);

const P = quad(gl, /* glsl */`
  uniform sampler2D uTex; uniform vec2 uRes, uC, uPan, uBlur;
  uniform float uAspT, uZ, uRot, uRB, uZB, uSplit, uFlash, uDim, uInv, uSat, uFrame;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec2 toUv(vec2 g, float aF) { float h = max(1.0, aF / uAspT); return g / vec2(h * uAspT, h) + uC; }
  void main() {
    float aF = uRes.x / uRes.y; vec2 f = (vUv - 0.5) * vec2(aF, 1.0);
    float j = hash(vUv * uRes + uFrame * 7.0) - 0.5; vec3 acc = vec3(0.0);
    const int N = 18;
    for (int i = 0; i < N; i++) {                       // one loop: directional, turning and zoom blur, each tap split in colour
      float o = (float(i) + 0.5 + j) / float(N) - 0.5, a = uRot + uRB * o, c = cos(a), s = sin(a);
      vec2 g = f - uPan - uBlur * o; g = vec2(c * g.x - s * g.y, s * g.x + c * g.y) / (uZ * (1.0 + uZB * o));
      acc.r += texture(uTex, toUv(g * (1.0 + uSplit), aF)).r;
      acc.g += texture(uTex, toUv(g, aF)).g;
      acc.b += texture(uTex, toUv(g * (1.0 - uSplit), aF)).b;
    }
    vec3 c = acc / float(N);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, uSat); c = mix(c, c * c * (3.0 - 2.0 * c), 0.4);
    c *= uDim; c = mix(c, 1.0 - c, uInv); c += uFlash;
    c *= mix(0.68, 1.0, smoothstep(1.05, 0.3, length(f) * (aF > 1.0 ? 0.9 : 1.25)));
    c += (hash(vUv * uRes * 0.5 + uFrame * 1.7) - 0.5) * 0.05;
    outColor = vec4(c, 1.0);
  }`);
P.sampler('uTex', 0);

// ---------- the camera, a pure function of t ----------
function cam(t) {
  const f = Math.floor(t * FPS + 1e-4); let i = SHOTS.length - 1; while (i > 0 && SHOTS[i].f0 > f) i--;
  const sh = SHOTS[i], nx = SHOTS[i + 1], lf = t * FPS - sh.f0, lt = lf / FPS, len = (nx ? nx.f0 : NF) - sh.f0, p = clamp(lf / len), left = len - lf;
  const kick = (t < at(C.BREAK) || t >= at(C.DROP)) && t < beat(C.TOTAL), punch = kick ? Math.exp(-(t - beat(Math.floor(t / B + 1e-6))) * 10) : 0, hit = Math.exp(-lf / 2.2);
  const e = sh.slow ? p : 1 - Math.pow(1 - p, 2);
  let z = sh.z[0] * Math.pow(sh.z[1] / sh.z[0], e) * (1 + 0.045 * punch) * (1 + 0.07 * (sh.pop ?? 1) * hit);
  let pan = [0, 0], blur = [0, 0], rot = 0, rb = 0, zb = (sh.zb ?? 0) * (1 - 0.6 * p) + 0.05 * (sh.pop ? hit : 0);
  let split = 0.0015 + 0.016 * hit + 0.006 * punch, flash = 0, dim = 1, inv = 0, sat = 1.15;
  const wi = Math.min(5, len * 0.4), wo = Math.min(3, len * 0.25);      // a whip takes five frames to land and three to leave; less in a half-beat shot
  if (sh.whip) { const k = clamp(lf / wi), a = Math.pow(1 - k, 3), b = Math.pow(1 - k, 2); pan = [sh.whip[0] * 0.85 * a, sh.whip[1] * 0.85 * a]; blur = [sh.whip[0] * 0.6 * b, sh.whip[1] * 0.6 * b]; }
  if (nx?.whip && left <= wo) { const k = 1 - left / wo; pan[0] -= nx.whip[0] * 0.4 * k * k; pan[1] -= nx.whip[1] * 0.4 * k * k; blur[0] += nx.whip[0] * 0.5 * k; blur[1] += nx.whip[1] * 0.5 * k; }
  if (sh.spin) { const k = clamp(lf / (wi + 1)); rot = sh.spin * Math.pow(1 - k, 3); rb = sh.spin * 0.6 * Math.pow(1 - k, 2); }
  if (nx?.spin && left <= wo) { const k = 1 - left / wo; rot -= nx.spin * 0.3 * k * k; rb += nx.spin * 0.4 * k; }
  if (sh.rv) { rot += sh.rv * lt; rb += sh.rv * 0.07; }
  if (sh.brk) {                                  // the break: the kick is gone, the picture holds its breath, then strobes into the drop
    sat = 0.82; dim = 0.9; zb = 0.1 * Math.pow(p, 3);
    const j = f - fr(C.STROBE), n = fr(C.DROP) - fr(C.STROBE);
    if (j >= 0) { if (STROBE) { if (j < n / 2) dim = j % 4 < 2 ? 1 : 0.07; else { inv = j % 2; flash = j % 2 ? 0.12 : 0; dim = 1; } sat = 1.1; } else dim = 0.9 + 0.25 * (j / n); }
  }
  if (sh.drop) { flash = Math.exp(-lf / 3); const a = 0.035 * Math.exp(-lt * 5); pan = [a * Math.sin(lt * 83), a * Math.cos(lt * 71)]; split += 0.02 * Math.exp(-lf / 5); zb += 0.12 * Math.exp(-lf / 4); }
  if (sh.fl) { flash = 0.28 * hit; split += 0.012; zb += 0.05; }
  if (sh.end) { dim = 0.24 + 0.06 * punch; sat = 1.05; split = 0.002 + 0.004 * punch; zb = 0.02; z *= 1 / (1 + 0.07 * hit); }
  return { f, sh, lf, z, pan, blur, rot, rb, zb, split, flash, dim, inv, sat, punch };
}

function seek(t) {
  t = clamp(t, 0, S.duration);
  const c = cam(t), pic = pics[c.sh.img], own = words.seek(t, { pulse: 1 + 0.025 * c.punch });
  bind(gl, 0, pic.t);
  P.set({ uRes: [W, H], uAspT: pic.a, uC: cover(W / H, pic.a, c.z, c.sh.f[0], c.sh.f[1]), uPan: c.pan, uBlur: c.blur, uZ: c.z, uRot: c.rot, uRB: c.rb, uZB: c.zb,
    uSplit: c.split, uFlash: c.flash, uDim: c.dim * (1 - 0.34 * own), uInv: c.inv, uSat: c.sat, uFrame: c.f });
  P.draw();
  end.seek(t, { logo: at(C.END) + 3 / FPS, place: at(C.PLACE), cta: at(C.CTA) }, 'slam');
  end.flash(c.sh.end ? Math.exp(-c.lf / 1.6) : 0);
}

const cuts = SHOTS.map((s) => s.f0 / FPS), kicks = [...Array(C.TOTAL).keys()].filter((n) => n < C.BREAK || n >= C.DROP).map(beat);
window.studio = {
  ...S, ready: Promise.resolve(), seek,
  hits: [...new Set([...cuts, ...kicks, at(C.STROBE), at(C.PLACE), at(C.CTA)].map((x) => +x.toFixed(4)))].sort((a, b) => a - b),
  cuts, drops: [at(C.DROP), at(C.END)],
  probe: (t) => { const c = cam(t), ct = cover(W / H, pics[c.sh.img].a, c.z, c.sh.f[0], c.sh.f[1]); return { lens: [ct[0] - c.pan[0], ct[1] - c.pan[1], c.z] }; },
  wav: () => score(S.duration, (k) => {
    k.air(0, S.duration, 0.4);
    groove(k, { from: 0, to: beat(C.TOTAL), breaks: [[beat(C.BREAK), beat(C.DROP)]] });
    SHOTS.filter((s) => s.whip || s.spin).forEach((s, i) => k.whoosh(s.f0 / FPS - 0.16, 0.32, 0.4, i % 2 ? -1 : 1, s.whip ? s.whip[0] * 0.6 : 0));   // air on every whip
    k.riser(beat(C.BREAK), beat(C.DROP), 1); roll(k, beat(C.BREAK + 2), beat(C.DROP), 0.9); k.chord(beat(C.BREAK), ['C3', 'G3', 'B3', 'E4'], beat(4) + 1.2, 0.6);
    drop(k, beat(C.DROP), 0.9);
    roll(k, beat(C.FLURRY), beat(C.la), 0.4); k.riser(beat(C.la), beat(C.END), 0.35); k.whoosh(beat(C.END) - 0.45, 0.45, 0.5, 1);
    drop(k, beat(C.END), 0.75); k.thunk(beat(C.END), 0.7);
    k.tap(at(C.PLACE), 0.5); k.tap(at(C.CTA), 0.6);
  }, { seed: 124, wet: 0.16 }),
};
run(S, seek);
