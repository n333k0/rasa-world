// Thrill City lab, "Record Wheel": a ferris wheel whose disc is a giant teal record, after brand/img/ferris-vinyl.jpg.
// The camera starts on the grooves at the needle, pulls back and swings round while the record spins up to one turn a bar
// (124 bpm), the lights on the rim follow the kick, the aurora swells in the break and the sign strikes on with the drop.
// Finished look (kit.js, window.look): moon shadows and occlusion on the frame, wet ground that mirrors the wheel and the aurora, haze that
// carries the rim's light and swallows the ridge, relief on the turned label, brushed steel, glazed cabins, light moving on the legs.
// Geometry and shaders are written here; nothing is traced from the picture. Everything is a function of t (see kit.js).
import { lab, mirror, roughSwitch, THREE, B, beat, clamp, smooth, smoother, out4, lerp, rad, rng } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const DUR = 9.7, R = 10, GROUND = -14.5;
const T = { kick: beat(2), full: beat(4), wide: beat(10), roll: beat(12), drop: beat(14), place: beat(15), cta: beat(15.5) };
const TH = Math.tan(rad(20));                         // the wide lens is 40 degrees
const HALF = 13.5;                                    // the wheel with its gondolas, from the hub

// where the wheel sits in the frame, per size. cy: the hub as a share of the height from the top.
function frameOf(v) {
  const mW = 0.97, mH = v.kind === 'wide' ? 0.74 : 0.8;
  const D = Math.max(HALF / (TH * v.aspect * mW), HALF / (TH * mH));
  const cy = v.film ? (v.kind === 'wide' ? 0.5 : 0.47) : (v.kind === 'wide' ? 0.45 : 0.4);
  return { D, y: (cy - 0.5) * 2 * D * TH };
}
function layout(v) {
  if (!v.film) return v.kind === 'wide' ? { logoW: Math.min(0.34, 0.6 / v.aspect), logoY: 0.43, scrim: { k: 0.8, y: 0.45, rx: 0.42, ry: 0.5, edge: 0.25 } }
    : { logoW: 0.74, logoY: 0.4, scrim: { k: 0.8, y: 0.42, rx: 0.8, ry: 0.36, edge: 0.25 } };
  return {
    story: { logoW: 0.76, logoY: 0.435, placeY: 0.705, ctaY: 0.752, scrim: { k: 0.82, y: 0.52, rx: 0.85, ry: 0.36, edge: 0.3 } },
    feed: { logoW: 0.6, logoY: 0.41, placeY: 0.765, ctaY: 0.835, scrim: { k: 0.82, y: 0.52, rx: 0.75, ry: 0.5, edge: 0.3 } },
    wide: { logoW: 0.32, logoY: 0.42, placeY: 0.79, ctaY: 0.868, scrim: { k: 0.82, y: 0.52, rx: 0.42, ry: 0.62, edge: 0.3 } },
  }[v.kind];
}

const kit = await lab({ duration: DUR, fov: 40, near: 0.05, far: 8000, exposure: 1, bloom: { strength: 0.36, radius: 0.5, threshold: 0.92 }, bloomFin: { strength: 0.4, radius: 0.6, threshold: 0.95 },
  look: [{ id: 'shadow', name: 'Soft directional shadows' }, { id: 'ao', name: 'Ambient occlusion' }, { id: 'reflect', name: 'Planar reflection' }, { id: 'fog', name: 'Volumetric fog' },
    { id: 'normal', name: 'Normal mapping' }, { id: 'rough', name: 'Roughness map' }, { id: 'spill', name: 'Emissive light spill' }, { id: 'caustic', name: 'Water caustics' }],
  spread: 18, grade: { con: 1.1, sat: 1.04, low: [0.86, 0.98, 1.12], high: [1.03, 1, 0.97], vig: 0.34, grain: 0.02 }, card: { drop: T.drop, place: T.place, cta: T.cta, layout } });
const { scene, camera, renderer, view, LIGHT } = kit;
// one switch per technique, shared by every shader here; uRim is the colour the bulbs throw on what is near them
const LK = { uNormal: { value: 1 }, uSpill: { value: 1 }, uCaus: { value: 1 }, uRim: { value: new THREE.Color(1, 0.8, 0.5) }, uT: { value: 0 } };
const Rn = rng(20270501), V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);

const NOISE = /* glsl */`
  float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm1(float x) { return n1(x) * .5 + n1(x * 2.03 + 7.) * .25 + n1(x * 4.1 + 13.) * .125 + n1(x * 8.3 + 29.) * .0625; }`;

// ---------- sky: night gradient, stars, three aurora curtains (vertical sheets the view ray is cut against), a snow ridge ----------
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uAur: { value: 1 } },
  vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: NOISE + /* glsl */`
    uniform float uT, uAur; varying vec3 vW;
    // one curtain: a vertical sheet standing on the ground line through b along u, bent by two slow waves. s runs along it.
    vec3 curtain(vec3 c, vec3 d, vec2 b, vec2 u, float amp, float kx, float ph, float h0, float hs, float seed) {
      vec2 n = vec2(-u.y, u.x); float nd = dot(n, d.xz); if (abs(nd) < .02) return vec3(0.);
      float nc = dot(n, c.xz - b), tau = -nc / nd, s = dot(u, c.xz + tau * d.xz - b);
      float wv = amp * (sin(s * kx + uT * .25 + ph) + .45 * sin(s * kx * 2.7 - uT * .33 + ph * 1.7));
      tau = (wv - nc) / nd; if (tau < 0.) return vec3(0.);
      s = dot(u, c.xz + tau * d.xz - b);
      float v = (c.y + tau * d.y - h0) / hs; if (v < 0.) return vec3(0.);
      float rays = .25 + .75 * n2(vec2(s * .028 + uT * .14, seed)); rays *= .45 + .55 * n2(vec2(s * .1 - uT * .32, seed + 9.));
      float along = pow(n2(vec2(s * .0024 + seed * 3., uT * .06)), 1.6) * 1.9;
      float I = smoothstep(0., .07, v) * exp(-v * 3.) * rays * along * exp(-tau / 3200.);
      vec3 col = mix(vec3(.03, .95, .3), vec3(.02, .74, .52), n2(vec2(s * .004, seed + 3.)));
      return mix(col, vec3(.2, .14, .62), smoothstep(.25, 1.1, v)) * I;
    }
    void main() {
      vec3 d = normalize(vW - cameraPosition); float e = d.y, az = atan(d.x, -d.z);
      vec3 col = mix(vec3(.011, .028, .085), vec3(.002, .005, .024), smoothstep(-.02, .55, e));
      vec3 p = d * 170., f = fract(p) - .5; float h = h3(floor(p));
      float st = step(.9962, h) * smoothstep(.2, .03, length(f)) * (.6 + .4 * sin(uT * (1.5 + 5. * fract(h * 91.7)) + h * 400.));
      col += vec3(.75, .86, 1.) * st * 2.2 * smoothstep(.03, .2, e);
      // the curtains fan out from behind the wheel, so from here they are ribbons that climb to the top corners
      vec3 au = curtain(cameraPosition, d, vec2(-150., -600.), vec2(.2, -.98), 150., .0042, .3, 175., 210., 1.)
              + curtain(cameraPosition, d, vec2(190., -640.), vec2(-.26, -.966), 140., .0046, 2.1, 195., 230., 2.)
              + curtain(cameraPosition, d, vec2(-430., -500.), vec2(.55, -.835), 170., .0036, 5.2, 235., 270., 4.) * .9
              + curtain(cameraPosition, d, vec2(520., -560.), vec2(-.6, -.8), 170., .0034, 1.2, 250., 290., 5.) * .9
              + curtain(cameraPosition, d, vec2(0., -2700.), vec2(1., 0.), 260., .0017, 4., 270., 520., 3.) * .5;
      col += au * uAur * .85 * smoothstep(.02, .14, e);
      // the ridge: a jagged skyline, haze at its foot, snow on the upper slopes broken into streaks that run downhill
      float mh = .026 + .07 * fbm1(az * 3.1 + 1.7) + .026 * abs(fbm1(az * 14. + 4.) - .47) + .05 * smoothstep(.12, .7, abs(az));
      float up = clamp((e - mh + .05) / .05, 0., 1.);
      vec2 sp = vec2(az * 85., (e - mh) * 30.);
      float tex = n2(sp) * .6 + n2(sp * vec2(2.7, 1.6) + 5.) * .4;
      float snow = smoothstep(.2, .95, up) * (.25 + .75 * smoothstep(.3, .72, tex));
      vec3 mc = mix(vec3(.009, .017, .04), vec3(.005, .009, .022), up) + vec3(.05, .075, .12) * snow * (.55 + .45 * uAur);
      col = mix(col, mc, 1. - smoothstep(mh - .004, mh + .002, e));
      col = mix(col, vec3(.003, .005, .01), smoothstep(0., -.02, e));
      gl_FragColor = vec4(col, 1.);
    }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// what the chrome sees: a dark sky, an aurora band, one hard soft-box and the town's warm line on the horizon
{
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; void main() { vec3 d = normalize(vP); float e = d.y;
      vec3 c = mix(vec3(.05, .1, .22), vec3(.01, .02, .07), smoothstep(0., .8, e));
      c += vec3(.1, 1., .6) * 2.2 * smoothstep(.2, .45, e) * smoothstep(.95, .55, e) * (.45 + .55 * sin(atan(d.x, d.z) * 3. + 1.));
      c += vec3(1., .62, .28) * 1.4 * exp(-pow((e + .06) / .07, 2.));
      c += vec3(6.) * smoothstep(.93, .975, dot(d, normalize(vec3(-.55, .5, .67))));
      c += vec3(2.5, 3.2, 3.4) * smoothstep(.96, .99, dot(d, normalize(vec3(.7, .25, .65))));
      if (e < -.2) c *= .12; gl_FragColor = vec4(c, 1.); }` })));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose();
}
scene.environmentIntensity = 0.55;
scene.add(new THREE.HemisphereLight(0x3a5a8c, 0x1c140c, 0.45));
const moon = new THREE.DirectionalLight(0xcfe0ff, 0.75); moon.position.set(-30, 40, 50); scene.add(moon);
moon.castShadow = true; { const S = moon.shadow, c = S.camera; S.mapSize.setScalar(LIGHT ? 1024 : 2048); c.left = c.bottom = -20; c.right = c.top = 20; c.near = 20; c.far = 120; S.bias = -0.0004; S.normalBias = 0.035; S.radius = LIGHT ? 12 : 24; }
const green = new THREE.DirectionalLight(0x4dffc0, 0.5); green.position.set(20, 60, -30); scene.add(green);
const warm = new THREE.PointLight(0xffb060, 90, 60, 1.7); warm.position.set(0, GROUND + 2.5, 7); scene.add(warm);

// brushed metal: fine lines round each tube, broken up by worn and greasy patches. R and G hold the normal, the second map the roughness
function brushed() {
  const N = 256, H = new Float32Array(N), R1 = rng(77), nor = new Uint8Array(N * N * 4), rgh = new Uint8Array(N * N * 4), blot = [];
  for (let i = 0; i < N; i++) H[i] = R1();
  for (let i = 0; i < 26; i++) blot.push([R1() * N, R1() * N, 10 + R1() * 34, R1() - 0.45]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, jag = Math.sin((x / N) * 6.28318 * 3 + H[y] * 9), d = (H[(y + 1) % N] - H[y]) * (0.75 + 0.25 * jag); let b = 0;
    for (const [bx, by, br, bk] of blot) { const dx = Math.min(Math.abs(x - bx), N - Math.abs(x - bx)), dy = Math.min(Math.abs(y - by), N - Math.abs(y - by)); b += bk * Math.exp(-(dx * dx + dy * dy) / (br * br)); }
    nor[o] = 128; nor[o + 1] = Math.round(127.5 + 127.5 * clamp(-d * 0.42, -1, 1)); nor[o + 2] = 240; nor[o + 3] = 255;
    rgh[o] = 0; rgh[o + 1] = Math.round(255 * clamp(0.6 + 0.34 * b + 0.16 * (H[y] - 0.5), 0.25, 1)); rgh[o + 2] = 255; rgh[o + 3] = 255;
  }
  return [nor, rgh].map((d) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
const [brN, brR] = brushed();
// what the lamps and the water do to the frame: the bulbs warm whatever is near the rim, and light off the wet ground moves on the legs
const LIT = {
  vert: (s) => { s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpq = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n wpq = instanceMatrix * wpq; \n#endif\n vWp = (modelMatrix * wpq).xyz;`); },
  pars: /* glsl */`varying vec3 vWp; uniform float uSpill, uCaus, uT; uniform vec3 uRim;
    vec3 lit(vec3 n) {
      vec3 r = vec3(0.); float q = max(length(vWp.xy), .001);
      for (int i = 0; i < 2; i++) { vec3 L = vec3(vWp.xy / q * (${(R * 1.075).toFixed(3)} - q), (i == 0 ? 1.04 : -1.04) - vWp.z); float d2 = dot(L, L); r += uRim * (.25 + .75 * max(0., dot(n, L / sqrt(d2 + 1e-4)))) * .085 / (d2 + .12) * exp(-d2 * .16); }
      r *= uSpill;
      float h = vWp.y - (${GROUND.toFixed(2)}); if (uCaus * h > 0. && h < 11.) {
        vec2 p = (vWp.xz + vWp.y * vec2(.45, .6)) * 1.5, k = p; float c = 1.;                                          // the bright net light makes through moving water
        for (int n2i = 0; n2i < 4; n2i++) { float t = uT * .8 * (1. - 3.5 / float(n2i + 1)) + 23.; k = p + vec2(cos(t - k.x) + sin(t + k.y), sin(t - k.y) + cos(t + k.x)); c += 1. / length(vec2(p.x / (sin(k.x + t) / .009), p.y / (cos(k.y + t) / .009))); }
        c = pow(abs(1.17 - pow(c / 4., 1.4)), 8.);
        r += min(c, 1.5) * mix(vec3(1., .66, .3), vec3(.2, .95, .8), smoothstep(1., 7., h)) * .5 * exp(-h * .3) * (.45 + .55 * clamp(.5 - n.y, 0., 1.));
      }
      return r; }\n`,
  frag: (s, k) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += lit(inverseTransformDirection(normal, viewMatrix)) * (diffuseColor.rgb * ${k} + .02);\n#include <opaque_fragment>`); },
};
const worn = (mat, k = '.8', more = {}) => { roughSwitch(mat, { key: k + (more.key ?? ''), uniforms: { ...LK, ...more.uniforms }, pars: LIT.pars + (more.pars ?? ''), rough: more.rough, patch: (s) => { LIT.vert(s); LIT.frag(s, k); more.patch?.(s); } }); return mat; };
const steel = worn(new THREE.MeshStandardMaterial({ color: 0xcdd6e0, metalness: 0.88, roughness: 0.36, normalMap: brN, roughnessMap: brR }));
const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.07 });
const dark = worn(new THREE.MeshStandardMaterial({ color: 0x0a0d14, metalness: 0.6, roughness: 0.5, normalMap: brN, roughnessMap: brR }), '6.');
function tube(a, b, r, mat, seg = 10, r2 = r) {
  const d = new THREE.Vector3().subVectors(b, a), d0 = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), seg, 1), mat);
  const uv = m.geometry.attributes.uv, k = d.length() * 0.35; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * k);      // the brushing keeps its size on long and short tubes
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.userData.thin = r < 0.09 && d0 > 1; return m;      // hair-thin braces cast nothing: their shadow would only be dots
}

// ---------- the record ----------
// Grooves are far too fine to model, so the shader does what they do to light: a groove reflects along its own direction, which gives
// the bow-tie streaks of a record (one per light). Up close the spiral itself is drawn, with dust, and the pressing is a little warped
// and off centre, so the streaks and the lines move as it turns.
const LIGHTS = [[-0.75, 0.55, 0.36], [0.82, 0.18, 0.54], [0.1, -0.82, 0.56], [0.24, 0.9, 0.36]].map((v) => V3(...v).normalize());
const LCOL = [[1, 1, 1], [0.55, 0.95, 0.9], [0.9, 0.78, 0.6], [0.5, 1, 0.72]].map((c) => V3(...c));
const vinylShader = (label) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, lights: true, defines: label ? { LABEL: 1 } : {},
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...LK, uRough: { value: 1 }, uR: { value: R }, uRl: { value: R * 0.36 }, uGain: { value: 1 }, uL: { value: LIGHTS }, uLc: { value: LCOL } },
  vertexShader: `#include <common>
    #include <shadowmap_pars_vertex>
    varying vec2 vL; varying vec3 vW; void main() { vL = position.xy; vec4 worldPosition = modelMatrix * vec4(position, 1.0); vW = worldPosition.xyz; vec3 transformedNormal = normalMatrix * normal;
    #include <shadowmap_vertex>
    gl_Position = projectionMatrix * viewMatrix * worldPosition; }`,
  fragmentShader: `#include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>\n` + NOISE + /* glsl */`
    uniform float uNormal, uRough, uSpill; uniform vec3 uRim;
    uniform float uR, uRl, uGain; uniform vec3 uL[4], uLc[4]; varying vec2 vL; varying vec3 vW;
    const float NG = 620.;
    void main() {
      float rr = length(vL), r = rr / uR, a = atan(vL.y, vL.x);
      vec3 V = normalize(cameraPosition - vW);
      vec2 rd = normalize(vW.xy + 1e-5);
      float wz = .13 * cos(a * 2. + 1.3) + .06 * cos(a * 5. - .4);
      vec3 Tn = normalize(vec3(-rd.y, rd.x, wz));
      float fres = pow(1. - clamp(abs(V.z), 0., 1.), 2.5);
      vec3 col; float shade = getShadowMask(), worn = mix(.5, n2(vL * 1.3 + 4.) * .6 + n2(vL * vec2(4.1, 3.7)) * .4, uRough);
    #ifdef LABEL
      // finished: every turned line has its own small tilt, two steps are cut in the face, and wear changes how wide the light spreads
      float rl = rr / uRl, fl = fwidth(rl), tilt = (n1(rl * 340.) - .5) * .26 * (1. - smoothstep(.12, .5, fl * 340.)) + (n1(rl * 47. + 3.) - .5) * .13 * (1. - smoothstep(.15, .6, fl * 47.)); vec3 sh = vec3(0.), Tl = normalize(Tn + vec3(0., 0., tilt * uNormal));
      float wide = mix(1., mix(.75, 2.6, worn), uRough), soft = mix(1., .5, uRough), sharp = mix(1., mix(1.5, .5, worn), uRough);
      for (int i = 0; i < 4; i++) { vec3 H = normalize(uL[i] + V); float th = dot(Tl, H), s2 = max(0., 1. - th * th); sh += uLc[i] * (vec3(.1, .108, .115) * soft * pow(s2, 9. * wide) + vec3(.55) * sharp * pow(s2, 90. * wide)); }
      col = vec3(.04, .043, .047) + sh * (.72 + .28 * n1(rl * 260.)) * (.9 + .1 * n1(rl * 31.));
      float cut = (exp(-pow((rl - .93) / .012, 2.)) * (rl - .93) + exp(-pow((rl - .3) / .012, 2.)) * (rl - .3) - exp(-pow((rl - .5) / .009, 2.)) * (rl - .5)) * 120.;
      vec3 Nc = normalize(vec3(rd * cut, 1.)); col += uNormal * min(abs(cut), 1.) * (vec3(.25, .4, .38) * max(0., Nc.y) + vec3(.8) * pow(max(0., dot(Nc, normalize(uL[0] + V))), 14.) + vec3(.55, .4, .2) * pow(max(0., dot(Nc, normalize(uL[2] + V))), 10.));
      col *= 1. - .6 * (smoothstep(.012, 0., abs(rl - .93)) + smoothstep(.008, 0., abs(rl - .3)) + smoothstep(.006, 0., abs(rl - .985)));
      float ab = mod(a + .5236, 1.0472) - .5236;
      col = mix(col, vec3(.015), .9 * (1. - smoothstep(.03, .045, length(vec2(cos(ab), sin(ab)) * rl - vec2(.62, 0.)))));
      // the six holes become bolts: a domed head in a countersink with a hex socket, lit from the sky and by the same lights
      { vec2 bp = vec2(cos(ab), sin(ab)) * rl - vec2(.62, 0.); float d = length(bp), th = atan(vW.y, vW.x) - ab; vec2 bw = mat2(cos(th), sin(th), -sin(th), cos(th)) * bp;
        float head = 1. - smoothstep(.036, .039, d), sink = 1. - smoothstep(.05, .054, d); vec3 Nb = normalize(vec3(mix(-bw * 26., bw * 24. * smoothstep(.012, .034, d), head), 1.));
        vec3 bc = mix(vec3(.012, .016, .02), vec3(.09, .2, .2), .5 + .5 * Nb.y); for (int i = 0; i < 3; i++) bc += uLc[i] * .9 * pow(max(0., dot(Nb, normalize(uL[i] + V))), 26.);
        float hx = max(abs(bw.x), max(abs(bw.x * .5 + bw.y * .866), abs(bw.x * .5 - bw.y * .866))); bc *= smoothstep(.013, .016, hx) * .9 + .1; bc *= mix(.55, 1., head) * (1. - .75 * smoothstep(.006, 0., abs(d - .038)));
        col = mix(col, bc, sink * uNormal); }
      col = mix(col, vec3(1., .06, .3) * 1.3, 1. - smoothstep(.04, .055, length(vec2(cos(a - .5), sin(a - .5)) * rl - vec2(.8, 0.))));
      col *= mix(.34, 1., shade);
    #else
      float band = (.5 + .5 * n1(r * 64.)) * (.7 + .3 * n1(r * 7. + 3.));
      float gap = max(max(1. - smoothstep(0., .004, abs(r - .52)), 1. - smoothstep(0., .004, abs(r - .665))), max(1. - smoothstep(0., .004, abs(r - .79)), 1. - smoothstep(0., .005, abs(r - .9))));
      float ang = .66 + .2 * sin(a * 3. + r * 8.) + .14 * sin(a * 7. - r * 21. + 2.);
      vec3 sheen = vec3(0.); float dull = mix(1., mix(1.25, .75, worn), uRough); Tn = normalize(Tn + vec3(0., 0., uNormal * ((n1(r * 210.) - .5) * .05 * (1. - smoothstep(.12, .5, fwidth(r) * 210.)) + (n1(r * 21.) - .5) * .045)));
      for (int i = 0; i < 4; i++) { vec3 H = normalize(uL[i] + V); float th = dot(Tn, H), s2 = max(0., 1. - th * th); sheen += uLc[i] * (vec3(.004, .17, .155) * pow(s2, 30. * dull) * mix(1., .8, uRough) + vec3(.02, .42, .38) * pow(s2, 130. * dull) + vec3(.5, 1., .9) * pow(s2, 900. * dull) * .8 * mix(1., mix(1.3, .6, worn), uRough)); }
      sheen *= mix(.16, 1., shade);
      sheen *= (.3 + .7 * band) * ang * (1. - .8 * gap);
      col = (vec3(.001, .014, .017) + vec3(0., .02, .021) * band) * mix(.45, 1., shade) + sheen + fres * vec3(.004, .09, .085) * band;
      float fw = fwidth(r * NG), nearK = 1. - smoothstep(.16, .5, fw);
      // the spiral, a little off centre, and the music in it: each groove wiggles sideways, more in the loud bands
      float ln = .5 + .5 * cos(6.28318 * (r * NG + a / 6.28318 + 1.5 * sin(a + .7) + (.1 + .3 * band) * sin(a * 260. + r * 900. + 6. * n1(r * 40.))));
      col *= mix(1., .3 + 1.05 * ln, nearK * (1. - gap));
      float lum = dot(sheen, vec3(.3, .6, .1));
      col += vec3(.3, .85, .8) * .22 * (.3 + lum) * smoothstep(.996, 1., sin(a * 9. + .4)) * smoothstep(.3, .6, n1(r * 5. + floor((a + 3.14159) * 9. / 6.28318) * 3.7));
      vec2 cp = vec2(a * rr * 2.2, rr * 2.2), ci = floor(cp);
      float dust = step(.93, h2(ci)) * (1. - smoothstep(.015, .045, length(fract(cp) - .5 + (vec2(h2(ci + 3.), h2(ci + 7.)) - .5) * .6)));
      col += vec3(.7, 1., .95) * dust * nearK * (.18 + .9 * fres + lum);
      col = mix(col, col * .55 + vec3(0., .02, .02), smoothstep(.972, .985, r));
      col += uSpill * uRim * vec3(.16, .62, 1.05) * (.05 * pow(smoothstep(.5, 1., r), 3.) + .1 * pow(smoothstep(.86, 1., r), 2.)) * (.4 + .6 * band) * (1. - .7 * gap);
    #endif
      gl_FragColor = vec4(col * uGain, 1.);
    }` });
const vinyl = vinylShader(false), labelMat = vinylShader(true);
const disc = new THREE.Group(); scene.add(disc);
disc.add(new THREE.Mesh(new THREE.CircleGeometry(R, 160), vinyl));
const edge = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.16, 160, 1, true), new THREE.MeshStandardMaterial({ color: 0x06302f, metalness: 0.4, roughness: 0.3 })); edge.rotation.x = Math.PI / 2; edge.position.z = -0.08; disc.add(edge);
const label = new THREE.Mesh(new THREE.CircleGeometry(R * 0.36, 96), labelMat); label.position.z = 0.06; disc.add(label);
const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.36, 0.05, 8, 96), chrome); lip.position.z = 0.05; disc.add(lip);
// hub: the axle runs through the label; the chrome cap on its front end is what the legs hold
scene.add(tube(V3(0, 0, -2.4), V3(0, 0, 2.4), 0.5, steel, 20));
const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20), chrome); cap.position.z = 2.4; scene.add(cap);

// ---------- the wheel round it: two rims, a zigzag truss, bulbs, 24 gondolas that stay upright ----------
const ring = new THREE.Group(); scene.add(ring);
const RI = R * 1.025, RO = R * 1.075, RP = RO + 0.55, ZR = 0.95, NGON = 24;
for (const z of [-ZR, ZR]) for (const [rr, tb] of [[RI, 0.05], [RO, 0.075]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(rr, tb, 8, 200), steel); m.position.z = z; m.userData.thin = true; ring.add(m); }
{
  const seg = [], P = (rr, a, z) => V3(rr * Math.cos(a), rr * Math.sin(a), z), N = 96;
  for (let i = 0; i < N; i++) { const a0 = (i / N) * 6.28318, a1 = ((i + 1) / N) * 6.28318;
    for (const z of [-ZR, ZR]) seg.push([i % 2 ? P(RI, a0, z) : P(RO, a0, z), i % 2 ? P(RO, a1, z) : P(RI, a1, z), 0.03]);
    if (i % 2 === 0) { seg.push([P(RO, a0, -ZR), P(RO, a0, ZR), 0.035]); seg.push([P(RI, a0, -ZR), P(RI, a0, ZR), 0.03]); } }
  for (let i = 0; i < NGON; i++) { const a = (i / NGON) * 6.28318; for (const z of [-ZR, ZR]) seg.push([P(RO, a, z), P(RP, a, z), 0.05]); seg.push([P(RP, a, -ZR), P(RP, a, ZR), 0.06]); }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1), steel, seg.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V3(0, 0, 0), p = V3(0, 0, 0), s = V3(1, 1, 1);
  seg.forEach(([a, b, r], i) => { d.subVectors(b, a); const len = d.length(); p.copy(a).addScaledVector(d, 0.5); q.setFromUnitVectors(UP, d.normalize()); M.compose(p, q, s.set(r, len, r)); im.setMatrixAt(i, M); });
  im.userData.thin = true; ring.add(im);
}
const NB = 96, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NB * 2);
{ const M = new THREE.Matrix4(); for (let i = 0; i < NB * 2; i++) { const a = ((i % NB) / NB) * 6.28318 + (i < NB ? 0 : 0.0327), z = i < NB ? ZR + 0.09 : -ZR - 0.09; M.makeTranslation(RO * Math.cos(a), RO * Math.sin(a), z); bulbs.setMatrixAt(i, M); bulbs.setColorAt(i, new THREE.Color(1, 1, 1)); } }
bulbs.frustumCulled = false; ring.add(bulbs);
const paint = worn(new THREE.MeshStandardMaterial({ color: 0x7f98a4, metalness: 0.6, roughness: 0.38, emissive: 0x0b1c20, normalMap: brN, roughnessMap: brR }));
// finished cabins are glazed: two panes a side in a painted frame, a lamp in the ceiling, and the backs of the benches against the light
const glass = worn(new THREE.MeshPhysicalMaterial({ color: 0x06302e, metalness: 0.5, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(0.03, 0.55, 0.5) }), '1.', { key: 'cab', pars: 'varying vec3 vCab, vCn; uniform float uNormal;\n',
  patch: (s) => { s.vertexShader = 'varying vec3 vCab, vCn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCab = position / vec3(.6, .575, .625); vCn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
      { vec2 w = abs(vCn.z) > .5 ? vCab.xy : vCab.zy; float side = step(abs(vCn.y), .5), e = fwidth(w.x) + .01;
        float px = abs(abs(w.x) - .46), pane = (1. - smoothstep(.37 - e, .37 + e, px)) * (1. - smoothstep(.76 - e, .76 + e, abs(w.y - .04))) * side;
        float lamp = exp(-dot(w - vec2(0., .95), w - vec2(0., .95)) * 1.1), bench = (1. - smoothstep(.0, .1, w.y + .2 + .16 * w.x * w.x)) * (1. - smoothstep(.62, .7, abs(w.x)));
        vec3 inside = totalEmissiveRadiance * (.3 + 1.5 * lamp) * (1. - .72 * bench) + vec3(1., .8, .5) * .28 * pow(lamp, 3.);
        float lipL = smoothstep(.37, .4, px) * (1. - smoothstep(.4, .46, px));
        vec3 fin = mix(totalEmissiveRadiance * .035, inside, pane); totalEmissiveRadiance = mix(totalEmissiveRadiance, fin, uNormal);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.16, .24, .27) * (1. + .5 * lipL), diffuseColor.rgb, pane), uNormal); roughnessFactor = mix(roughnessFactor, mix(.42, .06, pane), uNormal); }`); } });
const gCab = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 1.15, 1.25), glass, NGON), gTop = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.9, 0.3, 4, 1), paint, NGON),
  gBot = new THREE.InstancedMesh(new THREE.BoxGeometry(1.34, 0.36, 1.38), paint, NGON), gBelt = new THREE.InstancedMesh(new THREE.BoxGeometry(1.26, 0.1, 1.31), paint, NGON), gArm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.6, 1.5), steel, NGON);
for (const m of [gCab, gTop, gBot, gBelt, gArm]) { m.frustumCulled = false; scene.add(m); }

// ---------- what holds it up ----------
const base = new THREE.Group(); scene.add(base);
for (const z of [-1, 1]) for (const x of [-1, 1]) { base.add(tube(V3(x * 6.6, GROUND, z * 4.6), V3(0, 0, z * 2.3), 0.3, steel, 14, 0.24)); base.add(tube(V3(x * 6.6, GROUND, z * 4.6), V3(x * 2.1, GROUND * 0.68, z * 3.9), 0.1, steel, 8)); }
for (const z of [-1, 1]) for (const k of [0.3, 0.52, 0.74]) { const x = 6.6 * k, y = GROUND * k, zz = z * lerp(2.3, 4.6, k); base.add(tube(V3(-x, y, zz), V3(x, y, zz), 0.07, steel, 8)); }
for (const z of [-1, 1]) for (const [k0, k1] of [[0.3, 0.52], [0.52, 0.74], [0.74, 1]]) for (const sx of [-1, 1]) base.add(tube(V3(-sx * 6.6 * k0, GROUND * k0, z * lerp(2.3, 4.6, k0)), V3(sx * 6.6 * k1, GROUND * k1, z * lerp(2.3, 4.6, k1)), 0.045, steel, 6));
const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 1.7, 8), dark); deck.position.set(0, GROUND + 0.85, 0); base.add(deck);
const win = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.55), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.78, 0.34) })); win.position.set(0, GROUND + 1.05, 4.01); base.add(win);
const win2 = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.95, 0.85) })); win2.position.set(0, GROUND + 1.62, 4.01); base.add(win2);

// ---------- the tone arm, built as a crane: mast, pivot, counterweight, arm, a cherry cartridge and the needle in the groove ----------
const S = V3(5.6, 5.0, 0), PIV = V3(11.7, 8.4, 3.5);
{
  const arm = new THREE.Group(); scene.add(arm);
  const head = V3(S.x + 0.1, S.y + 0.06, 0.62), ax = new THREE.Vector3().subVectors(PIV, head).normalize();
  arm.add(tube(V3(PIV.x, GROUND, PIV.z), V3(PIV.x, PIV.y - 0.45, PIV.z), 0.36, steel, 14, 0.22));
  for (const y of [-9, -3.5, 2, 6.2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 20), steel); b.rotation.x = Math.PI / 2; b.position.set(PIV.x, y, PIV.z); arm.add(b); }
  const gim = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), chrome); gim.position.copy(PIV); arm.add(gim);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.1, 1.1, 20), dark); foot.position.set(PIV.x, GROUND + 0.55, PIV.z); arm.add(foot);
  const footLamp = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 6, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.95, 0.42) })); footLamp.rotation.x = Math.PI / 2; footLamp.position.set(PIV.x, GROUND + 1.12, PIV.z); arm.add(footLamp);
  arm.add(tube(head.clone().addScaledVector(ax, 0.2), PIV.clone().addScaledVector(ax, 1.5), 0.13, chrome, 14));
  arm.add(tube(PIV.clone().addScaledVector(ax, 1.4), PIV.clone().addScaledVector(ax, 2.5), 0.5, dark, 20));
  arm.add(tube(PIV.clone().addScaledVector(ax, 2.5), PIV.clone().addScaledVector(ax, 2.62), 0.5, chrome, 20));
  // the head: a chrome shell with two screws, a lacquered cherry cartridge under it, the cantilever and the needle
  const hd = new THREE.Group(); hd.position.set(S.x, S.y, 0); hd.rotation.z = Math.atan2(ax.y, ax.x); arm.add(hd);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); hd.add(m); return m; };
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0xb8142c, metalness: 0.15, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x24040a });
  part(new RoundedBoxGeometry(1.2, 0.56, 0.07, 3, 0.03), chrome, 0.12, 0, 0.6);
  part(new RoundedBoxGeometry(0.62, 0.42, 0.34, 4, 0.06), lacquer, -0.08, 0, 0.39);
  part(new RoundedBoxGeometry(0.2, 0.3, 0.16, 3, 0.03), dark, -0.3, 0, 0.2);
  for (const y of [-0.16, 0.16]) { const sc = part(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), dark, 0.06, y, 0.65); sc.rotation.x = Math.PI / 2; }
  const cant = tube(V3(-0.3, 0, 0.16), V3(0, 0, 0.035), 0.016, chrome, 8); hd.add(cant);
  const lift = tube(V3(0.5, -0.28, 0.6), V3(0.62, -0.72, 0.78), 0.03, chrome, 8); hd.add(lift);
  const tip = part(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 2.4) }), 0, 0, 0.022);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.25, 0.9) })); beacon.position.set(PIV.x, PIV.y + 0.62, PIV.z); arm.add(beacon);
}

// ---------- the ground: dark, pines in front, and a carpet of small lights out to the ridge ----------
const ground = new THREE.Mesh(new THREE.CircleGeometry(4200, 48), new THREE.MeshBasicMaterial({ color: 0x020409 })); ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND; scene.add(ground);
// finished: the ground is wet. It shows the scene again from below (kit.js, mirror), pulled into streaks by slow ripples, stronger the flatter you look
const MIR = mirror({ y: GROUND, scale: kit.FILM ? 0.5 : LIGHT ? 0.33 : 0.42 });
const wet = new THREE.Mesh(ground.geometry, new THREE.ShaderMaterial({ uniforms: { tM: { value: MIR.target.texture }, uM: { value: MIR.matrix }, uT: LK.uT },
  vertexShader: 'varying vec3 vW; varying vec4 vM; uniform mat4 uM; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vM = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: NOISE + /* glsl */`uniform sampler2D tM; uniform float uT; varying vec3 vW; varying vec4 vM;
    float hgt(vec2 p) { return n2(p * .55 + uT * vec2(.12, .2)) + .5 * n2(p * vec2(1.5, 1.2) - uT * vec2(.2, .13) + 7.) + .22 * n2(p * vec2(3.6, 2.9) + uT * .4); }
    void main() {
      vec3 v = vW - cameraPosition; float s = length(v), c = -v.y / s; vec2 p = vW.xz;
      float calm = 1. / (1. + s * .012), e = .12 + s * .002, h0 = hgt(p); vec2 g = vec2(hgt(p + vec2(e, 0.)) - h0, hgt(p + vec2(0., e)) - h0) / e * calm;
      float pool = smoothstep(.25, .62, n2(p * .11 + 3.) * .65 + n2(p * .37) * .35), rgh = mix(.055, .018, pool);
      vec2 uv = vM.xy / vM.w + vec2(g.x * .012, g.y * .03) * mix(1.5, 1., pool);
      vec3 r = vec3(0.); float w = 0.; for (int i = -3; i <= 3; i++) { float k = exp(-float(i * i) * .22); r += textureLod(tM, uv + vec2(0., float(i) * rgh * .33), pool > .5 ? 1. : 2.).rgb * k; w += k; }
      r = min(r / w, vec3(3.)); float F = mix(.2, .92, pow(1. - clamp(c, 0., 1.), 3.2)) * mix(.62, 1., pool);
      gl_FragColor = vec4(vec3(.0016, .003, .0055) + r * F * vec3(.86, .95, 1.), 1.); }` }));
wet.rotation.x = -Math.PI / 2; wet.position.y = GROUND; scene.add(wet); MIR.hide.push(wet, ground);
const flatWood = new THREE.Group(), wood = new THREE.Group(); scene.add(flatWood, wood);
{
  const N = 420, pines = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x030b09 }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(1, 1, 1), p = V3(0, 0, 0);
  for (let i = 0; i < N; i++) {
    let x, z; const k = Rn();
    if (k < 0.34) { x = (Rn() * 2 - 1) * 44; z = 30 + Rn() * 16; } else if (k < 0.5) { x = (12 + Rn() * 34) * (Rn() < 0.5 ? -1 : 1); z = 4 + Rn() * 26; } else if (k < 0.8) { const a = Rn() * 6.28318, rr = 22 + Rn() * 60; x = Math.cos(a) * rr; z = Math.sin(a) * rr; } else { x = (Rn() * 2 - 1) * 150; z = -40 - Rn() * 160; }
    if (Math.abs(x) < 9 && Math.abs(z) < 9) x += 14 * Math.sign(x || 1);
    if (Math.hypot(x - PIV.x, z - PIV.z) < 3) z += 6;
    const h = (k < 0.34 ? lerp(3, 6.4, (z - 30) / 16) : 3.4 + Rn() * 2.6) * (0.8 + 0.4 * Rn()); M.compose(p.set(x, GROUND, z), q, s.set(0.9 + Rn() * 0.6, h, 0.9 + Rn() * 0.6)); pines.setMatrixAt(i, M);
  }
  flatWood.add(pines);
}
// finished: spruces in groups on low banks to the sides and at the back, so the water in front of the wheel stays open
{
  const R2 = rng(41), pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), TI = 11, W = 9;
  for (let k = 0; k < TI; k++) { const f = k / TI, y0 = 0.07 + f * 0.8, y1 = y0 + 0.2 * (1 - f * 0.45), rr = Math.pow(1 - f, 0.85) * 0.98 + 0.05, ph = R2() * 6;
    for (let i = 0; i < W; i++) { const a = (i / W) * 6.28318 + ph, g = 6.28318 / W, r0 = rr * (0.72 + 0.42 * R2()), dr = 0.02 + 0.045 * R2(), P = (an, r, y) => [Math.cos(an) * r, y, Math.sin(an) * r];
      tri([0, Math.min(1, y1), 0], P(a + g * 0.62, rr * 0.4, y0 + 0.035), P(a, r0, y0 - dr)); tri([0, Math.min(1, y1), 0], P(a, r0, y0 - dr), P(a - g * 0.62, rr * 0.4, y0 + 0.035)); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color: 0x16382f, side: THREE.DoubleSide }), bank = new THREE.MeshLambertMaterial({ color: 0x101d1c }), at = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V3(1, 1, 1), p = V3(0, 0, 0);
  for (const [x, z, w, n] of [[-27, 17, 8, 13], [-19, 27, 4.5, 5], [27, 13, 8, 12], [21, 26, 4.5, 5], [-36, -6, 9, 12], [40, -12, 10, 14], [-24, -34, 9, 11], [20, -44, 10, 11], [-62, -40, 16, 16], [66, -52, 16, 16], [-8, -84, 14, 11], [44, -104, 20, 14], [-60, -120, 24, 16], [-20, -170, 26, 14], [96, -150, 30, 16], [4, -240, 40, 14]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 8, 0, 6.28318, 0, 1.5708), bank); b.position.set(x, GROUND - 0.05, z); b.scale.set(w * 1.15, 0.5 + w * 0.03, w * 0.55); wood.add(b);
    for (let i = 0; i < n; i++) { const a = R2() * 6.28318, r = Math.sqrt(R2()) * 0.85, k = 1 - r * r; at.push([x + Math.cos(a) * r * w, z + Math.sin(a) * r * w * 0.42, k * (0.35 + w * 0.02), (3 + R2() * 3.4) * (0.8 + w * 0.012)]); }
  }
  const im = new THREE.InstancedMesh(geo, mat, at.length); at.forEach(([x, z, y, h], i) => { q.setFromAxisAngle(UP, R2() * 6.28); im.setMatrixAt(i, M.compose(p.set(x, GROUND + y - 0.15, z), q, s.set(h * 0.25, h, h * 0.25))); });
  im.frustumCulled = false; wood.add(im);
}
const lightsMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 1000 }, uGain: { value: 1 } },
  vertexShader: `attribute float aSeed, aSize; attribute vec3 aCol; uniform float uT, uPx, uGain; varying vec3 vC;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      float tw = .72 + .28 * sin(uT * (1.2 + 4.5 * fract(aSeed * 7.13)) + aSeed * 50.), s = aSize * uPx / -mv.z;
      gl_PointSize = max(s, 1.5); vC = aCol * tw * uGain * min(1., s * s / 2.25) * exp(mv.z / 1500.); }`,
  fragmentShader: 'varying vec3 vC; void main() { float a = smoothstep(.5, .12, length(gl_PointCoord - .5)); gl_FragColor = vec4(vC * a, 1.); }' });
{
  const pos = [], col = [], seed = [], sz = [], PAL = [[1, 0.62, 0.26], [1, 0.8, 0.52], [1, 0.48, 0.16], [0.2, 0.95, 0.85], [1, 0.25, 0.6], [0.8, 0.9, 1]];
  const g = () => (Rn() + Rn() + Rn() - 1.5) / 1.5;
  const put = (x, z, big = 1) => { const k = Rn(), c = PAL[k < 0.42 ? 0 : k < 0.68 ? 1 : k < 0.84 ? 2 : k < 0.91 ? 3 : k < 0.96 ? 4 : 5], b = (1.1 + Rn() * 1.5) * big;
    pos.push(x, GROUND + 0.3, z); col.push(c[0] * b, c[1] * b, c[2] * b); seed.push(Rn()); sz.push((0.16 + Rn() * 0.2) * big); };
  // the park round the wheel: paths as strings of lamps, and stalls as clumps
  for (let i = 0; i < 26; i++) { const a0 = Rn() * 6.28318, r0 = 16 + Rn() * 30, a1 = a0 + (Rn() - 0.5) * 2.2, r1 = r0 + 20 + Rn() * 90, n = 16 + Math.floor(Rn() * 26), bend = (Rn() - 0.5) * 30;
    for (let j = 0; j < n; j++) { const k = j / (n - 1), a = lerp(a0, a1, k), rr = lerp(r0, r1, k) + Math.sin(k * 3.14159) * bend; put(Math.cos(a) * rr + g() * 0.4, Math.sin(a) * rr + g() * 0.4, 0.9); } }
  for (let i = 0; i < 46; i++) { const a = Rn() * 6.28318, rr = 20 + Rn() * 120, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, n = 8 + Math.floor(Rn() * 22), sp = 1.5 + Rn() * 5; for (let j = 0; j < n; j++) put(cx + g() * sp, cz + g() * sp, 1); }
  // the lawn in front of the wheel, where the camera ends up looking down: rows of lamps and a scatter
  for (let i = 0; i < 9; i++) { const z = 9 + i * 4.6, n = 40; for (let j = 0; j < n; j++) { const x = (j / (n - 1) * 2 - 1) * (30 + i * 3.5); if (Math.abs(x) < 8 && z < 14) continue; put(x + g() * 0.5, z + Math.sin(x * 0.2 + i) * 1.6 + g() * 0.4, 0.75); } }
  for (let i = 0; i < 900; i++) put((Rn() * 2 - 1) * 70, -6 + Rn() * 44, 0.62);
  for (let i = 0; i < 70; i++) { const cx = (Rn() * 2 - 1) * 80, cz = -40 + Rn() * 74, n = 10 + Math.floor(Rn() * 24), sp = 1 + Rn() * 3.5; if (Math.abs(cx) < 8 && Math.abs(cz) < 7) continue; for (let j = 0; j < n; j++) put(cx + g() * sp, cz + g() * sp, 0.8); }
  // the town: clusters thinning out to the ridge, with a dark lake to the right
  for (let i = 0; i < 260; i++) { const a = Rn() * 6.28318, rr = 130 + Math.pow(Rn(), 1.7) * 2300, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, n = 24 + Math.floor(Rn() * 50), sp = 20 + Rn() * 90;
    for (let j = 0; j < n; j++) { const x = cx + g() * sp, z = cz + g() * sp * 1.6; if (Math.pow((x - 420) / 300, 2) + Math.pow((z + 560) / 200, 2) < 1) continue; put(x, z, 1 + Math.hypot(x, z) / 520); } }
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.28318; put(420 + Math.cos(a) * 304 + g() * 5, -560 + Math.sin(a) * 204 + g() * 5, 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
  const pts = new THREE.Points(geo, lightsMat); pts.frustumCulled = false; scene.add(pts);
}

// ---------- the finished look ----------
scene.traverse((m) => { if (m.isMesh && (m.material.isMeshStandardMaterial || m.material === vinyl || m.material === labelMat)) { m.receiveShadow = true; m.castShadow = m.material !== labelMat && !m.userData.thin; } });
const hazeU = { uT: LK.uT, uRim: LK.uRim, uAur: skyMat.uniforms.uAur, uBase: { value: 1 } };
const haze = { uniforms: hazeU, glsl: NOISE + /* glsl */`
  uniform float uT, uAur, uBase; uniform vec3 uRim;
  const float G = ${GROUND.toFixed(2)}, HH = 8.;
  // the light a lamp at p leaves in the air along the ray (the exact integral of 1 / distance squared)
  float beam(vec3 o, vec3 d, float s, vec3 p, float soft) { vec3 q = p - o; float t = dot(q, d), h = sqrt(max(dot(q, q) - t * t, 0.) + soft); return (atan((s - t) / h) + atan(t / h)) / h; }
  vec4 haze(vec3 o, vec3 d, float s, bool sky, float j) {
    if (sky) s = 5000.;
    float a = max(o.y - G, 0.) / HH, b = d.y / HH, bs = max(b * s, -a), col = exp(-a) * (abs(bs) < 1e-3 ? s : (1. - exp(-bs)) / b);           // how much low-lying mist the ray goes through
    float nz = 0.; for (int i = 0; i < 4; i++) { vec3 p = o + d * min(s, 110.) * (float(i) + .3 + .7 * j) / 4.; nz += n2(p.xz * .07 + vec2(uT * .1, p.y * .16)) * .65 + n2(p.xz * .21 + vec2(p.y * .4, -uT * .16)) * .35; } nz *= .25;
    float T = exp(-col * .0042 * (.35 + 1.3 * nz) - min(s, 1600.) * .00016), up = clamp(d.y * 2.2 + .25, 0., 1.);
    vec3 air = mix(vec3(.012, .026, .04), vec3(.004, .034, .036), up) + vec3(.004, .05, .036) * uAur * (.4 + .6 * up) + vec3(.016, .04, .052) * exp(-abs(d.y + .01) * 14.);
    vec3 c = air * (1. - T);
    vec3 ring = vec3(0.); for (int i = 0; i < 10; i++) { float t = float(i) * .628318 + .3; ring += beam(o, d, s, vec3(cos(t), sin(t), 0.) * ${(R * 1.09).toFixed(2)}, 1.6); }
    c += ring * uRim * .0011 * (.3 + 1.4 * nz) + vec3(1., .56, .22) * uBase * (.011 * beam(o, d, s, vec3(0., G + 1.6, 5.), .8) + .004 * beam(o, d, s, vec3(${(11.7).toFixed(1)}, G + 1.2, 3.5), .5)) * (.4 + 1.2 * nz) + vec3(1., .1, .35) * .0035 * beam(o, d, s, vec3(11.7, 9., 3.5), .3);
    return vec4(c, T); }` };
const fx = { ao: { radius: 1.3, intensity: 1.1, tint: [0.02, 0.05, 0.06] }, haze, mirror: MIR };
function look(l) {
  moon.shadow.intensity = l.shadow ? 1 : 0; wet.visible = wood.visible = l.reflect; ground.visible = flatWood.visible = !l.reflect;
  LK.uNormal.value = l.normal ? 1 : 0; LK.uSpill.value = l.spill ? 1 : 0; LK.uCaus.value = l.caustic ? 1 : 0;
  for (const m of [steel, dark, paint]) m.normalScale.setScalar(l.normal ? 0.26 : 0);
  for (const m of [steel, dark, paint, glass]) m.userData.u.uRough.value = l.rough ? 1 : 0;
  for (const m of [vinyl, labelMat]) m.uniforms.uRough.value = l.rough ? 1 : 0;
}

// ---------- timeline ----------
const W_FULL = (2 * Math.PI) / beat(4);                                  // one turn a bar: 31 turns a minute, close to a real 33
const spun = (t) => { const x = clamp(t / T.full); return T.full * (x * x * x - x * x * x * x / 2) + Math.max(0, t - T.full); };   // the integral of a smooth spin-up
const recAngle = (t) => -W_FULL * spun(t);
const wheelAngle = (t) => 0.13 + (2 * Math.PI / beat(56)) * t;
const inBreak = (t) => t >= T.wide && t < T.drop;
const kick = (t) => (t < T.kick || inBreak(t) ? 0 : Math.exp(-((t / B) % 1) * 5));
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), Q45 = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 4), P3 = V3(0, 0, 0), ONE = V3(1, 1, 1), tgt = V3(0, 0, 0), HUB = V3(0, 0, 0), col = new THREE.Color();

function update(t, v) {
  const f = frameOf(v), k = kick(t), after = clamp((t - T.drop) / 0.12);
  disc.rotation.z = recAngle(t);
  const wa = wheelAngle(t); ring.rotation.z = wa;
  for (let i = 0; i < NGON; i++) {
    const a = wa + (i / NGON) * 6.28318, x = RP * Math.cos(a), y = RP * Math.sin(a);
    gCab.setMatrixAt(i, M4.compose(P3.set(x, y - 1.2, 0), Q0, ONE)); gBelt.setMatrixAt(i, M4.compose(P3.set(x, y - 1.3, 0), Q0, ONE));
    gTop.setMatrixAt(i, M4.compose(P3.set(x, y - 0.5, 0), Q45, ONE)); gBot.setMatrixAt(i, M4.compose(P3.set(x, y - 1.9, 0), Q0, ONE)); gArm.setMatrixAt(i, M4.compose(P3.set(x, y - 0.15, 0), Q0, ONE));
  }
  for (const m of [gCab, gTop, gBot, gBelt, gArm]) m.instanceMatrix.needsUpdate = true;
  // rim lights: a warm base, a hit on every kick, a bright spot that runs round once a bar; in the roll they strobe odd and even
  const chase = ((t / beat(4)) % 1) * NB, roll = t >= T.roll && t < T.drop, sixteenth = Math.floor(t / (B / 4)), hush = t >= T.wide && t < T.roll ? 0.45 + 0.15 * Math.sin((t - T.wide) * 6.5) : 1;
  for (let i = 0; i < NB * 2; i++) {
    const j = i % NB; let d = Math.abs(j - chase); d = Math.min(d, NB - d);
    let b = (0.85 + 1.3 * k + 1.7 * Math.exp(-d * d / 18)) * hush;
    if (roll) b = (sixteenth + j) % 2 ? 2.4 : 0.3;
    b *= 1 + 2.5 * Math.exp(-Math.max(0, t - T.drop) * 5) * after; b *= lerp(1, 0.75, after);
    bulbs.setColorAt(i, col.setRGB(b, b * 0.82, b * 0.55));
  }
  bulbs.instanceColor.needsUpdate = true; LK.uT.value = t;
  { const b = (0.85 + 1.3 * k + 0.35) * hush * (roll ? 1.1 : 1) * (1 + 2.5 * Math.exp(-Math.max(0, t - T.drop) * 5) * after) * lerp(1, 0.75, after); LK.uRim.value.setRGB(b, b * 0.7, b * 0.36); hazeU.uBase.value = 1 + 0.3 * k; }
  glass.emissiveIntensity = 0.9 + 0.5 * k + (roll ? 0.35 : 0);
  vinyl.uniforms.uGain.value = labelMat.uniforms.uGain.value = (0.92 + 0.28 * k) * (roll ? 0.92 + 0.16 * (sixteenth % 2) : 1) * (1 + 1.2 * Math.exp(-Math.max(0, t - T.drop) * 6) * after);
  skyMat.uniforms.uT.value = t;
  skyMat.uniforms.uAur.value = 0.7 + 0.3 * smooth(t / T.wide) + 0.5 * smooth((t - T.wide) / (T.drop - T.wide)) * (1 - after) + (0.9 * Math.exp(-Math.max(0, t - T.drop) * 2.2) + 0.25) * after;
  lightsMat.uniforms.uT.value = t; lightsMat.uniforms.uGain.value = 1 + 0.35 * k;

  // camera: on the needle, then back and round to the front in one move; after that it only leans in
  const kk = smoother(Math.pow(clamp(t / T.wide), 1.15)), kt = smooth(kk * 1.35), late = Math.max(0, t - T.wide);
  tgt.lerpVectors(S, HUB, kt); tgt.y += f.y * kt;
  const dist = Math.exp(lerp(Math.log(2.7), Math.log(f.D), kk)) * (1 - 0.05 * late / (DUR - T.wide) - 0.03 * out4((t - T.drop) / 0.5));
  const yaw = rad(-64 * (1 - smooth(kk)) + 15 * Math.sin(Math.PI * kk) * kk + 2.5 * Math.sin(late * 0.55)), pitch = rad(-9 * (1 - smooth(kk)) + 7 * Math.sin(Math.PI * kk));
  camera.position.set(tgt.x + dist * Math.sin(yaw) * Math.cos(pitch), tgt.y + dist * Math.sin(pitch), tgt.z + dist * Math.cos(yaw) * Math.cos(pitch));
  camera.fov = lerp(54, 40, smooth(kk)); camera.up.set(0, 1, 0); camera.lookAt(tgt); camera.updateProjectionMatrix();
  v.target.copy(tgt);
  lightsMat.uniforms.uPx.value = v.px / (2 * Math.tan(rad(camera.fov / 2)));
}

kit.start({
  update, look, fx, still: beat(9.5), hits: [T.kick, T.full, T.wide, T.roll, T.drop, T.place, T.cta],
  probe: (t) => { update(t, view); return { t, cam: camera.position.toArray(), record: recAngle(t), wheel: wheelAngle(t), kick: kick(t), logo: t >= T.drop ? 1 : 0 }; },
  // the score: the needle and the tops alone while we are on the grooves, the kick when the camera lets go, a break as the wheel
  // fills the frame, a roll, and the drop on the sign
  score: (k, H) => {
    k.air(0, DUR, 0.5);
    for (let i = 0; i < 26; i++) k.spark(0.05 + k.R() * (T.kick - 0.1), 0.12 + k.R() * 0.12, 0.03, k.R() * 2 - 1);      // dust in the groove
    k.tap(0.02, 0.6); k.whoosh(0.05, T.full, 0.3, 1, -0.2);                                                         // the needle lands, the record winds up
    H.groove(k, { from: 0, to: beat(20), breaks: [[0, T.kick], [T.wide, T.drop]] });
    k.chord(T.wide, ['F3', 'A3', 'C4', 'E4'], T.drop - T.wide + 0.6, 0.5);
    k.riser(T.wide, T.drop, 0.45); H.roll(k, T.roll, T.drop, 0.55);
    H.drop(k, T.drop); k.thunk(T.drop, 0.7); k.chord(T.drop, ['C3', 'G3', 'E4', 'B4'], DUR - T.drop, 0.5);
    ['C5', 'E5', 'G5', 'B5'].forEach((n, i) => k.ping(T.drop + 0.2 + i * 0.075, n, 0.28, -0.3 + i * 0.2));
    k.tap(T.place, 0.5); k.tap(T.cta, 0.65);
  },
});
