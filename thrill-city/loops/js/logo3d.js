// The 3D logo on a small stage, shared by the ride, the chrome spin and the drop.
// The logo itself comes from ../js/logo.js (buildLogo); nothing here redraws it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildLogo } from '../../js/logo.js';
import { frameFn } from '../../js/track.js';
import { FIXED, Q } from './kit.js';
export { THREE, frameFn };

export const INK = 0x07060d;

// look: 'pink' is the site's own studio room with cyan, magenta and warm panels; 'chrome' is a dark studio with strip lights
function envScene(look) {
  if (look !== 'chrome') {
    const s = new RoomEnvironment();
    const panel = (c, p, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    panel(new THREE.Color(0x2fd8ff).multiplyScalar(6), [-6, 8, 4], [10, 6]);
    panel(new THREE.Color(0xff2f9a).multiplyScalar(5), [8, 2, -2], [6, 8]);
    panel(new THREE.Color(0xffe2b0).multiplyScalar(4), [0, -6, 6], [12, 3]);
    return s;
  }
  const s = new THREE.Scene();
  // a bright ceiling, a dark horizon line and a warm floor: the three bands are what make metal read as liquid chrome
  const dome = new THREE.SphereGeometry(40, 48, 32), col = [], c = new THREE.Color();
  const stops = [[-1, 0x2a0f24, 1.0], [-0.45, 0xff6fae, 1.5], [-0.16, 0x3a1030, 0.6], [-0.04, 0x07060d, 0.25], [0.06, 0x120c1e, 0.5], [0.2, 0xcdb7ff, 1.6], [0.5, 0xffffff, 2.6], [1, 0xeadcff, 1.5]];
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const y = dome.attributes.position.getY(i) / 40; let j = 0; while (j < stops.length - 2 && y > stops[j + 1][0]) j++;
    const A = stops[j], B = stops[j + 1], k = Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0])));
    c.set(A[1]).multiplyScalar(A[2]).lerp(new THREE.Color(B[1]).multiplyScalar(B[2]), k); col.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const box = (c, k, p, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  box(0xffffff, 10, [0, 16, 8], [26, 6]);       // overhead softbox
  box(0xffffff, 9, [-18, 3, 10], [3, 22]);      // tall strip, left
  box(0xffffff, 8, [18, 5, 8], [2.4, 24]);      // tall strip, right
  box(0xff3f92, 8, [14, -2, -14], [10, 12]);    // pink kick from behind
  box(0x2fd6e6, 6, [-15, -3, -12], [9, 11]);    // teal kick
  box(0xffb24a, 5, [0, -14, 10], [18, 4]);      // warm floor bounce
  box(0xffffff, 8, [-6, 2, 24], [1.6, 20]);     // strips behind the camera: the highlights that travel
  box(0xffffff, 8, [8, -1, 24], [1.2, 22]);
  box(0x07060d, 1, [3, 9, 22], [9, 2.2]);       // black flags: dark lines inside the bright ceiling
  box(0x07060d, 1, [-12, 11, 14], [2, 9]);
  return s;
}

export async function makeStage({ canvas, look = 'pink', alpha = false, fov = 30 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !Q.has('noaa'), alpha, premultipliedAlpha: true, preserveDrawingBuffer: FIXED, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(INK, alpha ? 0 : 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 400);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(envScene(look), look === 'chrome' ? 0.012 : 0.03).texture;
  scene.add(new THREE.HemisphereLight(0x8a7cff, 0x050a12, 0.9));
  const key = new THREE.DirectionalLight(0xbfe6ff, 1.6); key.position.set(-6, 12, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3f92, 1.1); rim.position.set(8, 2, 6); scene.add(rim);

  const logo = await buildLogo('../', envMap);
  scene.add(logo);
  const group = logo.children[0];
  const [thrill, city, hat, cart] = group.children;
  const strands = Object.fromEntries(hat.children.map((m) => [m.name, m]));
  const size = logo.userData.size;

  const st = { renderer, scene, camera, envMap, logo, group, thrill, city, hat, cart, strands, size, W: 0, H: 0, aspect: 1 };
  st.resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(FIXED ? 1 : Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    st.W = w; st.H = h; st.aspect = w / h; camera.aspect = st.aspect; camera.updateProjectionMatrix();
  };
  // distance at which the logo fills `fill` of the frame width (or of the height when the frame is wide)
  st.fitDist = (fill = 0.8, fillH = 0.62) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(size.x / (fill * 2 * tan * st.aspect), size.y / (fillH * 2 * tan));
  };
  st.resize();
  return st;
}

// soft round glow as a texture, for sprites
export function glowTex(stops = [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
