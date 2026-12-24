// "The ride": the 3D logo, the camera on a slow orbit, a little train racing the hat with a light trail and sparks on the turns.
import { makeStage, THREE, frameFn, glowTex } from './logo3d.js';
import { play, TAU, clamp, lerp, hash, sstep } from './kit.js';

const DUR = 6, LAP = 3;                       // two laps per loop
const st = await makeStage({ canvas: document.getElementById('c') });
const { scene, camera, renderer, hat, cart, logo, strands } = st;

// ---- the route: under the T swash, round the left brim tip, over the crown, a short hop onto the brim, out behind the last "l"
const pts = [...strands.crown.userData.curve.points, ...strands.brim.userData.curve.points.slice(10)].map((p) => p.clone());
const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
const fr = frameFn(curve, () => new THREE.Vector3(0, 0, 1));
const LEN = curve.getLength();

// coaster speed: slow over the top, fast in the dips (energy), then a time table so u(time) is exact and repeatable
const N = 800, ys = [], tab = [0], kap = [], spd = [];
let yTop = -1e9; for (let i = 0; i <= N; i++) { const y = curve.getPointAt(i / N).y; ys.push(y); yTop = Math.max(yTop, y); }
for (let i = 0; i <= N; i++) spd.push(Math.sqrt(0.9 + 2.0 * (yTop - ys[i])));
for (let i = 1; i <= N; i++) tab.push(tab[i - 1] + (LEN / N) / ((spd[i] + spd[i - 1]) / 2));
const TT = tab[N];
for (let i = 0; i <= N; i++) { const a = curve.getTangentAt(clamp((i - 4) / N)), b = curve.getTangentAt(clamp((i + 4) / N)); kap.push(a.angleTo(b) / (8 * LEN / N)); }
const U0 = -0.03, U1 = 1.05;                  // a little off both ends, so the train is gone for a beat between laps
const uAt = (tau) => {                        // tau 0..1 of a lap -> position on the route
  const tt = clamp(tau) * TT; let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= tt) lo = m; else hi = m; }
  const f = (tt - tab[lo]) / (tab[hi] - tab[lo] || 1);
  return lerp(U0, U1, (lo + f) / N);
};
const lapTau = (t) => ((t % LAP) + LAP) % LAP / LAP;

// ---- train: the logo's own cart plus two cars behind it
cart.visible = false;
const carGeo = cart.children[0].geometry, carMat = cart.children[0].material;
const cars = [0, 1, 2].map((i) => { const w = new THREE.Group(); const m = new THREE.Mesh(carGeo, i ? carMat.clone() : carMat); m.rotation.z = Math.PI / 2; m.scale.setScalar(i ? 1.05 : 1.25); w.add(m); hat.add(w); return w; });
cars[1].children[0].material.emissive.set(0xffb24a); cars[2].children[0].material.emissive.set(0xb56bff);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff7ac0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }));
hat.add(glow);
const X = new THREE.Vector3(1, 0, 0);
const place = (obj, u, lift = 0.045) => { const f = fr(u); obj.position.copy(f.P).addScaledVector(f.N, lift); obj.quaternion.setFromUnitVectors(X, f.T); return f; };

// ---- light trail: a tapering tube along the route behind the train, rebuilt for each frame
function trailMesh(seg, rad, mult) {
  const R = 6, g = new THREE.BufferGeometry();
  const pos = new Float32Array((seg + 1) * R * 3), col = new Float32Array((seg + 1) * R * 3), idx = [];
  for (let i = 0; i < seg; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R, c = a + R, d = b + R; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; hat.add(m);
  const head = new THREE.Color(1.0, 0.86, 0.95), mid = new THREE.Color(1.0, 0.25, 0.57), tail = new THREE.Color(0.71, 0.42, 1.0), c = new THREE.Color(), v = new THREE.Vector3();
  return (tau, span) => {
    for (let i = 0; i <= seg; i++) {
      const k = i / seg, u = uAt(tau - k * span), f = fr(clamp(u));
      const on = u > 0 && u < 1 && tau - k * span > 0 ? 1 : 0, r = rad * (1 - k * 0.75) * on;
      c.copy(head).lerp(mid, clamp(k * 6)).lerp(tail, clamp(k * 1.5 - 0.35)).multiplyScalar(mult * Math.pow(1 - k, 1.25) * on);
      for (let j = 0; j < R; j++) {
        const a = (j / R) * TAU; v.copy(f.P).addScaledVector(f.N, 0.045 + Math.cos(a) * r).addScaledVector(f.B, Math.sin(a) * r);
        pos.set([v.x, v.y, v.z], (i * R + j) * 3); col.set([c.r, c.g, c.b], (i * R + j) * 3);
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  };
}
const trailCore = trailMesh(80, 0.04, 1.7), trailHalo = trailMesh(50, 0.16, 0.2);

// ---- sparks: thrown off where the track bends hardest. Each one is a closed formula of time, so any frame can be drawn alone.
const SP = 2200, sPos = new Float32Array(SP * 3), sA = new Float32Array(SP * 2);
const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('a', new THREE.BufferAttribute(sA, 2));
const sMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute vec2 a; uniform float uPx; varying vec2 vA; void main(){ vA = a; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * a.x * (1. - a.y * .6) / -mv.z; }',
  fragmentShader: 'varying vec2 vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., 0., d); k = k * k; vec3 hot = mix(vec3(1., .95, .8), vec3(1., .55, .2), smoothstep(0., .5, vA.y)); hot = mix(hot, vec3(1., .25, .57), smoothstep(.45, 1., vA.y)); gl_FragColor = vec4(hot * k * (1. - vA.y) * step(.001, vA.x) * 1.6, 1.); }',
});
const sparks = new THREE.Points(sGeo, sMat); sparks.frustumCulled = false; hat.add(sparks);
const seeds = []; const gs = kap.map((k, i) => k * spd[i] * spd[i]).sort((a, b) => a - b), kMax = gs[Math.floor(N * 0.9)];   // a hard turn = the top tenth of sideways pull
for (let i = 0; i < SP; i++) {
  const tau = (i + hash(i * 7 + 1)) / SP, u = uAt(tau), n = clamp(Math.round(clamp(u) * N), 0, N);
  const g = clamp(kap[n] * spd[n] * spd[n] / kMax, 0, 1.4);         // how hard the turn is here
  const on = u > 0.005 && u < 0.995 && hash(i * 13 + 5) < sstep(0.2, 0.8, g) ? 1 : 0;
  const f = fr(clamp(u)), a = curve.getTangentAt(clamp(u - 0.004)), b = curve.getTangentAt(clamp(u + 0.004));
  const out = a.clone().sub(b).normalize();                        // away from the inside of the bend
  const v = f.T.clone().multiplyScalar(spd[n] * (0.35 + hash(i * 3 + 9) * 0.5))
    .addScaledVector(out, 0.5 + hash(i * 5 + 2) * 1.6)
    .add(new THREE.Vector3(hash(i * 17) - 0.5, hash(i * 19) - 0.2, (hash(i * 23) - 0.3) * 1.6).multiplyScalar(1.1));
  seeds.push({ tau, on, P: f.P.clone().addScaledVector(f.N, 0.03), v, life: 0.32 + hash(i * 29) * 0.5, size: (0.5 + hash(i * 31)) * (0.6 + g) });
}

// ---- back light: soft colour behind the mark, light only
const back = [[0xb56bff, 0.2, 15, 0], [0xff3f92, 0.16, 11, 2.1], [0x2fd6e6, 0.1, 9, 4.2]].map(([c, o, s, ph]) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]), color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  sp.scale.setScalar(s); sp.userData.ph = ph; sp.renderOrder = -5; scene.add(sp); return sp;
});

function draw(t) {
  const w = (t / DUR) * TAU, tall = st.aspect < 0.8;
  // camera: one slow circle in front of the logo per loop
  const az = 0.44 * Math.sin(w), el = 0.05 + 0.13 * Math.cos(w), d = st.fitDist(tall ? 0.92 : 0.84, 0.66) * (1 + 0.03 * Math.cos(w));
  camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
  camera.lookAt(0, 0.05, 0);
  logo.userData.uniforms.uGlow.value = 0.56 + 0.07 * Math.sin(w * 2);
  back.forEach((s, i) => { const a = w + s.userData.ph; s.position.set(Math.cos(a) * (2.2 + i), Math.sin(a) * 1.2, -3.5 - i); });

  const tau = lapTau(t), gap = 0.17 / (LEN * (U1 - U0));
  // cars keep their spacing along the track
  const uLead = uAt(tau);
  cars.forEach((c, i) => { const u = uLead - i * 0.17 / LEN; const vis = u > 0.004 && u < 0.996; c.visible = vis; if (vis) place(c, u); });
  const lead = uLead > 0.004 && uLead < 0.996; glow.visible = lead;
  if (lead) { const f = fr(uLead); glow.position.copy(f.P).addScaledVector(f.N, 0.12); glow.scale.setScalar(0.62 + 0.08 * Math.sin(t * 40)); }
  trailCore(tau, 0.34); trailHalo(tau, 0.26);

  sMat.uniforms.uPx.value = Math.min(st.W, st.H) * 0.4;
  for (let i = 0; i < SP; i++) {
    const s = seeds[i]; let age = ((tau - s.tau + 1) % 1) * LAP;
    if (!s.on || age > s.life) { sA[i * 2] = 0; continue; }
    const k = age / s.life;
    sPos[i * 3] = s.P.x + s.v.x * age; sPos[i * 3 + 1] = s.P.y + s.v.y * age - 2.6 * age * age; sPos[i * 3 + 2] = s.P.z + s.v.z * age;
    sA[i * 2] = s.size; sA[i * 2 + 1] = k;
  }
  sGeo.attributes.position.needsUpdate = true; sGeo.attributes.a.needsUpdate = true;
  renderer.render(scene, camera);
}

play({ dur: DUR, draw, onResize: st.resize });
