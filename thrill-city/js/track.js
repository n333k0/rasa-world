// Coaster track helpers shared by the logo hat and the park ride.
import * as THREE from 'three';

// Frame along a curve: N is the "up" field projected off the tangent, so loops and flat runs both read right.
export function frameFn(curve, upFn, n = 1200) {
  const table = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const P = curve.getPointAt(u);
    const T = curve.getTangentAt(u).normalize();
    const D = upFn(P, u);
    const N = D.clone().sub(T.clone().multiplyScalar(D.dot(T))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    table.push({ P, T, N, B });
  }
  return (u) => {
    u = curve.closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
    const x = u * n, i = Math.floor(x), f = x - i;
    const a = table[i], b = table[Math.min(n, i + 1)];
    return {
      P: a.P.clone().lerp(b.P, f),
      T: a.T.clone().lerp(b.T, f).normalize(),
      N: a.N.clone().lerp(b.N, f).normalize(),
      B: a.B.clone().lerp(b.B, f).normalize(),
    };
  };
}

function offsetCurve(fr, samples, closed, off) {
  const pts = [];
  const last = closed ? samples - 1 : samples;
  for (let i = 0; i <= last; i++) {
    const f = fr(i / samples);
    pts.push(f.P.clone().add(f.B.clone().multiplyScalar(off[0])).add(f.N.clone().multiplyScalar(off[1])));
  }
  return new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
}

export function buildTrack(curve, fr, o) {
  const g = new THREE.Group();
  const closed = curve.closed;
  const seg = o.samples;
  const radial = o.radial || 8;
  // rails
  for (const s of [-1, 1]) {
    const c = offsetCurve(fr, seg, closed, [s * o.gauge, 0]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, seg * 2, o.railR, radial, closed), o.railMat));
    if (o.neonMat) {
      const cn = offsetCurve(fr, seg, closed, [s * o.gauge, o.railR * 1.05]);
      const neon = new THREE.Mesh(new THREE.TubeGeometry(cn, seg * 2, o.neonR || o.railR * 0.42, 6, closed), o.neonMat);
      neon.userData.neon = true;
      g.add(neon);
    }
  }
  // spine under the ties
  if (o.spineR) {
    const c = offsetCurve(fr, seg, closed, [0, -(o.spineDrop ?? o.railR * 1.2)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, seg * 2, o.spineR, radial, closed), o.spineMat));
  }
  // ties
  const len = curve.getLength();
  const count = Math.floor(len / o.tieEvery);
  const tie = new THREE.InstancedMesh(new THREE.BoxGeometry(o.tieSize[0], o.tieSize[1], o.tieSize[2]), o.tieMat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), basis = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const f = fr((i + 0.5) / count);
    basis.makeBasis(f.T, f.N, f.B);
    q.setFromRotationMatrix(basis);
    m.compose(f.P.clone().add(f.N.clone().multiplyScalar(-o.railR * 0.6)), q, new THREE.Vector3(1, 1, 1));
    tie.setMatrixAt(i, m);
  }
  g.add(tie);
  return g;
}
