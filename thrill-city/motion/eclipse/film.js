// Thrill City, "Eclipse": one picture (brand/img/eclipse-palms.jpg) opened into a 2.5D shot.
// The picture is cut into two layers in code: everything dark against the sky (palms, track, supports, ground) is the
// near layer, the sky behind it is filled in. The camera drifts in and the layers slide over each other, the ring of
// light breathes on the beat, flares when the groove arrives, light streaks cross, a train runs the near track, embers
// drift. Then the camera falls into the eclipse, the ring of fire closes into totality and the logo strikes on inside it.
// One clock: cam(t) is a pure function of t. No Date, no random, nothing carried between frames.
import { score } from '../shared/sound.js';
import { B, beat, groove, roll, drop } from '../shared/house.js';
import { q, FPS, clamp, lerp, smooth, makeStage, quad, loadImg, tex, bind, cover, makeWords, makeEnd, run } from './kit.js';

const FMT = {     // ring: radius of the closed ring around the logo, share of the width; top: where the line of words sits
  story: { w: 1080, h: 1920, u: 10.8, logo: 0.66, logoY: 0.4, place: 0.725, cta: 0.805, ring: 0.47, top: 0.205, cap: 0.115 },
  feed:  { w: 1080, h: 1350, u: 10.8, logo: 0.6, logoY: 0.385, place: 0.775, cta: 0.878, ring: 0.415, top: 0.125, cap: 0.15 },
  wide:  { w: 1920, h: 1080, u: 10.4, logo: 0.34, logoY: 0.4, place: 0.76, cta: 0.875, ring: 0.4, top: 0.83, cap: 0.2 },
};
const { F, W, H, gl, S } = makeStage(FMT, 9.7);
const VIEW = q.get('view');

// ---------- timings, in beats (124 bpm) ----------
const E = { PULSES: [0, 2, 4, 5, 5.5], eyes: 2, open: 4, FLARE: 6, turn: 8, it: 8.5, up: 9, wordsOut: 11.5, train0: 7, train1: 10,
  PUSH: 12, LOGO: 14, PLACE: 15, CTA: 15.5, TOTAL: 20 };
const fr = (b) => Math.round(beat(b) * FPS), at = (b) => fr(b) / FPS;

// ---------- the picture, measured: the moon, the bright bead on its edge, the near track ----------
const MOON = [0.4805, 0.4408], R0 = 0.2206, AT = 1122 / 1402;              // centre (share of the picture), radius (share of its width)
const TRACK = [[0.0, 0.628], [0.102, 0.63], [0.178, 0.633], [0.267, 0.651], [0.357, 0.683], [0.428, 0.715], [0.499, 0.747], [0.553, 0.771], [0.606, 0.808],
  [0.66, 0.844], [0.713, 0.872], [0.784, 0.897], [0.891, 0.918], [1.0, 0.933], [1.12, 0.945]].map(([x, y]) => [x, y / AT]);     // in picture widths

// ---------- cut the picture into layers ----------
const img = await loadImg('eclipse-palms'); await img.decode().catch(() => {});
function layers(im) {
  const w = im.naturalWidth, h = im.naturalHeight, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); }, lum = (d, i) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  const src = mk(), sx = src.getContext('2d', { willReadFrequently: true }); sx.drawImage(im, 0, 0); const px = sx.getImageData(0, 0, w, h), d = px.data;
  const bl = mk(), bx = bl.getContext('2d', { willReadFrequently: true }); bx.filter = `blur(${Math.round(w * 0.05)}px)`; bx.drawImage(src, 0, 0); const pb = bx.getImageData(0, 0, w, h).data;
  // near = dark, or darker than the sky around it (the haze lifts thin things), and never in the empty top of the sky
  const m = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const u = x / w, v = y / h, L = lum(d, i * 4), Lb = lum(pb, i * 4), top = lerp(lerp(0.22, 0.395, ss(0.17, 0.25, u)), 0.33, ss(0.86, 0.92, u));
    m[i] = Math.max(Math.max(ss(0.2, 0.1, L), 0.8 * ss(0.92, 0.72, L / (Lb + 0.02))) * ss(top, top + 0.03, v), ss(0.8, 0.88, v));
  }
  // the hole in the sky is the near mask grown by three pixels; the mask itself is softened by one
  const grow = (a, r) => { const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -r; k <= r; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)); v = Math.max(v, a[y * w + xx]); } t[y * w + x] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let k = -r; k <= r; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)); v = Math.max(v, t[yy * w + x]); } o[y * w + x] = v; }
    return o; };
  const hole = grow(m, 3), soft = grow(m, 1);
  const mc = mk(), mx = mc.getContext('2d'), mi = mx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = Math.round(soft[i] * 255); mi.data[i * 4] = v; mi.data[i * 4 + 1] = v; mi.data[i * 4 + 2] = v; mi.data[i * 4 + 3] = 255; }
  const tmp = mk(); tmp.getContext('2d').putImageData(mi, 0, 0); mx.filter = 'blur(1.2px)'; mx.drawImage(tmp, 0, 0);
  // the sky with the near things taken out: what is left, blurred into the holes from far to close, then the sky itself on top
  for (let i = 0; i < w * h; i++) d[i * 4 + 3] = Math.round(255 * (1 - ss(0.1, 0.4, hole[i])));
  const cut = mk(); cut.getContext('2d').putImageData(px, 0, 0);
  const far = mk(), fx = far.getContext('2d'); fx.fillStyle = '#2a0f0b'; fx.fillRect(0, 0, w, h);
  for (const r of [0.09, 0.035, 0.014, 0.005]) { fx.filter = `blur(${(w * r).toFixed(1)}px)`; fx.drawImage(cut, 0, 0); fx.drawImage(cut, 0, 0); }
  fx.filter = 'none'; fx.drawImage(cut, 0, 0);
  return { far, mask: mc };
}
const L = layers(img);
const TX = [tex(gl, img), tex(gl, L.far), tex(gl, L.mask)]; TX.forEach((t, i) => bind(gl, i, t));      // make them all first: making a texture binds it to the active unit

const words = await makeWords(W, H), end = await makeEnd(F, W, H);
words.block([[['Eyes', at(E.eyes)], ['open', at(E.open)]]], { cy: F.top, out: at(E.FLARE), maxCap: F.cap });
words.block([[['Turn', at(E.turn)], ['it', at(E.it)], ['up', at(E.up)]]], { cy: F.top, out: at(E.wordsOut), maxCap: F.cap });

const P = quad(gl, /* glsl */`
  uniform sampler2D uTex, uFar, uMask; uniform vec2 uRes, uC, uPar;
  uniform float uAspT, uZ, uDolly, uTime, uFrame, uR, uRing, uSweep, uTotal, uFlare, uPulse, uInside, uExp, uStreak, uStreak2, uZB, uView, uEmber;
  uniform vec4 uCars[5]; uniform float uCarR[5];
  const vec2 E = vec2(${MOON[0]}, ${MOON[1]}); const float A0 = -0.08, PI = 3.14159265;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec2 iso(vec2 p) { return vec2(p.x, p.y / uAspT); }
  // how near a thing of the near layer is: the ground rises towards the lens, the palms on the left stand closer than the track
  float D(vec2 s) { return 0.5 + 0.5 * smoothstep(0.6, 0.98, s.y) + 0.14 * smoothstep(0.3, 0.0, s.x); }
  vec2 plane(vec2 p, float d) { return (p - d * (uPar - uDolly * E)) / (1.0 + d * uDolly); }      // where a point at depth d was in the picture
  vec2 nearSrc(vec2 p) { vec2 s = p; for (int i = 0; i < 4; i++) s = plane(p, D(s)); return s; }
  vec4 nearLayer(vec2 p) {
    vec2 s = nearSrc(p); vec3 c = texture(uTex, s).rgb; float a = texture(uMask, s).r;
    vec2 g = iso(s); float ta = 0.0, li = 0.0;                                                     // the train: dark cars on the near track, a light on each
    for (int i = 0; i < 5; i++) { float rr = uCarR[i]; if (rr <= 0.0) continue; vec2 ca = uCars[i].xy, cb = uCars[i].zw, pa = g - ca, ba = cb - ca;
      float d = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - rr; ta = max(ta, smoothstep(0.0012, -0.0012, d));
      li += exp(-pow(length(g - ca - vec2(0.0, -rr * 0.7)) / (rr * 0.42), 2.0)) + 0.35 * exp(-pow(length(g - ca) / (rr * 2.4), 2.0)); }
    c = mix(c, vec3(0.045, 0.014, 0.012), ta); c += vec3(1.0, 0.62, 0.3) * li * 0.9;
    return vec4(c, max(a, ta));
  }
  vec3 embers(vec2 p, float d, float scale, float size, float speed, float seed) {
    vec2 g = iso(plane(p, d)) * scale + vec2(-0.22, 0.55) * uTime * speed + seed, id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + seed), h2 = hash(id * 1.7 + seed + 3.1); if (h > 0.17) return vec3(0.0); h /= 0.17; size *= 0.6 + 0.8 * h2;
    vec2 o = 0.3 * vec2(sin(uTime * (0.7 + h2) + h * 40.0), cos(uTime * (0.6 + h) + h2 * 30.0));
    float r = length(f - o) / size, tw = 0.55 + 0.45 * sin(uTime * (3.0 + 6.0 * h2) + h * 60.0);
    return vec3(1.0, 0.42 + 0.35 * h2, 0.16) * tw * exp(-r * r);
  }
  void main() {
    float aF = uRes.x / uRes.y, hh = max(1.0, aF / uAspT); vec2 f = (vUv - 0.5) * vec2(aF, 1.0);
    float j = hash(vUv * uRes + uFrame * 7.0) - 0.5;
    vec3 col = vec3(0.0); float alpha = 0.0; vec2 p0 = f / uZ / vec2(hh * uAspT, hh) + uC;
    const int N = 6;
    for (int i = 0; i < N; i++) {                                  // zoom blur for the fall into the eclipse
      float o = (float(i) + 0.5 + j) / float(N) - 0.5; vec2 p = (p0 - E) / (1.0 + uZB * o) + E;
      vec4 n = nearLayer(p); col += mix(texture(uFar, p).rgb, n.rgb, n.a); alpha += n.a;
    }
    col /= float(N); alpha /= float(N);
    if (uView > 0.5) { outColor = vec4(uView > 1.5 ? texture(uFar, p0).rgb : vec3(texture(uMask, p0).r), 1.0); return; }
    vec2 dq = iso(p0) - iso(E); float r = length(dq), a = atan(dq.y, dq.x), da = abs(atan(sin(a - A0), cos(a - A0)));
    float inside = smoothstep(uR + 0.003, uR - 0.006, r);
    col *= uExp * mix(1.0, uInside, inside * uTotal) * mix(1.0, 0.36, (1.0 - inside) * uTotal);
    col *= 1.0 + 0.5 * uPulse * exp(-max(r - uR, 0.0) / 0.25) * (1.0 - alpha);            // the sky takes the pulse, the silhouettes stay dark
    // the ring: a crescent of fire while the eclipse is partial, closing around the moon (uSweep), even at totality
    float part = pow(max(0.0, cos(da * 0.5)), 5.0), closed = smoothstep(uSweep * PI + 0.02, uSweep * PI - 0.3, da) * step(0.001, uSweep);
    float ang = mix(max(part, closed), 1.0, uTotal), w = 0.0035 + 0.003 * uPulse;
    float rim = exp(-pow((r - uR) / w, 2.0)), halo = r > uR ? exp(-(r - uR) / (0.03 + 0.035 * uPulse)) : exp(-(uR - r) / 0.005);
    float str = 0.7 + 0.3 * sin(a * 11.0 + sin(a * 5.0 + uTime * 0.7) * 2.0);
    vec3 light = (vec3(1.0, 0.86, 0.64) * rim * 1.6 + vec3(1.0, 0.34, 0.12) * halo * 0.75 * str) * ang * uRing;
    // the bead: bloom, a flat streak like a lens makes, turning rays
    vec2 dd = iso(p0) - (iso(E) + uR * vec2(cos(A0), sin(A0))); float dl = length(dd), ra = atan(dd.y, dd.x);
    float bloom = 1.0 / (1.0 + pow(dl / 0.03, 2.0)), flat_ = exp(-abs(dd.y) / 0.0035) / (1.0 + pow(dd.x / 0.24, 2.0));
    float rays = pow(abs(cos(ra * 4.0 + uTime * 0.3)), 26.0) * exp(-dl / 0.24) + 0.6 * pow(abs(cos(ra * 7.0 - uTime * 0.2 + 1.0)), 60.0) * exp(-dl / 0.36);
    light += vec3(1.0, 0.9, 0.76) * (bloom * 1.2 + flat_ * 0.85) * uFlare + vec3(1.0, 0.56, 0.26) * rays * 0.7 * max(uFlare - 0.35, 0.0);
    // light streaks crossing: a sheen running along the streak the lens already drew, and one the other way
    vec2 sd = vec2(0.908, 0.419); float al = dot(dd, sd), ac = dot(dd, vec2(-sd.y, sd.x));
    vec3 bow = 0.55 + 0.45 * cos(6.2831 * (ac / 0.034 + vec3(0.0, 0.33, 0.67)));
    light += exp(-pow(ac / 0.014, 2.0)) * exp(-pow((al - uStreak) / 0.13, 2.0)) * mix(vec3(1.0, 0.7, 0.42), bow, 0.55) * 0.9;
    vec2 s2 = vec2(0.94, -0.342); float al2 = dot(dd, s2), ac2 = dot(dd - vec2(0.0, 0.07), vec2(-s2.y, s2.x));
    light += exp(-pow(ac2 / 0.006, 2.0)) * exp(-pow((al2 - uStreak2) / 0.2, 2.0)) * vec3(1.0, 0.6, 0.34) * 0.7;
    col += light * (1.0 - 0.9 * alpha) + light * 0.05;                              // behind the silhouettes, with a little veil over them
    col += embers(p0, 0.25, 24.0, 0.05, 0.5, 1.0) * 0.5 * (1.0 - alpha) * uEmber;
    col += embers(p0, 0.9, 11.0, 0.045, 0.8, 7.0) * 0.75 * uEmber;
    col += embers(p0, 1.7, 3.6, 0.17, 1.3, 13.0) * 0.1 * uEmber;
    col = mix(col, 0.72 + 0.28 * (1.0 - exp(-(col - 0.72) / 0.28)), step(0.72, col));        // a soft shoulder: the light burns to white, it never wraps
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.25);
    col *= mix(0.6, 1.0, smoothstep(1.1, 0.3, length(f) * (aF > 1.0 ? 0.9 : 1.2)));
    col += (hash(vUv * uRes * 0.5 + uFrame * 1.7) - 0.5) * 0.045;
    outColor = vec4(col, 1.0);
  }`);
P.sampler('uTex', 0); P.sampler('uFar', 1); P.sampler('uMask', 2);

// ---------- the train: five cars on the near track, placed by arc length ----------
const seg = TRACK.slice(1).map((p, i) => Math.hypot(p[0] - TRACK[i][0], p[1] - TRACK[i][1])), LEN = seg.reduce((a, b) => a + b, 0);
const onTrack = (s) => { s = clamp(s, 0, LEN - 1e-6); let i = 0; while (s > seg[i]) s -= seg[i++]; const k = s / seg[i], a = TRACK[i], b = TRACK[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
function train(t) {
  const k = clamp((t - beat(E.train0)) / (beat(E.train1) - beat(E.train0))), cars = new Float32Array(20), rad = new Float32Array(5);
  if (k <= 0 || k >= 1) return { cars, rad, k };
  let s = lerp(-0.02, LEN + 0.3, Math.pow(k, 1.5));                         // it gathers speed downhill
  for (let i = 0; i < 5; i++) { const big = lerp(0.55, 1.5, clamp(s / LEN)), len = 0.034 * big, r = 0.0075 * big;       // the track comes towards the lens: cars grow
    if (s > 0 && s - len < LEN) { const a = onTrack(s), b = onTrack(s - len); cars.set([a[0], a[1] - r * 1.05, b[0], b[1] - r * 1.05], i * 4); rad[i] = r; }
    s -= len + 0.006 * big; }
  return { cars, rad, k };
}

// ---------- the camera and the light, pure functions of t ----------
const aF = W / H, hh = Math.max(1, aF / AT), ZEND = F.ring / (R0 * hh * AT / aF), CEND = [MOON[0], MOON[1] - (F.logoY - 0.5) / (ZEND * hh)];
const pulseAt = (t, list, rate) => list.reduce((m, b) => { const d = t - beat(b); return d >= 0 ? Math.max(m, Math.exp(-d * rate)) : m; }, 0);
function cam(t) {
  const b = t / B, kPush = clamp((b - E.PUSH) / (E.LOGO - E.PUSH)), on = b >= E.FLARE, total = b >= E.LOGO;
  const kick = on && !(b >= E.PUSH && b < E.LOGO) && b < E.TOTAL, punch = kick ? Math.exp(-(t - beat(Math.floor(b + 1e-6))) * 9) : 0, sub = pulseAt(t, E.PULSES, 4.5);
  const dF = t - beat(E.FLARE), dL = t - at(E.LOGO), fl = dF >= 0 ? Math.exp(-dF * 4) : 0;
  const z0 = 1 + 0.24 * Math.pow(clamp(b / E.PUSH), 0.9);
  const z = (total ? ZEND * (1 + 0.004 * (b - E.LOGO)) : z0 * Math.pow(ZEND / 1.24, Math.pow(kPush, 2.4))) * (1 + 0.022 * punch + 0.03 * fl);
  const m = total ? 1 : 0.3 * smooth(b / E.PUSH) + 0.7 * Math.pow(kPush, 2.4), c = cover(aF, AT, z, lerp(0.5, CEND[0], m), lerp(0.52, CEND[1], m));
  const sh = 0.012 * fl, par = [lerp(-0.034, 0.03, b / E.TOTAL) + sh * Math.sin(dF * 70), lerp(0.016, -0.014, b / E.TOTAL) + sh * Math.cos(dF * 61)];
  const dolly = lerp(-0.1, 0.14, clamp(b / E.PUSH)) + 0.16 * Math.pow(kPush, 2) + (total ? 0.012 * (b - E.LOGO) : 0);
  return { b, z, c, par, dolly, punch, sub, total, kPush,
    ring: total ? 1.05 + 0.45 * punch : on ? 0.6 + 0.5 * punch + 0.8 * fl + 0.5 * kPush : 0.15 + 0.55 * sub + 0.1 * b / E.FLARE,
    pulse: total ? 0.25 + 0.6 * punch : on ? 0.5 * punch + fl + 0.6 * kPush : 0.7 * sub,
    flare: total ? 0.5 * Math.exp(-dL * 6) : on ? 0.8 + 0.45 * punch + 2.6 * fl + 1.8 * Math.pow(kPush, 3) : 0.03 + 0.1 * Math.pow(b / E.FLARE, 2) + 0.16 * sub,
    sweep: total ? 1 : Math.pow(kPush, 1.6), tot: total ? clamp(dL / 0.14) : 0,
    exp: total ? 1 : on ? 1 + 0.2 * fl + 0.06 * punch + 0.3 * Math.pow(kPush, 3) : 0.5 + 0.3 * sub + 0.12 * b / E.FLARE,
    streak: lerp(-0.9, 0.9, clamp((b - 1.5) / 3.5)) + (b >= E.FLARE ? 1.8 * ((b - E.FLARE) / 3 % 1) - 0.9 + 10 * +(b >= E.PUSH) : 0) + (b < 1.5 || (b > 5 && b < E.FLARE) ? 10 : 0),
    streak2: b >= E.FLARE && b < E.PUSH ? lerp(1.0, -1.0, ((b - E.FLARE - 1) / 2.5) % 1) : 10,
    zb: 0.16 * Math.pow(kPush, 3) + 0.05 * fl, flash: (dF >= 0 ? 0.55 * Math.exp(-dF * FPS / 2) : 0) + (dL >= 0 ? 0.8 * Math.exp(-dL * FPS / 2.2) : 0) };
}

function seek(t) {
  t = clamp(t, 0, S.duration);
  const c = cam(t), tr = train(t);
  words.seek(t, { pulse: 1 + 0.02 * c.punch + 0.015 * c.sub });
  P.set({ uRes: [W, H], uAspT: AT, uC: c.c, uPar: c.par, uZ: c.z, uDolly: c.dolly, uTime: t, uFrame: Math.floor(t * FPS + 1e-4), uR: R0, uRing: c.ring, uSweep: c.sweep, uTotal: c.tot,
    uFlare: c.flare, uPulse: c.pulse, uInside: 0.2, uExp: c.exp, uStreak: c.streak, uStreak2: c.streak2, uZB: c.zb, uView: VIEW === 'mask' ? 1 : VIEW === 'far' ? 2 : 0, uEmber: 1 });
  P.vec4v('uCars', tr.cars); P.floats('uCarR', tr.rad);
  P.draw();
  end.seek(t, { logo: at(E.LOGO) + 3 / FPS, place: at(E.PLACE), cta: at(E.CTA) }, 'strike');
  end.flash(c.flash, '#ffe6cc');
}

const kicks = [...Array(E.TOTAL).keys()].filter((n) => n >= E.FLARE && !(n >= E.PUSH && n < E.LOGO)).map(beat);
window.studio = {
  ...S, ready: Promise.resolve(), seek,
  hits: [...new Set([...E.PULSES.map(beat), ...kicks, at(E.eyes), at(E.open), at(E.turn), at(E.it), at(E.up), at(E.LOGO), at(E.PLACE), at(E.CTA), ...[...Array(12).keys()].map((i) => beat(E.FLARE) + i / FPS)].map((x) => +x.toFixed(4)))]      /* the last entries: the lens shakes for a third of a second after the flare */.sort((a, b) => a - b),
  drops: [beat(E.FLARE), at(E.LOGO)],
  probe: (t) => { const c = cam(t); return { lens: [c.c[0], c.c[1], c.z], slide: [c.par[0], c.par[1], c.dolly] }; },
  wav: () => score(S.duration, (k) => {
    k.air(0, S.duration, 0.6);
    k.chord(0, ['C2', 'G2', 'E3', 'B3'], beat(E.FLARE) + 1.2, 0.7);                                   // a low held chord under the build
    E.PULSES.forEach((b, i) => k.boom(beat(b), 0.42 + 0.1 * i));                                       // sub pulses, closer together towards the flare
    for (let b = 3; b < E.FLARE; b += 0.5) k.hat(beat(b) + B / 4, 0.25 + 0.12 * (b - 3), b % 1 ? -0.3 : 0.3);
    k.whoosh(beat(1.5), beat(3.5), 0.3, 1, -0.4); k.riser(beat(3), beat(E.FLARE), 0.8);
    drop(k, beat(E.FLARE), 0.95); k.thunk(beat(E.FLARE), 0.6);
    groove(k, { from: beat(E.FLARE), to: beat(E.TOTAL), breaks: [[beat(E.PUSH), beat(E.LOGO)]], bar0: 0 });
    for (let b = E.train0 + 0.25; b < E.train1 - 0.4; b += 0.25) k.clack(beat(b), 0.25 + 0.3 * (b - E.train0) / 3, -0.7 + 1.4 * (b - E.train0) / 3);   // the train on the near track
    k.riser(beat(E.PUSH), beat(E.LOGO), 1); roll(k, beat(E.PUSH), beat(E.LOGO), 0.9); k.whoosh(beat(E.PUSH), beat(2), 0.9, 1); k.chord(beat(E.PUSH) - 0.2, ['A2', 'E3', 'G3', 'C4'], beat(2) + 1.3, 0.8);
    drop(k, beat(E.LOGO), 0.9); k.thunk(beat(E.LOGO), 0.8); k.spark(at(E.LOGO) + 0.05, 0.6, 0.3); k.hum(at(E.LOGO) + 0.14, S.duration, 0.35, 0.04);
    ['C5', 'E5', 'G5', 'B5'].forEach((n, i) => k.ping(at(E.LOGO) + 0.5 + i * 0.075, n, 0.3, -0.3 + i * 0.2));
    k.tap(at(E.PLACE), 0.5); k.tap(at(E.CTA), 0.6);
  }, { seed: 61, wet: 0.2 }),
};
run(S, seek);
