// Thrill City, "Power on": a dead neon sign on a wet lot. A spark rides the coaster track, the script strikes on, CITY follows.
// Everything on screen is a pure function of t (studio.seek). No clocks, no unseeded random, nothing carried between frames.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, Effect, BlendFunction } from 'postprocessing';
import { loadLogo, logoMesh, setLogo, trackPoint, rng, flicker, LOGO } from '../shared/logo.js';
import { score } from '../shared/sound.js';

const q = new URLSearchParams(location.search);
const SHOOT = q.has('shoot'), BLOCK = q.has('block'), DATE = q.get('date') === '1';
// 35 mm lens. Upright frames hold the long side of the 36 x 24 mm gate upright.
const VF_TALL = 2 * Math.atan(18 / 35) * 180 / Math.PI, VF_WIDE = 2 * Math.atan(10.125 / 35) * 180 / Math.PI;
const FMT = {      // D: how far the camera ends from the sign. top: where the logo's top edge sits in the final frame. words: offsets below the logo's bottom edge
  story: { w: 1080, h: 1920, vfov: VF_TALL, D: 15.0, top: 0.135, u: 10.8, place: 0.042, cta: 0.076, cam0: [-1.1, 1.0, 0.8] },
  feed:  { w: 1080, h: 1350, vfov: VF_TALL, D: 12.0, top: 0.085, u: 10.8, place: 0.072, cta: 0.117, cam0: [-1.0, 1.15, 0.8] },
  wide:  { w: 1920, h: 1080, vfov: VF_WIDE, D: 17.5, top: 0.09, u: 11.6, place: 0.06, cta: 0.115, cam0: [-1.5, 1.25, 0.8] },
};
const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt];
const S = { width: F.w, height: F.h, fps: 30, duration: 9 };
const W = S.width, H = S.height;

// ---------- the hit list: picture and sound both read it ----------
const T = { catch: 0.4, done: 3.0, false1: 3.22, false2: 3.4, strike: 3.6, city: [4.6, 4.77, 4.93, 5.1], words: 5.6, settle: 5.3 };
const JOINTS = [0.4, 0.82, 1.2, 1.56, 1.94, 2.3, 2.66, 3.0];          // heavier spark bursts along the ride

// ---------- world, metres ----------
const SIGN = { w: 6, h: 6 / LOGO.aspect, cy: 4.19 }; SIGN.bottom = SIGN.cy - SIGN.h / 2; SIGN.top = SIGN.cy + SIGN.h / 2;
const CAM1 = new THREE.Vector3(0, 1.6, F.D), CAM0 = new THREE.Vector3(F.cam0[0], F.cam0[1], F.D + F.cam0[2]);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smoother = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const out4 = (x) => 1 - Math.pow(1 - clamp(x), 4);

// ---------- stage ----------
const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--u', F.u + 'px');
const fit = () => { if (SHOOT) return; const k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`; };
addEventListener('resize', fit); fit();
const elPlace = document.getElementById('w-place'), elCta = document.getElementById('w-cta');
if (DATE) elPlace.textContent = 'Los Angeles · May 1, 2027';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
const PR = SHOOT ? devicePixelRatio : 0.5;
renderer.setPixelRatio(PR); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 1); renderer.toneMapping = THREE.NoToneMapping;
const BW = Math.round(W * PR), BH = Math.round(H * PR);

const camera = new THREE.PerspectiveCamera(F.vfov, W / H, 0.1, 4000);
const tanV = Math.tan(F.vfov * Math.PI / 360);
// shift lens: the camera stays level, the frame is moved up, so the sign plane stays parallel to the picture (no keystone on the logo)
const SHIFT = (1 - 2 * F.top) - (SIGN.top - CAM1.y) / (F.D * tanV);
camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] = -SHIFT; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
const yFrac = (y) => (1 - ((y - CAM1.y) / (F.D * tanV) + SHIFT)) / 2;       // where a height on the sign plane sits in the final frame (0 top, 1 bottom)
console.log('frame: logo', yFrac(SIGN.top).toFixed(3), yFrac(SIGN.bottom).toFixed(3), 'horizon', yFrac(CAM1.y).toFixed(3), 'base', yFrac(0).toFixed(3), 'mirror', yFrac(-SIGN.bottom).toFixed(3), yFrac(-SIGN.top).toFixed(3));

const scene = new THREE.Scene(), world = new THREE.Group(), overlay = new THREE.Scene(); scene.add(world);

// ---------- logo: three copies of the one image ----------
const maps = await loadLogo();
const logoTop = logoMesh(maps, SIGN.w); logoTop.position.set(0, SIGN.cy, 0); overlay.add(logoTop);                 // drawn last, untouched by bloom or grain: at rest it is the file
const logoHot = logoMesh(maps, SIGN.w, { trainGain: 9 }); logoHot.position.copy(logoTop.position); world.add(logoHot);   // the light source: cores pushed above white for bloom, mirror and haze
const logoGlow = logoMesh(maps, SIGN.w, { trainGain: 9 });                                                          // drawn small and blurred: the light that lands on haze and steel

// ---------- timeline ----------
const P = maps.track.path;
const ride = (() => {                      // the spark rides like a train: slow over the crests, quick through the dips
  const ts = [0]; for (let i = 1; i < P.length; i++) { const y = (P[i][1] + P[i - 1][1]) / 2; ts.push(ts[i - 1] + (P[i][2] - P[i - 1][2]) / (0.6 + 0.85 * (y - 30) / 790)); }
  const k = (T.done - T.catch) / ts[ts.length - 1];
  return (t) => { const x = clamp((t - T.catch) / k, 0, ts[ts.length - 1]); let i = 0, j = ts.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (ts[m] <= x) i = m; else j = m; } return P[i][2] + (P[j][2] - P[i][2]) * (x - ts[i]) / Math.max(1e-9, ts[j] - ts[i]); };
})();
function state(t) {
  const s = { track: 0, train: -1, script: 0, city: 0, flick: [1, 1, 1], boost: 1 };
  if (t >= T.catch) { s.track = ride(t); if (t < T.done) s.train = s.track; }
  if (t >= T.catch && t < T.strike) s.flick[0] = 0.74 + 0.08 * flicker(t, 0.5, 3);                 // the track runs under-powered until the strike
  if (t >= T.false1 && t < T.false1 + 0.067) { s.script = 0.44; s.flick[1] = 0.5; }                 // false start one: half the word, dim
  else if (t >= T.false2 && t < T.false2 + 0.1) { s.script = 1; s.flick[1] = t < T.false2 + 0.034 ? 0.75 : t < T.false2 + 0.067 ? 0.2 : 0.55; }
  else if (t >= T.strike) { const a = clamp(1 - (t - T.strike) / 0.7); s.script = 1; s.flick[1] = flicker(t, a * 0.7, 1); s.boost = 1 + 1.5 * Math.exp(-(t - T.strike) * 5); }
  s.city = T.city.filter((c) => t >= c).length / 4;
  if (t > T.settle) { s.flick = [1, 1, 1]; s.boost = 1; }
  s.level = 0.16 * s.track * s.flick[0] + 0.64 * s.script * s.flick[1] + 0.2 * s.city;                // how much of the sign's light is on
  return s;
}

// ---------- backdrop: black sky, a low band of haze, a far skyline ----------
const NOISE = /* glsl */`
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return s; }`;
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(9000, 1400), new THREE.ShaderMaterial({
  uniforms: { uAmb: { value: 1 }, uBlock: { value: BLOCK ? 1 : 0 } }, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vP; void main() { vP = vec2(position.x, position.y + 660.) / 1500.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: NOISE + `uniform float uAmb, uBlock; varying vec2 vP;
    void main() { float e = max(vP.y, 0.);
      vec3 c = vec3(0.0016, 0.0014, 0.0028) + vec3(0.013, 0.012, 0.022) * exp(-e * 9.) + vec3(0.030, 0.017, 0.012) * exp(-e * 38.) * (0.55 + 0.6 * vnoise(vec2(vP.x * 2.2, 3.)));
      float sky = 0.004 + 0.013 * smoothstep(0.35, 0.75, vnoise(vec2(vP.x * 26., 1.))) + 0.006 * vnoise(vec2(vP.x * 90., 7.));
      c *= mix(0.22, 1., smoothstep(sky - 0.0012, sky + 0.0012, vP.y));
      c *= uAmb; if (uBlock > .5) c = vec3(0.012) + 0.02 * exp(-e * 9.);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
backdrop.position.set(0, 660, -1500); backdrop.renderOrder = -10; world.add(backdrop);

// ---------- far lights ----------
const farLights = (() => {
  const R = rng(11), n = 86, pos = [], col = [], size = [], seed = [];
  for (let i = 0; i < n; i++) {
    const d = 380 + R() * 900, x = (R() * 2 - 1) * d * 0.8, y = 2 + R() * R() * 16; pos.push(x, y, -d);
    const k = R(), c = k < 0.62 ? [1, 0.58, 0.22] : k < 0.9 ? [0.7, 0.82, 1] : [1, 0.12, 0.08], g = 0.5 + R() * 2.2; col.push(c[0] * g, c[1] * g, c[2] * g);
    size.push(3 + R() * 5); seed.push(R());
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uAmb: { value: 1 }, uPx: { value: BH / 1920 * (fmt === 'wide' ? 1.5 : 1) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aCol; attribute float aSize, aSeed; uniform float uT, uAmb, uPx; varying vec3 vC; void main() { vC = aCol * uAmb * (0.82 + 0.18 * sin(uT * (2. + 9. * aSeed) + aSeed * 60.)); gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 9.) + 0.12 * exp(-d * d * 2.2) * step(d, 1.); gl_FragColor = vec4(vC * a, 1.);
      #include <colorspace_fragment>
    }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -5; return p;
})();
world.add(farLights);

// ---------- the steel frame (own design: two posts, top and bottom beams, slim rails the tubes are clipped to, back stays, a feed box) ----------
const steel = new THREE.MeshStandardMaterial({ color: BLOCK ? 0x6a6a6a : 0x0f1013, metalness: BLOCK ? 0 : 0.35, roughness: 0.7 });
const concrete = new THREE.MeshStandardMaterial({ color: BLOCK ? 0x777777 : 0x1d1d1c, roughness: 0.9 });
// rails sit a hand behind the glass, so they only show where a lit tube is close: they read the logo's own blurred light
const railMat = new THREE.ShaderMaterial({
  uniforms: { tNear: { value: null }, tWide: { value: null }, uAmb: { value: 1 }, uBlock: { value: BLOCK ? 1 : 0 }, uBox: { value: new THREE.Vector4(SIGN.w * 2, SIGN.h * 2, SIGN.cy, 0) } },
  vertexShader: 'varying vec2 vG; varying vec3 vN; uniform vec4 uBox; void main() { vG = vec2(position.x / uBox.x + .5, (position.y - uBox.z) / uBox.y + .5); vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tNear, tWide; uniform float uAmb, uBlock; varying vec2 vG; varying vec3 vN;
    void main() { float f = 0.3 + 0.7 * max(vN.z, 0.);
      vec3 c = (texture2D(tNear, vG).rgb * 1.5 + texture2D(tWide, vG).rgb * 0.7) * f * 0.5 + vec3(0.0016, 0.0019, 0.003) * uAmb * (0.6 + 0.4 * max(-vN.z, 0.));
      if (uBlock > .5) c = vec3(0.12) * f;
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
});
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const beam = (a, b, th) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.BoxGeometry(th, A.distanceTo(B), th);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
{
  const px = 3.5, top = SIGN.top + 0.3, bot = SIGN.bottom - 0.16, parts = [], rails = [];
  for (const sx of [-1, 1]) {
    parts.push(box(0.2, top + 0.1, 0.2, sx * px, (top + 0.1) / 2, -0.12));                              // post
    parts.push(beam([sx * px, 5.3, -0.2], [sx * px, 0.1, -3.3], 0.12));                                 // back stay
    parts.push(beam([sx * px, 2.4, -0.2], [sx * px, 2.4, -1.75], 0.08));                                // tie
  }
  parts.push(box(2 * px + 0.2, 0.18, 0.2, 0, top, -0.12), box(2 * px + 0.2, 0.14, 0.16, 0, bot, -0.12));   // top and bottom beams
  parts.push(beam([-px, 5.3, -0.26], [px, 0.4, -3.1], 0.04), beam([px, 5.3, -0.26], [-px, 0.4, -3.1], 0.04));   // cross wires behind
  parts.push(box(0.46, 0.7, 0.26, -px, 1.25, 0.12));                                                    // feed box on the left post
  parts.push(beam([-px + 0.14, 1.6, 0.06], [-px + 0.14, 3.2, 0.06], 0.035), beam([-px + 0.14, 3.2, 0.06], [-2.74, 3.27, 0.02], 0.035));   // conduit up to where the track starts
  for (const y of [0.17, 0.39, 0.61, 0.83]) rails.push(box(2 * px - 0.2, 0.032, 0.032, 0, bot + (top - bot) * y, -0.15));
  for (const x of [-1.9, 0, 1.9]) rails.push(box(0.032, top - bot - 0.2, 0.032, x, (top + bot) / 2, -0.19));
  world.add(new THREE.Mesh(mergeGeometries(parts.map((g) => g.toNonIndexed())), steel));
  world.add(new THREE.Mesh(mergeGeometries(rails), railMat));
  const feet = []; for (const sx of [-1, 1]) feet.push(box(0.7, 0.3, 0.7, sx * px, 0.15, -0.12), box(0.6, 0.26, 0.6, sx * px, 0.13, -3.3));
  world.add(new THREE.Mesh(mergeGeometries(feet), concrete));
}

// ---------- light the sign throws (the same five lights reach the steel and the ground) ----------
const LIGHTS = [
  { c: [1.0, 0.70, 0.34], p: [0.2, SIGN.cy + 1.2, 0.8], k: 46 },     // gold: the track
  { c: [1.0, 0.36, 0.44], p: [-1.5, SIGN.cy - 0.7, 0.8], k: 60 },    // rose: the script, left half
  { c: [1.0, 0.36, 0.44], p: [1.5, SIGN.cy - 0.5, 0.8], k: 60 },     // rose: right half
  { c: [1.0, 0.95, 0.84], p: [0, SIGN.bottom + 0.35, 0.6], k: 9 },   // cream: CITY
  { c: [1.0, 0.80, 0.46], p: [0, 0, 0], k: 30 },                     // the spark on the track
].map((l) => { l.light = new THREE.PointLight(new THREE.Color(...l.c), 0, 0, 2); l.light.position.set(l.p[0], l.p[1], 0.12); world.add(l.light); return l; });   // for the steel the light sits in the tube plane: inner faces catch it, fronts stay dark
const rim = new THREE.DirectionalLight(0x8ea4d6, BLOCK ? 2.2 : 0.55); rim.position.set(-9, 7, -14); world.add(rim); world.add(rim.target);
const amb = new THREE.AmbientLight(0x202838, BLOCK ? 2.5 : 0.5); world.add(amb);

// ---------- sparks: baked once (seeded), read by t. Two kinds: a fine fast plume thrown back off the track, and heavier embers
// that fall, hit the wet ground, split and bounce. Air drag is in the path (closed form), so they slow and curve like the real thing ----------
const GRAV = 9.81, SHUTTER = 0.03;
const sparks = (() => {
  const R = rng(5), list = [], at = (u) => { const p = trackPoint(maps, u, SIGN.w); return [p.x, p.y + SIGN.cy, 0.05]; };
  // position with linear drag k: p0 + vt*tau + (v0 - vt) * (1 - e^(-k tau)) / k, vt = terminal velocity (0, -g/k, 0)
  const pos = (g, tau, o) => { const q = (1 - Math.exp(-g.k * tau)) / g.k, vt = -GRAV / g.k; o[0] = g.p[0] + g.v[0] * q; o[1] = g.p[1] + vt * tau + (g.v[1] - vt) * q; o[2] = g.p[2] + g.v[2] * q; return o; };
  const vel = (g, tau) => { const e = Math.exp(-g.k * tau), vt = -GRAV / g.k; return [g.v[0] * e, vt + (g.v[1] - vt) * e, g.v[2] * e]; };
  const tmp = [0, 0, 0];
  const land = (g) => { let lo = 0, hi = 0.05; while (pos(g, hi, tmp)[1] > 0.012 && hi < 8) { lo = hi; hi *= 1.6; } for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pos(g, m, tmp)[1] > 0.012) lo = m; else hi = m; } return hi; };
  const add = (te, p, v, k, life, w, g, bounces) => {
    const segs = []; let seg = { t0: te, p, v, k };
    for (let i = 0; i <= bounces; i++) {
      seg.dur = land(seg); segs.push(seg); const th = seg.t0 + seg.dur; if (th > te + life || i === bounces) break;
      const hp = pos(seg, seg.dur, [0, 0, 0]), hv = vel(seg, seg.dur); hp[1] = 0.012;
      if (i === 0 && w > 0.009) for (let c = 0; c < 2 + Math.floor(R() * 3); c++) { const an = R() * 6.283, sp = 0.5 + R() * 1.6;       // an ember bursts where it lands
        add(th, hp.slice(), [Math.cos(an) * sp + hv[0] * 0.3, 0.5 + R() * 1.5, Math.sin(an) * sp + hv[2] * 0.3], 2.5, 0.12 + R() * 0.3, 0.004 + R() * 0.004, g * 0.7, 1); }
      const e = 0.18 + R() * 0.3, f = 0.4 + R() * 0.35, an = (R() - 0.5) * 1.4, cs = Math.cos(an), sn = Math.sin(an);
      seg = { t0: th, p: hp, v: [(hv[0] * cs - hv[2] * sn) * f, -hv[1] * e, (hv[0] * sn + hv[2] * cs) * f], k };
    }
    list.push({ te, life, segs, w, g, id: list.length });
  };
  const frameAt = (te) => { const u = ride(te), p = at(u), a = at(Math.min(1, u + 0.004)), b = at(Math.max(0, u - 0.004)), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return { p, tx: (a[0] - b[0]) / l, ty: (a[1] - b[1]) / l }; };
  const plume = (te, s) => { const f = frameAt(te), sp = (2.5 + R() * 7) * s, sprd = 0.55, a1 = (R() - 0.5) * 2 * sprd, a2 = (R() - 0.5) * 2 * sprd;      // thrown back along the rail, in a cone
    const cx = -f.tx * Math.cos(a1) + f.ty * Math.sin(a1), cy = -f.ty * Math.cos(a1) - f.tx * Math.sin(a1);
    add(te, f.p, [cx * sp * Math.cos(a2), cy * sp * Math.cos(a2) + 0.8, (0.25 + Math.abs(Math.sin(a2))) * sp * 0.8], 3 + R() * 3, 0.1 + R() * R() * 0.5, 0.0035 + R() * 0.004, 0.5 + R() * 1.3, 0); };
  const ember = (te, s) => { const f = frameAt(te), th = R() * 6.283, ph = Math.acos(R() * 2 - 1), sp = (0.4 + R() * 2.6) * s, back = -(0.3 + R() * 2.2) * s;
    const big = R() < 0.22;
    add(te, f.p, [f.tx * back + Math.sin(ph) * Math.cos(th) * sp, f.ty * back + Math.cos(ph) * sp + 0.9 * R(), 0.5 + R() * 2.4 * s + Math.abs(Math.sin(ph) * Math.sin(th)) * sp],
      0.7 + R() * 0.9, 0.7 + R() * 1.9, big ? 0.011 + R() * 0.009 : 0.005 + R() * 0.005, big ? 1 + R() * 1.2 : 0.3 + R() * 0.7, 3); };
  const span = T.done - T.catch;
  for (let i = 0; i < 1900; i++) plume(T.catch + span * (i + R()) / 1900, 1);
  for (let i = 0; i < 520; i++) ember(T.catch + span * (i + R()) / 520, 0.85);
  JOINTS.forEach((tj, j) => { const end = j === 0 || j === JOINTS.length - 1, m = end ? 150 : 46;
    for (let i = 0; i < m; i++) { const te = clamp(tj + R() * 0.06, T.catch, T.done - 0.001); if (R() < 0.45) plume(te, end ? 1.3 : 1.1); else ember(te, end ? 1.6 : 1.2); } });
  list.sort((a, b) => a.te - b.te);
  const MAX = 2600, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(MAX * 3), B = new Float32Array(MAX * 3), C = new Float32Array(MAX * 3), Wd = new Float32Array(MAX);
  const mk = (arr, n2) => { const a = new THREE.InstancedBufferAttribute(arr, n2); a.setUsage(THREE.DynamicDrawUsage); return a; };
  geo.setAttribute('iA', mk(A, 3)); geo.setAttribute('iB', mk(B, 3)); geo.setAttribute('iC', mk(C, 3)); geo.setAttribute('iW', mk(Wd, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { uRes: { value: new THREE.Vector2(BW, BH) }, uMin: { value: 0.9 * BH / 1920 * (fmt === 'wide' ? 1.6 : 1) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 iA, iB, iC; attribute float iW; uniform vec2 uRes; uniform float uMin; varying vec3 vC; varying vec2 vQ;
      void main() { vec4 a = projectionMatrix * modelViewMatrix * vec4(iA, 1.), b = projectionMatrix * modelViewMatrix * vec4(iB, 1.);
        vec2 sa = a.xy / a.w * uRes * .5, sb = b.xy / b.w * uRes * .5, d = sa - sb; float len = length(d); vec2 dir = len > 1e-3 ? d / len : vec2(0., 1.), nr = vec2(-dir.y, dir.x);
        float wpx = max(iW * projectionMatrix[1][1] * uRes.y * .5 / a.w, uMin);
        vec4 c = mix(b, a, position.x); c.xy += (dir * (position.x * 2. - 1.) * wpx + nr * position.y * wpx) / (uRes * .5) * c.w;
        gl_Position = c; vQ = position.xy; vC = iC * min(1., iW * projectionMatrix[1][1] * uRes.y * .5 / a.w / uMin + 0.35) / (1. + 0.06 * len / wpx); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vQ; void main() { float a = smoothstep(1., 0.1, abs(vQ.y)) * (0.12 + 0.88 * vQ.x * vQ.x); gl_FragColor = vec4(vC * a, 1.);
      #include <colorspace_fragment>
    }` });
  const posAt = (s, t, o) => { let g = s.segs[0]; for (const x of s.segs) { if (x.t0 <= t) g = x; else break; } pos(g, Math.max(0, t - g.t0), o); if (o[1] < 0.012) o[1] = 0.012; return o; };
  const a = [0, 0, 0], b = [0, 0, 0], h1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const update = (t) => { let n2 = 0; const fr = Math.round(t * S.fps);
    for (const s of list) { if (s.te > t) break; const age = (t - s.te) / s.life; if (age >= 1 || n2 >= MAX) continue;
      posAt(s, t, a); posAt(s, Math.max(s.te, t - SHUTTER), b); const heat = Math.pow(1 - age, 1.3), k = (9 * s.g * heat * heat + 0.2 * heat) * (0.55 + 0.45 * h1(s.id * 3.7 + fr * 0.618));
      A.set(a, n2 * 3); B.set(b, n2 * 3); C[n2 * 3] = k; C[n2 * 3 + 1] = k * (0.2 + 0.68 * heat); C[n2 * 3 + 2] = k * (0.03 + 0.55 * heat * heat * heat); Wd[n2] = s.w; n2++; }
    geo.instanceCount = n2; for (const k of ['iA', 'iB', 'iC', 'iW']) geo.attributes[k].needsUpdate = true; return n2; };
  const mesh = () => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 12; return m; };
  return { update, mesh, list };
})();
world.add(sparks.mesh()); overlay.add(sparks.mesh());

// ---------- the logo's light, blurred small: it lands on the haze and on the steel behind the tubes ----------
const GM = 2.0;                                                            // the glow maps cover twice the logo each way
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const gA = rt(640, 520), gB = rt(640, 520), gC = rt(640, 520), wA = rt(160, 130), wB = rt(160, 130), wC = rt(160, 130), wD = rt(160, 130);
const glowScene = new THREE.Scene(); glowScene.add(logoGlow);
const glowCam = new THREE.OrthographicCamera(-SIGN.w * GM / 2, SIGN.w * GM / 2, SIGN.h * GM / 2, -SIGN.h * GM / 2, -1, 1);
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const blur = (() => {
  const m = new THREE.ShaderMaterial({ uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() }, uSig: { value: 4 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D tMap; uniform vec2 uDir; uniform float uSig; varying vec2 vUv; void main() { vec3 c = vec3(0.); float w = 0.; for (int i = -12; i <= 12; i++) { float f = float(i), g = exp(-f * f / (2. * uSig * uSig)); c += texture2D(tMap, vUv + uDir * f).rgb * g; w += g; } gl_FragColor = vec4(c / w, 1.); }' });
  const sc = new THREE.Scene(), mesh = new THREE.Mesh(fsGeo, m); mesh.frustumCulled = false; sc.add(mesh);
  return (src, mid, dst, sig) => { m.uniforms.uSig.value = sig; m.uniforms.tMap.value = src.texture; m.uniforms.uDir.value.set(1 / src.width, 0); renderer.setRenderTarget(mid); renderer.render(sc, fsCam);
    m.uniforms.tMap.value = mid.texture; m.uniforms.uDir.value.set(0, 1 / src.height); renderer.setRenderTarget(dst); renderer.render(sc, fsCam); };
})();
const haze = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w * GM, SIGN.h * GM), new THREE.ShaderMaterial({
  uniforms: { tNear: { value: gC.texture }, tWide: { value: wC.texture }, tAir: { value: wD.texture }, uT: { value: 0 }, uGain: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: NOISE + `uniform sampler2D tNear, tWide, tAir; uniform float uT, uGain; varying vec2 vUv;
    void main() { vec2 e = smoothstep(0., 0.14, vUv) * smoothstep(1., 0.86, vUv);
      float h = 0.55 + 0.9 * fbm(vUv * vec2(4.6, 3.6) + vec2(uT * 0.035, -uT * 0.022));
      float h2 = 0.5 + 1.0 * fbm(vUv * vec2(2.6, 2.1) + vec2(-uT * 0.02, uT * 0.012) + 7.);
      vec3 c = texture2D(tWide, vUv).rgb * h * 0.42 + texture2D(tNear, vUv).rgb * 0.16 + texture2D(tAir, vUv).rgb * h2 * 0.3;
      c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.5), 0.) * uGain * e.x * e.y;      // a tube's light is its colour, not the white of its core
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
haze.position.set(0, SIGN.cy, 0.06); haze.renderOrder = 5; if (!BLOCK) world.add(haze);       // in front of the steel: haze is air, it glows across the posts too
railMat.uniforms.tNear.value = gC.texture; railMat.uniforms.tWide.value = wC.texture;

// ---------- wet ground: asphalt with shallow puddles. The reflection is a real mirrored render of the world, broken by roughness and ripples ----------
const mirror = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
const groundMat = new THREE.ShaderMaterial({
  uniforms: { tRefl: { value: mirror.texture }, uRes: { value: new THREE.Vector2(BW, BH) }, uT: { value: 0 }, uAmb: { value: 1 }, uBlock: { value: BLOCK ? 1 : 0 }, uGain: { value: 2.0 }, uLevel: { value: parseFloat(q.get('lv') || '0.5') }, uSeed: { value: new THREE.Vector2(...(q.get('po') || '60,3').split(',').map(Number)) },
    uCam: { value: new THREE.Vector3() }, uLPos: { value: LIGHTS.map((l) => new THREE.Vector3(...l.p)) }, uLCol: { value: LIGHTS.map(() => new THREE.Vector3()) } },
  vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: NOISE + /* glsl */`
    uniform sampler2D tRefl; uniform vec2 uRes, uSeed; uniform float uT, uAmb, uBlock, uGain, uLevel; uniform vec3 uCam, uLPos[5], uLCol[5]; varying vec3 vW;
    void main() {
      vec2 p = vW.xz; vec3 V = uCam - vW; float dist = length(V); V /= dist;
      vec3 E = vec3(0.); for (int i = 0; i < 5; i++) { vec3 L = uLPos[i] - vW; float d2 = dot(L, L); E += uLCol[i] * max(L.y, 0.) / (d2 * sqrt(d2)); }
      vec3 col;
      if (uBlock > .5) { vec2 g = abs(fract(p) - .5); float line = smoothstep(0.48, 0.5, max(g.x, g.y)); col = (vec3(0.16) + 0.06 * line) * (E * 0.32 + vec3(0.05, 0.055, 0.07)); }
      else {
        // where water stands: the low spots of a slow height field. Shallow, ragged, with asphalt showing between them
        vec2 pw = p + uSeed; float far = smoothstep(45., 150., dist);
        float hgt = 0.52 * fbm(pw * 0.36 + 1.7 * vec2(vnoise(pw * 0.17), vnoise(pw * 0.17 + 31.))) + 0.30 * vnoise(pw * 0.12 + 20.) + 0.18 * vnoise(pw * 0.85 + 7.);
        float depth = mix(hgt - uLevel, 0.012, far);                                   // far away the eye sees the average: half wet
        float puddle = smoothstep(0.0, 0.022, depth), damp = smoothstep(-0.07, 0.0, depth);
        float patchy = fbm(p * 1.3 + 4.), grain = vnoise(p * 95.), stones = smoothstep(0.66, 0.92, vnoise(p * 170. + 5.));
        vec3 alb = vec3(0.020 + 0.022 * patchy + 0.014 * grain) + stones * vec3(0.04, 0.038, 0.034);
        // worn bay lines: the lot's own grid, running to the vanishing point behind the sign
        float lx = abs(fract(p.x / 2.6) - .5) * 2.6, aw = fwidth(p.x) * 1.2 + 0.004;
        float rows = step(1.5, p.y) * step(p.y, 7.) + step(-9., p.y) * step(p.y, -3.5) + step(-16.5, p.y) * step(p.y, -11.) + step(-33., p.y) * step(p.y, -27.5) + step(-40.5, p.y) * step(p.y, -35.) + step(-57., p.y) * step(p.y, -51.5);
        float heads = (1. - smoothstep(0.05, 0.05 + fwidth(p.y) * 1.2 + 0.004, min(min(abs(p.y + 10.), abs(p.y + 34.)), abs(p.y + 58.)))) * step(1.3, abs(p.x));
        float paint = max((1. - smoothstep(0.05, 0.05 + aw, lx)) * rows, heads) * smoothstep(0.25, 0.6, fbm(p * 2.6 + 9.) + 0.25 * grain) * (1. - smoothstep(40., 90., dist));
        alb = mix(alb, vec3(0.16, 0.155, 0.14), paint * 0.8);
        alb *= mix(1., 0.55, damp) * mix(1., 0.35, puddle);
        vec2 rip = vec2(vnoise(p * 2.3 + vec2(uT * .11, uT * .07)) - .5, vnoise(p * 2.9 + vec2(-uT * .09, uT * .13) + 11.) - .5)
                 + 0.35 * vec2(vnoise(p * 9. + vec2(uT * .3, 0.)) - .5, vnoise(p * 9. + vec2(0., uT * .27) + 5.) - .5);
        vec2 mic = vec2(vnoise(p * 36.) - .5, vnoise(p * 36. + 21.) - .5) + 0.7 * vec2(vnoise(p * 150.) - .5, vnoise(p * 150. + 9.) - .5);
        float rough = 0.5 + 0.4 * patchy; vec2 uv0 = gl_FragCoord.xy / uRes;
        // still water: one sharp sample, bent by slow ripples
        vec3 Rw = textureLod(tRefl, clamp(uv0 + rip * vec2(0.007, 0.024), vec2(0.002), vec2(0.998)), 0.6).rgb;
        // wet asphalt: every grain tilts a little, so a light smears into a long streak toward the camera
        vec2 uvA = uv0 + mic * vec2(0.012, 0.04); float jit = hash(gl_FragCoord.xy) - .5; vec3 Ra = vec3(0.); float ws = 0.;
        for (int i = -7; i <= 7; i++) { float f = float(i) + jit, w = exp(-f * f / 14.); Ra += textureLod(tRefl, clamp(uvA + vec2(0., f * rough * 0.05), vec2(0.002), vec2(0.998)), 2.0 + 1.6 * rough).rgb * w; ws += w; }
        Ra /= ws; Ra = max(mix(vec3(dot(Ra, vec3(0.2126, 0.7152, 0.0722))), Ra, 1.5), 0.);
        float fr = 0.02 + 0.98 * pow(1. - max(V.y, 0.), 5.);
        col = alb * (E * 0.16 + uAmb * vec3(0.012, 0.014, 0.022)) + mix(Ra * 0.9, Rw, puddle) * fr * uGain;
        col = mix(col, vec3(0.0035, 0.003, 0.005) * uAmb, 1. - exp(-dist * 0.0022));
      }
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
    }`,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -1400); scene.add(ground);

// ---------- finish: bloom only above white, a little vignette and grain (seeded by the frame number) ----------
class Finish extends Effect {
  constructor() { super('Finish', `uniform float uF, uGrain, uVig;
    float h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { vec3 c = inputColor.rgb; vec2 d = uv - .5; c *= 1. - uVig * smoothstep(0.3, 0.95, length(d) * 1.25);
      float n = h3(gl_FragCoord.xy + uF * vec2(37., 17.)) + h3(gl_FragCoord.yx + uF * vec2(11., 53.)) - 1.; c += n * uGrain * (0.006 + 0.05 * sqrt(max(c.g, 0.)));
      outputColor = vec4(max(c, 0.), inputColor.a); }`, { uniforms: new Map([['uF', new THREE.Uniform(0)], ['uGrain', new THREE.Uniform(BLOCK ? 0 : 0.55)], ['uVig', new THREE.Uniform(BLOCK ? 0 : 0.42)]]) }); }
}
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
composer.addPass(new RenderPass(scene, camera));
const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, luminanceThreshold: 1.0, luminanceSmoothing: 0.15, mipmapBlur: true, intensity: BLOCK ? 0 : 0.85, radius: 0.78, levels: 7 });
const finish = new Finish();
composer.addPass(new EffectPass(camera, bloom, finish));

// ---------- one clock ----------
const trainAt = (t) => { const p = trackPoint(maps, ride(t), SIGN.w); return [p.x, p.y + SIGN.cy, 0]; };
const wordsAt = (t) => {                       // px offsets below the resting place: they come from under the frame, fast, and stop
  const yb = yFrac(SIGN.bottom), pl = (yb + F.place) * H, ct = (yb + F.cta) * H;
  return { place: (H - pl + 80) * (1 - out4((t - T.words) / 0.5)), cta: (H - ct + 160) * (1 - out4((t - T.words - 0.08) / 0.5)), pl, ct };
};
function seek(t) {
  t = clamp(t, 0, S.duration); const s = state(t), frame = Math.round(t * S.fps);
  // camera: one slow push that ends before the words
  const x = smoother(clamp(t / T.settle)); camera.position.lerpVectors(CAM0, CAM1, x); camera.rotation.set(0, Math.atan2(camera.position.x, camera.position.z) * 0.85, 0); camera.updateMatrixWorld();
  // logo
  const hotBoost = 1.9 * s.boost;
  setLogo(logoTop, { ...s, off: 0.2 }); setLogo(logoHot, { ...s, boost: hotBoost, off: 0.2 }); setLogo(logoGlow, { ...s, boost: 0.3, off: 0 });      // the light a tube throws has the colour of its glass, not the white of its clipped core
  // the light it throws
  const lv = [s.track * s.flick[0], clamp(s.script / 0.5) * s.flick[1] * s.boost, clamp((s.script - 0.5) / 0.5) * s.flick[1] * s.boost, s.city, s.train >= 0 ? 1 : 0];
  if (s.train >= 0) { const p = trainAt(t); LIGHTS[4].light.position.set(p[0], p[1], 0.12); groundMat.uniforms.uLPos.value[4].set(p[0], p[1], 0.5); }
  LIGHTS.forEach((l, i) => { l.light.intensity = l.k * lv[i]; groundMat.uniforms.uLCol.value[i].set(l.c[0], l.c[1], l.c[2]).multiplyScalar(l.k * lv[i]); });
  const ambK = 1 - 0.5 * clamp(s.level);                                    // the eye closes down as the sign comes on
  backdrop.material.uniforms.uAmb.value = ambK; farLights.material.uniforms.uAmb.value = ambK; farLights.material.uniforms.uT.value = t;
  groundMat.uniforms.uAmb.value = ambK; railMat.uniforms.uAmb.value = ambK; groundMat.uniforms.uT.value = t; groundMat.uniforms.uCam.value.copy(camera.position);
  haze.material.uniforms.uT.value = t; haze.material.uniforms.uGain.value = 2.0 * (1 + 0.45 * (s.boost - 1)); finish.uniforms.get('uF').value = frame;
  sparks.update(t);
  // 1 the logo's light, small and blurred  2 the mirrored world  3 the picture with bloom  4 the logo itself and the sparks on top
  if (!BLOCK) {
    renderer.setRenderTarget(gA); renderer.clear(); renderer.render(glowScene, glowCam); renderer.setRenderTarget(wA); renderer.clear(); renderer.render(glowScene, glowCam);
    blur(gA, gB, gC, 5); blur(wA, wB, wC, 7); blur(wC, wB, wD, 11);
    ground.visible = false; world.scale.y = -1; world.updateMatrixWorld(true); setLogo(logoHot, { boost: 0.9 * s.boost });   // a reflection is dimmer, so it shows the colour the lens clips to white
    renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, camera);
    ground.visible = true; world.scale.y = 1; world.updateMatrixWorld(true); setLogo(logoHot, { boost: hotBoost });
  }
  renderer.setRenderTarget(null);
  composer.render(1 / S.fps);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, camera); renderer.autoClear = true;
  // words
  const w = wordsAt(t);
  elPlace.style.transform = `translate(-50%, ${(w.pl + w.place).toFixed(2)}px)`; elCta.style.transform = `translate(-50%, ${(w.ct + w.cta).toFixed(2)}px)`;
}

window.studio = {
  ...S, heroSize: SIGN.w,
  ready: Promise.all([document.fonts.load('700 30px Montserrat'), document.fonts.load('500 24px "JetBrains Mono"'), document.fonts.ready]).then(() => {}),
  seek,
  probe(t) { const w = wordsAt(t), x = smoother(clamp(t / T.settle)), c = new THREE.Vector3().lerpVectors(CAM0, CAM1, x);
    return { cam: [c.x, c.y, c.z], train: t >= T.catch && t <= T.done ? trainAt(t) : null, cta: [0, (w.ct + w.cta) / H * SIGN.w, 0], place: [0, (w.pl + w.place) / H * SIGN.w, 0] }; },
  contacts: { cam: [[T.settle, S.duration]], cta: [[6.4, S.duration]] },
  hits: [T.catch, T.done, T.false1, T.false2, T.strike, ...T.city, T.words, T.words + 0.08, T.words + 0.16],   // the last three: the place line leaves, the button leaves, both land
  wav: () => score(S.duration, (k) => {
    const pan = (t) => clamp(trainAt(t)[0] / 4, -0.8, 0.8);
    k.air(0, S.duration, 0.6);
    // the spark on the rail: a thin electric sizzle that lasts exactly as long as the ride, with a crackle that follows it left to right
    const sz = k.bus(0, 0.2), bp = new k.Tone.Filter(5200, 'bandpass'), nz = new k.Tone.Noise('white'); bp.Q.value = 1.1; nz.connect(bp); bp.connect(sz);
    const bz = new k.Tone.Oscillator(120, 'sawtooth'), hp = new k.Tone.Filter(1800, 'highpass'); bz.connect(hp); hp.connect(new k.Tone.Gain(0.35).connect(sz));
    sz.gain.setValueAtTime(0, T.catch); sz.gain.linearRampToValueAtTime(0.11, T.catch + 0.04); sz.gain.setValueAtTime(0.11, T.done - 0.03); sz.gain.linearRampToValueAtTime(0, T.done + 0.05);
    bp.frequency.setValueAtTime(4200, T.catch); bp.frequency.linearRampToValueAtTime(6800, T.done);
    nz.start(T.catch).stop(T.done + 0.1); bz.start(T.catch).stop(T.done + 0.1);
    for (let t = T.catch + 0.03; t < T.done - 0.03; t += 0.04 + 0.03 * k.R()) k.spark(t, 0.55 + 0.35 * k.R(), 0.09, pan(t));
    JOINTS.forEach((t, i) => k.spark(t, i === 0 || i === JOINTS.length - 1 ? 1.5 : 1.0, i === 0 ? 0.24 : 0.16, pan(t)));
    k.thunk(T.catch, 0.22);
    k.riser(T.done, T.strike, 0.85);
    k.spark(T.false1, 0.9, 0.06, -0.3); k.hum(T.false1, T.false1 + 0.07, 1.0, 0.01); k.spark(T.false2, 1.0, 0.09, 0.1); k.hum(T.false2, T.false2 + 0.1, 1.2, 0.01);
    k.thunk(T.strike, 0.6); k.hum(T.strike, S.duration, 0.6);
    ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => k.ping(T.city[i], n, 0.8, -0.3 + 0.2 * i));
    k.whoosh(T.words - 0.12, 0.22, 0.4, 1); k.chord(T.words, ['D3', 'A3', 'F#4', 'A4'], 3.4, 0.7);
  }),
};
await window.studio.ready;
document.documentElement.classList.add('ready');
if (q.has('t')) seek(parseFloat(q.get('t')));
else if (SHOOT) seek(0);
else { const t0 = performance.now(); const loop = (n) => { seek(((n - t0) / 1000) % S.duration); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
