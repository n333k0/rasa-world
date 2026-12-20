// Thrill City v2: coaster layouts drawn with a "turtle" (lift, drop, turn, loop, corkscrew, helix),
// framed with a rotation-minimising frame so loops, corkscrews and flat turns all read right.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export class Turtle {
  constructor(x = 0, y = 0, z = 0, yaw = 0) { this.p = new THREE.Vector3(x, y, z); this.yaw = yaw; this.pts = [this.p.clone()]; this.marks = {}; }
  get dir() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  get right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  mark(k) { this.marks[k] = this.pts.length - 1; return this; }
  push(v) { this.pts.push(v.clone()); this.p.copy(v); }
  // straight run with a height change, eased so slopes start and end flat
  run(L, dy = 0, n = 0, curve = 'ease') {
    n = n || Math.max(2, Math.ceil(L / 2)); const a = this.p.clone(), d = this.dir;
    for (let i = 1; i <= n; i++) { const t = i / n; const e = curve === 'ease' ? t * t * (3 - 2 * t) : curve === 'in' ? t * t : curve === 'out' ? 1 - (1 - t) * (1 - t) : t; this.push(a.clone().addScaledVector(d, L * t).add(new THREE.Vector3(0, dy * e, 0))); }
    return this;
  }
  // lift hill: flat-ish start, steady climb, rounded crest
  lift(L, H) { return this.run(L * 0.15, 0, 3).run(L * 0.75, H * 0.96, 0, 'lin').run(L * 0.1, H * 0.04, 3, 'out'); }
  // drop: steep, rounded at the top and the bottom
  drop(L, H) { const a = this.p.clone(), d = this.dir; const n = Math.max(8, Math.ceil(L / 1.2)); for (let i = 1; i <= n; i++) { const t = i / n; const e = 0.5 - 0.5 * Math.cos(Math.PI * t); this.push(a.clone().addScaledVector(d, L * t).add(new THREE.Vector3(0, -H * e, 0))); } return this; }
  // airtime hill (up and down), the classic camelback
  hill(L, H) { const a = this.p.clone(), d = this.dir; const n = Math.max(8, Math.ceil(L / 1.5)); for (let i = 1; i <= n; i++) { const t = i / n; this.push(a.clone().addScaledVector(d, L * t).add(new THREE.Vector3(0, H * Math.sin(Math.PI * t), 0))); } return this; }
  // flat or sloped turn; ang > 0 turns left
  turn(R, ang, dy = 0) {
    const n = Math.max(6, Math.ceil(Math.abs(ang) * R / 1.6)); const s = Math.sign(ang);
    const c = this.p.clone().addScaledVector(this.right, -s * R); const y0 = this.p.y; const yaw0 = this.yaw;
    for (let i = 1; i <= n; i++) {
      const t = i / n; const yaw = yaw0 + ang * t;
      const r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const v = c.clone().addScaledVector(r, s * R); v.y = y0 + dy * (t * t * (3 - 2 * t)); this.push(v);
    }
    this.yaw = yaw0 + ang; return this;
  }
  helix(R, turns, dy) { return this.turn(R, turns * Math.PI * 2, dy); }
  // vertical loop with a sideways shift so the exit clears the entry
  loop(R, side = 1) {
    const a = this.p.clone(), d = this.dir, r = this.right; const n = Math.max(24, Math.ceil(R * 4)); const shift = Math.max(1.4, R * 0.28) * side;
    for (let i = 1; i <= n; i++) {
      const t = (i / n) * Math.PI * 2; const k = i / n; const sh = shift * (k * k * (3 - 2 * k));
      this.push(a.clone().addScaledVector(d, R * Math.sin(t) * 0.92).add(new THREE.Vector3(0, R * (1 - Math.cos(t)), 0)).addScaledVector(r, sh));
    }
    return this;
  }
  // corkscrew: one barrel roll around the travel axis
  corkscrew(L, R, side = 1) {
    const a = this.p.clone(), d = this.dir, r = this.right; const n = 26;
    for (let i = 1; i <= n; i++) { const t = i / n; const ang = t * Math.PI * 2 * side; this.push(a.clone().addScaledVector(d, L * t).add(new THREE.Vector3(0, R * (1 - Math.cos(ang)), 0)).addScaledVector(r, R * Math.sin(ang))); }
    return this;
  }
  // a smooth way home: arcs back to the start point and heading
  home(R = 8) {
    const s = this.pts[0]; const sYaw = this.startYaw ?? 0; const back = s.clone().addScaledVector(new THREE.Vector3(Math.sin(sYaw), 0, Math.cos(sYaw)), -R * 1.2);
    const a = this.p.clone(); const n = Math.max(10, Math.ceil(a.distanceTo(back) / 2.2));
    const ctrl = a.clone().addScaledVector(this.dir, R * 1.5);
    const ctrl2 = back.clone().addScaledVector(new THREE.Vector3(Math.sin(sYaw), 0, Math.cos(sYaw)), -R * 1.5);
    const bez = new THREE.CubicBezierCurve3(a, ctrl, ctrl2, back);
    for (let i = 1; i <= n; i++) this.push(bez.getPoint(i / n));
    return this;
  }
}

// rotation-minimising frames (double reflection), with the twist at the seam spread along a closed track
export function rmfFrames(curve, n = 2400, startUp = UP) {
  const P = [], T = [];
  for (let i = 0; i <= n; i++) { const u = i / n; P.push(curve.getPointAt(u)); T.push(curve.getTangentAt(u).normalize()); }
  const N = [startUp.clone().sub(T[0].clone().multiplyScalar(startUp.dot(T[0]))).normalize()];
  for (let i = 0; i < n; i++) {
    const v1 = P[i + 1].clone().sub(P[i]); const c1 = v1.dot(v1) || 1e-9;
    const rL = N[i].clone().sub(v1.clone().multiplyScalar((2 / c1) * v1.dot(N[i])));
    const tL = T[i].clone().sub(v1.clone().multiplyScalar((2 / c1) * v1.dot(T[i])));
    const v2 = T[i + 1].clone().sub(tL); const c2 = v2.dot(v2) || 1e-9;
    N.push(rL.sub(v2.multiplyScalar((2 / c2) * v2.dot(rL))).normalize());
  }
  if (curve.closed) {
    const want = N[0], got = N[n];
    let ang = Math.acos(Math.min(1, Math.max(-1, got.dot(want))));
    if (new THREE.Vector3().crossVectors(got, want).dot(T[n]) < 0) ang = -ang;
    for (let i = 1; i <= n; i++) N[i].applyAxisAngle(T[i], (ang * i) / n).normalize();
  }
  const table = P.map((p, i) => ({ P: p, T: T[i], N: N[i], B: new THREE.Vector3().crossVectors(T[i], N[i]).normalize() }));
  return (u) => {
    u = curve.closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
    const x = u * n, i = Math.floor(x), f = x - i; const a = table[i], b = table[Math.min(n, i + 1)];
    return { P: a.P.clone().lerp(b.P, f), T: a.T.clone().lerp(b.T, f).normalize(), N: a.N.clone().lerp(b.N, f).normalize(), B: a.B.clone().lerp(b.B, f).normalize() };
  };
}

// ---------- layouts (local units: 1 = about 4.5 m across, 3 m up) ----------
// Each returns a Turtle; marks name the moments the camera cares about.
export const LAYOUTS = {
  // Viper: Arrow looper. 188 ft lift, big drop, three vertical loops, batwing, corkscrew.
  viper() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(10).mark('station').lift(34, 19).mark('crest').run(2).drop(18, 18).mark('bottom')
      .run(6).loop(6.4, 1).run(4).loop(5.8, 1).run(4).loop(5.2, 1).mark('loops')
      .turn(7, Math.PI, 3).run(4).corkscrew(10, 2.4, -1).run(4).corkscrew(10, 2.4, -1).mark('screws')
      .turn(6, Math.PI * 0.9, -1).run(8, -1).home(8);
    return t;
  },
  // Goliath: Giovanola hyper. 235 ft lift, 255 ft drop into a tunnel, high turnaround, a long helix.
  goliath() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(8).lift(46, 24).run(2).drop(26, 26).run(8, 0).hill(16, 15).turn(11, Math.PI, 6).run(6, -4)
      .hill(12, 6).helix(7, 1.4, -6).run(8, 2).home(10);
    return t;
  },
  // Twisted Colossus: RMC hybrid, two tracks racing in a Möbius loop; here one long twisting circuit over the old structure.
  colossus() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(10).lift(26, 13).drop(16, 12).hill(12, 7).turn(8, Math.PI * 0.85, 1).hill(10, 5).corkscrew(9, 1.6, 1)
      .turn(7, -Math.PI * 0.8, 0).hill(14, 6).run(10).turn(9, Math.PI * 1.1, 2).hill(10, 5).corkscrew(9, 1.6, -1).run(10, -1).home(9);
    return t;
  },
  // X2: 4D wing coaster, a 200 ft lift and a vertical "raven" drop.
  x2() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(6).lift(30, 18).run(1).drop(9, 16).loop(4.5, -1).run(4).turn(6, Math.PI * 0.9, 1).hill(8, 4).loop(4, 1).run(6, -1).home(7);
    return t;
  },
  // Tatsu: flying coaster on the hill, 170 ft lift and the pretzel loop.
  tatsu() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(6).lift(30, 17).turn(7, Math.PI * 0.6, 0).drop(12, 12).loop(5.6, -1).turn(6, -Math.PI * 0.8, 1).corkscrew(8, 1.8, 1).helix(5, 0.8, -3).run(6).home(7);
    return t;
  },
  // Full Throttle: launched, the 160 ft vertical loop near the gate, with the top hat over it.
  throttle() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(20).loop(8.5, 1).run(8).hill(10, 6).turn(6, Math.PI, 2).run(10).home(7);
    return t;
  },
  // Riddler's Revenge: stand-up with six inversions.
  riddler() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(6).lift(26, 13).drop(12, 12).loop(5.6, 1).turn(6, Math.PI * 0.7, 1).loop(4.4, -1).corkscrew(8, 1.8, 1).turn(6, Math.PI * 0.8, 0).corkscrew(8, 1.8, -1).run(6).home(7);
    return t;
  },
  // Batman The Ride: compact inverted looper.
  batman() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(5).lift(16, 9).turn(4, Math.PI * 0.5, 0).drop(8, 8).loop(4, 1).run(2).corkscrew(6, 1.4, 1).turn(4, Math.PI, 1).corkscrew(6, 1.4, -1).home(5);
    return t;
  },
  // Scream: floorless, seven inversions.
  scream() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(5).lift(22, 12).drop(10, 11).loop(5, 1).run(2).corkscrew(7, 1.6, 1).turn(6, Math.PI * 0.9, 1).loop(4.2, -1).corkscrew(7, 1.6, -1).run(4).home(6);
    return t;
  },
  // West Coast Racers: launched racing coaster, two tracks side by side.
  racers() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(14).hill(10, 6).turn(6, Math.PI * 0.9, 2).corkscrew(8, 1.6, 1).turn(5, Math.PI * 0.8, 0).hill(8, 4).run(8).home(6);
    return t;
  },
  // Wonder Woman Flight of Courage: single rail, steep drop and a zero-g roll.
  wonder() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(6).lift(24, 13).drop(10, 12).hill(10, 6).corkscrew(9, 1.6, 1).turn(6, Math.PI, 1).hill(8, 4).turn(5, Math.PI * 0.8, 0).home(6);
    return t;
  },
  // wooden family and small coasters: lift, drop, a couple of hills, turnaround
  wood() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(8).lift(22, 10).drop(12, 10).hill(12, 6).hill(10, 4).turn(7, Math.PI, 2).hill(10, 5).hill(8, 3).run(6).home(8);
    return t;
  },
  small() {
    const t = new Turtle(); t.startYaw = 0;
    t.run(4).lift(10, 5).drop(6, 5).turn(4, Math.PI * 0.9, 1).hill(6, 2).turn(4, Math.PI * 0.7, 0).home(4);
    return t;
  },
};
