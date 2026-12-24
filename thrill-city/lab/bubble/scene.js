// Thrill City 3D lab, "Bubble": a glowing park held in a soap bubble over the ocean at dusk (after brand/img/bubble.jpg).
// The camera circles and pushes in, the film wobbles, and on the drop it bursts into droplets and the real logo is there.
// One clock: every value is a pure function of t, so the live page (a looping clock) and the film (?film=1&fmt=story|feed|wide,
// window.studio.seek) show the same thing. All geometry is built here; nothing is traced from the picture.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadLogo, logoMesh, setLogo, rng, LOGO } from '../../motion/shared/logo.js';

const q = new URLSearchParams(location.search);
const FILM = q.get('film') === '1', SHOOT = q.has('shoot');
const REDUCED = !FILM && matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement; if (FILM) root.classList.add('film');
// film formats. logoW: logo width as a share of the frame width, logoY: its centre from the top, place/cta: where the words sit
const FMT = {
  story: { w: 1080, h: 1920, u: 10.8, logoW: 0.7, logoY: 0.39, place: 0.612, cta: 0.688 },
  feed: { w: 1080, h: 1350, u: 10.8, logoW: 0.6, logoY: 0.38, place: 0.685, cta: 0.775 },
  wide: { w: 1920, h: 1080, u: 10.4, logoW: 0.32, logoY: 0.4, place: 0.745, cta: 0.85 },
};
const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt];
// the house kit's clock (motion/shared/house.js: 124 beats a minute). Cuts and hits sit on beat(n).
const BPM = 124, B = 60 / BPM, beat = (n) => n * B;
const DUR = 9.7;
const T = { cutB: beat(4), cutC: beat(8), cutD: beat(11), burst: beat(12), place: beat(14), cta: beat(15) };
const LOGO_AT = 0.1;     // the logo shows this long after the prick, once the film has cleared its middle
const HOLE_T = 0.3;      // seconds the film takes to retract across the sphere
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out3 = (x) => 1 - Math.pow(1 - clamp(x), 3), out5 = (x) => 1 - Math.pow(1 - clamp(x), 5);

const stage = document.getElementById('stage'), canvas = document.getElementById('c');
const el = { place: document.getElementById('w-place'), cta: document.getElementById('w-cta') };
let W = 1, H = 1, PR = 1;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: SHOOT }); }
catch (e) { root.classList.add('nogl', 'ready'); throw e; }
renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x07060d, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 4000);

// ---------- shared shader pieces ----------
const U = { uTime: { value: 0 }, uNight: { value: 0 } };
const NOISE = /* glsl */`
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.02 + vec2(13.7, 7.1); a *= .5; } return s; }
  float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1., 0., 0.)), f.x), mix(h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.)), f.x), f.y),
               mix(mix(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), f.x), mix(h31(i + vec3(0., 1., 1.)), h31(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
  float fbm3(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * vn3(p); p = p * 2.03 + vec3(11.3, 5.7, 3.1); a *= .5; } return s; }
`;
// the dusk: indigo overhead, violet, then pink and rose at the horizon, lit cloud streaks, a far ridge in haze. The sun went down toward -z.
const SKY = NOISE + /* glsl */`
  uniform float uTime, uNight;
  vec3 sky(vec3 d) {
    float h = max(d.y, 0.);
    vec3 c = mix(vec3(.64, .24, .30), vec3(.45, .15, .33), smoothstep(0., .06, h));
    c = mix(c, vec3(.17, .095, .35), smoothstep(.03, .17, h));
    c = mix(c, vec3(.045, .048, .2), smoothstep(.12, .42, h));
    float sun = max(dot(normalize(vec3(d.x, 0., d.z) + 1e-5), vec3(0., 0., -1.)), 0.);
    c += vec3(.40, .12, .09) * pow(sun, 3.) * exp(-h * 6.);
    vec2 cp = d.xz / (h + .12);
    float cl = fbm(vec2(cp.x * .17 + uTime * .006, cp.y * .95 + 3.));
    float m = smoothstep(.43, .66, cl) * smoothstep(.01, .07, h) * smoothstep(.62, .2, h);
    c = mix(c, vec3(.86, .34, .44) * (.42 + .85 * pow(sun, 2.)) + c * .4, m * .8);
    // stars come out when the light goes
    vec2 sg = d.xz / (h + .35) * 110.; float st = h21(floor(sg)); vec2 sf = fract(sg) - .5;
    c += vec3(.9, .85, 1.) * step(.965, st) * smoothstep(.3, .0, length(sf)) * (.5 + .5 * sin(uTime * (2. + 6. * fract(st * 91.)) + st * 80.)) * smoothstep(.1, .3, h) * uNight * 3.;
    float ridge = .016 + .034 * fbm(normalize(d.xz + 1e-5) * 3.2 + 5.);
    c = mix(c, vec3(.13, .07, .20), smoothstep(ridge, ridge - .007, d.y) * .78);
    return c * mix(vec3(1.), vec3(.2, .2, .3), uNight);
  }
`;

// ---------- sky ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uTime: U.uTime, uNight: U.uNight },
  vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: SKY + 'varying vec3 vD; void main() { gl_FragColor = vec4(sky(normalize(vD)), 1.); }',
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// ---------- the bubble's place ----------
const R0 = 3, C = new THREE.Vector3(0, 3.75, 0), BC = C.clone();      // BC: where the bubble is this frame (it bobs)
const HOLE = new THREE.Vector3(0.28, 0.82, 0.5).normalize();          // where it is pricked

// ---------- ocean ----------
const oceanU = { uTime: U.uTime, uNight: U.uNight, uBC: { value: BC }, uBR: { value: R0 }, uBub: { value: 1 }, uPark: { value: 1 }, uLogo: { value: 0 } };
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShaderMaterial({
  uniforms: oceanU,
  vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: SKY + /* glsl */`
    varying vec3 vW; uniform vec3 uBC; uniform float uBR, uBub, uPark, uLogo;
    float wave(vec2 p) { float t = uTime; vec2 q = vec2(p.x * .5, p.y * 1.45);              // crests lie across the view
      float w = (fbm(q * 1.5 + vec2(t * .2, -t * .3)) - .5) + (fbm(q * 4.3 + vec2(-t * .34, t * .22) + 7.) - .5) * .5;
      return w + sin(p.y * 1.9 + p.x * .3 + t * 1.3 + 3. * fbm(q * .55)) * .1; }
    void main() {
      vec3 toC = cameraPosition - vW; float dist = length(toC); vec3 V = toC / dist;
      float e = .04 + dist * .003; vec2 p = vW.xz;
      float h0 = wave(p), hx = wave(p + vec2(e, 0.)), hz = wave(p + vec2(0., e));
      float amp = .3 / (1. + dist * .034);
      vec3 N = normalize(vec3(-(hx - h0) / e * amp, 1., -(hz - h0) / e * amp));
      vec3 R = reflect(-V, N); R.y = abs(R.y) + .02; R = normalize(R);
      float Fr = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
      vec3 col = vec3(.017, .012, .05) * mix(1., .4, uNight) * (1. - Fr) + sky(R) * vec3(.5, .45, .78) * Fr * .8;
      // the last light on the water: a broken pink column toward where the sun went
      float g = pow(max(dot(R, normalize(vec3(0., .05, -1.))), 0.), 190.);
      col += vec3(1.7, .5, .6) * g * mix(1., .1, uNight);
      // the bubble mirrored in the water: its pink rim and the park's gold in the middle
      vec3 oc = vW - uBC; float along = dot(oc, R), dl = length(cross(oc, R));          // how close the mirrored ray passes to the bubble's centre
      float nearB = step(along, 0.) * exp(-dl * dl / (uBR * uBR * .55));
      col += (vec3(.85, .3, .5) * .5 + vec3(1.2, .55, .2) * uPark * exp(-dl * dl / (uBR * uBR * .12)) * .5) * nearB * uBub * .6;
      // after the burst: the sign's own light lying on the water
      col += vec3(1., .3, .36) * step(along, 0.) * exp(-dl * dl / 5.) * uLogo * .34;
      vec3 hd = -V; float fog = 1. - exp(-dist * .0055);
      col = mix(col, sky(normalize(vec3(hd.x, .012, hd.z))) * vec3(.5, .42, .66), fog * fog);
      gl_FragColor = vec4(col, 1.);
    }`,
}));
ocean.rotation.x = -Math.PI / 2; ocean.frustumCulled = false; scene.add(ocean);

// ---------- the park, in the bubble's own space (origin = its centre) ----------
const Rnd = rng(2027);
const park = new THREE.Group(); scene.add(park);
const PY = -0.9;                                        // deck height
const P = (x, h, z) => new THREE.Vector3(x, PY + 0.05 + h, z);
const basic = (r, g, b, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), ...o });
const GOLD = [1, 0.66, 0.28], WARM = [1, 0.48, 0.18], PINK = [1, 0.32, 0.56], WHITE = [1, 0.9, 0.74], TEAL = [0.35, 0.9, 1];
const bulbs = { p: [], c: [], s: [] }, wheelBulbs = { p: [], c: [], s: [] };
const bulb = (store, v, col, size = 0.036) => { store.p.push(v.x, v.y, v.z); store.c.push(...col); store.s.push(size); };

// water inside the bubble, with the park's lights running down it
const WY = PY - 0.2, WR = Math.sqrt(R0 * R0 - WY * WY) * 0.985;
const inner = new THREE.Mesh(new THREE.CircleGeometry(WR, 64), new THREE.ShaderMaterial({
  uniforms: { uTime: U.uTime, uNight: U.uNight },
  vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: NOISE + /* glsl */`
    varying vec2 vP; uniform float uTime;
    void main() { float z = -vP.y;                                    // toward the camera
      float cols = pow(vn(vec2(vP.x * 6.5, 2.)), 1.6) + .35 * vn(vec2(vP.x * 17., 9.));
      float rip = smoothstep(.3, .78, fbm(vec2(vP.x * 7., z * 2.2 - uTime * .35)));
      float reach = exp(-max(z - .5, 0.) * .8) * smoothstep(.42, .6, z);
      vec3 col = vec3(.035, .022, .08) + vec3(2.3, .95, .3) * cols * rip * reach;
      col += vec3(.5, .16, .3) * .25 * smoothstep(.2, .8, fbm(vec2(vP.x * 2., z * 5. + uTime * .2))) * smoothstep(.6, 2.6, z);
      gl_FragColor = vec4(col, 1.); }`,
}));
inner.rotation.x = -Math.PI / 2; inner.position.y = WY; park.add(inner);

// the pier
const DECK = { w: 4.5, d: 1.36, z: -0.12 };
const deck = new THREE.Mesh(new THREE.BoxGeometry(DECK.w, 0.05, DECK.d), basic(0.05, 0.035, 0.07)); deck.position.set(0, PY - 0.025, DECK.z); park.add(deck);
const fz = DECK.z + DECK.d / 2;                          // front edge
{ const n = 34, piles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 5), basic(0.03, 0.022, 0.05), n * 2), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { M.makeTranslation(-DECK.w / 2 + 0.06 + i * (DECK.w - 0.12) / (n - 1), PY - 0.1, k ? fz - 0.03 : DECK.z - DECK.d / 2 + 0.03); piles.setMatrixAt(i * 2 + k, M); }
  park.add(piles);
  for (let i = 0; i < 60; i++) bulb(bulbs, new THREE.Vector3(-DECK.w / 2 + 0.05 + i * (DECK.w - 0.1) / 59, PY + 0.02, fz + 0.01), i % 5 === 2 ? WHITE : GOLD, 0.03); }
// rocks at both ends of the pier
{ const rock = basic(0.045, 0.03, 0.065);
  for (const [x, z, s] of [[-2.2, 0.35, 0.2], [-1.95, 0.6, 0.14], [2.15, 0.4, 0.22], [1.85, 0.62, 0.13], [0.6, 0.66, 0.1], [-0.7, 0.68, 0.11]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), rock); m.position.set(x, WY + s * 0.25, z); m.rotation.set(x * 3, z * 5, s * 9); m.scale.y = 0.6; park.add(m); } }

// the coaster: a lift hill, a drop, one vertical loop, a camel hill, and a low run home behind
const cp = [P(-2.0, 0.1, 0.2), P(-1.72, 0.15, 0.22), P(-1.46, 0.72, 0.22), P(-1.18, 1.52, 0.2), P(-0.9, 0.78, 0.17), P(-0.68, 0.2, 0.14)];
const LC = -0.22, LR = 0.43;
for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; cp.push(P(LC + LR * Math.sin(a), 0.13 + LR * (1 - Math.cos(a)), 0.12 - 0.2 * i / 8)); }
cp.push(P(0.2, 0.2, -0.09), P(0.43, 0.74, -0.12), P(0.68, 0.26, -0.17), P(0.86, 0.2, -0.33), P(0.88, 0.27, -0.55), P(0.62, 0.33, -0.72),
  P(0.1, 0.52, -0.78), P(-0.5, 0.3, -0.8), P(-1.2, 0.62, -0.78), P(-1.85, 0.3, -0.68), P(-2.17, 0.18, -0.4), P(-2.19, 0.12, -0.06));
const ride = new THREE.CatmullRomCurve3(cp, true, 'centripetal'); ride.arcLengthDivisions = 1200;
park.add(new THREE.Mesh(new THREE.TubeGeometry(ride, 520, 0.017, 5, true), basic(1.55, 0.36, 0.13)));
{ const N = 330; for (let i = 0; i < N; i++) bulb(bulbs, ride.getPointAt(i / N).add(new THREE.Vector3(0, 0.022, 0)), i % 7 === 3 ? WHITE : GOLD, 0.027);
  // steel under the track
  const sup = [], up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  for (let i = 0; i < 74; i++) { const p = ride.getPointAt(i / 74), h = p.y - PY, tg = ride.getTangentAt(i / 74);
    if (h < 0.14 || Math.abs(tg.y) > 0.86 || (Math.abs(p.x - LC) < LR + 0.02 && h > 0.2)) continue; sup.push([p.x, p.z, h]); }
  sup.push([LC - LR - 0.05, 0.02, 0.95], [LC + LR + 0.05, 0.02, 0.95]);
  const steel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 4), basic(0.2, 0.22, 0.46), sup.length * 2);
  sup.forEach(([x, z, h], i) => { for (let k = 0; k < 2; k++) { const lean = (k ? 1 : -1) * 0.06 * h; S.set(1, Math.hypot(h, lean), 1);
    Q.setFromUnitVectors(up, new THREE.Vector3(lean, h, 0).normalize()); M.compose(new THREE.Vector3(x + lean / 2, PY + h / 2, z), Q, S); steel.setMatrixAt(i * 2 + k, M); } });
  park.add(steel); }
const train = new THREE.Group(); park.add(train);
for (let i = 0; i < 5; i++) train.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.1), basic(...(i ? [1.5, 0.9, 0.4] : [2.2, 1.7, 1.1]))));

// the wheel
const wheel = new THREE.Group(); wheel.position.copy(P(1.5, 0.93, -0.2)); wheel.rotation.y = -0.32; park.add(wheel);
const spin = new THREE.Group(); wheel.add(spin);
const gondolas = [];
{ const WRr = 0.72, frame = basic(0.5, 0.26, 0.5), NS = 16;
  spin.add(new THREE.Mesh(new THREE.TorusGeometry(WRr, 0.011, 5, 72), frame), new THREE.Mesh(new THREE.TorusGeometry(WRr * 0.62, 0.007, 5, 60), frame));
  for (let i = 0; i < NS; i++) { const a = i / NS * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, WRr, 4), frame); sp.position.set(c * WRr / 2, s * WRr / 2, 0); sp.rotation.z = a - Math.PI / 2; spin.add(sp);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.06), basic(...(i % 2 ? [1.5, 0.45, 0.75] : [1.6, 0.95, 0.4]))); g.position.set(c * (WRr + 0.02), s * (WRr + 0.02), 0); spin.add(g); gondolas.push(g);
    for (let k = 1; k <= 5; k++) bulb(wheelBulbs, new THREE.Vector3(c * WRr * k / 5.4, s * WRr * k / 5.4, 0.012), k % 2 ? PINK : WHITE, 0.03); }
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; bulb(wheelBulbs, new THREE.Vector3(Math.cos(a) * WRr, Math.sin(a) * WRr, 0.014), i % 4 ? GOLD : WHITE, 0.04); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; bulb(wheelBulbs, new THREE.Vector3(Math.cos(a) * WRr * 0.62, Math.sin(a) * WRr * 0.62, 0.014), PINK, 0.03); }
  bulb(wheelBulbs, new THREE.Vector3(0, 0, 0.03), WHITE, 0.07);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 1, 5), basic(0.22, 0.2, 0.42));
    const a = new THREE.Vector3(0, 0, sz * 0.05), b = new THREE.Vector3(sx * 0.36, -0.93, sz * 0.12); leg.position.copy(a).add(b).multiplyScalar(0.5); leg.scale.y = a.distanceTo(b);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); wheel.add(leg); } }

// pavilions, a carousel, strings of lights
{ const roofA = basic(0.16, 0.09, 0.3), roofB = basic(0.34, 0.12, 0.3);
  const wc = document.createElement('canvas'); wc.width = 96; wc.height = 48; const wx = wc.getContext('2d'); wx.fillStyle = '#8a4a26'; wx.fillRect(0, 0, 96, 48);
  wx.fillStyle = '#ffd9a0'; for (let i = 0; i < 6; i++) wx.fillRect(5 + i * 15.4, 12, 9, 22); wx.fillStyle = '#5a2c1c'; wx.fillRect(0, 40, 96, 8); wx.fillRect(0, 0, 96, 5);
  const wtex = new THREE.CanvasTexture(wc); wtex.colorSpace = THREE.SRGBColorSpace;
  const house = (x, z, w, h, d, roof, wall = [1.5, 1.05, 0.8]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic(...wall, { map: wtex })); b.position.copy(P(x, h / 2 - 0.05, z)); park.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, h * 0.75, 4), roof); r.position.copy(P(x, h + h * 0.375 - 0.05, z)); r.rotation.y = Math.PI / 4; park.add(r);
    const n = Math.max(4, Math.round(w / 0.045)); for (let i = 0; i <= n; i++) bulb(bulbs, P(x - w / 2 + w * i / n, h - 0.045, z + d / 2 + 0.012), GOLD, 0.028); };
  house(-1.62, 0.3, 0.42, 0.2, 0.26, roofA); house(-1.02, 0.36, 0.3, 0.15, 0.22, roofB); house(0.52, 0.36, 0.36, 0.17, 0.24, roofA); house(1.02, 0.4, 0.26, 0.13, 0.2, roofB, [1.6, 0.85, 0.9]);
  house(1.98, 0.22, 0.34, 0.24, 0.24, roofA); house(-0.52, -0.36, 0.5, 0.26, 0.3, roofB, [1.2, 0.85, 0.6]);
  // the carousel
  const cx = -0.14, cz = 0.38, cr = 0.21;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(cr * 0.9, cr * 0.9, 0.15, 20, 1, true), basic(1.0, 0.5, 0.2, { side: THREE.DoubleSide })); drum.position.copy(P(cx, 0.03, cz)); park.add(drum);
  const top = new THREE.Mesh(new THREE.ConeGeometry(cr * 1.12, 0.15, 14), basic(0.42, 0.13, 0.3)); top.position.copy(P(cx, 0.18, cz)); park.add(top);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; bulb(bulbs, P(cx + Math.cos(a) * cr * 1.1, 0.105, cz + Math.sin(a) * cr * 1.1), i % 2 ? WHITE : PINK, 0.032); }
  bulb(bulbs, P(cx, 0.27, cz), WHITE, 0.04);
  // strings: a catenary of bulbs from pole to pole along the front
  const poles = [-2.12, -1.36, -0.72, 0.2, 0.78, 1.34, 2.14], pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4), basic(0.12, 0.09, 0.2), poles.length), M = new THREE.Matrix4();
  poles.forEach((x, i) => { M.makeTranslation(x, PY + 0.18, fz - 0.07); pole.setMatrixAt(i, M);
    if (i) { const x0 = poles[i - 1], n = Math.round((x - x0) / 0.05); for (let k = 0; k <= n; k++) { const s = k / n; bulb(bulbs, new THREE.Vector3(lerp(x0, x, s), PY + 0.36 - 0.075 * 4 * s * (1 - s), fz - 0.07), [GOLD, PINK, GOLD, TEAL][k % 4], 0.03); } } });
  park.add(pole); }

// palms: one trunk and nine fronds each, dark against the light
{ const palms = [[-2.02, 0.5, 0.62], [-1.82, 0.3, 0.86], [-1.3, 0.52, 0.72], [-0.86, 0.56, 0.9], [-0.42, 0.5, 0.66], [0.3, 0.55, 0.74], [0.78, 0.5, 0.56], [1.24, 0.56, 0.84], [1.62, 0.44, 0.66], [2.06, 0.5, 0.74],
    [-1.5, -0.1, 1.0], [0.1, 0.05, 0.92], [1.0, -0.2, 0.7], [-0.9, -0.6, 0.8], [2.0, -0.2, 0.6]];
  const seg = 7, pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const s = i / seg, w = 0.1 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.1)) * (1 - 0.3 * s), z = s * Math.cos(s * 1.0), y = 0.3 * s - 0.78 * s * s; pos.push(-w, y, z, w, y, z); }
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx);
  const NF = 9, fronds = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), palms.length * NF);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 1, 1, 5), new THREE.MeshBasicMaterial(), palms.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  palms.forEach(([x, z, h], i) => { const lean = new THREE.Vector3((Rnd() - 0.5) * 0.16, 1, (Rnd() - 0.5) * 0.1).normalize(), base = P(x, -0.05, z), topP = base.clone().addScaledVector(lean, h);
    Q.setFromUnitVectors(up, lean); M.compose(base.clone().lerp(topP, 0.5), Q, new THREE.Vector3(0.02, h, 0.02)); trunks.setMatrixAt(i, M); trunks.setColorAt(i, col.setRGB(0.1, 0.055, 0.07));
    for (let k = 0; k < NF; k++) { const L = (0.27 + Rnd() * 0.1) * (0.8 + h * 0.35); E.set(-0.25 + Rnd() * 0.5, k / NF * Math.PI * 2 + Rnd() * 0.4, 0, 'YXZ'); Q.setFromEuler(E);
      M.compose(topP, Q, new THREE.Vector3(L, L, L)); fronds.setMatrixAt(i * NF + k, M); fronds.setColorAt(i * NF + k, col.setRGB(0.035 + Rnd() * 0.03, 0.05 + Rnd() * 0.03, 0.075)); } });
  park.add(trunks, fronds); }

// bulbs: points that twinkle, bloom, and fly off as sparks when the bubble goes
const bulbU = { uTime: U.uTime, uPx: { value: 1000 }, uB: { value: -1 }, uGain: { value: 1 }, uC: { value: BC } };
const bulbMat = new THREE.ShaderMaterial({
  uniforms: bulbU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec3 aCol; attribute float aSize, aSeed; uniform float uTime, uPx, uB, uGain; uniform vec3 uC; varying vec3 vC;
    void main() { vec4 w = modelMatrix * vec4(position, 1.); float a = 1.;
      if (uB > 0.) { vec3 r = vec3(fract(aSeed * 17.3), fract(aSeed * 71.7), fract(aSeed * 133.1)) - .5;
        vec3 dir = normalize(w.xyz - uC + r * 1.7); float sp = 2.5 + 7. * fract(aSeed * 5.7);
        w.xyz += dir * sp * (1. - exp(-1.5 * uB)) / 1.5; w.y -= 1.1 * uB * uB; a = exp(-uB * 1.35) * smoothstep(0., .25, w.y); }
      float tw = .72 + .28 * sin(uTime * (3. + 5. * fract(aSeed * 3.3)) + aSeed * 40.);
      vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
      float ps = aSize * uPx / max(-mv.z, .1);
      vC = aCol * a * tw * uGain * min(1., ps * ps / 3.); gl_PointSize = max(ps, 1.75); }`,
  fragmentShader: 'varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float m = smoothstep(1., 0., d); gl_FragColor = vec4(vC * m * m * 2.3, 1.); }',
});
const points = (store) => { const g = new THREE.BufferGeometry(), n = store.s.length; g.setAttribute('position', new THREE.Float32BufferAttribute(store.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(store.c, 3));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(store.s, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => Rnd()), 1));
  const p = new THREE.Points(g, bulbMat); p.frustumCulled = false; return p; };
const parkBulbs = points(bulbs), spinBulbs = points(wheelBulbs);
const sparks = new THREE.Group(); scene.add(sparks); sparks.add(parkBulbs);        // bulbs live outside the park group so they outlast it
const sparkSpin = new THREE.Group(); sparks.add(sparkSpin); sparkSpin.add(spinBulbs);

// ---------- the bubble ----------
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const bubU = { uTime: U.uTime, uNight: U.uNight, uScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(4, 4) }, uWob: { value: 0.015 }, uHole: { value: HOLE }, uHoleA: { value: -1 } };
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({
  uniforms: bubU,
  vertexShader: /* glsl */`
    uniform float uTime, uWob; varying vec3 vN, vW, vL;
    float wob(vec3 p) { return sin(p.x * 1.7 + uTime * 1.9) * sin(p.y * 2.1 - uTime * 1.4 + 1.) * .55 + sin(p.z * 2.6 + uTime * 2.3 + p.x) * .3 + sin(p.y * 4.3 + uTime * 3.1 + p.z * 2.) * .15; }
    void main() { vec3 n = normalize(position), tg = normalize(cross(n, vec3(.0, 1., .013))), bt = cross(n, tg);
      vec3 n1 = normalize(n + tg * .03), n2 = normalize(n + bt * .03);
      vec3 p = n * (1. + uWob * wob(n)), p1 = n1 * (1. + uWob * wob(n1)), p2 = n2 * (1. + uWob * wob(n2));
      vL = n; vN = normalize(mat3(modelMatrix) * cross(p1 - p, p2 - p)); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: SKY + /* glsl */`
    uniform sampler2D uScene; uniform vec2 uRes; uniform vec3 uHole; uniform float uHoleA; varying vec3 vN, vW, vL;
    vec3 film(vec3 q, float c) {                                       // thin-film interference: thickness drains to the bottom and swirls
      float sw = fbm3(q * 2.1 + vec3(0., uTime * .16, 0.) + .9 * fbm3(q * 1.25 - vec3(uTime * .09, 0., uTime * .05)));
      float thick = 200. + 210. * (.5 - .5 * q.y) + 430. * sw;         // nanometres
      float cosT = sqrt(1. - (1. - c * c) / 1.7689);
      vec3 ir = .5 + .5 * cos(6.28318 * 2.66 * thick * cosT / vec3(650., 532., 450.) + 3.14159);
      return mix(vec3(dot(ir, vec3(.333))), ir, 1.25) * vec3(1.12, .82, 1.06) * (.42 + .8 * sw + 1.5 * sw * sw * sw); }
    void main() {
      vec3 q = normalize(vL); float ang = acos(clamp(dot(q, uHole), -1., 1.));
      if (ang < uHoleA) discard;
      vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float c = clamp(dot(N, V), 0., 1.);
      float Fr = pow(1. - c, 3.1);
      // what is behind it, bent a little toward the rim, with a touch of colour split
      vec2 suv = gl_FragCoord.xy / uRes, off = -normalize((viewMatrix * vec4(N, 0.)).xyz).xy * pow(1. - c, 1.5) * .12;
      vec3 bg = vec3(texture2D(uScene, suv + off * .96).r, texture2D(uScene, suv + off).g, texture2D(uScene, suv + off * 1.05).b);
      vec3 Rr = reflect(-V, N); vec3 env = sky(vec3(Rr.x, abs(Rr.y), Rr.z)) * (Rr.y < 0. ? .55 : 1.);
      vec3 qb = normalize(q - V * 2. * c);                              // the far wall of the bubble, seen through the near one
      vec3 col = bg * (1. - .42 * Fr);
      float mid = smoothstep(.0, .75, 1. - c);                         // the film shows more toward the edge, never as a hard ring
      col += film(q, c) * (env * 1.5 + .1) * (Fr * 1.15 + .06 + .2 * mid);
      col += film(qb, c) * (env + .07) * (Fr * .45 + .03 + .06 * mid);
      col += env * Fr * .55;
      // two thin arcs of light just inside the rim, upper right and lower left, as on the picture's bubble
      vec3 Nv = normalize((viewMatrix * vec4(N, 0.)).xyz); float rim = 1. - c, an = atan(Nv.y, Nv.x);
      float band = smoothstep(.74, .82, rim) * smoothstep(.93, .87, rim);
      float d1 = abs(an - .85), d2 = min(abs(an + 2.35), 6.28318 - abs(an + 2.35));
      col += vec3(1.05, .9, 1.) * band * (exp(-d1 * d1 / .09) * .8 + exp(-d2 * d2 / .16) * .34);
      col += vec3(1.1, .85, 1.05) * smoothstep(uHoleA + .07, uHoleA, ang) * step(0., uHoleA);     // the bright rolled edge as it retracts
      gl_FragColor = vec4(col, 1.); }`,
}));
bubble.scale.setScalar(R0); bubble.frustumCulled = false; scene.add(bubble);

// droplets: the film breaks up along the retreating edge. Closed form in t, so any frame can be drawn on its own.
const dropU = { uB: { value: -1 }, uPx: bulbU.uPx, uC: { value: BC }, uHole: { value: HOLE }, uR: { value: R0 } };
const drops = (() => { const n = 1500, p = [], s = [], R = rng(77);
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + R() * 0.3; p.push(Math.cos(a) * r, y, Math.sin(a) * r); s.push(R()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: dropU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uB, uPx, uR; uniform vec3 uC, uHole; varying vec3 vC;
      void main() { vec3 d = position; float ang = acos(clamp(dot(d, uHole), -1., 1.)); float tau = uB - ang / 3.14159 * ${HOLE_T.toFixed(2)}, tt = max(tau, 0.);
        float s1 = fract(aSeed * 13.7), s2 = fract(aSeed * 91.3);
        vec3 tg = normalize(d * dot(d, uHole) - uHole + 1e-4), v = tg * (2. + 5. * s1) + d * (.6 + 3. * s2);
        float keep = step(aSeed, .34);                                   // a third of them hang in the air as glitter
        vec3 p = uC + d * uR + v * (1. - exp(-1.9 * tt)) / 1.9 + vec3(0., -mix(2.4, .16, keep), 0.) * tt * tt + keep * vec3(sin(tt * 1.3 + aSeed * 40.), 0., cos(tt * 1.1 + aSeed * 70.)) * .12 * tt;
        float a = step(0., tau) * exp(-tt * mix(1.05, .1, keep)) * smoothstep(-.05, .3, p.y) * mix(1., .55 + .45 * sin(tt * (5. + 9. * s1) + aSeed * 50.), keep);
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float ps = (.04 + .1 * s2 * s2) * (1. - .45 * smoothstep(0., 2.5, tt)) * uPx / max(-mv.z, .1);
        vec3 hue = .55 + .45 * cos(6.28318 * (aSeed * 3. + vec3(0., .33, .67)));
        vC = mix(hue, vec3(1., .92, .95), .45) * a * min(1., ps * ps / 3.); gl_PointSize = a > 0. ? max(ps, 1.75) : 0.; }`,
    fragmentShader: 'varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float m = smoothstep(1., 0., d); gl_FragColor = vec4(vC * (m * m * 2.2 + smoothstep(.35, 0., d) * 1.6), 1.); }' }));
  m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();

// the pop itself: one soft flash where the bubble was
const flash = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,170,215,0)'); g.addColorStop(0.62, 'rgba(255,170,215,0)'); g.addColorStop(0.84, 'rgba(255,225,240,.9)'); g.addColorStop(1, 'rgba(255,120,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); s.visible = false; scene.add(s); return s; })();

// ---------- the logo: the real image, drawn after the grade so its colours are the file's ----------
const maps = await loadLogo();
const over = new THREE.Scene(), ortho = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
const logo = logoMesh(maps, 1); over.add(logo);
// a soft dark shade behind it so the cream "CITY" always reads
const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uA: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float uA; varying vec2 vUv; void main() { float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.027, .024, .051, uA * smoothstep(1., .25, d)); }' }));
shade.renderOrder = 1; over.add(shade);

// ---------- post ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.46, 0.42, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- size ----------
let fitK = 1;
function resize() {
  if (FILM) { W = F.w; H = F.h; stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--u', F.u + 'px');
    fitK = SHOOT ? 1 : Math.min(innerWidth / W, innerHeight / H); stage.style.transform = SHOOT ? 'none' : `translate(${(innerWidth - W * fitK) / 2}px, ${(innerHeight - H * fitK) / 2}px) scale(${fitK})`;
    PR = SHOOT ? devicePixelRatio : Math.min(1, fitK * Math.min(devicePixelRatio, 2));
  } else { W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); PR = Math.min(devicePixelRatio, 1.5) * quality; }
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false); composer.setPixelRatio(PR); composer.setSize(W, H);
  const bw = Math.round(W * PR), bh = Math.round(H * PR); rt.setSize(bw, bh); bubU.uRes.value.set(bw, bh);
  camera.aspect = W / H; camera.fov = camera.aspect < 0.8 ? 40 : camera.aspect < 1.45 ? 36 : 30; camera.updateProjectionMatrix();
  bulbU.uPx.value = bh / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  ortho.right = W; ortho.top = H; ortho.updateProjectionMatrix(); LIVE = null;
}
let quality = 1;

// ---------- the timeline ----------
const orbit = { yaw: 0, pitch: 0 };
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), LOOK = new THREE.Vector3();
const fitDist = (fill) => { const hv = THREE.MathUtils.degToRad(camera.fov / 2), hh = Math.atan(Math.tan(hv) * camera.aspect); return R0 / Math.sin(Math.min(hv, hh)) / fill; };
// each shot: az (angle round the bubble, 0 = the picture's front view), y (lens height over the water), fill (bubble width / the short side of the frame), yF (where its centre sits, from the top)
function shot(t) {
  const live = FILM ? null : liveLayout();
  if (t < T.cutB) { const s = t / T.cutB; return { az: lerp(-0.62, -0.3, s), y: 3.2, fill: live ? live.fill * lerp(0.94, 1.05, out3(s)) : lerp(0.8, 0.9, out3(s)), yF: live ? live.y : 0.43, tx: 0, ty: 0 }; }
  if (t < T.cutC) { const s = (t - T.cutB) / (T.cutC - T.cutB); return { az: lerp(0.86, 0.46, s), y: lerp(5.9, 5.2, s), fill: lerp(1.2, 1.45, s), yF: live ? live.y : 0.44, tx: 0, ty: -0.2 }; }
  if (t < T.cutD) { const s = (t - T.cutC) / (T.cutD - T.cutC); return { az: lerp(-0.3, 0.06, s), y: C.y - 0.35, fill: lerp(1.9, 2.9, s * s * 0.6 + s * 0.4), yF: live ? Math.min(0.5, live.y + 0.06) : 0.5, tx: lerp(0.5, -0.25, s), ty: -0.42 }; }
  const s = (t - T.cutD) / (DUR - T.cutD); return { az: lerp(0.12, 0, out3(s * 1.6)), y: lerp(3.05, 3.2, smooth(s)), fill: (live ? live.fill : fmt === 'wide' ? 0.74 : 0.84) + 0.05 * out3(s), yF: live ? live.y : F.logoY, tx: 0, ty: 0 };
}
// live: keep the bubble (and the logo it leaves) clear of the caption at the bottom
let LIVE = null;
function liveLayout() { if (LIVE) return LIVE; const cap = document.querySelector('.cap').getBoundingClientRect(), free = Math.max(120, cap.top - 16);
  return LIVE = { y: clamp(free * 0.52 / H, 0.3, 0.5), fill: clamp(free * 0.86 / Math.min(W, H), 0.5, 0.86), free }; }
const reveal = (elm, y, t, at) => { const k = out5((t - at) / 0.6); elm.style.visibility = t >= at ? 'visible' : 'hidden'; return k; };

function seek(t) {
  t = clamp(t, 0, DUR); U.uTime.value = t;
  const tb = t - T.burst, popped = tb >= 0;
  // the bubble: it bobs, breathes, and shakes harder through the break
  const pre = clamp((t - T.cutC) / (T.burst - T.cutC));
  BC.set(C.x, C.y + 0.1 * Math.sin(t * 0.9 + 0.6), C.z);
  bubU.uWob.value = 0.014 + 0.006 * Math.sin(t * 1.3) + 0.05 * pre * pre + (t > T.cutD && !popped ? 0.02 * Math.abs(Math.sin((t - T.cutD) * Math.PI / B * 4)) : 0);
  bubble.position.copy(BC);
  bubU.uHoleA.value = popped ? tb / HOLE_T * Math.PI : -1;
  park.position.copy(BC); sparks.position.copy(BC);
  park.visible = !popped;
  // rides
  spin.rotation.z = -t * 0.55; sparkSpin.position.copy(wheel.position); sparkSpin.rotation.y = wheel.rotation.y; spinBulbs.rotation.z = spin.rotation.z;
  for (const g of gondolas) g.rotation.z = -spin.rotation.z;
  train.children.forEach((car, i) => { const u = (((t * 0.105 + 0.02 - i * 0.0085) % 1) + 1) % 1; ride.getPointAt(u, car.position); ride.getTangentAt(u, V); car.position.y += 0.035; car.lookAt(V2.copy(car.position).add(park.position).add(V)); });
  bulbU.uB.value = popped ? tb : -1; bulbU.uGain.value = 1 + 0.25 * Math.exp(-((t % B) / B) * 5) * (t < T.cutC ? 1 : 0);      // the lights lean on the kick while the groove runs
  dropU.uB.value = tb; drops.visible = popped && tb < 5;
  oceanU.uBub.value = popped ? clamp(1 - tb / HOLE_T) : 1; oceanU.uPark.value = popped ? Math.exp(-tb * 6) : 1; oceanU.uLogo.value = popped ? out3(tb / 0.6) : 0;
  U.uNight.value = popped ? out3(tb / 0.4) : 0;
  flash.visible = popped && tb < 0.8; if (flash.visible) { flash.position.copy(BC); flash.scale.setScalar(R0 * (2.3 + 4.2 * out3(tb / 0.7))); flash.material.opacity = Math.exp(-tb * 5.5) * 0.42; }
  bloom.strength = 0.46 + (popped ? 0.3 * Math.exp(-tb * 5) : 0.2 * pre * pre);

  // camera
  const s = shot(t), d = fitDist(s.fill), hv = THREE.MathUtils.degToRad(camera.fov / 2);
  const az = s.az + orbit.yaw, cy = Math.max(0.25, s.y + orbit.pitch * d * 0.6), flat = Math.sqrt(Math.max(1, d * d - (cy - C.y) * (cy - C.y)));
  camera.position.set(C.x + s.tx + Math.sin(az) * flat, cy, C.z + Math.cos(az) * flat);
  LOOK.set(C.x + s.tx, C.y + s.ty - (0.5 - s.yF) * 2 * Math.tan(hv) * d, C.z); camera.lookAt(LOOK); camera.updateMatrixWorld();
  sky.position.copy(camera.position);

  // what is behind the bubble, for it to bend; then the picture; then the logo on top, untouched by the grade
  bubble.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  bubble.visible = tb < HOLE_T;
  composer.render();
  if (tb >= LOGO_AT) { const tl = tb - LOGO_AT;
    V.copy(C).project(camera); const lx = (V.x * 0.5 + 0.5) * W, ly = (V.y * 0.5 + 0.5) * H;
    const lw = (FILM ? F.logoW * W : Math.min(W * 0.72, liveLayout().free * 0.74 * LOGO.aspect)) * (0.84 + 0.16 * out5(tl / 0.5));
    logo.position.set(lx, ly, 0); logo.scale.setScalar(lw);
    shade.position.set(lx, ly, -1); shade.scale.set(lw * 1.9, lw * 1.9 / LOGO.aspect * 1.25, 1); shade.material.uniforms.uA.value = 0.34 * out3(tl / 0.4);
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(over, ortho); renderer.autoClear = true;
  }
  // words (film only)
  if (FILM) {
    const kp = reveal(el.place, F.place, t, T.place); el.place.style.transform = `translate(-50%, -50%) translate(0px, ${F.place * H}px)`; el.place.firstElementChild.style.transform = `translateY(${(1 - kp) * 115}%)`;
    const kc = reveal(el.cta, F.cta, t, T.cta); el.cta.style.transform = `translate(-50%, -50%) translate(0px, ${(F.cta + (1 - kc) * 0.035) * H}px)`; el.cta.style.clipPath = `inset(0 0 ${(1 - kc) * 100}% 0 round 99em)`;
  }
}

// ---------- run ----------
setLogo(logo, { track: 1, script: 1, city: 1, power: 1, boost: 1, train: -1 });
const fonts = FILM ? Promise.race([Promise.all([document.fonts.load('900 40px Archivo'), document.fonts.load('700 30px Archivo'), document.fonts.ready]), new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve();
resize();
const SHARED = new URL('../../motion/shared/', import.meta.url).href;
if (FILM) window.studio = {
  width: F.w, height: F.h, fps: 30, duration: DUR, ready: fonts.then(() => { resize(); seek(0); }), seek,
  hits: [T.cutB, T.cutC, T.cutD, T.burst, T.place, T.cta],
  probe: (t) => { seek(t); return { t, cam: camera.position.toArray(), wobble: bubU.uWob.value, hole: bubU.uHoleA.value, night: U.uNight.value, train: train.children[0].position.toArray() }; },
  // the score: the 124 bpm house groove, a break while the bubble shakes, the drop on the burst
  wav: async () => { const [{ score }, h] = await Promise.all([import(SHARED + 'sound.js'), import(SHARED + 'house.js')]);
    return score(DUR, (k) => {
      k.air(0, DUR, 0.5);
      h.groove(k, { from: 0, to: h.beat(20), breaks: [[h.beat(8), h.beat(12)]], stab: 0.6 });
      k.whoosh(h.beat(4) - 0.25, 0.5, 0.3, 1, 0.4); k.whoosh(h.beat(8) - 0.3, 0.6, 0.35, -1, -0.3);
      k.chord(h.beat(8), ['C3', 'G3', 'E4', 'B4'], h.beat(4) + 0.6, 0.4);                    // the break: the pad opens, the bubble strains
      k.riser(h.beat(9), h.beat(12), 0.42); h.roll(k, h.beat(10), h.beat(12), 0.5);
      h.drop(k, h.beat(12)); k.spark(h.beat(12), 0.7, 0.3);                                     // the burst
      ['C6', 'E6', 'G6', 'B6', 'E7', 'G6', 'C7', 'B5', 'G5', 'E6'].forEach((n, i) => k.ping(h.beat(12) + 0.04 + i * 0.075 + (i % 3) * 0.02, n, 0.34 - i * 0.02, -0.7 + (i * 37 % 15) / 10));   // droplets
      k.chord(h.beat(12), ['C3', 'G3', 'E4', 'B4'], DUR - h.beat(12) + 0.4, 0.5);
      k.tap(h.beat(14), 0.5); k.tap(h.beat(15), 0.65);
    }, { seed: 124, wet: 0.18 }); },
};

if (FILM) {
  addEventListener('resize', () => { if (!SHOOT) { resize(); seek(last); } });
  let last = 0; const pin = q.has('t') ? parseFloat(q.get('t')) : null;
  await window.studio.ready; root.classList.add('ready');
  if (pin !== null) seek(last = pin);
  else if (!SHOOT) { const t0 = performance.now(); const loop = (n) => { seek(last = ((n - t0) / 1000) % (DUR + 0.6)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
} else {
  // LIVE: the same seek on a looping clock. Drag to look around a little; it eases back. Pauses when hidden; reduced motion gets one still.
  const STILL = beat(2.5), pin = q.has('t') ? parseFloat(q.get('t')) : REDUCED ? STILL : null;
  let clock = pin ?? 0, prev = 0, raf = 0, dragging = false, px = 0, py = 0, slow = 0, frames = 0;
  const draw = () => seek(clock % DUR);
  const frame = (n) => { raf = 0; const dt = Math.min(0.1, (n - prev) / 1000 || 0); prev = n;
    if (pin === null) clock += dt;
    if (!dragging) { const k = Math.exp(-dt / 2.2); orbit.yaw *= k; orbit.pitch *= k; }
    const t0 = performance.now(); draw(); const cost = performance.now() - t0;
    // if the device is struggling, draw fewer pixels (never below 0.6 of the base)
    frames++; slow = slow * 0.9 + (dt > 0.034 || cost > 24 ? 1 : 0) * 0.1; if (frames > 45 && slow > 0.6 && quality > 0.6) { quality = Math.max(0.6, quality - 0.15); frames = 0; slow = 0; resize(); }
    if (pin === null || dragging || Math.abs(orbit.yaw) + Math.abs(orbit.pitch) > 0.002) play(); };
  const play = () => { if (!raf && !document.hidden) { raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else { prev = performance.now(); play(); } });
  addEventListener('resize', () => { resize(); draw(); });
  stage.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId); prev = performance.now(); play(); });
  stage.addEventListener('pointermove', (e) => { if (!dragging) return; orbit.yaw = clamp(orbit.yaw - (e.clientX - px) * 0.005, -0.7, 0.7); orbit.pitch = clamp(orbit.pitch + (e.clientY - py) * 0.003, -0.12, 0.3); px = e.clientX; py = e.clientY; if (pin !== null) draw(); });
  const end = () => { dragging = false; stage.classList.remove('drag'); }; stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  draw(); root.classList.add('ready'); prev = performance.now(); if (pin === null) play();
  document.fonts.ready.then(() => { resize(); draw(); });
}
