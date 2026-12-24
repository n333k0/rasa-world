// Thrill City logo for the 3D sites (v1, v2, v3). There is one logo and it is an image: it is never rebuilt in 3D.
import * as THREE from 'three';

// The one Thrill City logo (brand/logo/thrill-city.png, owner's rule 2026-12-24): the real image on a plane, never
// redrawn or recoloured. `root` goes in its own scene, drawn after the post chain so bloom and tone mapping cannot
// change its colours; `glow` is the logo's own light, blurred (made from the file), and goes in the main scene behind it.
export async function buildLogoImage(base, o = {}) {
  const L = new THREE.TextureLoader();
  const [map, glowMap] = await Promise.all([L.loadAsync(base + 'brand/logo/thrill-city.webp'), L.loadAsync(base + 'brand/logo/thrill-city-glow.jpg')]);
  map.colorSpace = glowMap.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const W = 7.6, H = W * 1076 / 1322;
  const root = new THREE.Group();
  // o.shade (0 to 1): a soft dark shadow behind the logo, for a scene whose sky is light. "CITY" is cream and needs dark behind it;
  // the logo itself is never changed.
  if (o.shade) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(7,6,13,${o.shade})`); g.addColorStop(0.5, `rgba(7,6,13,${o.shade * 0.72})`); g.addColorStop(1, 'rgba(7,6,13,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.75, H * 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, toneMapped: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    shade.position.y = -H * 0.1; shade.renderOrder = 1; root.add(shade);
  }
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  mark.renderOrder = 2; root.add(mark);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0.55, side: THREE.DoubleSide }));
  glow.renderOrder = 998;
  root.userData = {
    size: new THREE.Vector3(W, H, 0), glow, glowBase: 0.5, uniforms: { uGlow: { value: 0.5 } }, materials: {},
    update(t) { glow.material.opacity = 0.5 + Math.sin(t * 2.1) * 0.05; },
    /** copy the logo's place onto the glow (call after positioning the logo) */
    sync() { glow.position.copy(root.position); glow.quaternion.copy(root.quaternion); glow.scale.copy(root.scale); glow.visible = root.visible; },
  };
  return root;
}
