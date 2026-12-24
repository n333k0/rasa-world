// Thrill City lab, "Infinity Snake": a coaster track bent into a figure eight on an emerald snake's back, after brand/img/snake.jpg.
// The body is the spine of the track: a tube of iridescent scales that crawl along it, with two chrome rails and bolted ties on top.
// A small cherry train rides the eight. The camera rides behind it through the crossing, lets go and pulls out to the whole eight,
// which turns onto its side during the break and lands as the infinity sign on the drop, above the logo.
// The curve, the scales (drawn into textures here) and the train are our own geometry. Everything is a function of t (see kit.js).
import { lab, THREE, B, beat, clamp, smooth, smoother, out4, lerp, rad } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const DUR = 9.7;
const T = { under: beat(2), over: beat(6), out: beat(6.5), wide: beat(10), roll: beat(12), drop: beat(14), place: beat(15), cta: beat(15.5) };
const TH = Math.tan(rad(15));                     // the long lens: 30 degrees
const HX = 3.7, HY = 6.4;                         // half the eight with its rails and train: across and along

// where things sit per size: the upright eight, then the infinity sign that crowns the logo (beside it on a wide frame)
function frameOf(v) {
  const live = !v.film, k = v.kind;
  const D8 = Math.max(HY / (TH * (live ? 0.6 : k === 'wide' ? 0.86 : 0.72)), HX / (TH * v.aspect * 0.8)), c8 = live ? 0.41 : 0.5;
  const E = live ? { story: { fw: 0.8, x: 0.5, y: 0.19 }, feed: { fw: 0.6, x: 0.5, y: 0.19 }, wide: { fw: 0.4, x: 0.27, y: 0.43 } }[k]
    : { story: { fw: 0.82, x: 0.5, y: 0.2 }, feed: { fw: 0.6, x: 0.5, y: 0.175 }, wide: { fw: 0.42, x: 0.27, y: 0.5 } }[k];
  const Di = HY / (TH * v.aspect * E.fw);
  return { D8, y8: (c8 - 0.5) * 2 * D8 * TH, Di, xi: (0.5 - E.x) * 2 * Di * TH * v.aspect, yi: (E.y - 0.5) * 2 * Di * TH };
}
function layout(v) {
  if (!v.film) return { story: { logoW: 0.7, logoY: 0.47, scrim: { k: 0.5, y: 0.48, rx: 0.8, ry: 0.26, edge: 0 } }, feed: { logoW: 0.5, logoY: 0.5, scrim: { k: 0.5, y: 0.5, rx: 0.6, ry: 0.3, edge: 0 } },
    wide: { logoX: 0.7, logoW: Math.min(0.3, 0.52 / v.aspect), logoY: 0.42, scrim: { k: 0.5, x: 0.7, y: 0.43, rx: 0.3, ry: 0.42, edge: 0 } } }[v.kind];
  return {
    story: { logoW: 0.68, logoY: 0.5, placeY: 0.725, ctaY: 0.772, scrim: { k: 0.5, y: 0.58, rx: 0.8, ry: 0.3, edge: 0 } },
    feed: { logoW: 0.56, logoY: 0.5, placeY: 0.775, ctaY: 0.848, scrim: { k: 0.5, y: 0.6, rx: 0.7, ry: 0.36, edge: 0 } },
    wide: { logoX: 0.72, wordsX: 0.72, logoW: 0.3, logoY: 0.4, placeY: 0.755, ctaY: 0.845, scrim: { k: 0.5, x: 0.72, y: 0.52, rx: 0.3, ry: 0.55, edge: 0 } },
  }[v.kind];
}

const kit = await lab({ duration: DUR, fov: 30, near: 0.05, far: 400, exposure: 1, toneMapping: THREE.NeutralToneMapping, bloom: { strength: 0.3, radius: 0.45, threshold: 0.95 }, card: { drop: T.drop, place: T.place, cta: T.cta, layout } });
const { scene, camera, renderer, view } = kit;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), ZAX = V3(0, 0, 1);

// ---------- the figure eight ----------
// p(s) = (w sin 2s, h sin s, d cos s): the two strands cross at the centre, one in front of the other by 2d.
// The track's "up" is the eight's own outward side, leaned 29 degrees to the front: rails ride over the top lobe like a hill and
// inside the bottom lobe like a loop.
const Wd = 2.3, Hh = 5, Dz = 1.0, BETA = 0.5, RB = 0.55, HR = 0.74, G = 0.36;
const mk = () => ({ p: V3(), t: V3(), u: V3(), l: V3() }), zp = V3(), nn = V3();
function frame(s, o) {
  o.p.set(Wd * Math.sin(2 * s), Hh * Math.sin(s), Dz * Math.cos(s));
  o.t.set(2 * Wd * Math.cos(2 * s), Hh * Math.cos(s), -Dz * Math.sin(s)).normalize();
  zp.copy(ZAX).addScaledVector(o.t, -ZAX.dot(o.t)).normalize(); nn.crossVectors(zp, o.t);
  o.u.copy(nn).multiplyScalar(-Math.cos(BETA)).addScaledVector(zp, Math.sin(BETA)).normalize(); o.l.crossVectors(o.u, o.t).normalize();
  return o;
}
const NA = 4096, cum = new Float32Array(NA + 1);
{ const a = mk(), b = V3(); frame(0, a); b.copy(a.p); for (let i = 1; i <= NA; i++) { frame((i / NA) * 2 * Math.PI, a); cum[i] = cum[i - 1] + a.p.distanceTo(b); b.copy(a.p); } }
const LEN = cum[NA];
function sOf(len) {                                   // arc length to the curve's parameter
  len = ((len % LEN) + LEN) % LEN; let i = 0, j = NA; while (j - i > 1) { const m = (i + j) >> 1; if (cum[m] <= len) i = m; else j = m; }
  return ((i + (len - cum[i]) / Math.max(1e-9, cum[j] - cum[i])) / NA) * 2 * Math.PI;
}
function sweep(offU, offL, radius, nrad, nseg) {      // a tube along the track, offset in the track's own frame
  const pos = [], nor = [], uv = [], idx = [], F = mk(), c = V3(), d = V3();
  for (let i = 0; i <= nseg; i++) {
    frame(sOf(LEN * (i % nseg) / nseg), F); c.copy(F.p).addScaledVector(F.u, offU).addScaledVector(F.l, offL);
    for (let j = 0; j <= nrad; j++) { const a = (j / nrad) * 2 * Math.PI; d.copy(F.u).multiplyScalar(Math.cos(a)).addScaledVector(F.l, Math.sin(a)); pos.push(c.x + d.x * radius, c.y + d.y * radius, c.z + d.z * radius); nor.push(d.x, d.y, d.z); uv.push(i / nseg, j / nrad); }
  }
  for (let i = 0; i < nseg; i++) for (let j = 0; j < nrad; j++) { const a = i * (nrad + 1) + j, b = a + nrad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

// ---------- scales, drawn into four small textures: colour, normal, roughness and film thickness (each scale its own) ----------
function scaleMaps() {
  const N = 512, C = 4, px = N * N, colA = new Uint8Array(px * 4), norA = new Uint8Array(px * 4), rghA = new Uint8Array(px * 4), thkA = new Uint8Array(px * 4), hgt = new Float32Array(px);
  const hash = (j, i, k) => { const x = Math.sin(j * 127.1 + i * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };
  const srgb = (x) => Math.round(255 * Math.pow(clamp(x), 1 / 2.2)), ss = (a, b, x) => smooth((x - a) / (b - a));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const uu = (x + 0.5) / N * C, vv = (y + 0.5) / N * C, j0 = Math.floor(uu * 2);
    let f1 = 9, f2 = 9, bj = 0, bi = 0, bdu = 0, bdv = 0;      // the lattice: a row every half cell along the body, every other row shifted half a cell round it: diamonds
    for (let j = j0 - 2; j <= j0 + 3; j++) { const off = (((j % 2) + 2) % 2) * 0.5, i0 = Math.floor(vv - off);
      for (let i = i0 - 1; i <= i0 + 2; i++) { const du = uu - j * 0.5, dv = vv - (i + off), d = Math.hypot(du, dv); if (d < f1) { f2 = f1; f1 = d; bj = j; bi = i; bdu = du; bdv = dv; } else if (d < f2) f2 = d; } }
    const jj = ((bj % (C * 2)) + C * 2) % (C * 2), ii = ((bi % C) + C) % C, h1 = hash(jj, ii, 1), h2 = hash(jj, ii, 2), e = ss(0.015, 0.12, f2 - f1), o = (y * N + x) * 4;
    const dome = 1 - Math.min(1, f1 * f1 * 4.4);
    hgt[y * N + x] = e * (0.5 * dome + 0.5 - 0.7 * bdu) + 0.08 * e * Math.exp(-(bdv * bdv) / 0.004);                       // each scale is a small dome that lifts toward its tip and carries a keel
    let r = lerp(0.012, 0.05, h1), g = lerp(0.3, 0.62, h1), b = lerp(0.1, 0.24, h1);
    if (h2 > 0.84) { r = lerp(r, 0.02, 0.7); g = lerp(g, 0.42, 0.7); b = lerp(b, 0.6, 0.7); } else if (h2 < 0.1) { r = lerp(r, 0.42, 0.6); g = lerp(g, 0.62, 0.6); b = lerp(b, 0.08, 0.6); }
    const sh = (0.1 + 0.9 * e) * (0.7 + 0.6 * (0.5 - bdu));
    colA[o] = srgb(r * sh); colA[o + 1] = srgb(g * sh); colA[o + 2] = srgb(b * sh); colA[o + 3] = 255;
    rghA[o] = 255; rghA[o + 1] = Math.round(255 * clamp(lerp(0.95, 0.2, e) + 0.1 * h1)); rghA[o + 2] = 0; rghA[o + 3] = 255;
    thkA[o] = 0; thkA[o + 1] = Math.round(255 * hash(jj, ii, 3)); thkA[o + 2] = 0; thkA[o + 3] = 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const xa = (x + 1) % N, xb = (x + N - 1) % N, ya = (y + 1) % N, yb = (y + N - 1) % N, S = 44;
    const nx = -(hgt[y * N + xa] - hgt[y * N + xb]) * S, ny = -(hgt[ya * N + x] - hgt[yb * N + x]) * S, k = 1 / Math.hypot(nx, ny, 1), o = (y * N + x) * 4;
    norA[o] = Math.round(255 * (nx * k * 0.5 + 0.5)); norA[o + 1] = Math.round(255 * (ny * k * 0.5 + 0.5)); norA[o + 2] = Math.round(255 * (k * 0.5 + 0.5)); norA[o + 3] = 255;
  }
  const tex = (d, srgbSpace) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgbSpace ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return [tex(colA, true), tex(norA), tex(rghA), tex(thkA)];
}
const skinMaps = scaleMaps(), RU = Math.round(LEN / (4 * 0.262));
for (const t of skinMaps) t.repeat.set(RU, 4);
const skin = new THREE.MeshPhysicalMaterial({ map: skinMaps[0], normalMap: skinMaps[1], normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: skinMaps[2], roughness: 1, metalness: 0.3,
  clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [190, 640], iridescenceThicknessMap: skinMaps[3] });
const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06 });
const brushed = new THREE.MeshStandardMaterial({ color: 0xd9dee2, metalness: 1, roughness: 0.3 });
const dark = new THREE.MeshStandardMaterial({ color: 0x0b0d10, metalness: 0.7, roughness: 0.4 });

// what the metal and the scales see: a dark green studio with a tall key box, a teal rim strip, a soft top and a few hard pin lights
{
  const env = new THREE.Scene(), box = (w, h, x, y, z, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.03, 0.02), side: THREE.BackSide })));
  box(9, 26, -20, 12, 22, 9, 9, 8.5); box(5, 30, 26, 2, -14, 1.2, 5, 4); box(30, 10, 0, 30, 6, 2.2, 2.4, 2.2); box(26, 8, 4, -28, 10, 0.1, 0.5, 0.3); box(4, 14, 22, 8, 20, 3.2, 3.2, 3);
  for (const [x, y, z] of [[-8, 20, 24], [14, 16, 22], [-22, -4, 16], [6, -14, 26], [24, 14, -6], [-16, 24, -12]]) box(1.4, 1.4, x, y, z, 40, 40, 38);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.01).texture; pm.dispose();
}
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-5, 7, 9); scene.add(key);
const rim = new THREE.DirectionalLight(0x2fd6e6, 1.1); rim.position.set(6, 1, -6); scene.add(rim);

// the backdrop: the picture's dark green, a little lighter behind the piece, drawn first on a full-screen quad
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Vector2(0.5, 0.5) }, uA: { value: 1 }, uK: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
  fragmentShader: `uniform vec2 uC; uniform float uA, uK; varying vec2 vUv;
    void main() { vec2 q = (vUv - uC) * vec2(uA, 1.); float d = length(q), n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      vec3 c = mix(vec3(.008, .05, .031) * uK, vec3(.002, .013, .009), smoothstep(0., .8, d)) + (n - .5) * .0016; gl_FragColor = vec4(c, 1.); }` }));
bg.frustumCulled = false; bg.renderOrder = -100; scene.add(bg);

// ---------- the piece: body, rails, ties with their bolts, the train ----------
const model = new THREE.Group(); scene.add(model);
model.add(new THREE.Mesh(sweep(0, 0, RB, 40, 800), skin));
for (const sgn of [-1, 1]) model.add(new THREE.Mesh(sweep(HR, sgn * G, 0.065, 12, 800), chrome));
{
  const NT = Math.round(LEN / 0.4), F = mk(), M = new THREE.Matrix4(), P = V3();
  const ties = new THREE.InstancedMesh(new RoundedBoxGeometry(2 * G + 0.3, 0.085, 0.17, 2, 0.025), brushed, NT), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), dark, NT),
    bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 10, 8), chrome, NT * 2);
  for (let i = 0; i < NT; i++) {
    frame(sOf(LEN * i / NT), F); M.makeBasis(F.l, F.u, F.t);
    ties.setMatrixAt(i, M.setPosition(P.copy(F.p).addScaledVector(F.u, HR - 0.07))); posts.setMatrixAt(i, M.setPosition(P.copy(F.p).addScaledVector(F.u, RB + 0.05)));
    for (const sgn of [-1, 1]) bolts.setMatrixAt(i * 2 + (sgn > 0 ? 1 : 0), M.setPosition(P.copy(F.p).addScaledVector(F.u, HR - 0.02).addScaledVector(F.l, sgn * (G + 0.105))));
  }
  model.add(ties, posts, bolts);
}
const lacquer = new THREE.MeshPhysicalMaterial({ color: 0xc8182f, metalness: 0.25, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
const seat = new THREE.MeshStandardMaterial({ color: 0x3a0d16, metalness: 0.1, roughness: 0.45 });
const NCAR = 3, GAP = 0.98, cars = [];
for (let i = 0; i < NCAR; i++) {
  const c = new THREE.Group(), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); c.add(m); return m; };
  add(new RoundedBoxGeometry(0.7, 0.3, 0.86, 4, 0.11), lacquer, 0, 0.27, 0);
  add(new THREE.BoxGeometry(0.5, 0.08, 0.7), dark, 0, 0.09, 0);
  for (const z of [-0.2, 0.16]) { add(new RoundedBoxGeometry(0.5, 0.26, 0.1, 2, 0.04), seat, 0, 0.5, z); add(new RoundedBoxGeometry(0.56, 0.05, 0.05, 2, 0.02), chrome, 0, 0.5, z + 0.2); }
  for (const x of [-G, G]) for (const z of [-0.27, 0.27]) { const w = add(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 16), chrome, x, 0.085, z); w.rotation.z = Math.PI / 2; }
  if (i === 0) { const nose = add(new THREE.SphereGeometry(0.3, 24, 16), lacquer, 0, 0.25, 0.4); nose.scale.set(1.08, 0.5, 1.15);
    for (const x of [-0.17, 0.17]) add(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 1) }), x, 0.25, 0.73);
    const lamp = new THREE.PointLight(0xffc27a, 1.6, 5, 1.8); lamp.position.set(0, 0.5, 1.1); c.add(lamp); }
  if (i === NCAR - 1) for (const x of [-0.2, 0.2]) add(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.12, 0.6) }), x, 0.27, -0.435);
  if (i > 0) add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), chrome, 0, 0.16, 0.5).rotation.x = Math.PI / 2;
  model.add(c); cars.push(c);
}

// ---------- timeline ----------
const trainAt = (t) => LEN * (0.25 + t / beat(8));              // one lap every two bars, from the top of the eight
const inBreak = (t) => t >= T.wide && t < T.drop;
const kick = (t) => (inBreak(t) ? 0 : Math.exp(-((t / B) % 1) * 4.5));
const F1 = mk(), F2 = mk(), cPos = V3(), cLook = V3(), cUp = V3(), fPos = V3(), fLook = V3();

function update(t, v) {
  const f = frameOf(v), l = trainAt(t), k = kick(t), after = clamp((t - T.drop) / 0.1), roll = t >= T.roll && t < T.drop;
  cars.forEach((c, i) => { frame(sOf(l - i * GAP), F1); c.matrixAutoUpdate = false; c.matrix.makeBasis(F1.l, F1.u, F1.t).setPosition(cPos.copy(F1.p).addScaledVector(F1.u, HR + 0.065)); c.matrixWorldNeedsUpdate = true; });
  const off = -((t * 0.5 + 0.05 * Math.sin(t * 2 * Math.PI / (2 * B))) % 1); for (const m of skinMaps) m.offset.x = off;      // the scales crawl forward, with a small push on every second beat
  // light: the studio turns slowly round the piece so the highlights travel; a lift on every kick, dim in the break, a flash on the drop
  scene.environmentRotation.set(0.15 * Math.sin(t * 0.7), t * 0.42, 0);
  const lvl = (inBreak(t) ? lerp(0.8, 0.62, clamp((t - T.wide) / (T.roll - T.wide))) * (roll ? 0.75 + 0.5 * (Math.floor(t / (B / 4)) % 2) : 1) : 1) + 0.28 * k + 1.1 * Math.exp(-Math.max(0, t - T.drop) * 5) * after;
  scene.environmentIntensity = lvl; key.intensity = 1.6 * lvl; rim.intensity = 1.1 * lvl;

  // the eight turns onto its side through the break and lands on the drop; then it only sways
  const x = clamp((t - T.wide) / (T.drop - T.wide)), tau = Math.max(0, t - T.drop);
  model.rotation.set(0, 0.34 * smooth((t - T.wide) / 1.2) * Math.sin((t - T.wide) * 1.15), -(Math.PI / 2) * (Math.pow(x, 2.6) + 0.05 * Math.sin(tau * 11) * Math.exp(-tau * 5)));

  // camera: behind the train, then it lets go and backs out to the whole eight, then further out as the eight becomes the sign
  // (the follow position is the mean of four points trailing the train, lifted off the rails and out to the front of the eight:
  // it cuts the tight corners instead of whipping round them, and at the crossing it looks under the strand that passes overhead)
  cPos.set(0, 0, 0); cUp.set(0, 0, 0);
  for (const a of [1.6, 2.6, 3.6, 4.6]) { frame(sOf(l - a), F1); cPos.addScaledVector(F1.p, 0.25).addScaledVector(F1.u, 0.2); cUp.addScaledVector(F1.u, 0.14); }
  cPos.z += lerp(3.9, 2.9, clamp((v.aspect - 0.56) / 1.2)); cUp.y += 0.75;            // a tall frame stands further off, so the whole train stays in it
  frame(sOf(l - 0.8), F2); cLook.copy(F2.p).addScaledVector(F2.u, 0.5);
  const e = smoother(x), D = lerp(f.D8, f.Di, e), cx = lerp(0, f.xi, e), cy = lerp(f.y8, f.yi, e), yaw = 0.3 * (1 - e), pit = 0.1 * (1 - e);
  fLook.set(cx, cy, 0); fPos.set(cx + D * Math.sin(yaw) * Math.cos(pit), cy + D * Math.sin(pit), D * Math.cos(yaw) * Math.cos(pit));
  const ko = smoother((t - T.out) / (T.wide - T.out));
  camera.position.lerpVectors(cPos, fPos, ko); v.target.lerpVectors(cLook, fLook, smooth(ko * 1.6));
  camera.up.lerpVectors(cUp, UP, smooth(ko * 1.6)).normalize(); camera.lookAt(v.target);
  camera.fov = lerp(56, 30, smooth(ko * 1.25)); camera.updateProjectionMatrix();
  bg.material.uniforms.uA.value = v.aspect; bg.material.uniforms.uK.value = 0.8 + 0.2 * lvl;
  bg.material.uniforms.uC.value.set(lerp(0.5, 0.5 - f.xi / (2 * f.Di * TH * v.aspect), e), lerp(0.5, 0.5 - f.yi / (2 * f.Di * TH), e * 0.6));
}

kit.start({
  update, still: beat(9.6), hits: [T.under, T.over, T.out, T.wide, T.roll, T.drop, T.place, T.cta],
  probe: (t) => { update(t, view); frame(sOf(trainAt(t)), F1); return { t, train: F1.p.toArray(), cam: camera.position.toArray(), turn: model.rotation.z, logo: t >= T.drop ? 1 : 0 }; },
  // the score: the groove from the first frame, air rushing past at both crossings, a break while the eight turns, a roll, the drop on the sign
  score: (k, H) => {
    k.air(0, DUR, 0.5);
    H.groove(k, { from: 0, to: beat(20), breaks: [[T.wide, T.drop]] });
    for (let i = 0; i < 12; i++) k.clack(i * B / 2 + B / 4, 0.16 + 0.1 * (i % 2), i % 2 ? 0.3 : -0.3);              // wheels on the ties
    k.whoosh(T.under - 0.45, 0.8, 0.55, 1, -0.4); k.whoosh(T.over - 0.45, 0.8, 0.55, 1, 0.4); k.whoosh(T.out, 1.2, 0.4, -1);
    k.chord(T.wide, ['A2', 'E3', 'C4', 'G4'], T.drop - T.wide + 0.6, 0.5);
    k.riser(T.wide, T.drop, 0.45); H.roll(k, T.roll, T.drop, 0.55);
    H.drop(k, T.drop); k.thunk(T.drop, 0.7); k.chord(T.drop, ['C3', 'G3', 'E4', 'B4'], DUR - T.drop, 0.5);
    ['C5', 'E5', 'G5', 'B5'].forEach((n, i) => k.ping(T.drop + 0.2 + i * 0.075, n, 0.28, -0.3 + i * 0.2));
    k.tap(T.place, 0.5); k.tap(T.cta, 0.65);
  },
});
