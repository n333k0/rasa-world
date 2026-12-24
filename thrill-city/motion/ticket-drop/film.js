// Thrill City, "Ticket drop": presale tickets pour out of the dark, tumble past the lens and pile up under the sign.
// The sign strikes on over the pile, then the words. The fall is real rigid-body physics (Rapier), simulated once at
// load with fixed steps and stored per frame, so seek(t) only reads the store: same t, same frame.
import * as THREE from 'three';
import RAPIER from 'rapier';
import { EffectComposer, RenderPass, EffectPass, BloomEffect } from 'postprocessing';
import { loadLogo, logoMesh, setLogo, rng, flicker, LOGO } from '../shared/logo.js';
import { score } from '../shared/sound.js';

const q = new URLSearchParams(location.search);
const SHOOT = q.has('shoot'), DATE = q.get('date') === '1';
const FMT = {     // D: camera distance at the end, look: height the camera looks at, u: type unit in px, words: where the words sit (fraction of the height)
  story: { w: 1080, h: 1920, fov: 44, D: 15.4, look: 3.45, u: 10.8, place: 0.7, cta: 0.745 },
  feed:  { w: 1080, h: 1350, fov: 40, D: 13.6, look: 3.0, u: 10.8, place: 0.775, cta: 0.83 },
  wide:  { w: 1920, h: 1080, fov: 30, D: 15.5, look: 2.75, u: 10.4, place: 0.79, cta: 0.85 },
};
const fmt = FMT[q.get('fmt')] ? q.get('fmt') : 'story', F = FMT[fmt];
const S = { width: F.w, height: F.h, fps: 30, duration: 9 };
const W = S.width, H = S.height, NF = S.fps * S.duration + 1;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const out4 = (x) => 1 - Math.pow(1 - clamp(x), 4), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---------- hit list ----------
const T = { first: 0.25, surge: 1.5, false1: 3.5, false2: 3.68, strike: 3.9, city: 4.7, place: 5.5, cta: 5.85 };

// ---------- world, metres. The tickets are poster-sized so they read on a phone. ----------
const SIGN = { w: 5.2, h: 5.2 / LOGO.aspect, cy: 4.05 };
const TK = { w: 0.92, h: 0.41, d: 0.014, n: 170 };

const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--u', F.u + 'px');
const fit = () => { if (SHOOT) return; const k = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`; };
addEventListener('resize', fit); fit();
const el = { place: document.getElementById('w-place'), cta: document.getElementById('w-cta') };
if (DATE) el.place.textContent = 'Los Angeles · May 1, 2027';

// ---------- physics, baked ----------
await RAPIER.init();
const R = rng(20270501);
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
world.timestep = 1 / 120;
world.createCollider(RAPIER.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(0, -0.5, 0).setFriction(0.9).setRestitution(0.05));
// the sign and its two posts: tickets slide off them instead of passing through the logo
world.createCollider(RAPIER.ColliderDesc.cuboid(SIGN.w * 0.46, SIGN.h * 0.42, 0.06).setTranslation(0, SIGN.cy, 0).setFriction(0.3));
const spawn = [], bodies = [];
for (let i = 0; i < TK.n; i++) {
  // most arrive in one surge, a few early (past the lens) and a few late
  const early = i < 12, k = i / TK.n, t0 = early ? i * 0.085 : k < 0.86 ? T.surge + Math.pow(R(), 1.5) * 2.3 : 4.2 + R() * 2.6;
  const front = early || R() < 0.74, x = (R() * 2 - 1) * (early ? 1.5 : 4.6), z = early ? 0.7 + R() * 1.9 : front ? 0.5 + R() * 4.2 : -0.6 - R() * 2.2;
  const y = early ? 1.5 + R() * 2.6 : 10.5 + R() * 3.5;      // the first dozen start just above the lens, so the film opens on tickets hitting the ground
  const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
    .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28)))
    .setLinvel((R() - 0.5) * 1.2, -2 - R() * 2, (R() - 0.5) * 0.8).setAngvel({ x: (R() - 0.5) * 9, y: (R() - 0.5) * 5, z: (R() - 0.5) * 9 })
    .setLinearDamping(0.85 + R() * 0.5).setAngularDamping(0.35 + R() * 0.3));
  world.createCollider(RAPIER.ColliderDesc.cuboid(TK.w / 2, TK.h / 2, TK.d * 1.6).setDensity(60).setFriction(0.75).setRestitution(0.12), b);
  b.setEnabled(false); spawn.push(t0); bodies.push(b);
}
const store = new Float32Array(NF * TK.n * 7), landed = new Float32Array(TK.n).fill(-1);
let step = 0;
for (let f = 0; f < NF; f++) {
  const t = f / S.fps;
  for (let i = 0; i < TK.n; i++) if (!bodies[i].isEnabled() && t >= spawn[i]) bodies[i].setEnabled(true);
  for (let i = 0; i < TK.n; i++) {
    const b = bodies[i], o = (f * TK.n + i) * 7;
    if (!b.isEnabled()) { store[o + 1] = -100; store[o + 6] = 1; continue; }
    const p = b.translation(), r = b.rotation();
    store[o] = p.x; store[o + 1] = p.y; store[o + 2] = p.z; store[o + 3] = r.x; store[o + 4] = r.y; store[o + 5] = r.z; store[o + 6] = r.w;
    if (landed[i] < 0 && p.y < 0.45) landed[i] = t;
  }
  for (let k = 0; k < 4; k++) { world.step(); step++; }
}
const hitTimes = [...landed].filter((t) => t > 0).sort((a, b) => a - b);

// ---------- picture ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(SHOOT ? devicePixelRatio : 0.6); renderer.setSize(W, H, false); renderer.setClearColor(0x05040a, 1);
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05040a); scene.fog = new THREE.Fog(0x05040a, 16, 44);
const camera = new THREE.PerspectiveCamera(F.fov, W / H, 0.05, 200);

const maps = await loadLogo();
const logo = logoMesh(maps, SIGN.w, { off: 0.016 }); logo.position.set(0, SIGN.cy, 0.08); scene.add(logo);
// the sign's own light on the air behind it: the blurred logo, additive, only as bright as the sign is on
const halo = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w * 1.12, SIGN.h * 1.12), new THREE.MeshBasicMaterial({ map: maps.glow, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
halo.position.set(0, SIGN.cy, -0.2); scene.add(halo);
// steel behind the sign: a frame and two posts
const steel = new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.5, metalness: 0.7 });
for (const x of [-SIGN.w * 0.36, SIGN.w * 0.36]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, SIGN.cy + SIGN.h * 0.3, 12), steel); p.position.set(x, (SIGN.cy + SIGN.h * 0.3) / 2, -0.12); p.castShadow = true; scene.add(p); }
for (const y of [SIGN.cy - SIGN.h * 0.28, SIGN.cy + SIGN.h * 0.28]) { const p = new THREE.Mesh(new THREE.BoxGeometry(SIGN.w * 0.8, 0.07, 0.07), steel); p.position.set(0, y, -0.12); scene.add(p); }

// floor: wet asphalt read by its highlights
const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x201e2d, roughness: 0.5, metalness: 0.1 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// the sign's light pooled on the ground
const pool = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w * 2.2, SIGN.w * 1.2), new THREE.MeshBasicMaterial({ map: maps.glow, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.02, 1.6); pool.scale.y = -1; scene.add(pool);

// the ticket, drawn in code: ink stock, gold foil rules, the logo as it is, cream type. Front and back.
async function ticketTexture(back) {
  const c = document.createElement('canvas'); c.width = 1380; c.height = 615; const x = c.getContext('2d');
  await document.fonts.load('700 60px Montserrat'); await document.fonts.load('500 30px "JetBrains Mono"'); await document.fonts.load('400 100px "Instrument Serif"');
  const img = maps.map.image, GOLD = '#d6954c', CREAM = '#fff4e2';
  x.fillStyle = '#0d0a15'; x.fillRect(0, 0, c.width, c.height);
  const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, 'rgba(225,78,99,.16)'); g.addColorStop(0.55, 'rgba(13,10,21,0)'); g.addColorStop(1, 'rgba(214,149,76,.14)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = GOLD; x.lineWidth = 6; x.strokeRect(26, 26, c.width - 52, c.height - 52); x.lineWidth = 2; x.strokeRect(42, 42, c.width - 84, c.height - 84);
  // stub and perforation
  const sx = 300; x.setLineDash([4, 14]); x.lineWidth = 4; x.beginPath(); x.moveTo(sx, 42); x.lineTo(sx, c.height - 42); x.stroke(); x.setLineDash([]);
  x.save(); x.translate(170, c.height / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = CREAM; x.font = '700 58px Montserrat'; x.letterSpacing = '12px'; x.fillText('ADMIT ONE', 0, -18);
  x.fillStyle = GOLD; x.font = '500 26px "JetBrains Mono"'; x.letterSpacing = '8px'; x.fillText('PRESALE · 2027', 0, 48); x.restore();
  if (back) {
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = CREAM; x.font = '400 150px "Instrument Serif"'; x.letterSpacing = '-3px'; x.fillText('Hold tight', (sx + c.width) / 2, c.height / 2 - 26);
    x.fillStyle = GOLD; x.font = '500 28px "JetBrains Mono"'; x.letterSpacing = '9px'; x.fillText('THRILL CITY · LOS ANGELES', (sx + c.width) / 2 + 4, c.height / 2 + 108);
  } else {
    const lh = 430, lw = lh * LOGO.aspect; x.drawImage(img, sx + 46, (c.height - lh) / 2 - 4, lw, lh);
    const tx = sx + 46 + lw + 44; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = GOLD; x.font = '500 27px "JetBrains Mono"'; x.letterSpacing = '8px'; x.fillText('RASA PRESENTS', tx, 196);
    x.fillStyle = CREAM; x.font = '700 78px Montserrat'; x.letterSpacing = '9px'; x.fillText('PRESALE', tx, 300);
    x.font = '400 78px "Instrument Serif"'; x.letterSpacing = '-1px'; x.fillText('Los Angeles', tx, 392);
    x.fillStyle = GOLD; x.font = '500 27px "JetBrains Mono"'; x.letterSpacing = '8px'; x.fillText('FIRST IN LINE', tx, 452);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const [texF, texB] = await Promise.all([ticketTexture(false), ticketTexture(true)]);
const mk = (map) => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.5, metalness: 0.15 });
const edge = new THREE.MeshStandardMaterial({ color: 0xd6954c, roughness: 0.35, metalness: 0.8, emissive: 0x402408 });
const tickets = new THREE.InstancedMesh(new THREE.BoxGeometry(TK.w, TK.h, TK.d), [edge, edge, edge, edge, mk(texF), mk(texB)], TK.n);
tickets.castShadow = true; tickets.receiveShadow = true; tickets.frustumCulled = false; scene.add(tickets);

// light: a cold top light so falling tickets catch an edge; the sign's own colours once it is on
scene.add(new THREE.HemisphereLight(0x4a5486, 0x0a0810, 0.95));
const top = new THREE.SpotLight(0xbfd0ff, 900, 60, 0.42, 0.85, 1.6); top.position.set(-3, 17, 9); top.target.position.set(0.2, 0, 1.9); top.castShadow = true; top.shadow.mapSize.set(2048, 2048); top.shadow.bias = -0.0004; scene.add(top, top.target);
const rose = new THREE.PointLight(0xe14e63, 0, 26, 1.7); rose.position.set(0, SIGN.cy - 0.6, 2.2); scene.add(rose);
const gold = new THREE.PointLight(0xd6954c, 0, 22, 1.7); gold.position.set(0, SIGN.cy + 1.2, 1.6); scene.add(gold);

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new EffectPass(camera, new BloomEffect({ intensity: 0.42, luminanceThreshold: 0.8, luminanceSmoothing: 0.15, mipmapBlur: true, radius: 0.72 })));

// ---------- timeline ----------
const CAM0 = new THREE.Vector3(0.7, 0.34, 3.7), CAM1 = new THREE.Vector3(0, 2.1, F.D), LOOK0 = new THREE.Vector3(0, 0.45, 0), LOOK1 = new THREE.Vector3(0, F.look, 0);
function sign(t) {
  const s = { track: 0, script: 0, city: 0, flick: [1, 1, 1], boost: 1, train: -1 };
  if (t >= T.false1 && t < T.false1 + 0.07) { s.script = 0.5; s.flick[1] = 0.5; s.track = 1; s.flick[0] = 0.4; }
  else if (t >= T.false2 && t < T.false2 + 0.1) { s.script = 1; s.flick[1] = 0.6; s.track = 1; s.flick[0] = 0.6; }
  else if (t >= T.strike) { const a = clamp(1 - (t - T.strike) / 0.6); s.track = 1; s.script = 1; s.flick[1] = flicker(t, a * 0.6, 1); s.flick[0] = flicker(t, a * 0.4, 2); s.boost = 1 + 1.2 * Math.exp(-(t - T.strike) * 5); }
  s.city = clamp((t - T.city) / 0.34);
  s.level = 0.2 * s.track * s.flick[0] + 0.62 * s.script * s.flick[1] + 0.18 * s.city;
  return s;
}
const M = new THREE.Matrix4(), Pv = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), Pb = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
const place = (elm, y, t, at, from = 1) => { const k = out4((t - at) / 0.55); elm.style.transform = `translate(-50%, -50%) translate(0px, ${(y + (1 - k) * from * (1.02 - y + 0.08)) * H}px)`; elm.style.visibility = t >= at ? 'visible' : 'hidden'; };

function seek(t) {
  t = clamp(t, 0, S.duration);
  const ft = t * S.fps, f0 = Math.min(NF - 1, Math.floor(ft)), f1 = Math.min(NF - 1, f0 + 1), a = ft - f0;
  for (let i = 0; i < TK.n; i++) {
    const o0 = (f0 * TK.n + i) * 7, o1 = (f1 * TK.n + i) * 7;
    if (store[o0 + 1] < -50) { M.compose(Pv.set(0, -100, 0), Qa.identity(), ZERO); tickets.setMatrixAt(i, M); continue; }
    Pv.set(store[o0], store[o0 + 1], store[o0 + 2]); Qa.set(store[o0 + 3], store[o0 + 4], store[o0 + 5], store[o0 + 6]);
    if (store[o1 + 1] > -50) { Pb.set(store[o1], store[o1 + 1], store[o1 + 2]); Qb.set(store[o1 + 3], store[o1 + 4], store[o1 + 5], store[o1 + 6]); Pv.lerp(Pb, a); Qa.slerp(Qb, a); }
    M.compose(Pv, Qa, ONE); tickets.setMatrixAt(i, M);
  }
  tickets.instanceMatrix.needsUpdate = true;
  const s = sign(t); setLogo(logo, s);
  halo.material.opacity = 0.4 * s.level; pool.material.opacity = 0.2 * s.level;
  rose.intensity = 60 * s.level; gold.intensity = 70 * s.level;
  // camera: starts on the ground where the first tickets land, then rises, backs off and tilts up to the sign. Then it barely breathes.
  const k = smooth((t - 0.9) / 4.6), kk = k + 0.012 * clamp((t - 5.5) / 3.5);
  camera.position.lerpVectors(CAM0, CAM1, kk); Pb.lerpVectors(LOOK0, LOOK1, k); camera.lookAt(Pb);
  place(el.place, F.place, t, T.place); place(el.cta, F.cta, t, T.cta);
  composer.render();
}

window.studio = {
  ...S, hits: [...Object.values(T), ...hitTimes.slice(0, 40)],
  ready: Promise.resolve(), seek,
  probe: (t) => { const f = Math.min(NF - 1, Math.round(t * S.fps)); let n = 0, ys = 0; for (let i = 0; i < TK.n; i++) { const y = store[(f * TK.n + i) * 7 + 1]; if (y > -50) { n++; ys += y; } } return { t, live: n, meanY: n ? ys / n : 0, level: sign(t).level }; },
  wav: () => score(S.duration, (k) => {
    k.air(0, S.duration, 0.5);
    // paper on asphalt: every ticket that lands is a tap, panned by where it fell (thinned so the surge is a patter, not a wall)
    let last = -1; hitTimes.forEach((h, i) => { if (h - last < 0.045) return; last = h; k.tap(h, 0.28 + 0.3 * ((i * 7919) % 10) / 10, ((i * 37) % 21) / 10 - 1); });
    k.whoosh(T.surge - 0.3, 1.6, 0.5, 1); k.riser(T.surge + 0.6, T.strike, 0.4);
    k.spark(T.false1, 0.7, 0.07); k.spark(T.false2, 0.8, 0.08);
    k.thunk(T.strike, 0.95); k.hum(T.strike, S.duration, 0.5, 0.04); k.chord(T.strike, ['D3', 'A3', 'F4', 'C5'], S.duration - T.strike, 0.55);
    ['D5', 'F5', 'A5', 'D6'].forEach((n, i) => k.ping(T.city + i * 0.085, n, 0.3, -0.3 + i * 0.2));
    k.tap(T.place, 0.5); k.tap(T.cta, 0.65);
    const beat = 60 / 124; let b = 0;
    for (let t = T.strike + beat * 2; t < S.duration - 0.05; t += beat, b++) { k.kick(t, 0.62); k.hat(t + beat / 2, 0.22); k.bass(b % 2 ? t + beat / 2 : t, 'D1', beat * (b % 2 ? 0.4 : 0.9), 0.45); }
  }, { seed: 23 }),
};
console.log('tickets', TK.n, 'steps', step, 'landed', hitTimes.length);
if (q.has('t')) seek(parseFloat(q.get('t')));
else if (SHOOT) seek(0);
else { const t0 = performance.now(); const loop = (n) => { seek(((n - t0) / 1000) % (S.duration + 1)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
