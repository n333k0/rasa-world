// Thrill City, "Prism": one picture (brand/img/prism-rider.jpg) and the light behind it.
// Rays sweep out from behind the silhouette (the light sits behind the neck), the picture splits into its colours on
// every hit and closes again, the coaster lights in the hair catch the light in turn, and a slow push speeds up into a
// white-hot flash that cuts to the logo. All of it is one shader over the picture; the words are HTML.
// One clock: cam(t) is a pure function of t. No Date, no random, nothing carried between frames.
import { score } from '../shared/sound.js';
import { B, beat, groove, stab, drop } from '../shared/house.js';
import { FPS, clamp, lerp, smooth, makeStage, quad, loadImg, tex, bind, cover, makeWords, makeEnd, run } from './kit.js';

const FMT = {     // low: where the line of words sits; cap: the height of its capitals (share of the height); fy: what the lens holds at the start
  story: { w: 1080, h: 1920, u: 10.8, logo: 0.8, logoY: 0.4, place: 0.655, cta: 0.735, low: 0.775, cap: 0.115, f: [0.52, 0.5] },
  feed:  { w: 1080, h: 1350, u: 10.8, logo: 0.78, logoY: 0.365, place: 0.725, cta: 0.84, low: 0.815, cap: 0.15, f: [0.5, 0.5] },
  wide:  { w: 1920, h: 1080, u: 10.4, logo: 0.36, logoY: 0.385, place: 0.755, cta: 0.875, low: 0.8, cap: 0.2, f: [0.5, 0.36] },
};
const { F, W, H, gl, S } = makeStage(FMT, 8.7);

// ---------- timings, in beats (124 bpm) ----------
const T = { GROOVE: 4, one: 5, more: 6, out1: 8, ACCEL: 8, no: 9, brakes: 10, FLASH: 12, PLACE: 12.75, CTA: 13.25, TOTAL: 18,
  // the hits the picture splits on: [beat, strength]. From beat 4 they are the stabs of the house groove (off the beat), before it three stabs of their own.
  SPLITS: [[2, 0.5], [3, 0.5], [3.5, 0.6], [4, 1], [5.5, 0.75], [6.75, 0.75], [8, 0.6], [9.5, 0.85], [10.75, 0.85], [11.25, 0.6], [11.5, 0.7], [11.75, 0.8], [13.5, 0.35], [14.75, 0.35], [17.5, 0.3]] };
const fr = (b) => Math.round(beat(b) * FPS), at = (b) => fr(b) / FPS;
const LIGHT = [0.67, 0.56], AT = 1122 / 1402, ZF = 3.4;      // where the light sits in the picture; how far the push goes
const HAIR = [[0.27, 0.27], [0.5, 0.34]];                    // the opening: from the coaster in the hair to the face

const img = await loadImg('prism-rider'); await img.decode().catch(() => {});
// the small lights (the coaster in the hair, the park behind the neck): whatever is much brighter than the air around it, kept in its own colour
function lights(im) {
  const w = im.naturalWidth, h = im.naturalHeight, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const src = mk(), sx = src.getContext('2d', { willReadFrequently: true }); sx.drawImage(im, 0, 0); const px = sx.getImageData(0, 0, w, h), d = px.data;
  const bl = mk(), bx = bl.getContext('2d', { willReadFrequently: true }); bx.filter = `blur(${Math.round(w * 0.012)}px)`; bx.drawImage(src, 0, 0); const pb = bx.getImageData(0, 0, w, h).data;
  const lum = (a, i) => (0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]) / 255;
  for (let i = 0; i < w * h * 4; i += 4) { const k = clamp((lum(d, i) - lum(pb, i) - 0.1) / 0.22) * clamp((lum(d, i) - 0.55) / 0.25); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; d[i + 3] = 255; }
  const out = mk(); out.getContext('2d').putImageData(px, 0, 0); return out;
}
const TX = [tex(gl, img), tex(gl, lights(img))]; TX.forEach((t, i) => bind(gl, i, t));
const words = await makeWords(W, H), end = await makeEnd(F, W, H);
words.block([[['One', at(T.one)], ['more', at(T.more)]]], { cy: F.low, out: at(T.out1), maxCap: F.cap });
words.block([[['No', at(T.no)], ['brakes', at(T.brakes)]]], { cy: F.low, out: at(T.FLASH), maxCap: F.cap });

const P = quad(gl, /* glsl */`
  uniform sampler2D uTex, uLights; uniform vec2 uRes, uC;
  uniform float uAspT, uZ, uTime, uFrame, uDisp, uGhost, uRays, uSweep, uBeam, uHalo, uHaloR, uGlint, uExp, uWhite, uSoft, uSat, uScrim, uScrimY, uPool; uniform vec2 uPoolAt;
  const vec2 LP = vec2(${LIGHT[0]}, ${LIGHT[1]});
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec2 iso(vec2 p) { return vec2(p.x, p.y / uAspT); }
  vec3 sp(float x) { return clamp(vec3(1.0 - abs(x - 0.18) * 3.2, 1.0 - abs(x - 0.5) * 3.2, 1.0 - abs(x - 0.82) * 3.2), 0.0, 1.0); }     // red to violet
  void main() {
    float aF = uRes.x / uRes.y, hh = max(1.0, aF / uAspT); vec2 f = (vUv - 0.5) * vec2(aF, 1.0);
    float j = hash(vUv * uRes + uFrame * 7.0) - 0.5;
    vec2 p0 = f / uZ / vec2(hh * uAspT, hh) + uC, dq = iso(p0) - iso(LP); float r = length(dq), a = atan(dq.y, dq.x);
    // the picture, split into its colours along the ray from the light (and sideways on a hit): fourteen taps from red to violet
    vec3 col = vec3(0.0), ws = vec3(0.0); const int N = 16; vec2 gx = dFdx(p0) * exp2(uSoft), gy = dFdy(p0) * exp2(uSoft);      // the sharpness comes from the lens, not from the jittered taps
    for (int i = 0; i < N; i++) { float x = (float(i) + 0.5) / float(N), o = x - 0.5 + j / float(N); vec3 w = sp(x);
      col += textureGrad(uTex, LP + (p0 - LP) * (1.0 + uDisp * o) + vec2(0.94, 0.34) * uGhost * o, gx, gy).rgb * w; ws += w; }
    col /= ws;
    float l0 = lum(col); col = mix(vec3(l0), col, uSat);
    // rays: what is bright between here and the light reaches here; the dark silhouette holds it back. Turning wedges make them sweep.
    vec3 rays = vec3(0.0); float dec = 1.0;
    for (int i = 1; i <= 24; i++) { vec3 c = textureLod(uTex, mix(p0, LP, (float(i) + j) / 24.0 * 0.94), 2.5).rgb; rays += c * smoothstep(0.42, 0.9, lum(c)) * dec; dec *= 0.96; }
    float wedge = pow(0.5 + 0.5 * sin(a * 7.0 + uSweep), 8.0) + 0.6 * pow(0.5 + 0.5 * sin(a * 13.0 - uSweep * 1.3 + 1.0), 10.0) + 0.5 * pow(0.5 + 0.5 * sin(a * 3.0 + uSweep * 0.6 + 2.0), 4.0);
    float open_ = smoothstep(0.12, 0.4, lum(textureLod(uTex, p0, 4.0).rgb));                         // 0 on the silhouette, 1 on the lit air
    col += rays / 24.0 * (0.3 + 2.0 * wedge) * (0.3 + 0.7 * open_) * uRays;
    col += vec3(1.0, 0.86, 0.68) * wedge * exp(-r * 3.4) * open_ * uBeam;
    // two rainbow arcs around the light, like the ones the lens already drew: they widen on a hit and come back
    for (int k = 0; k < 2; k++) { float rr = uHaloR * (k == 0 ? 1.0 : 1.62) * (1.0 + 0.02 * sin(a * 3.0 + uTime)), x = (r - rr) / (0.026 + 0.016 * float(k));
      float arc = pow(0.5 + 0.5 * sin(a * (k == 0 ? 1.0 : 2.0) + 2.4 + float(k) * 1.9 + uTime * 0.35), 2.0);
      col += sp(clamp(0.5 - x * 0.42, 0.0, 1.0)) * exp(-x * x) * arc * uHalo * 0.75 * (0.3 + 0.7 * open_); }
    // the coaster lights catch the light: a four-point star on everything bright, running along the track
    vec3 st = vec3(0.0);
    float wave = pow(0.5 + 0.5 * sin(dot(iso(p0), vec2(9.0, 5.0)) - uTime * 7.0), 3.0), len = 0.02 * (0.5 + wave) / uZ * 1.4;
    for (int i = 0; i < 10; i++) { float o = (float(i) + 0.5 + j) / 10.0, wg = (1.0 - o) * (1.0 - o); o *= len;
      st += (textureLod(uLights, p0 + vec2(o, 0.0), 0.0).rgb + textureLod(uLights, p0 - vec2(o, 0.0), 0.0).rgb + textureLod(uLights, p0 + vec2(0.0, o * uAspT), 0.0).rgb + textureLod(uLights, p0 - vec2(0.0, o * uAspT), 0.0).rgb) * wg; }
    col += (st / 3.0 + textureLod(uLights, p0, 1.0).rgb * 0.6) * (0.3 + 1.7 * wave) * uGlint * vec3(1.0, 0.92, 0.8);
    col *= 1.0 - uScrim * smoothstep(uScrimY - 0.2, uScrimY + 0.02, vUv.y);                          // the frame darkens under the words, like the shoulder already does
    col = col * uExp + uWhite;
    col *= 1.0 - uPool * exp(-dot((f - uPoolAt) * vec2(1.0, 1.25), (f - uPoolAt) * vec2(1.0, 1.25)) / 0.05);            // the picture is held down behind the logo
    col = mix(col, 0.72 + 0.28 * (1.0 - exp(-(col - 0.72) / 0.28)), step(0.72, col));
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.3);
    col *= mix(0.62, 1.0, smoothstep(1.1, 0.3, length(f) * (aF > 1.0 ? 0.9 : 1.2)));
    col += (hash(vUv * uRes * 0.5 + uFrame * 1.7) - 0.5) * 0.045;
    outColor = vec4(col, 1.0);
  }`);
P.sampler('uTex', 0); P.sampler('uLights', 1);

// ---------- the camera and the light, pure functions of t ----------
const aF = W / H, hh = Math.max(1, aF / AT);
function cam(t) {
  const b = t / B, end_ = t >= at(T.FLASH), kA = clamp((b - T.ACCEL) / (T.FLASH - T.ACCEL)), acc = Math.pow(kA, 2.6);
  const kick = b >= T.GROOVE && b < T.TOTAL, punch = kick ? Math.exp(-(t - beat(Math.floor(b + 1e-6))) * 9) : 0;
  const hit = T.SPLITS.reduce((m, [hb, amp]) => { const d = t - beat(hb); return d >= 0 ? m + amp * Math.exp(-d * 6.5) : m; }, 0), dE = t - at(T.FLASH);
  let z, c;
  if (end_) { z = lerp(1.32, 1.2, clamp(dE / 2.9)) * (1 + 0.012 * punch); c = cover(aF, AT, z, LIGHT[0], LIGHT[1] - (F.logoY - 0.5) / (z * hh)); }
  else if (b < T.GROOVE) { const k = smooth(b / T.GROOVE); z = lerp(1.8, 1.55, k) * (1 + 0.02 * hit); c = cover(aF, AT, z, lerp(HAIR[0][0], HAIR[1][0], k), lerp(HAIR[0][1], HAIR[1][1], k)); }      // close on the coaster in the hair, drifting to the face
  else { const k = clamp((b - T.GROOVE) / (T.FLASH - T.GROOVE));      // the slow push drifts across the face while it closes in; from ACCEL it dives for the light
    z = (1.05 + 0.3 * k) * Math.pow(ZF / 1.25, acc) * (1 + 0.02 * punch + 0.025 * hit); c = cover(aF, AT, z, lerp(F.f[0] - 0.05 + 0.14 * k, LIGHT[0], acc), lerp(F.f[1] + 0.03 - 0.06 * k, LIGHT[1], acc)); }
  const open = clamp(b / T.GROOVE);                                   // the light comes up over the first four beats
  return { b, z, c, punch, hit, end_, kA,
    disp: end_ ? 0.02 + 0.08 * hit + 0.02 * punch : 0.012 + 0.12 * hit + 0.02 * punch + 0.22 * acc,
    ghost: end_ ? 0.006 * hit : 0.03 * hit,
    rays: end_ ? 0.6 + 0.3 * punch : 0.3 + 0.25 * open + 0.35 * hit + 1.5 * Math.pow(kA, 4), sweep: t * 1.5 + 0.9 * Math.sin(t * 0.9) + (end_ ? 2 : 0),
    beam: end_ ? 0.2 + 0.1 * punch : 0.08 + 0.14 * open + 0.2 * hit + 0.9 * Math.pow(kA, 4),
    halo: end_ ? 0.22 + 0.3 * hit + 0.1 * punch : 0.1 + 0.14 * open + 0.42 * hit, haloR: 0.3 + 0.03 * Math.sin(t * 1.1) + 0.1 * hit + (end_ ? 0.06 : 0.35 * acc),
    glint: end_ ? 0.5 : 0.5 + 0.9 * open + 1.2 * hit + 0.5 * punch,
    exp: end_ ? 0.34 + 0.05 * punch + 0.03 * hit : 0.6 + 0.3 * open + 0.14 * hit + 0.05 * punch + 0.8 * Math.pow(kA, 5),
    white: end_ ? 0 : 0.9 * Math.pow(kA, 10), soft: end_ ? 1.6 : 0, sat: end_ ? 0.9 : 1.08 + 0.25 * hit,
    flash: end_ ? Math.exp(-Math.pow(dE * FPS, 2) / 8) : Math.pow(kA, 14) };      // white for two frames, gone in five
}

function seek(t) {
  t = clamp(t, 0, S.duration);
  const c = cam(t);
  const own = words.seek(t, { pulse: (1 + 0.02 * c.punch) * (1 + 1.6 * Math.pow(clamp((c.kA - 0.86) / 0.14), 2)) });      // in the last quarter second the words come at the lens
  P.set({ uRes: [W, H], uAspT: AT, uC: c.c, uZ: c.z, uTime: t, uFrame: Math.floor(t * FPS + 1e-4), uDisp: c.disp, uGhost: c.ghost, uRays: c.rays, uSweep: c.sweep, uBeam: c.beam,
    uHalo: c.halo, uHaloR: c.haloR, uGlint: c.glint, uExp: c.exp, uWhite: c.white, uSoft: c.soft, uSat: c.sat, uScrim: c.end_ ? 0 : 0.5 * own, uScrimY: F.low, uPool: c.end_ ? 0.72 : 0, uPoolAt: [0, F.logoY - 0.5 + 0.06] });
  P.draw();
  end.seek(t, { logo: at(T.FLASH) + 4 / FPS, place: at(T.PLACE), cta: at(T.CTA) }, 'slam');
  end.flash(c.flash);
}

const kicks = [...Array(T.TOTAL).keys()].filter((n) => n >= T.GROOVE).map(beat);
window.studio = {
  ...S, ready: Promise.resolve(), seek,
  hits: [...new Set([...T.SPLITS.map(([b]) => beat(b)), ...kicks, at(T.one), at(T.more), at(T.out1), at(T.no), at(T.brakes), at(T.FLASH), at(T.PLACE), at(T.CTA)].map((x) => +x.toFixed(4)))].sort((a, b) => a - b),
  drops: [at(T.FLASH)],
  probe: (t) => { const c = cam(t); return { lens: [c.c[0], c.c[1], Math.log(c.z)], split: [c.disp, c.ghost, 0] }; },
  wav: () => score(S.duration, (k) => {
    k.air(0, S.duration, 0.6);
    k.chord(0, ['C3', 'G3', 'B3', 'E4'], beat(T.GROOVE) + 1.4, 0.75);                                // the light coming up
    ['E5', 'G5', 'B5', 'E6', 'G5', 'C6'].forEach((n, i) => k.ping(beat(0.5 + i * 0.5), n, 0.22 + 0.03 * i, -0.6 + i * 0.24));   // the coaster lights catching it
    [[2, 0], [3, 0], [3.5, 1]].forEach(([b, c]) => stab(k, beat(b), c ? ['F3', 'A3', 'C4', 'E4'] : ['C3', 'E3', 'G3', 'B3'], 0.75, 0.2));
    k.riser(beat(2), beat(T.GROOVE), 0.6); k.thunk(beat(T.GROOVE), 0.6);
    groove(k, { from: beat(T.GROOVE), to: beat(T.TOTAL), stab: 0.95 });
    k.riser(beat(T.ACCEL), beat(T.FLASH), 1); k.whoosh(beat(T.FLASH) - 0.8, 0.8, 0.6, 1);
    [11.25, 11.5, 11.75].forEach((b) => stab(k, beat(b), ['A3', 'C4', 'E4', 'G4'], 0.8, 0.1));
    drop(k, beat(T.FLASH), 0.95); k.thunk(beat(T.FLASH), 0.7);
    k.tap(at(T.PLACE), 0.5); k.tap(at(T.CTA), 0.6);
  }, { seed: 77, wet: 0.2 }),
};
run(S, seek);
