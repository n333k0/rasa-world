// RASA World, particle scenes for the inner pages (owner, 2026-12-09: "particles are the way to go", "cool shit like that
// all over the site", "without making it super heavy"). One small 2D-canvas engine, seven scenes, picked by
// <canvas data-pfx="…">:
//   flow    Tabulah: a sphere of guests splits into streams that run into the platform's grid and light it up
//   dome    every closing band: a dotted world rising on the horizon, someone small standing in front of it
//   rings   orbits around a core          galaxy  a slow spiral of points          wave  a field of points that the mouse lifts
//   net     a living network of nodes     globe   a dotted world with arcs and packets between cities
// A scene only animates while it is on screen, uses fewer points on phones, and draws one still frame for reduced motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 720px)').matches;
  const Q = phone ? .55 : 1;                                     // point budget
  const DPR = Math.min(1.5, devicePixelRatio || 1);
  const INK = '#ece8f6', LAV = '#c3b2ff', PEACH = '#ffd3b5';
  let BG = '#09090b';
  let mx = -1e4, my = -1e4, moved = false;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; moved = true; }, { passive: true });

  let LAND = null;                                                                // the continents, for the dome's world
  { const me = document.querySelector('script[src*="assets/js/pfx.js"]'), root = me ? me.getAttribute('src').split('assets/js/pfx.js')[0] : '../';
    if (document.querySelector('canvas[data-pfx="dome"]')) { const im = new Image(); im.onload = () => { const W = im.width, H = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
      LAND = (lo, la) => d[(Math.min(H - 1, Math.max(0, Math.floor((.5 - la / Math.PI) * H))) * W + (Math.floor(((lo / Math.PI + 1) / 2) * W) % W)) * 4] > 127; };
      im.src = root + '../final/assets/img/land-mask.png'; } }
  const R = (a = 0, b = 1) => a + Math.random() * (b - a);
  const G = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;          // ~gaussian in [-1, 1]
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const fib = n => { const p = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), a = g * i; p.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return p; };
  const dot = (c, x, y, s, a) => { if (a <= .01) return; c.globalAlpha = a > 1 ? 1 : a; c.fillRect(x - s / 2, y - s / 2, s, s); };

  // a shaded sphere of dots (halftone): light from the upper left, the back half hidden
  const L = (() => { const v = [-.55, -.65, .52], m = Math.hypot(...v); return v.map(x => x / m); })();
  const sphere = (c, pts, cx, cy, r, rot, a = 1, tilt = 0) => {
    const cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
    for (const [x, y, z] of pts) {
      let X = x * cr + z * sr, Z = -x * sr + z * cr, Y = y;
      const Y2 = Y * ct - Z * st; Z = Y * st + Z * ct; Y = Y2;
      if (Z < -.05) continue;
      const sh = Math.max(0, X * L[0] + Y * L[1] + Z * L[2]);
      dot(c, cx + X * r, cy + Y * r, .7 + sh * 1.7, (.12 + sh * .95) * a);
    }
  };
  const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };

  const SCENES = {
    // ---------------------------------------------------------------- Tabulah: guests flow into the platform
    flow: {
      init(w, h) {
        const wide = w / h > 1.45;
        // owner, 2026-12-09: the platform lower, with more perspective: a shorter, more angled side, the far edge narrower
        const C = wide ? [w * .15, h * .64] : [w * .2, h * .42];
        const Rr = wide ? Math.min(h * .2, w * .085) : Math.min(w * .13, h * .14);
        const BL = wide ? [w * .52, h * .4] : [w * .42, h * .62];
        const FL = wide ? [w * .64, h * .94] : [w * .56, h * .97];
        const D = wide ? [w * .5, -h * .12] : [w * .6, -h * .08], DB = wide ? [w * .38, -h * .07] : [w * .46, -h * .05];
        const gates = [.16, .39, .62, .85].map((t, i) => {
          const E = [lerp(BL[0], FL[0], t), lerp(BL[1], FL[1], t)];
          const a = lerp(-.55, .55, i / 3), S = [C[0] + Math.cos(a) * Rr * .98, C[1] + Math.sin(a) * Rr * .98];
          const dx = E[0] - S[0], P1 = [S[0] + dx * .45, S[1]], P2 = [E[0] - dx * .5, E[1]];
          const dots = []; let prev = S;
          for (let k = 0; k <= 400; k++) { const p = bez(S, P1, P2, E, k / 400); if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 7) { dots.push(p); prev = p; } }
          return { S, P1, P2, E, dots, speed: R(.07, .1), phase: R(), sparks: Array.from({ length: Math.round(26 * Q) }, () => R()) };
        });
        const grid = [];
        const NU = wide ? 9 : 7, NV = wide ? 10 : 8;
        const at = (u, v) => { const f = [FL[0] + D[0] * u, FL[1] + D[1] * u], b = [BL[0] + DB[0] * u, BL[1] + DB[1] * u]; return [f[0] + (b[0] - f[0]) * v, f[1] + (b[1] - f[1]) * v]; };
        for (let i = 0; i <= NU; i++) for (let k = 0; k <= 60; k++) grid.push([i / NU, k / 60]);
        for (let j = 0; j <= NV; j++) for (let k = 0; k <= 60; k++) grid.push([k / 60, j / NV]);
        const wall = Array.from({ length: Math.round(1300 * Q) }, () => [R(), R(), R()]);
        const shadow = Array.from({ length: Math.round(420 * Q) }, () => [G(), Math.random()]);
        return { C, Rr, BL, FL, D, gates, grid, wall, shadow, at, ball: fib(Math.round(1500 * Q)), small: fib(Math.round(260 * Q)), ripples: [], last: gates.map(() => 0), dust: Array.from({ length: Math.round(140 * Q) }, () => [R(), R(), R(.3, 1)]) };
      },
      draw(c, s, w, h, t, m, k) {
        const px = moved ? clamp(m.x - .5, -1, 1) * 12 : 0, py = moved ? clamp(m.y - .5, -1, 1) * 6 : 0;
        c.fillStyle = INK;
        for (const [x, y, a] of s.dust) dot(c, x * w, y * h, 1, a * .25 * k * (.6 + .4 * Math.sin(t * 1.3 + x * 40)));
        // the shadow under the big sphere
        for (const [g, r] of s.shadow) dot(c, s.C[0] + g * s.Rr * 1.5, s.C[1] + s.Rr * .98 + (r - .5) * s.Rr * .18, 1.1, .22 * k * (1 - Math.abs(g)));
        // the big sphere turns; the mouse speeds it up
        sphere(c, s.ball, s.C[0], s.C[1], s.Rr * (.7 + .3 * k), t * .25 + (moved ? (m.x - .5) * .8 : 0), k);
        // the platform: a grid floor with a raised wall along its edge
        const at = (u, v) => { const p = s.at(u, v); return [p[0] + px, p[1] + py]; };
        for (const [u, v] of s.grid) {
          const p = at(u, v); let glow = 0;
          for (const r of s.ripples) { const age = t - r.t, d = Math.hypot(u - r.u, v - r.v); glow += Math.max(0, 1 - Math.abs(d - age * .7) * 9) * Math.max(0, 1 - age / 1.6); }
          dot(c, p[0], p[1], 1.15 + glow * 1.4, (.34 + .22 * (1 - u) + glow * .8) * k);
        }
        const T = [-(s.D[0]) * .035, h * .045];
        for (const [a, b, z] of s.wall) {
          const e = at(0, a); const x = e[0] + T[0] * b, y = e[1] + T[1] * b;
          dot(c, x, y + z * 2, b < .12 ? 1.6 : 1.1, (b < .12 ? .75 : .18 + z * .22) * k);
        }
        // the streams: dotted paths, sparks running along them, a small sphere riding each, rings at each gate
        s.gates.forEach((g, i) => {
          for (const d of g.dots) dot(c, d[0], d[1], 1.2, .32 * k);
          for (const sp of g.sparks) { const q = (sp + t * g.speed * 2.2) % 1, p = bez(g.S, g.P1, g.P2, g.E, q); dot(c, p[0], p[1], 1.6, .9 * k * Math.sin(q * Math.PI)); }
          const q = (g.phase + t * g.speed) % 1, p = bez(g.S, g.P1, g.P2, g.E, q);
          if (q < s.last[i]) s.ripples.push({ t, u: 0, v: [.16, .39, .62, .85][i] });
          s.last[i] = q;
          const fade = Math.min(1, q * 8, (1 - q) * 14);
          sphere(c, s.small, p[0], p[1], s.Rr * .24, t * .8 + i, fade * k);
          const pulse = s.ripples.filter(r => r.v === [.16, .39, .62, .85][i]).reduce((a, r) => Math.max(a, 1 - (t - r.t) / 1.2), 0);
          for (let ring = 1; ring <= 3; ring++) {
            const rr = ring * (phone ? 4 : 5.5) + pulse * 6, n = Math.round(rr * 1.6);
            for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; dot(c, g.E[0] + px + Math.cos(a) * rr, g.E[1] + py + Math.sin(a) * rr, 1, (.5 - ring * .12 + pulse * .4) * k); }
          }
        });
        s.ripples = s.ripples.filter(r => t - r.t < 1.8);
      },
    },

    // ---------------------------------------------------------------- Tabulah: one platform behind every experience (same as the home)
    platform: {
      init(w, h) {
        const wide = w / h > 1.2, S = wide ? Math.min(w * .36, h * .6) : Math.min(w * .5, h * .4);
        const EX = Array.from({ length: 7 }, (_, i) => { const q = i / 6; return [-.78 + i * .26, .38 + .12 * Math.sin(Math.PI * q), .065 + .025 * Math.sin(Math.PI * q)]; });
        const rings = [];
        for (let k = 1; k <= 5; k++) { const n = Math.round(k * 46 * Q); for (let j = 0; j < n; j++) rings.push([k / 5, j / n * Math.PI * 2]); }
        const spokes = [];
        for (let j = 0; j < 16; j++) for (let k = 2; k <= 40; k++) spokes.push([k / 40, j / 16 * Math.PI * 2]);
        return { S, cx: w / 2, cy: h * (wide ? .44 : .4), EX, rings, spokes, ball: fib(Math.round(300 * Q)) };
      },
      draw(c, s, w, h, t, m, k) {
        const { S, EX } = s, px = moved ? clamp(m.x - .5, -1, 1) * 10 : 0, py = moved ? clamp(m.y - .5, -1, 1) * 5 : 0;
        const P = (x, y, d = 1) => [s.cx + x * S + px * d, s.cy - y * S + py * d];
        c.fillStyle = INK;
        // the platform: rings and spokes seen in perspective, soft, a little brighter at the front
        const ry = .22, cy = -.3;
        for (const [r, a] of s.rings) { const [x, y] = P(Math.cos(a) * r, cy + Math.sin(a) * r * ry, .5); dot(c, x, y, 1, (.1 + .16 * (Math.sin(a) < 0 ? 1 : .5)) * (1.1 - r * .5) * k); }
        for (const [r, a] of s.spokes) { const [x, y] = P(Math.cos(a) * r, cy + Math.sin(a) * r * ry, .5); dot(c, x, y, .9, .1 * (1.1 - r) * k); }
        EX.forEach(([ex, ey, er], i) => {
          // the thread from the platform up to the experience, with two pulses rising
          const a = P(ex * .72, -.27, .6), b = P(ex, ey - er, 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(L / 6));
          for (let j = 0; j <= n; j++) { const q = j / n; dot(c, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, .9, (.16 + .14 * Math.sin(Math.PI * q)) * k); }
          for (let j = 0; j < 2; j++) { const q = (i * .37 + t * .16 + j / 2) % 1; dot(c, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 2.2, .85 * Math.sin(Math.PI * q) * k); }
          const o = P(ex, ey, 1); sphere(c, s.ball, o[0], o[1], er * S, t * .3 + i, k);
        });
      },
    },

    // ---------------------------------------------------------------- closing band: a dotted world rising on the horizon (owner: no person)
    // (owner, 2026-12-09: "more like the world we had before", no glow, the person in the middle, much smaller, all in dots)
    dome: {
      init(w, h) {
        const Y = h - 1, cx = w * .5, rd = Math.min(w * (phone ? .5 : .39), h * .68);   // owner: ~50% bigger, rising behind the buttons
        const world = [];
        const n = Math.round(6500 * Q);
        for (let i = 0; i < n; i++) {
          let lo, la, land = false, t = 0;
          const wantLand = i < n * .7;
          do { const u = Math.random() * 2 - 1; la = Math.asin(u); lo = Math.random() * Math.PI * 2 - Math.PI; land = LAND ? LAND(lo, la) : wantLand; t++; } while (LAND && land !== wantLand && t < 40);
          if (land && LAND) { const st = (phone ? 1.6 : 1.1) * Math.PI / 180; la = Math.round(la / st) * st; lo = Math.round(lo * Math.cos(la) / st) * st / Math.max(.05, Math.cos(la)); }
          world.push([lo, la, land ? 1 : .18]);
        }
        const rows = phone ? 16 : 22, cols = phone ? 60 : 120;
        const stars = Array.from({ length: Math.round(120 * Q) }, () => [R(), Math.pow(Math.random(), 1.5) * .6, R(), R(.3, 1)]);
        // the figure, from behind (units of its height, feet at 0): filled with dots, not outlined
        const half = [[.034, -.845], [.06, -.825], [.118, -.8], [.142, -.775], [.152, -.72], [.158, -.6], [.156, -.5], [.15, -.44], [.138, -.415], [.122, -.425], [.12, -.5], [.118, -.6], [.106, -.68], [.096, -.6], [.094, -.52], [.1, -.47], [.094, -.3], [.084, -.12], [.084, -.03], [.098, -.004], [.088, 0], [.032, 0], [.034, -.04], [.036, -.2], [.03, -.36], [.012, -.43], [0, -.44]];
        const poly = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
        const inside = (x, y) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
        const fig = [];
        for (let y = -.84; y <= 0; y += .028) for (let x = -.16; x <= .16; x += .028) if (inside(x, y)) fig.push([x, y]);
        for (let a = 0; a < Math.PI * 2; a += .45) for (const r of [.03, .058]) fig.push([Math.cos(a) * r, -.905 + Math.sin(a) * r * 1.08]);
        fig.push([0, -.905]);
        return { Y, cx, rd, world, rows, cols, stars, poly, fig, land: !!LAND, yaw: 0 };
      },
      draw(c, s, w, h, t, m, k) {
        if (!s.land && LAND) Object.assign(s, SCENES.dome.init(w, h));        // the continents arrived: rebuild once
        const { Y, cx } = s, rd = s.rd * (.9 + .1 * k);
        c.fillStyle = INK;
        for (const [x, y, ph, a] of s.stars) dot(c, x * w, y * h, 1, a * .45 * k * (.55 + .45 * Math.sin(t * 1.5 + ph * 20)));
        // the world: land in neat rows of dots, the sea faint, lit from the upper left, turning; the mouse turns it a little more
        s.yaw = lerp(s.yaw, moved ? clamp(m.x - .5, -1, 1) * .7 : 0, .04);
        const rot = t * .06 + s.yaw, tl = -.32, cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tl), st = Math.sin(tl);
        for (const [lo, la, b] of s.world) {
          const x0 = Math.cos(la) * Math.sin(lo), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
          const X = x0 * cr + z0 * sr; let Z = -x0 * sr + z0 * cr;
          const Yv = y0 * ct - Z * st; Z = y0 * st + Z * ct;
          if (Z < 0) continue;
          const py = Y - Yv * rd; if (py > Y) continue;                       // under the horizon
          const lit = .3 + .8 * Math.max(0, -.5 * X + .6 * Yv + .62 * Z);
          dot(c, cx + X * rd, py, b > .5 ? 1.3 : 1, b * lit * (.45 + .55 * Z) * k);
        }
      },
    },


    // ---------------------------------------------------------------- "How Tabulah compares" (owner, 2026-12-10): one small drawing per card
    // own: guests stream in and join one sphere that keeps growing (the profile your brand owns)
    own: {
      init(w, h) { const u = Math.min(w, h) * .34; return { u, core: fib(Math.round(420 * Q)), inc: Array.from({ length: Math.round(46 * Q) }, () => [R(0, Math.PI * 2), R(), R(.6, 1.2)]) }; },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2, cy = h / 2, u = s.u * (.92 + .08 * k);
        c.fillStyle = INK; sphere(c, s.core, cx, cy, u * .62, t * .25, k, -.3);
        c.fillStyle = LAV;
        for (const [a0, ph, sp] of s.inc) { const q = (t * .18 * sp + ph) % 1, a = a0 + q * 2.4, r = u * (1.55 - q * .95);
          dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8, 1.4, Math.sin(q * Math.PI) * .85 * k); }
      },
    },
    // pieces: three separate blocks, each turning on its own; the links between them never close
    pieces: {
      init(w, h) { const u = Math.min(w / 3.6, h * .42); const cube = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (let l = 0; l < 5; l++) if ([i, j, l].some(v => v === 0 || v === 4)) cube.push([i / 2 - 1, j / 2 - 1, l / 2 - 1]); return { u, cube }; },
      draw(c, s, w, h, t, m, k) {
        const cy = h / 2, u = s.u * .3;
        [-1, 0, 1].forEach((n, i) => { const cx = w / 2 + n * s.u * 1.05, rot = t * (.3 + i * .12) + i, cr = Math.cos(rot), sr = Math.sin(rot), tl = -.45, ct = Math.cos(tl), st = Math.sin(tl);
          c.fillStyle = INK;
          for (const [x, y, z] of s.cube) { const X = x * cr + z * sr; let Z = -x * sr + z * cr; const Y = y * ct - Z * st; Z = y * st + Z * ct;
            dot(c, cx + X * u, cy + Y * u + Math.sin(t * .8 + i * 2) * 4, 1 + (Z + 1.7) * .45, (.2 + (Z + 1.7) * .28) * k); }
          if (n < 1) { c.fillStyle = LAV; for (let d = 0; d < 6; d++) { const q = d / 6, x = cx + u * 1.9 + q * (s.u * 1.05 - u * 3.8); dot(c, x, cy, 1.2, (q < .55 ? .55 : .1) * k * (.6 + .4 * Math.sin(t * 3 - d))); } } });
      },
    },
    // frags: one picture broken into pieces that drift apart and never quite meet again
    frags: {
      init(w, h) { const u = Math.min(w, h) * .3; return { u, pts: fib(Math.round(420 * Q)).map(p => [...p, Math.floor(((Math.atan2(p[2], p[0]) + Math.PI) / (Math.PI * 2)) * 5) % 5]) }; },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2, cy = h / 2, u = s.u, rot = t * .2, cr = Math.cos(rot), sr = Math.sin(rot), gap = .22 + .12 * Math.sin(t * .6);
        for (const [x, y, z, g] of s.pts) { const a = (g + .5) / 5 * Math.PI * 2 - Math.PI, ox = Math.cos(a) * gap, oz = Math.sin(a) * gap;
          const X = (x + ox) * cr + (z + oz) * sr, Z = -(x + ox) * sr + (z + oz) * cr; if (Z < -.25) continue;
          const sh = Math.max(0, X * L[0] + y * L[1] + Z * L[2]); c.fillStyle = g === 0 ? LAV : INK;
          dot(c, cx + X * u, cy + (y * .98 - Z * .12) * u, .7 + sh * 1.6, (.12 + sh * .9) * k); }
      },
    },
    // wheel: a large flywheel turning; a small audience drifts in and becomes part of its ring
    wheel: {
      init(w, h) { const u = Math.min(w, h) * .36; return { u, ring: Array.from({ length: Math.round(520 * Q) }, () => [R(0, Math.PI * 2), G() * .06, R()]), aud: Array.from({ length: Math.round(40 * Q) }, () => [R(), R(-1, 1), R(-1, 1)]) }; },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2, cy = h / 2, u = s.u, tl = .42;
        for (const [a0, dr, b] of s.ring) { const a = a0 + t * .35, r = 1 + dr, x = Math.cos(a) * r, z = Math.sin(a) * r;
          c.fillStyle = INK; dot(c, cx + x * u, cy + z * u * tl, .8 + (z + 1) * .6, (.15 + (z + 1) * .3) * (.6 + .4 * b) * k); }
        c.fillStyle = LAV;
        for (const [ph, jx, jy] of s.aud) { const q = (t * .12 + ph) % 1, sx = cx + u * .05 + jx * u * .14, sy = cy - u * .78 + jy * u * .1, a = -Math.PI / 2 + q * 2.2, tx = cx + Math.cos(a) * u, ty = cy + Math.sin(a) * u * tl;
          const e = q * q * (3 - 2 * q); dot(c, lerp(sx, tx, e), lerp(sy, ty, e), 1.5, (1 - q * .7) * .9 * k); }
      },
    },
    // ---------------------------------------------------------------- orbits around a core
    rings: {
      init(w, h) {
        const rings = [0, 1, 2].map(i => ({ r: .55 + i * .28, tilt: .22 + i * .05, rot: i * .7, sp: (i % 2 ? -1 : 1) * (.08 + i * .03), pts: Array.from({ length: Math.round((420 + i * 160) * Q) }, () => [R(0, Math.PI * 2), G() * .018, R()]), moons: [R(0, 6.3), R(0, 6.3)] }));
        return { rings, core: fib(Math.round(1100 * Q)), moon: fib(Math.round(160 * Q)) };
      },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2, cy = h / 2, base = Math.min(w * .3, h * .62), cr = base * .34 * (.7 + .3 * k);
        const tm = moved ? clamp(m.y - .5, -1, 1) * .12 : 0, rm = moved ? clamp(m.x - .5, -1, 1) * .25 : 0;
        c.fillStyle = INK;
        const pass = front => s.rings.forEach(g => {
          const rx = base * g.r * 1.55, ry = rx * (g.tilt + tm), ca = Math.cos(g.rot + rm), sa = Math.sin(g.rot + rm) * .25;
          for (const [a0, j, ph] of g.pts) {
            const a = a0 + t * g.sp, x = Math.cos(a) * rx * (1 + j), y = Math.sin(a) * ry * (1 + j);
            if ((Math.sin(a) > 0) !== front) continue;
            const X = cx + x * ca - y * sa, Y = cy + x * sa + y * ca;
            dot(c, X, Y, 1.1, (front ? .55 : .25) * k * (.7 + .3 * Math.sin(ph * 30 + t)));
          }
          g.moons.forEach((a0, i) => { const a = a0 + t * g.sp * 1.6; if ((Math.sin(a) > 0) !== front) return; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; sphere(c, s.moon, cx + x * ca - y * sa, cy + x * sa + y * ca, base * .05, t + i, k * (front ? 1 : .5)); });
        });
        pass(false); sphere(c, s.core, cx, cy, cr, t * .2, k, -.25); pass(true);
      },
    },

    // ---------------------------------------------------------------- a slow spiral of points
    galaxy: {
      init(w, h) {
        const pts = Array.from({ length: Math.round(5200 * Q) }, () => {
          const arm = Math.floor(Math.random() * 3), r = Math.pow(Math.random(), .7), a = arm * 2.094 + r * 5.2 + G() * .32 * (1.1 - r);
          const tint = Math.random(); return [a, r, G() * .04, tint < .05 ? 1 : tint < .09 ? 2 : 0, R()];
        });
        return { pts };
      },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2 + (moved ? clamp(m.x - .5, -1, 1) * 14 : 0), cy = h / 2, rad = Math.min(w * .42, h * 1.05) * (.8 + .2 * k);
        const tilt = .36 + (moved ? clamp(m.y - .5, -1, 1) * .08 : 0), spin = t * .05;
        const fills = [INK, LAV, PEACH];
        for (let f = 0; f < 3; f++) {
          c.fillStyle = fills[f];
          for (const [a0, r, z, tint, ph] of s.pts) {
            if (tint !== f) continue;
            const a = a0 + spin * (1.4 - r), x = Math.cos(a) * r * rad, y = (Math.sin(a) * r + z) * rad * tilt;
            dot(c, cx + x, cy + y, r < .12 ? 1.5 : 1, ((1 - r) * .7 + .12) * k * (.7 + .3 * Math.sin(t * 2 + ph * 30)));
          }
        }
      },
    },

    // ---------------------------------------------------------------- a field of points the mouse lifts
    wave: {
      init(w, h) { return { cols: phone ? 96 : 210, rows: phone ? 30 : 50, lift: 0 }; },   // owner: as dense as the opening particles
      draw(c, s, w, h, t, m, k) {
        c.fillStyle = INK;
        const inside = moved && m.x > -.1 && m.x < 1.1 && m.y > -.3 && m.y < 1.3;
        s.lift = lerp(s.lift, inside ? 1 : 0, .05);
        for (let j = 0; j < s.rows; j++) {
          const z = j / (s.rows - 1), spread = .55 + z * 1.25, yb = h * (.18 + .78 * Math.pow(z, 1.15));
          for (let i = 0; i < s.cols; i++) {
            const u = i / (s.cols - 1), X = w / 2 + (u - .5) * w * spread;
            let hgt = Math.sin(u * 9 + t * .9 + z * 3) * .5 + Math.sin(u * 4.3 - t * .6 + z * 7) * .5;
            if (s.lift > .01) hgt += s.lift * 2.4 * Math.exp(-(Math.pow((X / w - m.x) * 5, 2) + Math.pow((z - clamp(m.y, 0, 1)) * 3, 2)));
            dot(c, X, yb - hgt * (10 + z * 26), .6 + z * 1.1, (.1 + z * .5) * k * (.7 + .3 * hgt));
          }
        }
      },
    },

    // ---------------------------------------------------------------- Event Calendar: the year as a slow ribbon of days,
    // twelve months of dots wound into a tilted ring; the dates with events glow and pulse (owner, 2026-12-10: "could be nicer")
    year: {
      init(w, h) {
        const days = [], ev = [];
        const rows = phone ? 5 : 7, step = phone ? 2 : 1;
        for (let d = 0; d < 365; d += step) for (let r = 0; r < rows; r++) days.push([d, r / (rows - 1) - .5, R(0, 6.28)]);
        for (let i = 0; i < 26; i++) ev.push([Math.floor(R(0, 365)), R(-.5, .5), R(0, 6.28)]);
        return { days, ev, tx: 0, ty: 0 };
      },
      draw(c, s, w, h, t, m, k) {
        const wide = w / h > 1.2, RX = wide ? Math.min(w * .4, h * .78) : w * .46, cx = w / 2, cy = h * .47;
        const inside = moved && m.x > -.1 && m.x < 1.1 && m.y > -.2 && m.y < 1.2;
        s.tx = lerp(s.tx, inside ? (m.x - .5) * .5 : 0, .04); s.ty = lerp(s.ty, inside ? (m.y - .5) * .3 : 0, .04);
        const rot = t * .05 + s.tx, tilt = .42 + s.ty * .5, ct = Math.cos(tilt), st = Math.sin(tilt);
        const P = (d, v) => {                                    // a day on the ribbon: angle round the year, v across the band
          const a = d / 365 * Math.PI * 2 + rot, wob = Math.sin(a * 3 + t * .4) * .05;
          const rr = 1 + v * .16, x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = v * .22 + wob;
          const Y = y * ct - z * st, Z = y * st + z * ct;
          return [cx + x * RX, cy + Y * RX, Z];
        };
        c.fillStyle = INK;
        for (const [d, v, ph] of s.days) {
          const [X, Y, Z] = P(d, v), front = (Z + 1.2) / 2.4, month = (d % 30.4) < 1.2;
          dot(c, X, Y, .6 + front * 1.5 + (month ? .7 : 0), (.06 + front * .5 + (month ? .18 : 0)) * k * (.85 + .15 * Math.sin(t * 1.4 + ph)));
        }
        c.fillStyle = LAV;
        for (const [d, v, ph] of s.ev) {
          const [X, Y, Z] = P(d, v), front = (Z + 1.2) / 2.4, pulse = .5 + .5 * Math.sin(t * 1.8 + ph);
          c.globalAlpha = (.05 + .12 * pulse) * front * k; c.beginPath(); c.arc(X, Y, 6 + pulse * 10 * front, 0, 6.283); c.fill();
          dot(c, X, Y, 1.6 + front * 2.4, (.35 + .6 * front) * k);
        }
        c.globalAlpha = 1;
      },
    },

    // ---------------------------------------------------------------- a living network
    net: {
      init(w, h) { return { n: Array.from({ length: Math.round(80 * Q) }, () => ({ x: R(0, w), y: R(0, h), vx: R(-.25, .25), vy: R(-.2, .2), s: R(1.2, 2.6) })) }; },
      draw(c, s, w, h, t, m, k) {
        c.fillStyle = INK;
        const MX = m.x * w, MY = m.y * h, near = moved && m.x > 0 && m.x < 1 && m.y > 0 && m.y < 1;
        for (const p of s.n) {
          if (near) { const dx = MX - p.x, dy = MY - p.y, d = Math.hypot(dx, dy); if (d < 180) { p.vx += dx / d * .015; p.vy += dy / d * .015; } }
          p.vx *= .985; p.vy *= .985; p.vx += R(-.01, .01); p.vy += R(-.01, .01);
          p.x += p.vx; p.y += p.vy;
          if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20; if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;
        }
        const lim = phone ? 90 : 130, all = near ? [...s.n, { x: MX, y: MY, s: 2 }] : s.n;
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > lim) continue;
          const steps = Math.floor(d / 5), al = (1 - d / lim) * .7 * k;
          for (let q = 1; q < steps; q++) dot(c, lerp(a.x, b.x, q / steps), lerp(a.y, b.y, q / steps), 1, al);
        }
        for (const p of s.n) { dot(c, p.x, p.y, p.s, .85 * k); dot(c, p.x, p.y, p.s * 3, .06 * k); }
      },
    },

    // ---------------------------------------------------------------- a dotted world with arcs between cities
    globe: {
      init(w, h) {
        const cities = [[34, -118], [40.7, -74], [25.8, -80.2], [37.8, -122.4], [51.5, -.1], [48.9, 2.35], [38.9, 1.4], [25.2, 55.3], [35.7, 139.7]].map(([la, lo]) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)]; });
        const arcs = Array.from({ length: 7 }, () => { const i = Math.floor(R(0, cities.length)), j = (i + 1 + Math.floor(R(0, cities.length - 1))) % cities.length; return { a: cities[i], b: cities[j], ph: R(), sp: R(.15, .3) }; });
        return { pts: fib(Math.round(2600 * Q)), cities, arcs };
      },
      draw(c, s, w, h, t, m, k) {
        const cx = w / 2, cy = h * .56, r = Math.min(w * .3, h * .5) * (.8 + .2 * k), rot = t * .12 + (moved ? (m.x - .5) * .6 : 0), tilt = -.35;
        const ca = Math.cos(rot), sa = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
        const P = ([x, y, z]) => { const X = x * ca + z * sa; let Z = -x * sa + z * ca; const Y = y * ct - Z * st; Z = y * st + Z * ct; return [X, Y, Z]; };
        c.fillStyle = INK;
        sphere(c, s.pts, cx, cy, r, rot, k * .8, tilt);
        c.fillStyle = LAV;
        for (const g of s.arcs) {
          const n = 46;
          for (let q = 0; q <= n; q++) {
            const u = q / n, v = [lerp(g.a[0], g.b[0], u), lerp(g.a[1], g.b[1], u), lerp(g.a[2], g.b[2], u)], len = Math.hypot(...v), lift = 1 + Math.sin(u * Math.PI) * .28;
            const p = P(v.map(x => x / len * lift)); if (p[2] < -.1) continue;
            const head = Math.abs(u - (t * g.sp + g.ph) % 1) < .03;
            dot(c, cx + p[0] * r, cy + p[1] * r, head ? 2.4 : 1, (head ? 1 : .45) * k);
          }
        }
        for (const v of s.cities) { const p = P(v); if (p[2] > 0) { dot(c, cx + p[0] * r, cy + p[1] * r, 3, k); dot(c, cx + p[0] * r, cy + p[1] * r, 9, .12 * k); } }
      },
    },
  };

  const mount = cv => {
    const S = SCENES[cv.dataset.pfx]; if (!S) return;
    const c = cv.getContext('2d'); if (!c) return;
    let w = 0, h = 0, st = null, on = false, born = null;
    const t0 = performance.now();
    const size = () => {
      const r = cv.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return;
      cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); c.setTransform(DPR, 0, 0, DPR, 0, 0); st = S.init(w, h);
    };
    const paint = now => {
      if (!st) return;
      const t = (now - t0) / 1000, r = cv.getBoundingClientRect();
      if (born === null) born = t;
      const m = { x: (mx - r.left) / w, y: (my - r.top) / h };
      c.clearRect(0, 0, w, h); c.globalAlpha = 1;
      S.draw(c, st, w, h, t, m, reduced ? 1 : ease((t - born) / 2.2));
    };
    const frame = now => { if (!on) return; paint(now); requestAnimationFrame(frame); };
    size();
    if ('ResizeObserver' in window) new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - w) > 2 || Math.abs(r.height - h) > 2) { size(); if (reduced) paint(t0 + 4000); } }).observe(cv);
    if (reduced) { paint(t0 + 4000); return; }
    new IntersectionObserver(es => es.forEach(e => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }), { rootMargin: '120px' }).observe(cv);
  };

  const go = () => {
    const bg = getComputedStyle(document.body).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') BG = bg;
    document.querySelectorAll('canvas[data-pfx]').forEach(mount);
  };
  // owner (12-15): the closing world is the same size on every page and always the same distance under the last words
  // or buttons. Every band is the same height (CSS), so the world's radius matches; here its top is set a fixed gap below
  // whatever comes last before it (the band's own buttons, or the previous section's last line).
  const placeEnd = () => {
    document.querySelectorAll('.pfx-band').forEach(b => {
      const cv = b.querySelector('canvas'); if (!cv) return;
      const band = b.parentElement, host = band.classList.contains('pg-foot-world') ? band.previousElementSibling : band;
      if (!host) return;
      let bottom = -Infinity;
      host.querySelectorAll('p, h1, h2, h3, h4, a, button, img, video, li, figure, blockquote').forEach(e => {
        if (b.contains(e)) return; const r = e.getBoundingClientRect(); if (r.height && r.width) bottom = Math.max(bottom, r.bottom); });
      if (bottom === -Infinity) return;
      const cur = parseFloat(b.style.marginTop) || parseFloat(getComputedStyle(b).marginTop) || 0;
      const r = cv.getBoundingClientRect(), H = r.height, W = r.width, ph = innerWidth < 720;
      const rd = Math.min(W * (ph ? .5 : .39), H * .68), gap = Math.max(44, Math.min(84, innerHeight * .075));
      const topNoMargin = r.top - cur;
      b.style.marginTop = Math.round(bottom + gap - (topNoMargin + H - rd)) + 'px';
    });
  };
  const placeSoon = () => requestAnimationFrame(placeEnd);
  addEventListener('load', () => { placeSoon(); setTimeout(placeEnd, 1400); }); let lastW = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; placeSoon(); });   // phones: the address bar changes the height only; never move things mid-scroll
  if (document.fonts) document.fonts.ready.then(placeSoon);
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', () => { go(); placeSoon(); }) : (go(), placeSoon());
})();
