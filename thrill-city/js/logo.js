// Thrill City logo in real 3D.
// "Thrill" and "CITY" are inflated from the flyer's own letterforms (tools/inflate.py -> assets/logo.bin),
// the hat is rebuilt as a gold coaster-track curve traced from the flyer, so a cart can ride it.
import * as THREE from 'three';
import { buildTrack, frameFn } from './track.js';

// flyer crop px -> logo units (same transform as tools/inflate.py)
const P = (x, y, z = 0) => new THREE.Vector3((x - 360) / 100, -(y - 330) / 100, z);

// Hat strands traced on the flyer (crop coords) with depth added so the crown sits back and the brim comes forward.
const HAT = {
  // T crossbar tip -> rising pink strand -> hook at the top right
  hook: [[332,263,.06],[400,243,.0],[470,218,-.06],[530,190,-.1],[575,160,-.12],[605,126,-.12],[625,110,-.1],[640,121,-.05],[644,144,.0],[636,166,.05]],
  // under the T swash, round the left brim tip, up the crown, over the top and down its right side
  crown: [[45,389,.12],[100,384,.18],[160,368,.2],[203,340,.18],[214,306,.1],[196,284,.1],[160,272,.16],[110,256,.24],[76,238,.3],[62,220,.3],[80,206,.2],[118,197,.06],[152,178,-.12],[170,145,-.3],[183,100,-.5],[203,57,-.66],[240,28,-.78],[295,14,-.84],[355,13,-.84],[405,23,-.78],[445,47,-.66],[475,80,-.5],[498,117,-.34],[513,152,-.2],[522,178,-.1]],
  // crease from the crown top, sweeping into the right brim and wrapping down behind the last "l"
  brim: [[300,17,-.8],[268,33,-.68],[250,62,-.52],[243,100,-.36],[250,140,-.2],[268,172,-.04],[300,198,.1],[345,214,.2],[400,224,.28],[470,229,.32],[545,238,.34],[615,253,.3],[665,274,.2],[690,302,.06],[697,332,-.06],[686,362,-.16],[656,391,-.22],[624,406,-.24]],
};

function glowLetters(mat, uniforms) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGlow = uniforms.uGlow;
    s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float tc = clamp(normal.z, 0.0, 1.0);
       float core = pow(tc, 3.0);
       float core2 = pow(tc, 4.0);
       totalEmissiveRadiance += mix(vec3(0.75, 0.04, 0.32), vec3(1.0, 0.9, 0.95), core2) * uGlow * (0.06 + 1.25 * core);`
    );
  };
}

export async function buildLogo(base, envMap) {
  const [meta, buf] = await Promise.all([
    fetch(base + 'assets/logo.json').then((r) => r.json()),
    fetch(base + 'assets/logo.bin').then((r) => r.arrayBuffer()),
  ]);
  const geo = (k) => {
    const m = meta[k];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, m.pos[0], m.pos[1] * 3), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, m.idx[0], m.idx[1]), 1));
    g.computeVertexNormals();
    return g;
  };
  const uniforms = { uGlow: { value: 0.55 } };
  const pink = new THREE.MeshPhysicalMaterial({
    color: 0xe0407e, metalness: 0.4, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04,
    envMap, envMapIntensity: 1.5,
  });
  glowLetters(pink, uniforms);
  const cream = new THREE.MeshPhysicalMaterial({
    color: 0xfff0d2, metalness: 0.35, roughness: 0.28, clearcoat: 0.6, envMap, envMapIntensity: 1.2,
    emissive: 0xffdcae, emissiveIntensity: 0.35,
  });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe0ad62, metalness: 1, roughness: 0.2, envMap, envMapIntensity: 2.0, clearcoat: 0.4 });
  const goldDark = new THREE.MeshPhysicalMaterial({ color: 0x8a5a24, metalness: 1, roughness: 0.35, envMap, envMapIntensity: 1.4 });
  const pinkRail = new THREE.MeshPhysicalMaterial({ color: 0xff8fc6, metalness: 0.8, roughness: 0.16, envMap, envMapIntensity: 1.8, emissive: 0x5a0830, emissiveIntensity: 0.6 });

  [pink, cream, gold, goldDark, pinkRail].forEach((m) => (m.fog = false));
  const group = new THREE.Group();
  const thrill = new THREE.Mesh(geo('thrill'), pink);
  const city = new THREE.Mesh(geo('city'), cream);
  city.position.z = 0.04;
  group.add(thrill, city);

  // hat strands as mini coaster track: two rails + ties, ladder facing the viewer like the flyer
  const hatGroup = new THREE.Group();
  const facing = () => new THREE.Vector3(0, 0, 1);
  for (const [k, pts] of Object.entries(HAT)) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => P(x, y, z)), false, 'centripetal', 0.5);
    const fr = frameFn(curve, facing);
    const t = buildTrack(curve, fr, {
      samples: 300, gauge: 0.048, railR: 0.017, railMat: k === 'hook' ? pinkRail : gold,
      tieEvery: 0.03, tieSize: [0.014, 0.012, 0.11], tieMat: k === 'hook' ? pinkRail : goldDark,
      spineR: 0.024, spineMat: k === 'hook' ? pinkRail : goldDark,
    });
    t.userData.curve = curve;
    t.userData.frames = fr;
    t.name = k;
    hatGroup.add(t);
  }
  group.add(hatGroup);

  // tiny cart riding the hat brim, the logo is a ride too
  const cart = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.07, 4, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xff5fb0, emissiveIntensity: 2.2, roughness: 0.3, fog: false }));
  cart.rotation.z = Math.PI / 2;
  const cartWrap = new THREE.Group();
  cartWrap.add(cart);
  group.add(cartWrap);
  const brim = hatGroup.getObjectByName('crown');

  // centre the mark
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  group.children.forEach((ch) => ch.position.sub(new THREE.Vector3(c.x, c.y, 0)));
  const size = box.getSize(new THREE.Vector3());

  const root = new THREE.Group();
  root.add(group);
  root.userData = {
    size, uniforms, materials: { pink, cream, gold },
    update(t) {
      const u = (t * 0.07) % 1;
      const f = brim.userData.frames(u);
      cartWrap.position.copy(f.P).add(f.N.clone().multiplyScalar(0.04)).add(hatGroup.position);
      cartWrap.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), f.T);
      uniforms.uGlow.value = 0.52 + Math.sin(t * 2.1) * 0.05;
    },
  };
  return root;
}
