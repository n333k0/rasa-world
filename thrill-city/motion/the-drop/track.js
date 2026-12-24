// The drop: the ride itself. No three.js in here, so it can be checked with node.
// The track is drawn by pitch, heading and bank as functions of distance s (metres along the rail), integrated once.
// The train's distance is a function of time only: chain speed on the lift, a holding brake at the crest (speed 0),
// then energy (gravity along the slope, pre-integrated with a fixed step), then the brake run.
const D2R = Math.PI / 180;
const q = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (x * (x * 6 - 15) + 10); };   // smootherstep: C2
const step = (s, a, b) => q((s - a) / (b - a));

export const TIME = { duration: 10, fps: 30, clack: 0.28, hang0: 3.2, hang1: 3.8, rings: [4.7, 5.25, 5.8], brake0: 6.6, brake1: 7.4, words: 7.8 };

export function makeTrack(o = {}) {
  const P = {
    liftDeg: 30, crestLen: 16, diveDeg: -68, hangDeg: -27,          // lift slope, the arc over the top, the dive, where the brake holds us
    diveLen: 3, pullLen: 40, riseDeg: 9, riseLen: 7, easeLen: 12,    // straight dive, pull-out arc, the rise onto the brake run
    turnDeg: 62, turn0: 14, turnLen: 38, bankDeg: 46,               // right turn that starts this far into the pull-out
    vLift: 6.5, tSlow: 2.0, g: 9.81 * 1.55, drag: 0.0006,           // chain speed, when it lets go, film gravity, air drag
    brakePow: 1.6, signGap: 15, release: 0.3, ...o,
  };
  // ---- shape by distance. s = 0 is the hang point.
  // find where the crest arc reaches hangDeg
  const arcTheta = (u) => P.liftDeg + (P.diveDeg - P.liftDeg) * q(u);
  let uh = 0.5; { let a = 0, b = 1; for (let i = 0; i < 50; i++) { uh = (a + b) / 2; if (arcTheta(uh) > P.hangDeg) a = uh; else b = uh; } }
  const sArc0 = -uh * P.crestLen, sArc1 = sArc0 + P.crestLen;
  const sPull0 = sArc1 + P.diveLen, sPull1 = sPull0 + P.pullLen, sRise1 = sPull1 + P.riseLen, sFlat = sRise1 + P.easeLen;
  const sTurn0 = sPull0 + P.turn0, sTurn1 = sTurn0 + P.turnLen;
  const theta = (s) => {
    if (s <= sArc0) return P.liftDeg * D2R;
    if (s <= sArc1) return arcTheta((s - sArc0) / P.crestLen) * D2R;
    if (s <= sPull0) return P.diveDeg * D2R;
    if (s <= sPull1) return (P.diveDeg + (P.riseDeg - P.diveDeg) * step(s, sPull0, sPull1)) * D2R;
    if (s <= sRise1) return P.riseDeg * D2R;
    if (s <= sFlat) return P.riseDeg * (1 - step(s, sRise1, sFlat)) * D2R;
    return 0;
  };
  const psi = (s) => P.turnDeg * step(s, sTurn0, sTurn1) * D2R;
  const bank = (s) => { const u = (s - sTurn0) / (sTurn1 - sTurn0); if (u <= 0 || u >= 1) return 0; const k = 30 * u * u * (1 - u) * (1 - u) / 1.875; return P.bankDeg * k * D2R; };  // follows the turn's curvature
  // ---- integrate the centre line
  const ds = 0.05, sMin = -34, sMax = sFlat + 150, n = Math.round((sMax - sMin) / ds) + 1;
  const px = new Float64Array(n), py = new Float64Array(n), pz = new Float64Array(n);
  const tan = (s) => { const th = theta(s), ps = psi(s), c = Math.cos(th); return [c * Math.sin(ps), Math.sin(th), -c * Math.cos(ps)]; };
  for (let i = 1; i < n; i++) { const a = tan(sMin + (i - 1) * ds), m = tan(sMin + (i - 0.5) * ds), b = tan(sMin + i * ds);
    px[i] = px[i - 1] + ds * (a[0] + 4 * m[0] + b[0]) / 6; py[i] = py[i - 1] + ds * (a[1] + 4 * m[1] + b[1]) / 6; pz[i] = pz[i - 1] + ds * (a[2] + 4 * m[2] + b[2]) / 6; }
  // put the level brake run at height runY, the hang point at x = z = 0
  const i0 = Math.round((0 - sMin) / ds), iF = Math.round((sFlat - sMin) / ds), runY = o.runY ?? 14;
  { const ox = px[i0], oz = pz[i0], oy = py[iF] - runY; for (let i = 0; i < n; i++) { px[i] -= ox; py[i] -= oy; pz[i] -= oz; } }
  const pos = (s) => { const f = Math.max(0, Math.min(n - 1.0001, (s - sMin) / ds)), i = Math.floor(f), u = f - i, a = tan(sMin + i * ds), b = tan(sMin + (i + 1) * ds);
    const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
    return [h00 * px[i] + h10 * ds * a[0] + h01 * px[i + 1] + h11 * ds * b[0], h00 * py[i] + h10 * ds * a[1] + h01 * py[i + 1] + h11 * ds * b[1], h00 * pz[i] + h10 * ds * a[2] + h01 * pz[i + 1] + h11 * ds * b[2]]; };
  /** Position and frame at distance s: p, T (forward), N (up, banked), R (right). */
  const at = (s) => {
    const th = theta(s), ps = psi(s), bk = bank(s), c = Math.cos(th), sn = Math.sin(th);
    const T = [c * Math.sin(ps), sn, -c * Math.cos(ps)], N0 = [-sn * Math.sin(ps), c, sn * Math.cos(ps)];
    const R0 = [T[1] * N0[2] - T[2] * N0[1], T[2] * N0[0] - T[0] * N0[2], T[0] * N0[1] - T[1] * N0[0]];
    const cb = Math.cos(bk), sb = Math.sin(bk);
    return { p: pos(s), T, N: [N0[0] * cb + R0[0] * sb, N0[1] * cb + R0[1] * sb, N0[2] * cb + R0[2] * sb], R: [R0[0] * cb - N0[0] * sb, R0[1] * cb - N0[1] * sb, R0[2] * cb - N0[2] * sb], theta: th, psi: ps, bank: bk };
  };
  // ---- distance by time, on a fixed grid
  const dt = 1 / 1200, nt = Math.round(TIME.duration / dt) + 1, S = new Float64Array(nt), V = new Float64Array(nt);
  const vLift = (t) => t <= P.tSlow ? P.vLift : P.vLift * (1 - step(t, P.tSlow, TIME.hang0));
  // lift: speed is prescribed (chain, then the holding brake catches the train), distance is its integral, ending at s = 0
  { let acc = 0; const iH = Math.round(TIME.hang0 / dt); const tmp = new Float64Array(iH + 1);
    for (let i = 1; i <= iH; i++) { acc += dt * (vLift((i - 1) * dt) + 4 * vLift((i - 0.5) * dt) + vLift(i * dt)) / 6; tmp[i] = acc; }
    for (let i = 0; i <= iH; i++) { S[i] = tmp[i] - acc; V[i] = vLift(i * dt); } }
  const iR = Math.round(TIME.hang1 / dt), iB = Math.round(TIME.brake0 / dt), iE = Math.round(TIME.brake1 / dt);
  for (let i = Math.round(TIME.hang0 / dt) + 1; i <= iR; i++) { S[i] = 0; V[i] = 0; }
  // drop: energy. The brake lets go over 0.3 s, then it is gravity along the slope minus a little drag (RK4).
  const acc = (s, v, t) => -P.g * Math.sin(theta(s)) * step(t, TIME.hang1, TIME.hang1 + P.release) - P.drag * v * v;
  for (let i = iR; i < iB; i++) { const t = i * dt, s = S[i], v = V[i];
    const k1v = acc(s, v, t), k1s = v, k2v = acc(s + k1s * dt / 2, v + k1v * dt / 2, t + dt / 2), k2s = v + k1v * dt / 2;
    const k3v = acc(s + k2s * dt / 2, v + k2v * dt / 2, t + dt / 2), k3s = v + k2v * dt / 2, k4v = acc(s + k3s * dt, v + k3v * dt, t + dt), k4s = v + k3v * dt;
    S[i + 1] = s + dt * (k1s + 2 * k2s + 2 * k3s + k4s) / 6; V[i + 1] = v + dt * (k1v + 2 * k2v + 2 * k3v + k4v) / 6; }
  // brake run: the hit. Speed falls as (1 - u)^p, so it bites at once and lets go softly at the end.
  const vB = V[iB], sB = S[iB], Tb = TIME.brake1 - TIME.brake0, pw = P.brakePow;
  for (let i = iB + 1; i < nt; i++) { const u = Math.min(1, (i - iB) * dt / Tb); V[i] = vB * Math.pow(1 - u, pw); S[i] = sB + vB * Tb * (1 - Math.pow(1 - u, pw + 1)) / (pw + 1); }
  const sStop = S[nt - 1];
  const tab = (A, t) => { const f = Math.max(0, Math.min(nt - 1.0001, t / dt)), i = Math.floor(f); return A[i] + (A[i + 1] - A[i]) * (f - i); };
  const sOf = (t) => tab(S, t), vOf = (t) => tab(V, t);
  const vMax = Math.max(...V);
  return { P, at, pos, theta, psi, bank, sOf, vOf, vMax, sMin, sMax, sStop, sBrake: sB, vBrake: vB, sSign: sStop + P.signGap,
    ringS: TIME.rings.map(sOf), marks: { sArc0, sArc1, sPull0, sPull1, sRise1, sFlat, sTurn0, sTurn1 }, runY };
}
