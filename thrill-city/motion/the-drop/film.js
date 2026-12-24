// Thrill City film "The drop": first person on a coaster at night. Everything on screen is a function of t.
//   ?fmt=story|feed|wide   ?date=1 adds the tentative date   ?t=5.2 draws that moment   ?grey=1 is the block-out
import * as THREE from 'three';
import { EffectComposer, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, Effect, EffectAttribute, BlendFunction, Pass } from 'postprocessing';
import { loadLogo, logoMesh, setLogo, flicker, rng, LOGO } from '../shared/logo.js';
import { makeTrack, TIME } from './track.js';
import { makeSound } from './sound.js';

const q = new URLSearchParams(location.search);
const GREY = q.has('grey');
const FMT = {
  story: { w: 1080, h: 1920, logoW: 0.80, logoY: 0.405, cmd: 21, cmdY: 0.15, letY: 0.128, cta: 2.75, ctaY: 0.655, placeY: 0.722, carDrop: 0, upGain: 0.34, lookDown: 0.19 },
  feed:  { w: 1080, h: 1350, logoW: 0.70, logoY: 0.37, cmd: 20, cmdY: 0.1, letY: 0.07, cta: 2.75, ctaY: 0.735, placeY: 0.825, carDrop: 0.05, upGain: 0.34, lookDown: 0.19 },
  wide:  { w: 1920, h: 1080, logoW: 0.36, logoY: 0.385, cmd: 10.5, cmdY: 0.09, letY: 0.07, cta: 1.5, ctaY: 0.775, placeY: 0.868, carDrop: 0.12, upGain: 0.62, lookDown: 0.36 },
};
const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt];
const S = { width: F.w, height: F.h, fps: TIME.fps, duration: TIME.duration };
const DPR = Math.min(1, window.devicePixelRatio || 1);

// ---- lens: 28 mm on full frame, measured on the diagonal so the three sizes share one lens
const tanDiag = 21.63 / 28, diag = Math.hypot(F.w, F.h), tanV = tanDiag * F.h / diag, tanH = tanDiag * F.w / diag;
const SIGN_W = 9, SIGN_H = SIGN_W / LOGO.aspect, EYE = 1.12, SIGN_CLEAR = 5.2, SIGN_FWD = 1.9;
const SIGN_ON = 2.4;      // the sign is dark until the crest, where it is out of frame in all three sizes: in wide it would otherwise sit cut in half at the edge of frame 0
// The end frame has to show the logo exactly as the file: flat to the lens, logoW of the frame wide, centred at logoY.
// So the sign leans towards the riders until it is parallel to the picture plane of the resting camera, and the train stops at the distance that gives the width.
const signDepth = SIGN_W / (2 * F.logoW * tanH), signOff = Math.atan(tanV * (1 - 2 * F.logoY)), signR0 = signDepth / Math.cos(signOff);
const signGap = Math.sqrt(signR0 * signR0 - Math.pow(SIGN_CLEAR + SIGN_H / 2 - EYE, 2)) + SIGN_FWD;      // along the track, from the stop to the gantry
const K = makeTrack({ crestLen: 12, hangDeg: -40, diveDeg: -64, diveLen: 0, pullLen: 28, riseDeg: 5, riseLen: 2, easeLen: 7, turn0: 5, turnLen: 28, release: 0.12, g: 9.81 * 1.6, liftDeg: 28, vLift: 8, tSlow: 2.35, signGap });
window.K = K;

const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + vnoise(x * 4.3 + 2, y * 4.3 + 7) * 0.15;

// ---- stage
const stage = document.getElementById('stage'); stage.style.width = S.width + 'px'; stage.style.height = S.height + 'px';
stage.style.setProperty('--u', S.width / 100 + 'px'); stage.style.setProperty('--cmd', F.cmd); stage.style.setProperty('--cta', F.cta);
const fit = () => { if (q.has('shoot')) return; const k = Math.min(innerWidth / S.width, innerHeight / S.height); stage.style.transform = `translate(${(innerWidth - S.width * k) / 2}px, ${(innerHeight - S.height * k) / 2}px) scale(${k})`; };
addEventListener('resize', fit); fit();
if (q.get('date') === '1') document.getElementById('w-place').innerHTML = 'Los Angeles<b>/</b>May 1, 2027';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(DPR); renderer.setSize(S.width, S.height, false); renderer.autoClear = false;
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const BW = Math.round(S.width * DPR), BH = Math.round(S.height * DPR);

const scene = new THREE.Scene();
const FOGC = new THREE.Color(GREY ? 0x30303a : 0x0a0913);
scene.fog = new THREE.FogExp2(FOGC, GREY ? 0.0006 : 0.00105);
const camera = new THREE.PerspectiveCamera(2 * Math.atan(tanV) * 180 / Math.PI, S.width / S.height, 0.12, 16000);

// ---- colours (brand tokens; the logo keeps its own)
const C = { ink: 0x07060d, cream: 0xfff4e2, cherry: 0xd8263c, teal: 0x2fd6e6, amber: 0xffb24a, violet: 0xb56bff, red: 0xff1a0c, lamp: 0xffc98a };
const occluders = [];                                               // things that can stand in front of the sign
const occ = (m) => { occluders.push(m); return m; };
const grey = new THREE.MeshLambertMaterial({ color: 0x8a8a92 });
const M = (o) => GREY ? grey : new THREE.MeshStandardMaterial(o);
const mat = {
  rail: M({ color: 0x9aa0aa, metalness: 1, roughness: 0.42 }),
  paint: M({ color: 0x7d1322, metalness: 0.35, roughness: 0.5 }),
  steel: M({ color: 0x23232b, metalness: 0.7, roughness: 0.55 }),
  dark: M({ color: 0x121218, metalness: 0.6, roughness: 0.6 }),
  ground: M({ color: 0x0d0c11, metalness: 0, roughness: 1 }),
  car: M({ color: 0xa5142a, metalness: 0.5, roughness: 0.42 }),
  trim: M({ color: 0xc9a25c, metalness: 1, roughness: 0.3 }),
  pad: M({ color: 0x0b0b0e, metalness: 0, roughness: 0.75 }),
  tread: M({ color: 0x4a4d54, metalness: 0.85, roughness: 0.58 }),
  chain: M({ color: 0x5b5d63, metalness: 1, roughness: 0.48 }),
};
// wear: steel that is polished where the wheels run and dull and stained elsewhere; paint with dust and chips
function wearTex(kind) {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g2 = cv.getContext('2d'), im = g2.createImageData(n, n), d = im.data, R = rng(kind === 'rail' ? 5 : 9);
  const streak = new Float32Array(n); for (let x = 0; x < n; x++) streak[x] = R();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = x / n, v = y / n;
    const blot = fbm(u * 6 + 3, v * 6 + 1), fine = vnoise(u * 90, v * 90), st = streak[x] * 0.5 + streak[(x + 3) % n] * 0.5;
    let col, rough;
    if (kind === 'rail') { const top = Math.exp(-Math.pow((u - 0.25) / 0.085, 2)), in2 = Math.exp(-Math.pow((u - (0.5)) / 0.05, 2)) * 0.5, pol = Math.min(1, top + in2);
      rough = mix(0.5 + 0.35 * blot + 0.1 * fine, 0.14 + 0.12 * st + 0.05 * fine, pol); col = mix(0.34 + 0.22 * blot, 0.9 + 0.1 * st, pol); d[i] = col * 255; d[i + 1] = rough * 255; d[i + 2] = col * (0.86 + 0.14 * pol) * 255; }
    else { const chip = fine > 0.86 && blot > 0.5 ? 1 : 0; rough = 0.42 + 0.3 * blot + 0.12 * fine + 0.2 * chip; col = (0.72 + 0.36 * blot) * (1 - 0.45 * chip) * (0.92 + 0.08 * fine); d[i] = Math.min(255, col * 255); d[i + 1] = Math.min(255, rough * 255); d[i + 2] = Math.min(255, col * 255); }
    d[i + 3] = 255; }
  g2.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
if (!GREY) { const r = wearTex('rail'), pt = wearTex('paint');
  Object.assign(mat.rail, { map: r, roughnessMap: r, roughness: 1, color: new THREE.Color(0xb9bec8) }); Object.assign(mat.paint, { map: pt, roughnessMap: pt, roughness: 1 }); Object.assign(mat.steel, { map: pt, roughnessMap: pt, roughness: 1 }); }
const glowMat = (c, k) => GREY ? new THREE.MeshBasicMaterial({ color: 0xd8d8d8 }) : new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, fog: false });

// ---- geometry helpers: sweep a cross-section along the track
function sweep(s0, s1, step, profile, smooth) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step)), m = profile.length, pos = [], nor = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) { const f = K.at(s0 + (s1 - s0) * i / n);
    for (let j = 0; j < m; j++) { const [r, u, nr, nu] = profile[j];
      pos.push(f.p[0] + f.R[0] * r + f.N[0] * u, f.p[1] + f.R[1] * r + f.N[1] * u, f.p[2] + f.R[2] * r + f.N[2] * u);
      nor.push(f.R[0] * nr + f.N[0] * nu, f.R[1] * nr + f.N[1] * nu, f.R[2] * nr + f.N[2] * nu); uv.push(j / (m - 1), (s0 + (s1 - s0) * i / n) * 0.35); } }
  const open = Math.hypot(profile[0][0] - profile[m - 1][0], profile[0][1] - profile[m - 1][1]) < 1e-6;      // a tube repeats its first point, so the texture wraps cleanly
  for (let i = 0; i < n; i++) for (let j = 0; j < (open ? m - 1 : m); j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (!smooth) { g = g.toNonIndexed(); g.computeVertexNormals(); }
  return g;
}
const round = (cr, cu, rad, seg) => Array.from({ length: seg + 1 }, (_, j) => { const a = j / seg * Math.PI * 2; return [cr + Math.cos(a) * rad, cu + Math.sin(a) * rad, Math.cos(a), Math.sin(a)]; });
const box = (cr, cu, w, h) => [[cr - w / 2, cu - h / 2, 0, 0], [cr + w / 2, cu - h / 2, 0, 0], [cr + w / 2, cu + h / 2, 0, 0], [cr - w / 2, cu + h / 2, 0, 0]];
const add = (g, m, parent = scene) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };
const frameMatrix = (f, out = new THREE.Matrix4()) => out.makeBasis(V3(f.R), V3(f.N), V3(f.T).negate()).setPosition(V3(f.p));
/** an instanced bar between two points */
function bars(list, m, thick = 0.08, depth = thick) {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, list.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([a, b, t, d], i) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.scale.set(t ?? thick, a.distanceTo(b), d ?? t ?? depth); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; scene.add(im); return im;
}
function cylinders(list, m, seg = 10) {
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, seg, 1, true), m, list.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  list.forEach(([a, b, r], i) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.scale.set(r, a.distanceTo(b), r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; scene.add(im); return im;
}

// ---- the park on the hilltop: paths (used for the festoon bulbs and the pools of light on the ground)
const PATHS = [
  Array.from({ length: 60 }, (_, i) => { const x = -72 + i * 2.5; return [x, -24 + 11 * Math.sin(x * 0.05)]; }),
  Array.from({ length: 52 }, (_, i) => { const z = -86 + i * 2.5; return [5 + 9 * Math.sin(z * 0.055), z]; }),
  Array.from({ length: 49 }, (_, i) => { const a = i / 48 * 6.2832; return [22 + Math.sin(a) * 30, -40 - Math.cos(a) * 24]; }),
  Array.from({ length: 50 }, (_, i) => { const u = i / 49; return [-58 + u * 118 + 6 * Math.sin(u * 9), 30 - u * 96]; }),
];
// ---- the land: a dark hilltop under the ride, falling away to the basin where the city is
const BASIN = -175;
const groundH = (x, z) => { const r = Math.hypot(x - 12, z + 14); return BASIN * sstep(r, 78, 300) + (fbm(x * 0.012 + 3, z * 0.012 + 8) - 0.5) * 7 * (1 - 0.6 * sstep(r, 150, 300)); };
{ const g = new THREE.PlaneGeometry(1300, 1300, 180, 180); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundH(x, z) - 1.2 * (1 - sstep(Math.hypot(x - 12, z + 14), 100, 124))); } g.computeVertexNormals(); occ(add(g, mat.ground)); }
// the park floor near the ride: finer, with grass that varies and paths a little lighter
{ const g = new THREE.PlaneGeometry(250, 250, 250, 250); g.rotateX(-Math.PI / 2); g.translate(12, 0, -14); const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const pts = PATHS.flat();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundH(x, z) + 0.25);
    let d = 1e9; for (const q2 of pts) { const dd = (q2[0] - x) * (q2[0] - x) + (q2[1] - z) * (q2[1] - z); if (dd < d) d = dd; } d = Math.sqrt(d);
    const k = 1 - sstep(d, 1.6, 3.2), n = 0.55 + 0.9 * fbm(x * 0.09, z * 0.09) * (0.6 + 0.4 * vnoise(x * 0.7, z * 0.7));
    col[i * 3] = mix(0.035 * n, 0.105 + 0.03 * vnoise(x * 1.3, z * 1.3), k); col[i * 3 + 1] = mix(0.05 * n, 0.1 + 0.03 * vnoise(x * 1.3, z * 1.3), k); col[i * 3 + 2] = mix(0.04 * n, 0.105 + 0.03 * vnoise(x * 1.3, z * 1.3), k); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  occ(add(g, GREY ? grey : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }))); }
// the hills behind the sign: one big dark ridge to the east, no lights on it
const HEAD = K.P.turnDeg * Math.PI / 180;
{ const na = 520, nr = 48, pos = [], idx = [], a0 = 16, a1 = 146;
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const az = (a0 + (a1 - a0) * i / na) * Math.PI / 180, r = 430 + 2700 * j / nr;
    const env = sstep(az * 180 / Math.PI, a0, 46) * (1 - sstep(az * 180 / Math.PI, 118, a1));
    const prof = Math.exp(-Math.pow((r - 1350) / 560, 2)), rug = 0.7 + 0.5 * fbm(az * 5.5 + 2, r * 0.0016) + 0.1 * fbm(az * 23 + 7, r * 0.004) + 0.035 * fbm(az * 90 + 3, r * 0.012);
    pos.push(Math.sin(az) * r, BASIN + 330 * env * prof * rug, -Math.cos(az) * r); }
  for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  occ(add(g, GREY ? grey : new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: 1, metalness: 0, side: THREE.DoubleSide }))); }

// ---- sky: ink, with the city's glow on the haze line
const sky = new THREE.Mesh(new THREE.SphereGeometry(14000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { uGrey: { value: GREY ? 1 : 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vD; uniform float uGrey;
    float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.7) * 0.15 + vn(p * 8.3 + 1.3) * 0.08; }
    void main(){ vec3 d = normalize(vD); float el = d.y; float az = atan(d.x, -d.z);
      float city = 0.35 + 0.65 * smoothstep(1.9, 0.4, abs(az + 0.25));              // brighter over the basin, dark over the hills
      vec3 zen = vec3(0.012, 0.011, 0.024), mid = vec3(0.035, 0.026, 0.055), glow = vec3(0.34, 0.16, 0.11);
      vec3 c = mix(mid, zen, smoothstep(0.0, 0.55, el));
      c += glow * city * exp(-max(el, 0.0) * 13.0) * 0.55 + vec3(0.10, 0.05, 0.09) * city * exp(-max(el, 0.0) * 4.0) * 0.35;
      // thin high cloud, lit from below by the city
      float cl = smoothstep(0.52, 0.86, fb(vec2(az * 2.6, el * 9.0 - az * 0.7))) * smoothstep(0.02, 0.16, el) * (1.0 - smoothstep(0.42, 0.85, el));
      c += vec3(0.06, 0.033, 0.045) * cl * (0.35 + 0.65 * city);
      // a few stars: this is a city sky, most are washed out
      vec2 sp = vec2(az * 150.0, el * 150.0 / max(0.25, sqrt(1.0 - el * el))); vec2 id = floor(sp), fr = fract(sp) - 0.5; float hh = h21(id);
      vec2 off = vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5; float st = step(0.987, hh) * exp(-dot(fr - off * 0.6, fr - off * 0.6) * 70.0);
      c += vec3(0.9, 0.92, 1.0) * st * (0.12 + 0.75 * fract(hh * 37.0)) * smoothstep(0.06, 0.4, el) * (1.0 - 0.7 * cl) * (1.0 - 0.45 * city);
      c = mix(c, vec3(0.012, 0.011, 0.02), smoothstep(0.0, -0.03, el));
      if (uGrey > 0.5) c = mix(vec3(0.16), vec3(0.3), smoothstep(-0.1, 0.4, el));
      gl_FragColor = vec4(c, 1.0); }` }));
sky.renderOrder = -10; scene.add(sky);

// ---- pools of lamp light along the paths
{ const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
  const list = []; PATHS.forEach((path, pi) => path.forEach((q2, i) => { if ((i + pi * 3) % 6 === 0) list.push([q2[0], q2[1], 5.5 + ((i * 7 + pi) % 5) * 0.5, new THREE.Color(0.2, 0.125, 0.06)]); }));
  const gp = new THREE.CircleGeometry(1, 28); gp.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(gp, new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: 0xffffff }), list.length), o = new THREE.Object3D();
  list.forEach(([x, z, r, c], i) => { o.position.set(x, groundH(x, z) + 0.6, z); o.scale.set(r, 1, r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); });
  im.frustumCulled = false; im.visible = !GREY; im.renderOrder = -4; scene.add(im); window.POOLS = { tex, gp }; }

// ---- the city: a grid of small warm lights on the basin floor, invented (no real streets, no skyline)
const cityMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uPx: { value: BH / (2 * tanV) }, uMin: { value: 2.3 * BH / 1920 * (fmt === 'wide' ? 1.5 : 1) }, uGrey: { value: GREY ? 1 : 0 } },
  vertexShader: `attribute vec4 aLook; attribute vec3 aMove; uniform float uT, uPx, uMin; varying vec3 vC; varying float vA;
    void main(){ vec3 p = position; float ph = aMove.x;
      if (aMove.z != 0.0) { float u = mod(aMove.y + aMove.z * uT, 9000.0) - 4500.0; p.x += u * 0.94 + 260.0 * sin(u * 0.0011); p.z += u * 0.34 - 420.0 * sin(u * 0.0007); }   // cars on the freeway
      vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = length(mv.xyz);
      float px = aLook.w * uPx / d; float haze = exp(-d / 4200.0);
      float tw = 0.78 + 0.22 * sin(uT * (1.5 + ph * 6.0) + ph * 60.0);
      if (aLook.g < 0.25 && aMove.z == 0.0) tw *= step(0.5, fract(uT * 0.9 + ph * 7.0));                 // red mast lights blink
      vA = haze * tw * min(1.0, px / uMin) * (0.55 + 0.45 * ph); vC = mix(vec3(1.0, 0.6, 0.34), aLook.rgb, 0.3 + 0.7 * haze);
      gl_PointSize = clamp(px, uMin, uMin * 5.0) * 2.4; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vC; varying float vA; uniform float uGrey;
    void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); float a = (exp(-r * 9.0) + 0.16 * exp(-r * 2.2)) * vA; if (a < 0.003) discard;
      gl_FragColor = vec4(mix(vC * 5.5, vec3(0.75), uGrey) * a, a); }` });
{ const R = rng(11), pos = [], look = [], mv = [], rot = 0.21, cr = Math.cos(rot), sr = Math.sin(rot);
  const put = (gx, gz, c, size) => { const x = gx * cr - gz * sr, z = gx * sr + gz * cr, r = Math.hypot(x - 12, z + 14); if (r < 330 || r > 9500) return;
    const az = Math.atan2(x, -z) * 180 / Math.PI; if (az > 28 && az < 134 && r < 4300) return;         // the ridge stands here
    pos.push(x, BASIN + R() * 4, z); look.push(c[0], c[1], c[2], size); mv.push(R(), 0, 0); };
  const sodium = [1.0, 0.62, 0.26], warm = [1.0, 0.82, 0.58], cool = [0.72, 0.9, 1.0], redc = [1.0, 0.16, 0.1], pinkc = [1.0, 0.35, 0.6], tealc = [0.3, 0.9, 0.95];
  const pick = () => { const u = R(); return u < 0.62 ? sodium : u < 0.9 ? warm : u < 0.985 ? cool : redc; };
  const dens = (x, z) => fbm(x * 0.0006 + 5, z * 0.0006 + 1);                                           // dark patches: parks, water, hills
  for (let gx = -9450; gx <= 9450; gx += 150) {                                                         // streets running one way
    const big = Math.round(gx / 150) % 6 === 0, gap = big ? 21 : 48;
    for (let gz = -9450; gz <= 9450; gz += gap) { const dn = dens(gx, gz); if (big ? dn < 0.24 : (dn < 0.4 || R() < 0.35)) continue;
      put(gx + (R() - 0.5) * (big ? 14 : 5), gz + (R() - 0.5) * 12, big ? (R() < 0.7 ? sodium : warm) : pick(), big ? 3.2 + R() * 2.2 : 1.9 + R() * 1.3); } }
  for (let gz = -9450; gz <= 9450; gz += 150) {                                                         // and the other
    const big = Math.round(gz / 150) % 5 === 0, gap = big ? 21 : 48;
    for (let gx = -9450; gx <= 9450; gx += gap) { const dn = dens(gx, gz); if (big ? dn < 0.24 : (dn < 0.4 || R() < 0.35)) continue;
      put(gx + (R() - 0.5) * 12, gz + (R() - 0.5) * (big ? 14 : 5), big ? (R() < 0.7 ? sodium : warm) : pick(), big ? 3.2 + R() * 2.2 : 1.9 + R() * 1.3); } }
  for (let i = 0; i < 60000; i++) { const u = R(), gx = (R() - 0.5) * 18900 * u, gz = (R() - 0.5) * 18900 * u; if (dens(gx, gz) < 0.4 + R() * 0.12) continue; put(gx, gz, pick(), 1.3 + R() * 1.5); }   // windows and yards, denser close in
  for (let i = 0; i < 90; i++) { const cx = (R() - 0.5) * 12000, cz = (R() - 0.5) * 12000, c = [warm, cool, pinkc, tealc, warm][Math.floor(R() * 5)], n = 6 + Math.floor(R() * 22);   // bright corners: shops, lots, stadium lights
    for (let j = 0; j < n; j++) put(cx + (R() - 0.5) * 160, cz + (R() - 0.5) * 160, c, 3 + R() * 4); }
  for (let i = 0; i < 46; i++) put((R() - 0.5) * 14000, (R() - 0.5) * 14000, [1.0, 0.1, 0.06], 5 + R() * 3);                                   // masts
  for (let i = 0; i < 1500; i++) { const lane = i % 2, u0 = R() * 9000;                                                                        // one freeway across the basin: white one way, red the other
    pos.push(-600 + (lane ? 14 : -14), BASIN + 6, -2500 + (lane ? -6 : 6)); look.push(...(lane ? [1.0, 0.93, 0.8] : [1.0, 0.12, 0.08]), 2.6 + R() * 1.2); mv.push(R(), u0, (lane ? 1 : -1) * (24 + R() * 10)); }
  // the hillside under the ride: a few winding roads and houses, so the fall has something to fall toward
  const hill = (x, z, c, size) => { const az = Math.atan2(x - 12, -(z + 14)) * 180 / Math.PI; if (az > 22 && az < 140) return; pos.push(x, groundH(x, z) + 2.5, z); look.push(c[0], c[1], c[2], size); mv.push(R(), 0, 0); };
  for (const [r0, wob, n] of [[104, 9, 60], [150, 16, 80], [205, 22, 110], [262, 26, 130], [318, 30, 150]]) { const ph = R() * 6;
    for (let i = 0; i < n; i++) { if (R() < 0.22) continue; const a = i / n * 6.2832, r = r0 + wob * Math.sin(a * 3 + ph) + wob * 0.5 * Math.sin(a * 7 + ph * 2); hill(12 + Math.sin(a) * r + (R() - 0.5) * 3, -14 - Math.cos(a) * r + (R() - 0.5) * 3, R() < 0.75 ? sodium : warm, 0.5 + R() * 0.35); } }
  for (let i = 0; i < 520; i++) { const a = R() * 6.2832, r = 95 + R() * 240; hill(12 + Math.sin(a) * r, -14 - Math.cos(a) * r, pick(), 0.3 + R() * 0.4); }
  // the park under the ride: paths strung with festoon bulbs, pools of lamp light. Invented, no real park.
  const bulbs = [[1.0, 0.86, 0.62], [1.0, 0.86, 0.62], [1.0, 0.7, 0.36], [1.0, 0.86, 0.62], [1.0, 0.4, 0.6], [0.35, 0.9, 0.95]];
  PATHS.forEach((path, pi) => { let acc = 0, k = 0;
    for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len;
      for (let d = acc; d < len; d += 1.15, k++) { const u = d / len, sag = 0.55 * Math.abs(Math.sin(k * Math.PI / 7));
        for (const side of [-1, 1]) { const x = a[0] + dx * u + nx * side * 1.9, z = a[1] + dz * u + nz * side * 1.9; pos.push(x, groundH(x, z) + 3.4 - sag, z); const c = bulbs[(k + pi * 2 + (side > 0 ? 3 : 0)) % bulbs.length]; look.push(c[0], c[1], c[2], 0.2 + R() * 0.05); mv.push(0.75 + R() * 0.25, 0, 0); } }
      acc = (acc + Math.ceil((len - acc) / 1.15) * 1.15) - len; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(look, 4)); g.setAttribute('aMove', new THREE.Float32BufferAttribute(mv, 3));
  const pts = new THREE.Points(g, cityMat); pts.frustumCulled = false; pts.renderOrder = -5; scene.add(pts); window.cityCount = pos.length / 3; }

// ---- the track: two steel rails, a painted spine, ties, tubular supports
const S0 = K.sMin, S1 = K.sSign + 34, GAUGE = 0.6;
occ(add(sweep(S0, S1, 0.25, round(-GAUGE, 0, 0.065, 8), true), mat.rail));
occ(add(sweep(S0, S1, 0.25, round(GAUGE, 0, 0.065, 8), true), mat.rail));
occ(add(sweep(S0, S1, 0.3, round(0, -0.56, 0.23, 12), true), mat.paint));
{ const list = []; for (let s = S0; s < S1; s += 0.9) { const f = K.at(s), p = V3(f.p), R = V3(f.R), N = V3(f.N);
    const c = p.clone().addScaledVector(N, -0.4);
    list.push([p.clone().addScaledVector(R, -GAUGE).addScaledVector(N, -0.05), c, 0.07, 0.16], [p.clone().addScaledVector(R, GAUGE).addScaledVector(N, -0.05), c, 0.07, 0.16]); }
  occ(bars(list, mat.paint)); }
const beacons = [];
{ const cols = [], stalks = []; let k = 0;
  for (let s = S0 + 2; s < S1; s += 8.5, k++) { const f = K.at(s), top = V3(f.p).addScaledVector(V3(f.N), -0.7), gy = groundH(top.x, top.z);
    if (top.y - gy < 1) continue; cols.push([new THREE.Vector3(top.x, gy - 0.5, top.z), top, 0.27]);
    if (k % 2 === 0 && s < K.sStop + 30 && !(s > K.sStop - 2 && s < K.sStop + 8)) { const b = V3(f.p).addScaledVector(V3(f.R), 1.0), up = V3(f.N);          // a small red light on a stalk beside the rail
      stalks.push([V3(f.p).addScaledVector(up, -0.5), b.clone().addScaledVector(up, -0.5), 0.03], [b.clone().addScaledVector(up, -0.5), b.clone().addScaledVector(up, 0.12), 0.022]); beacons.push({ p: b.clone().addScaledVector(up, 0.16), r: 0.042, k: 2.4 }); } }
  occ(cylinders(cols, mat.steel)); occ(cylinders(stalks, mat.steel, 6)); }
// lift hill extras: chain trough, catwalk, handrail, lamps
const sTop = K.marks.sArc0 + 0.365 * K.P.crestLen;                  // roughly the apex
occ(add(sweep(S0, sTop + 1.5, 0.4, [[-0.13, -0.26, 0, 0], [0.13, -0.26, 0, 0], [0.13, -0.1, 0, 0], [0.1, -0.1, 0, 0], [0.1, -0.2, 0, 0], [-0.1, -0.2, 0, 0], [-0.1, -0.1, 0, 0], [-0.13, -0.1, 0, 0]], false), mat.dark));
occ(add(sweep(S0, sTop + 2, 0.4, box(-1.1, -0.34, 0.05, 0.16), false), mat.steel));                        // stair stringers
occ(add(sweep(S0, sTop + 2, 0.4, box(-1.9, -0.34, 0.05, 0.16), false), mat.steel));
{ const list = [], o = new THREE.Object3D(); for (let s = S0; s < sTop + 2; s += 0.34) { const f = K.at(s); list.push(V3(f.p).addScaledVector(V3(f.R), -1.5).addScaledVector(V3(f.N), -0.3)); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.028, 0.27), mat.tread, list.length); list.forEach((c, i) => { o.position.copy(c); o.rotation.set(0, 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; scene.add(im); occ(im); }
occ(add(sweep(S0, sTop + 2, 0.4, round(-1.92, 0.72, 0.03, 6), true), mat.steel));
occ(add(sweep(S0, sTop + 2, 0.4, round(-1.92, 0.3, 0.022, 6), true), mat.steel));
const lamps = [];
{ const list = []; for (let s = S0 + 1; s < sTop + 2; s += 1.6) { const f = K.at(s), a = V3(f.p).addScaledVector(V3(f.R), -1.92).addScaledVector(V3(f.N), -0.32); list.push([a, a.clone().addScaledVector(V3(f.N), 1.04), 0.045]); }
  for (const s of [-27.5, -21.5, -15.5, -9.5, -3.5]) { const f = K.at(s), a = V3(f.p).addScaledVector(V3(f.R), -1.95).addScaledVector(V3(f.N), -0.32), b = a.clone().add(new THREE.Vector3(0, 2.1, 0)); list.push([a, b, 0.05]); lamps.push({ p: b, s }); }
  occ(bars(list, mat.steel)); }
// chain links: they travel up the trough at chain speed
const chain = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.045, 0.13), mat.chain, Math.ceil((sTop + 1 - S0) / 0.15)); chain.frustumCulled = false; scene.add(chain);
const chainS0 = S0, chainLen = sTop + 1 - S0;
// crest beacon on a mast
const crestF = K.at(sTop + 0.4), crestP = V3(crestF.p).addScaledVector(V3(crestF.R), 1.25).add(new THREE.Vector3(0, 2.3, 0));
occ(cylinders([[V3(crestF.p).addScaledVector(V3(crestF.R), 1.25).add(new THREE.Vector3(0, -0.6, 0)), crestP, 0.045], [V3(crestF.p).addScaledVector(V3(crestF.N), -0.5), V3(crestF.p).addScaledVector(V3(crestF.R), 1.25).add(new THREE.Vector3(0, -0.6, 0)), 0.045]], mat.steel));
beacons.push({ p: crestP, r: 0.12, k: 8 });
{ const g = new THREE.SphereGeometry(1, 12, 8), im = new THREE.InstancedMesh(g, glowMat(C.red, 1), beacons.length), o = new THREE.Object3D();
  beacons.forEach((b, i) => { o.position.copy(b.p); o.scale.setScalar(b.r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(GREY ? 0xffffff : C.red).multiplyScalar(GREY ? 1 : b.k)); }); im.frustumCulled = false; scene.add(im);
  const lg = new THREE.InstancedMesh(g, glowMat(C.lamp, 7), lamps.length); lamps.forEach((l, i) => { o.position.copy(l.p); o.scale.setScalar(0.07); o.updateMatrix(); lg.setMatrixAt(i, o.matrix); }); lg.frustumCulled = false; scene.add(lg); }

// ---- three rings of neon: teal, amber, violet (stage 01, 02, 03)
const rings = K.ringS.map((s, i) => { const f = K.at(s), col = [C.teal, C.amber, C.violet][i], g = new THREE.Group();
  frameMatrix({ ...f, p: V3(f.p).addScaledVector(V3(f.N), 1.0).toArray() }, g.matrix); g.matrixAutoUpdate = false; scene.add(g);
  const tube = occ(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.055, 10, 120), glowMat(col, 4))); g.add(tube);
  const fr = occ(new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.09, 8, 80), mat.dark)); fr.position.z = 0.1; g.add(fr);
  const c = V3(f.p).addScaledVector(V3(f.N), 1.0), R = V3(f.R);
  const legs = [-1, 1].map((k) => { const a = c.clone().addScaledVector(R, k * 2.38); return [new THREE.Vector3(a.x + k * 0.8, groundH(a.x, a.z) - 0.5, a.z), a, 0.09]; }); occ(cylinders(legs, mat.dark, 8));
  const light = new THREE.PointLight(col, GREY ? 0 : 60, 32, 1.8); light.position.copy(c); scene.add(light);
  return { s, f, c, col, tube, light }; });

// ---- the sign: the real logo on a dark steel gantry over the brake run
const signF = K.at(K.sSign), stopF = K.at(K.sStop);
const signC = V3(signF.p).add(new THREE.Vector3(0, SIGN_CLEAR + SIGN_H / 2, 0));
const signT = V3(signF.T), signR = V3(signF.R);
const eyeEnd = V3(stopF.p).addScaledVector(V3(stopF.N), EYE);
const logoC = signC.clone().addScaledVector(signT, -SIGN_FWD);                                  // the sign hangs in front of the gantry
const signFlat = Math.hypot(logoC.x - eyeEnd.x, logoC.z - eyeEnd.z), signElev = Math.atan2(logoC.y - eyeEnd.y, signFlat), pitchEnd = signElev - signOff;
const aim = new THREE.Vector3(logoC.x, eyeEnd.y + Math.tan(pitchEnd) * signFlat, logoC.z);       // where the camera rests: puts the logo at logoY
const logoQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eyeEnd, aim, new THREE.Vector3(0, 1, 0)));   // parallel to the resting picture plane
// seen from the stop the leaning sign reaches higher and wider than its own size: the gantry is built to frame it from there
const gantryTop = eyeEnd.y + (logoC.y - eyeEnd.y + SIGN_H / 2 * Math.cos(pitchEnd)) / (signFlat - SIGN_H / 2 * Math.sin(pitchEnd)) * (signFlat + SIGN_FWD + 0.25) + 0.7;
{ // a lattice gantry: two towers of four tubes with zigzag bracing, a box truss across the top, a service walk under the sign
  const hw = SIGN_W / 2 + 2.1, top = Math.max(signC.y + SIGN_H / 2 + 0.5, gantryTop), bot = signC.y - SIGN_H / 2 - 0.35, tubes = [], thin = [];
  const P = (r, y, d) => signC.clone().addScaledVector(signR, r).setY(y).addScaledVector(signT, d);
  for (const k of [-1, 1]) { const cx = k * hw, corners = [[-0.45, 0.25], [0.45, 0.25], [0.45, 1.15], [-0.45, 1.15]], g0 = P(cx, 0, 0.7), gy = groundH(g0.x, g0.z) - 0.5;
    corners.forEach(([dr, dd]) => tubes.push([P(cx + dr, gy, dd), P(cx + dr, top + 1.0, dd), 0.085]));
    let n = 0; for (let y = gy + 0.6; y < top + 0.9; y += 1.25, n++) corners.forEach(([dr, dd], i) => { const q2 = corners[(i + 1) % 4]; thin.push([P(cx + dr, y, dd), P(cx + q2[0], Math.min(y + 1.25, top + 1.0), q2[1]), 0.034]); if (n % 3 === 0) thin.push([P(cx + dr, y, dd), P(cx + q2[0], y, q2[1]), 0.034]); }); }
  for (const [y, d] of [[top, 0.25], [top + 1.0, 0.25], [top, 1.15], [top + 1.0, 1.15]]) tubes.push([P(-hw - 0.45, y, d), P(hw + 0.45, y, d), 0.085]);
  for (let i = 0; i < 12; i++) { const r0 = -hw + 0.45 + i * (2 * hw - 0.9) / 12, r1 = r0 + (2 * hw - 0.9) / 12, up = i % 2;
    thin.push([P(r0, up ? top : top + 1.0, 0.25), P(r1, up ? top + 1.0 : top, 0.25), 0.034], [P(r0, up ? top + 1.0 : top, 1.15), P(r1, up ? top : top + 1.0, 1.15), 0.034], [P(r0, top + 1.0, 0.25), P(r0, top + 1.0, 1.15), 0.03], [P(r0, top, 0.25), P(r0, top, 1.15), 0.03]); }
  tubes.push([P(-hw - 0.45, bot, 0.3), P(hw + 0.45, bot, 0.3), 0.07], [P(-hw - 0.45, bot, 1.1), P(hw + 0.45, bot, 1.1), 0.07]);                 // service walk under the sign
  occ(add(new THREE.BoxGeometry(2 * hw + 0.9, 0.04, 0.8).applyMatrix4(new THREE.Matrix4().makeBasis(signR, new THREE.Vector3(0, 1, 0), signT).setPosition(P(0, bot + 0.07, 0.7))), mat.dark));
  occ(cylinders(tubes, mat.steel, 10)); occ(cylinders(thin, mat.dark, 6)); }
const logoScene = new THREE.Scene();
let logo = null, glowPlane = null;
const signLight = new THREE.PointLight(0xff8a7a, 0, 60, 1.7); signLight.position.copy(signC).addScaledVector(signT, -2.5); scene.add(signLight);
const signFill = new THREE.PointLight(0xffd9a8, 0, 40, 1.8); signFill.position.copy(signC).addScaledVector(signT, -1.5).add(new THREE.Vector3(0, -SIGN_H * 0.35, 0)); scene.add(signFill);

// ---- the car: nose and lap bar, in the track's frame
const car = new THREE.Group(); car.matrixAutoUpdate = false; scene.add(car);
{ const drop = -F.carDrop;
  const nose = occ(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat.car)); nose.scale.set(0.72, 0.22, 0.78); nose.position.set(0, 0.12 - drop, -0.45); car.add(nose); }

// ---- light
const hemi = new THREE.HemisphereLight(0x39406a, 0x2a1a14, GREY ? 2.2 : 0.55); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x9fb4ff, GREY ? 1.6 : 0.5); moon.position.set(-0.55, 0.62, 0.56); scene.add(moon);
const lampLights = lamps.filter((l) => l.s > -23).map((l) => { const p = new THREE.PointLight(C.lamp, GREY ? 0 : 16, 16, 1.9); p.position.copy(l.p); scene.add(p); return p; });
const crestLight = new THREE.PointLight(C.red, GREY ? 0 : 14, 22, 1.9); crestLight.position.copy(crestP); scene.add(crestLight);
if (!GREY) { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, sky.material)); scene.environment = pm.fromScene(es, 0.03, 1, 20000).texture; scene.environmentIntensity = 1.0; pm.dispose(); }

// ---- camera: on the train, looks a little ahead along the track
const P = TIME, CLACKS = Array.from({ length: Math.floor(P.hang0 / P.clack) + 1 }, (_, i) => i * P.clack).filter((t) => t < P.hang0 - 0.05);
const tmp = { m: new THREE.Matrix4(), a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(), o: new THREE.Object3D() };
const lookLen = (s) => 5.5 + 5 * sstep(s, 1, 14);
const wob = (t, f, ph) => Math.sin(t * f * 6.2832 + ph) * 0.5 + Math.sin(t * f * 1.618 * 6.2832 + ph * 2.3) * 0.3 + Math.sin(t * f * 2.71 * 6.2832 + ph * 4.1) * 0.2;
function ride(t) {
  const s = K.sOf(t), v = K.vOf(t), f = K.at(s), eye = V3(f.p).addScaledVector(V3(f.N), EYE);
  const L = lookLen(s), tgt = new THREE.Vector3();
  for (const k of [0.6, 1, 1.4]) { const g = K.at(s + L * k); tgt.add(V3(g.p).addScaledVector(V3(g.N), 1.0)); } tgt.multiplyScalar(1 / 3);
  // going uphill the rider looks at the horizon a little more than at the rails
  const d = tgt.clone().sub(eye), len = d.length(), hor = Math.hypot(d.x, d.z); let pitch = Math.atan2(d.y, hor); pitch *= 1 - F.upGain * sstep(pitch, -0.08, 0.22);
  { const dn = f.theta - pitch, c = F.lookDown; if (dn > 0) pitch = f.theta - c * Math.tanh(dn / c); }      // never stare down past the nose of the car
  d.set(d.x / hor * Math.cos(pitch), Math.sin(pitch), d.z / hor * Math.cos(pitch)).multiplyScalar(len);
  const look = eye.clone().add(d).lerp(aim, sstep(s, K.sStop - 24, K.sStop - 1.5));
  const roll = 0.5 * (K.bank(s + 1.5) + K.bank(s + 4)) * 0.5 * (1 - sstep(s, K.sStop - 14, K.sStop - 2));
  // speed shake, chain jolts, brake nod: all read from t
  const amp = Math.pow(v / K.vMax, 1.4);
  let jolt = 0; for (const c of CLACKS) if (t >= c) jolt += Math.exp(-(t - c) * 16) * Math.sin((t - c) * 52);
  const u = (t - P.brake0) / (P.brake1 - P.brake0);
  const nod = t < P.brake0 ? 0 : t < P.brake1 ? sstep(t, P.brake0, P.brake0 + 0.13) * Math.pow(1 - u, 0.7)
    : -0.28 * Math.exp(-(t - P.brake1) * 7) * Math.sin((t - P.brake1) * 15) * (1 - sstep(t, P.brake1 + 0.1, P.brake1 + 0.48));
  const hang = (t > P.hang0 - 0.2 && t < P.hang1 + 0.3) ? Math.exp(-Math.max(0, t - P.hang0) * 5) * Math.sin(Math.max(0, t - P.hang0) * 11) * (1 - sstep(t, P.hang1, P.hang1 + 0.3)) : 0;
  return { s, v, f, eye, look, roll, shake: { x: wob(t, 6.1, 1) * 0.016 * amp, y: wob(t, 7.3, 2) * 0.02 * amp + jolt * 0.007, pitch: wob(t, 5.3, 3) * 0.007 * amp + jolt * 0.0035 - nod * 0.045 + hang * 0.012, yaw: wob(t, 4.7, 4) * 0.005 * amp, roll: wob(t, 3.9, 5) * 0.008 * amp, fwd: nod * 0.16 + hang * 0.03 } };
}
function apply(t) {
  const r = ride(t), f = r.f;
  const eye = r.eye.clone().addScaledVector(V3(f.R), r.shake.x).addScaledVector(V3(f.N), r.shake.y).addScaledVector(V3(f.T), r.shake.fwd);
  const fw = r.look.clone().sub(eye).normalize(), right = tmp.a.set(-fw.z, 0, fw.x).normalize();
  camera.position.copy(eye); camera.up.set(0, 1, 0).multiplyScalar(Math.cos(r.roll)).addScaledVector(right, Math.sin(r.roll)); camera.lookAt(r.look);
  camera.rotateX(r.shake.pitch); camera.rotateY(r.shake.yaw); camera.rotateZ(r.shake.roll); camera.updateMatrixWorld();
  frameMatrix(f, car.matrix); car.matrixWorldNeedsUpdate = true; carOcc.matrix.copy(car.matrix); carOcc.matrixWorldNeedsUpdate = true;
  // chain
  const off = (K.P.vLift * t) % 0.3;
  for (let i = 0; i < chain.count; i++) { const cs = chainS0 + i * 0.15 + off, g = K.at(Math.min(cs, chainS0 + chainLen)); tmp.o.position.copy(V3(g.p).addScaledVector(V3(g.N), -0.165)); tmp.o.quaternion.setFromRotationMatrix(frameMatrix(g, tmp.m)); tmp.o.scale.set(i % 2 ? 0.045 : 0.1, 1, 1); tmp.o.updateMatrix(); chain.setMatrixAt(i, tmp.o.matrix); }
  chain.instanceMatrix.needsUpdate = true; chain.visible = t < 4.2;
  // the sign: a light flicker while we come at it, steady from the brake run on
  const fa = 0.4 * (1 - sstep(t, 6.3, 7.0)), fl = [flicker(t, fa, 1), flicker(t, fa, 2), flicker(t, fa * 0.6, 3)];
  if (logo) { setLogo(logo, { flick: fl }); const pw = t > SIGN_ON ? (fl[0] + fl[1] + fl[2]) / 3 : 0; signLight.intensity = GREY ? 0 : 150 * pw; signFill.intensity = GREY ? 0 : 40 * pw; if (glowPlane) glowPlane.material.opacity = 0.5 * pw; }
  cityMat.uniforms.uT.value = t;
  return r;
}

// ---- words: HTML, moved by the same clock. No fades: they whip in from a side or rise from below.
const el = (id) => document.getElementById(id), W = { hold: el('w-hold'), let: el('w-let'), cta: el('w-cta'), place: el('w-place') };
const p4o = (x) => 1 - Math.pow(1 - clamp(x), 4), p4i = (x) => Math.pow(clamp(x), 4);
function words(t) {
  const set = (e, on, y, tx = 0, ty = 0, sk = 0) => { e.style.visibility = on ? 'visible' : 'hidden'; e.style.top = y * S.height + 'px'; e.style.transform = `translate(${tx}px, ${ty}px) skewX(${sk}deg)`; };
  { const a = p4o((t - 0.42) / 0.3), b = p4i((t - 1.86) / 0.24); set(W.hold, t >= 0.42 && t < 2.1, F.cmdY, -(1 - a) * S.width * 1.1 + b * S.width * 1.15, 0, -(1 - a) * 14 - b * 14); }
  { const a = p4o((t - P.hang0 - 0.08) / 0.16), b = p4i((t - P.hang1 + 0.06) / 0.2); set(W.let, t >= P.hang0 + 0.08 && t < P.hang1 + 0.14, F.letY, 0, (1 - a) * S.height * (1.02 - F.letY) - b * S.height * (F.letY + 0.2)); }   // in the hang, gone with the release
  { const a = p4o((t - P.words) / 0.22); set(W.cta, t >= P.words, F.ctaY, 0, (1 - a) * S.height * (1.02 - F.ctaY)); }
  { const a = p4o((t - P.words - 0.06) / 0.22); set(W.place, t >= P.words + 0.06, F.placeY, 0, (1 - a) * S.height * (1.02 - F.placeY)); }
}

// ---- render: several sub-frames inside the shutter are averaged (motion blur and antialiasing in one), then bloom, lens, grain.
// The logo is drawn in its own pass and laid over the graded picture, so its colours stay the file's.
const rtOpt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const sub = new THREE.WebGLRenderTarget(BW, BH, { ...rtOpt, samples: 4, depthBuffer: true });
const accA = new THREE.WebGLRenderTarget(BW, BH, { ...rtOpt, depthBuffer: false }), accL = new THREE.WebGLRenderTarget(BW, BH, { ...rtOpt, depthBuffer: false });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const addMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, w: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D map; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv) * w; }',
  depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false });
const addScene = new THREE.Scene(); addScene.add(new THREE.Mesh(quadGeo, addMat));
const overMat = new THREE.ShaderMaterial({ uniforms: { map: { value: accL.texture } }, vertexShader: VS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
    void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.002) discard; gl_FragColor = vec4(enc(c.rgb / c.a), min(c.a, 1.0)); }` });
const overScene = new THREE.Scene(); overScene.add(new THREE.Mesh(quadGeo, overMat));
const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, side: THREE.DoubleSide });
const carOcc = new THREE.Group(); carOcc.matrixAutoUpdate = false; logoScene.add(carOcc);
for (const m of occluders) {                                        // depth-only twins, so the logo pass knows what covers it
  let c; if (m.isInstancedMesh) { c = new THREE.InstancedMesh(m.geometry, depthOnly, m.count); c.instanceMatrix = m.instanceMatrix; } else c = new THREE.Mesh(m.geometry, depthOnly);
  c.frustumCulled = false;
  if (m.parent === car) { c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); carOcc.add(c); }
  else { m.updateWorldMatrix(true, false); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); logoScene.add(c); }
}

class InjectPass extends Pass {
  constructor(tex) { super('InjectPass'); this.fullscreenMaterial = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, exposure: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float exposure; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * exposure, 1.0); }' }); }
  render(renderer, inputBuffer, outputBuffer) { renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer); renderer.render(this.scene, this.camera); }
}
const lens = new Effect('Lens', `uniform float amount;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 d = uv - 0.5; vec2 off = d * dot(d, d) * amount; vec3 c = vec3(0.0);
    for (int i = 0; i < 12; i++) { float k = (float(i) + 0.5) / 12.0; vec2 o = off * k;
      c.r += texture2D(inputBuffer, uv - o * 1.2).r; c.g += texture2D(inputBuffer, uv - o).g; c.b += texture2D(inputBuffer, uv - o * 0.8).b; }
    outputColor = vec4(c / 12.0, inputColor.a); }`, { attributes: EffectAttribute.CONVOLUTION, uniforms: new Map([['amount', new THREE.Uniform(0)]]) });
const finish = new Effect('Finish', `uniform float seed; uniform float grain; uniform float vig;
  float hsh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 c = inputColor.rgb; vec2 d = (uv - 0.5) * vec2(1.0, resolution.y / resolution.x); d /= max(1.0, resolution.y / resolution.x);
    c *= 1.0 - vig * smoothstep(0.28, 0.78, length(d));
    vec2 px = floor(uv * resolution); float n = hsh(px + seed * 61.0) + hsh(px * 1.7 + seed * 37.0 + 11.0) - 1.0;
    c = pow(max(c, 0.0), vec3(1.0 / 2.2)); c += n * grain * (1.0 - 0.6 * c); c = pow(max(c, 0.0), vec3(2.2));
    outputColor = vec4(c, inputColor.a); }`, { uniforms: new Map([['seed', new THREE.Uniform(0)], ['grain', new THREE.Uniform(GREY ? 0 : 0.022)], ['vig', new THREE.Uniform(GREY ? 0 : 0.42)]]) });
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, depthBuffer: false, multisampling: 0 });
const inject = new InjectPass(accA.texture); composer.addPass(inject);
if (GREY) composer.addPass(new EffectPass(camera, new ToneMappingEffect({ mode: ToneMappingMode.LINEAR })));
else {
  composer.addPass(new EffectPass(camera, new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, intensity: 0.7, radius: 0.72, levels: 7 })));
  composer.addPass(new EffectPass(camera, lens, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), finish));
}
composer.setSize(S.width, S.height, false);

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const SHUTTER = 0.5 / S.fps;
let last = null;
function draw(t) {
  const v = K.vOf(t), n = t >= P.brake1 + 0.5 ? 6 : 6 + Math.round(8 * clamp(v / 16)) + (t > P.brake0 - 0.1 && t < P.brake1 + 0.5 ? 4 : 0);
  renderer.setRenderTarget(accA); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.setRenderTarget(accL); renderer.clear();
  const showLogo = !!logo && t > SIGN_ON;
  for (let i = 0; i < n; i++) {
    const ts = clamp(t + ((i + 0.5) / n - 0.5) * SHUTTER, 0, S.duration); apply(ts);
    camera.setViewOffset(S.width, S.height, (halton(i + 1, 2) - 0.5) / DPR, (halton(i + 1, 3) - 0.5) / DPR, S.width, S.height);
    renderer.setRenderTarget(sub); renderer.setClearColor(FOGC, 1); renderer.clear(); renderer.render(scene, camera);
    addMat.uniforms.map.value = sub.texture; addMat.uniforms.w.value = 1 / n; renderer.setRenderTarget(accA); renderer.render(addScene, quadCam);
    if (showLogo) {
      renderer.setRenderTarget(sub); renderer.setClearColor(0x000000, 0); renderer.clear();
      renderer.render(logoScene, camera);
      renderer.setRenderTarget(accL); renderer.render(addScene, quadCam);
    }
  }
  camera.clearViewOffset(); last = apply(t); words(t);
  const sp = clamp(v / K.vMax);
  lens.uniforms.get('amount').value = GREY || t < P.hang1 ? 0 : 0.12 * Math.pow(sp, 1.5);       // chromatic aberration only in the drop
  finish.uniforms.get('seed').value = Math.round(t * S.fps) % 97 + 1;
  composer.render(1 / S.fps);
  if (showLogo) { renderer.setRenderTarget(null); renderer.render(overScene, quadCam); }
}

// ---- the contract
const sound = makeSound(K, TIME, CLACKS);
window.studio = {
  ...S, heroSize: SIGN_W,
  ready: (async () => {
    const maps = await loadLogo();
    logo = logoMesh(maps, SIGN_W); logo.position.copy(logoC); logo.quaternion.copy(logoQ); logoScene.add(logo);
    glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_W * 1.0, SIGN_H * 1.0), new THREE.MeshBasicMaterial({ map: maps.glow, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    glowPlane.position.copy(logoC).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(logoQ), 0.12); glowPlane.quaternion.copy(logoQ); glowPlane.visible = !GREY; scene.add(glowPlane);
    const fonts = ['400 100px "Instrument Serif"', '700 30px "Montserrat"', '500 30px "JetBrains Mono"'];
    await Promise.all(fonts.map((f) => document.fonts.load(f))); await document.fonts.ready;
    for (const f of fonts) if (!document.fonts.check(f)) console.error('font not loaded: ' + f);
    renderer.compile(scene, camera);
  })(),
  seek(t) { draw(clamp(t, 0, S.duration)); },
  probe(t) { const r = ride(clamp(t, 0, S.duration)); return { train: V3(r.f.p).toArray(), look: r.look.toArray(), cam: r.eye.toArray() }; },
  logoQuad() { camera.updateMatrixWorld(); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => { const v = new THREE.Vector3(x * SIGN_W / 2, y * SIGN_H / 2, 0).applyQuaternion(logo.quaternion).add(logo.position).project(camera); return [(v.x + 1) / 2 * S.width, (1 - v.y) / 2 * S.height]; }); },   // the logo plane's corners in frame px, at the time last drawn
  contacts: { train: [[P.hang0, P.hang1], [P.brake1, S.duration]], cam: [[P.brake1 + 0.5, S.duration]], look: [[P.brake1 + 0.5, S.duration]] },
  hits: [P.brake0],
  wav: () => sound(),
};
await window.studio.ready;
document.documentElement.classList.add('ready');
if (q.has('t')) window.studio.seek(parseFloat(q.get('t')));
else if (q.has('shoot')) window.studio.seek(0);
else { const t0 = performance.now(); const loop = (n) => { window.studio.seek(((n - t0) / 1000) % S.duration); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
