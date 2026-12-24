// "Drop": the logo comes over the top like a train cresting a hill, drops, overshoots, settles, holds, then falls away.
import { makeStage, THREE, glowTex } from './logo3d.js';
import { play, TAU, clamp, lerp, prog, hash, inP2, inP3, outP4 } from './kit.js';

const DUR = 5;
const T_IN = 0.2, T_HIT = 0.82, T_SET = 1.75, T_OUT = 3.95, T_GONE = 4.55;   // seconds
const st = await makeStage({ canvas: document.getElementById('c') });
const { scene, camera, renderer, logo } = st;
const U = logo.userData;

// impact sparks along the line where the logo lands, and streaks of light that sell the speed. All closed formulas of time.
const SP = 520, sPos = new Float32Array(SP * 3), sA = new Float32Array(SP * 2);
const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('a', new THREE.BufferAttribute(sA, 2));
const sMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute vec2 a; uniform float uPx; varying vec2 vA; void main(){ vA = a; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * a.x * (1. - a.y * .6) / -mv.z; }',
  fragmentShader: 'varying vec2 vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., 0., d); k = k * k; vec3 hot = mix(vec3(1., .95, .8), vec3(1., .6, .25), smoothstep(0., .5, vA.y)); hot = mix(hot, vec3(1., .25, .57), smoothstep(.45, 1., vA.y)); gl_FragColor = vec4(hot * k * (1. - vA.y) * step(.001, vA.x) * 1.15, 1.); }',
});
const sparks = new THREE.Points(sGeo, sMat); sparks.frustumCulled = false; scene.add(sparks);
const seeds = []; for (let i = 0; i < SP; i++) { const a = (hash(i * 3 + 1) - 0.5) * 2.6, sp = 2 + hash(i * 5 + 2) * 7; seeds.push({ x: (hash(i * 7 + 3) - 0.5) * U.size.x * 0.95, vx: Math.sin(a) * sp, vy: Math.abs(Math.cos(a)) * sp * 0.75 + 0.5, vz: (hash(i * 11 + 4) - 0.4) * 3, life: 0.35 + hash(i * 13 + 6) * 0.75, size: 0.4 + hash(i * 17 + 8) * 1.1, wait: hash(i * 19 + 9) * 0.16, y0: (hash(i * 23 + 10) - 0.5) * 0.3 }); }

const streakTex = glowTex([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
const COLS = [0xff3f92, 0x2fd6e6, 0xffb24a, 0xb56bff, 0xfff4e2];
const streaks = []; for (let i = 0; i < 46; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, color: COLS[i % 5], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = -4; scene.add(s); streaks.push({ s, x: (hash(i * 3 + 40) - 0.5) * 2, z: -2 - hash(i * 7 + 41) * 9, ph: hash(i * 11 + 42), len: 2.5 + hash(i * 13 + 43) * 6, w: 0.03 + hash(i * 17 + 44) * 0.07 }); }
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,255,255,.5)'], [0.35, 'rgba(255,255,255,.1)'], [1, 'rgba(255,255,255,0)']]), color: 0xffd9ec, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false })); scene.add(flash);
const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]), color: 0xb56bff, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); haze.scale.setScalar(16); haze.position.z = -5; haze.renderOrder = -5; scene.add(haze);

function draw(t) {
  const tall = st.aspect < 0.8, d = st.fitDist(tall ? 0.9 : 0.8, 0.62);
  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d, off = halfH + U.size.y * 0.75;   // just out of frame
  let y, pitch = 0, sy = 1, sx = 1, speed = 0, vis = true;
  if (t < T_IN) { vis = false; y = off; }
  else if (t < T_HIT) {                                   // over the crest (slow, tipped back), then the drop (gravity)
    const k = prog(t, T_IN, T_HIT), fall = inP3(k);
    y = lerp(off, 0, fall); pitch = lerp(-1.15, 0, outP4(k)) + 0.22 * Math.sin(k * Math.PI) * k; speed = 3 * k * k; sy = 1 + 0.16 * speed / 3; sx = 1 - 0.05 * speed / 3;
  } else if (t < T_OUT) {                                 // hits, dips under the line once, springs back and stops
    const s = t - T_HIT, e = Math.exp(-5.2 * s);
    y = -0.62 * e * Math.sin(8.4 * s) / 0.62 * 0.62; const sq = e * Math.cos(8.4 * s);
    sy = 1 - 0.13 * sq * (s < 0.5 ? 1 : 0.6); sx = 1 + 0.07 * sq * (s < 0.5 ? 1 : 0.6);
    pitch = 0.1 * e * Math.sin(8.4 * s);
  } else if (t < T_GONE) {                                // tips forward and falls away
    const k = prog(t, T_OUT, T_GONE), fall = inP3(k);
    y = lerp(0, -off * 1.05, fall); pitch = 0.9 * inP2(k); speed = 3 * k * k; sy = 1 + 0.16 * k * k; sx = 1 - 0.05 * k * k;
  } else { vis = false; y = -off; }
  logo.visible = vis; logo.position.y = y; logo.rotation.x = pitch; logo.scale.set(sx, sy, 1);
  // while it holds: the little cart keeps riding and the tubes breathe once
  const hold = prog(t, T_HIT, T_OUT);
  U.update(1.2 + (t - T_HIT) * 2.2);
  U.uniforms.uGlow.value = 0.5 + 0.5 * Math.exp(-6 * Math.max(0, t - T_HIT)) * (t >= T_HIT ? 1 : 0) + 0.08 * Math.sin(hold * Math.PI);
  camera.position.set(0, 0.2, d * (1 - 0.035 * hold)); camera.lookAt(0, 0, 0);

  // speed streaks: rush past while the logo is moving, gone while it holds
  const rush = Math.max(prog(t, T_IN - 0.2, T_IN + 0.25) * (1 - prog(t, T_HIT, T_HIT + 0.18)), prog(t, T_OUT - 0.05, T_OUT + 0.3) * (1 - prog(t, T_GONE + 0.1, T_GONE + 0.4)));
  streaks.forEach((o, i) => {
    const travel = ((o.ph + t * (1.4 + (i % 5) * 0.22)) % 1);       // repeats each second, so the loop closes
    o.s.visible = rush > 0.01; o.s.position.set(o.x * halfH * st.aspect * 1.3, lerp(halfH * 1.6, -halfH * 1.6, travel), o.z);
    o.s.scale.set(o.w * (0.6 + rush), o.len * rush, 1); o.s.material.opacity = 0.75 * rush;
  });
  // the hit: a wide flat flare and a shower of sparks from the landing line
  const since = t - T_HIT, hit = since >= 0 ? Math.exp(-7 * since) : 0;
  flash.visible = hit > 0.01; flash.position.set(0, -U.size.y * 0.5, 0.6); flash.scale.set(U.size.x * (1.6 + 3.2 * (1 - hit)), 0.9 * hit + 0.05, 1); flash.material.opacity = hit * 0.9;
  haze.material.opacity = 0.16 + 0.3 * hit; haze.visible = true;
  sMat.uniforms.uPx.value = Math.min(st.W, st.H) * 0.42;
  for (let i = 0; i < SP; i++) {
    const s = seeds[i];
    const age = since - s.wait;
    if (age < 0 || age > s.life) { sA[i * 2] = 0; continue; }
    sPos[i * 3] = s.x + s.vx * age; sPos[i * 3 + 1] = -U.size.y * 0.5 + s.y0 + s.vy * age - 7 * age * age; sPos[i * 3 + 2] = 0.3 + s.vz * age;
    sA[i * 2] = s.size; sA[i * 2 + 1] = age / s.life;
  }
  sGeo.attributes.position.needsUpdate = true; sGeo.attributes.a.needsUpdate = true;
  renderer.render(scene, camera);
}
play({ dur: DUR, draw, onResize: st.resize });
