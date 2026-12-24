// "Chrome spin": the 3D logo in liquid chrome, one full turn on its vertical axis per loop, studio lights sliding over it.
// chrome-spin-alpha.html runs the same scene with no background, for laying over video.
import { makeStage, THREE, glowTex } from './logo3d.js';
import { play, TAU } from './kit.js';

const DUR = 6;
const ALPHA = document.documentElement.classList.contains('alpha');
const st = await makeStage({ canvas: document.getElementById('c'), look: 'chrome', alpha: ALPHA });
const { scene, camera, renderer, logo, thrill, city, hat, cart, envMap } = st;
renderer.toneMappingExposure = 0.92;
cart.visible = false;

const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf6eef6, metalness: 1, roughness: 0.05, envMap, envMapIntensity: 1.0, clearcoat: 1, clearcoatRoughness: 0.02 });
const chromeFine = chrome.clone(); chromeFine.roughness = 0.12;          // the small rails and ties keep a little softness so they do not sparkle
thrill.material = chrome; city.material = chrome;
hat.traverse((o) => { if (o.isMesh) o.material = chromeFine; });
const mats = [chrome, chromeFine];
scene.children.filter((o) => o.isLight).forEach((l) => (l.intensity *= 0.25)); // chrome is lit by its room

let back = [];
if (!ALPHA) back = [[0xff3f92, 0.2, 13, -1.6], [0x2fd6e6, 0.13, 12, 1.8], [0xb56bff, 0.16, 17, 0]].map(([c, o, s, x]) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]), color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  sp.scale.setScalar(s); sp.position.set(x, 0, -6); sp.userData.x = x; sp.renderOrder = -5; scene.add(sp); return sp;
});

function draw(t) {
  const k = t / DUR, tall = st.aspect < 0.8;
  // one clean turn: it only ever goes forward, a little slower while it faces you so the name can be read
  logo.rotation.y = TAU * k - 0.5 * Math.sin(TAU * k);
  // the room turns the other way, so the strip lights keep travelling across the chrome
  mats.forEach((m) => m.envMapRotation.set(0.18 * Math.sin(TAU * k), -TAU * k, 0));
  const d = st.fitDist(tall ? 0.9 : 0.82, 0.64);
  camera.position.set(0, 0.6, d); camera.lookAt(0, 0, 0);
  back.forEach((s, i) => s.position.set(s.userData.x + Math.cos(TAU * k + i * 2.1) * 1.6, Math.sin(TAU * k + i * 2.1) * 1.1, -6));
  renderer.render(scene, camera);
}
play({ dur: DUR, draw, onResize: st.resize });
