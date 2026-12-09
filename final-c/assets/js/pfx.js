// RASA World, particle scenes for the inner pages (owner, 2026-12-09: "particles are the way to go", "cool shit like that
// all over the site", "without making it super heavy"). One small 2D-canvas engine, seven scenes, picked by
// <canvas data-pfx="…">:
//   flow    Tabulah: a sphere of guests splits into streams that run into the platform's grid and light it up
//   dome    every closing band: a world rising on the horizon and someone standing in front of it; the head follows the mouse
//   rings   orbits around a core          galaxy  a slow spiral of points          wave  a field of points that the mouse lifts
//   net     a living network of nodes     globe   a dotted world with arcs and packets between cities
// A scene only animates while it is on screen, uses fewer points on phones, and draws one still frame for reduced motion.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 720px)').matches;
  const Q = phone ? .55 : 1;                                     // point budget
  const DPR = Math.min(2, devicePixelRatio || 1);
  const INK = '#ece8f6', LAV = '#c3b2ff', PEACH = '#ffd3b5';
  let BG = '#09090b';
  let mx = -1e4, my = -1e4, moved = false;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; moved = true; }, { passive: true });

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
        const C = wide ? [w * .15, h * .6] : [w * .2, h * .3];
        const Rr = wide ? Math.min(h * .2, w * .085) : Math.min(w * .13, h * .14);
        const BL = wide ? [w * .6, h * .1] : [w * .46, h * .46];
        const FL = wide ? [w * .67, h * .96] : [w * .58, h * .98];
        const D = wide ? [w * .5, -h * .16] : [w * .62, -h * .1];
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
        const at = (u, v) => [FL[0] + (BL[0] - FL[0]) * v + D[0] * u, FL[1] + (BL[1] - FL[1]) * v + D[1] * u];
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
          dot(c, p[0], p[1], 1.1 + glow * 1.4, (.26 + .2 * (1 - u) + glow * .8) * k);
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

    // ---------------------------------------------------------------- closing band: a world on the horizon, someone watching
    dome: {
      init(w, h) {
        const Y = h * .74, cx = w * .5, rd = Math.min(w * (phone ? .42 : .27), h * .64);
        const ground = Array.from({ length: Math.round(3200 * Q) }, () => { const z = Math.pow(Math.random(), 1.7); return [R(-.1, 1.1), z, R()]; });
        const rim = Array.from({ length: Math.round(2200 * Q) }, () => { const out = Math.random() < .55; return [R(Math.PI, Math.PI * 2), out ? Math.abs(G()) * (Math.random() < .2 ? 26 : 5) : -Math.abs(G()) * 5, R()]; });
        const inner = Array.from({ length: Math.round(600 * Q) }, () => { const a = R(Math.PI, Math.PI * 2), r = Math.sqrt(Math.random()); return [a, r, R()]; });
        const stars = Array.from({ length: Math.round(170 * Q) }, () => [R(), Math.pow(Math.random(), 1.4) * .7, R(), R(.3, 1)]);
        // the figure, seen from behind, facing the world (units of its height: feet at 0, up is negative); right half, mirrored
        const half = [[.034, -.845], [.06, -.825], [.118, -.8], [.142, -.775], [.152, -.72], [.158, -.6], [.156, -.5], [.15, -.44], [.138, -.415], [.122, -.425], [.12, -.5], [.118, -.6], [.106, -.68], [.096, -.6], [.094, -.52], [.1, -.47], [.094, -.3], [.084, -.12], [.084, -.03], [.098, -.004], [.088, 0], [.032, 0], [.034, -.04], [.036, -.2], [.03, -.36], [.012, -.43], [0, -.44]];
        const poly = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
        const inside = (x, y) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
        let per = 0; const seg = poly.map((p, i) => { const q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); per += l; return [p, q, l]; });
        const body = [];
        for (let i = 0; i < Math.round(900 * Q); i++) {           // light on the edges
          let d = Math.random() * per, sg = seg[0]; for (const s2 of seg) { if (d <= s2[2]) { sg = s2; break; } d -= s2[2]; }
          const [p0, q0, l] = sg, u = d / l, nx = (q0[1] - p0[1]) / l, ny = -(q0[0] - p0[0]) / l, inn = Math.abs(G()) * .006;
          body.push([lerp(p0[0], q0[0], u) - nx * inn, lerp(p0[1], q0[1], u) - ny * inn, 1, nx, ny]);
        }
        for (let i = 0; i < Math.round(500 * Q); i++) { const x = R(-.16, .16), y = R(-.85, 0); if (inside(x, y)) body.push([x, y, 0, 0, 0]); }
        const head = Array.from({ length: Math.round(420 * Q) }, () => { const a = R(0, Math.PI * 2), rim2 = Math.random() < .75; return [a, rim2 ? 1 - Math.abs(G()) * .1 : Math.sqrt(Math.random()) * .85, rim2]; });
        return { Y, cx, rd, ground, rim, inner, stars, poly, body, head, turn: .4, pitch: .3, comet: { t: R(2, 5) } };
      },
      draw(c, s, w, h, t, m, k) {
        const { Y, cx } = s, rd = s.rd * (.85 + .15 * k);
        c.fillStyle = INK;
        for (const [x, y, ph, a] of s.stars) dot(c, x * w, y * h, 1, a * .5 * k * (.55 + .45 * Math.sin(t * 1.7 + ph * 20)));
        // a comet now and then
        const ct = t - s.comet.t;
        if (ct > 0 && ct < 1.6) {
          const x0 = w * .18, y0 = h * .08, x1 = w * .42, y1 = h * .3, q = ease(ct / 1.6);
          for (let j = 0; j < 40; j++) { const b = q - j * .012; if (b < 0) break; dot(c, lerp(x0, x1, b) + G() * 1.5, lerp(y0, y1, b) + G() * 1.5, j ? 1.1 : 2.4, (1 - j / 40) * (1 - ct / 1.6) * .9 * k); }
        } else if (ct > 1.6) s.comet.t = t + R(5, 9);
        // inside the dome, a soft light the figure stands against
        c.save(); c.beginPath(); c.arc(cx, Y, rd, Math.PI, Math.PI * 2); c.closePath(); c.clip();
        const gl = c.createRadialGradient(cx, Y, rd * .05, cx, Y, rd);
        gl.addColorStop(0, `rgba(196, 178, 255, ${.3 * k})`); gl.addColorStop(.55, `rgba(160, 132, 255, ${.12 * k})`); gl.addColorStop(1, 'rgba(120, 100, 255, 0)');
        c.globalAlpha = 1; c.fillStyle = gl; c.fillRect(cx - rd, Y - rd, rd * 2, rd); c.restore(); c.fillStyle = INK;
        // and a faint haze
        for (const [a, r, ph] of s.inner) dot(c, cx + Math.cos(a) * r * rd, Y + Math.sin(a) * r * rd, 1, .1 * k * (.5 + .5 * Math.sin(t + ph * 9)));
        // the rim of the world, glowing
        for (const [a, off, ph] of s.rim) {
          const r = rd + off, x = cx + Math.cos(a) * r, y = Y + Math.sin(a) * r;
          dot(c, x, y, Math.abs(off) < 3 ? 1.5 : 1, (Math.abs(off) < 3 ? .85 : .32 / (1 + Math.abs(off) * .15)) * k * (.75 + .25 * Math.sin(t * 2 + ph * 30)));
        }
        // the ground, rolling slowly toward us; brighter where the world touches it
        for (const [x, z, ph] of s.ground) {
          const X = cx + (x - .5) * w * (1 + z * 1.6), yy = Y + Math.pow(z, 1.25) * (h - Y + 20) + Math.sin(x * 14 + t * .5 + z * 8) * 2.5 * z;
          const near = Math.exp(-Math.pow((X - cx) / (rd * 1.3), 2)) * Math.exp(-z * 5);
          dot(c, X, yy, .7 + z * 1.6, (.12 + .25 * (1 - z) + near * .9) * k * (.8 + .2 * Math.sin(t * 2 + ph * 40)));
        }
        // the figure stands before the world, its back to us; the head turns toward the mouse
        const H = rd * (phone ? .5 : .56), fx = cx + rd * .16, fy = Y + h * .025;
        const neckY = fy - .845 * H;
        let wt = .35, wp = .25;
        if (moved) {
          const r = c.canvas.getBoundingClientRect(), dx = (mx - r.left) - fx, dy = (my - r.top) - neckY;
          wt = clamp(dx / (H * .9), -1, 1); wp = clamp(-dy / (H * 1.4), -.6, .9);
        }
        s.turn = lerp(s.turn, wt, .07); s.pitch = lerp(s.pitch, wp, .07);
        const tu = s.turn, sg = Math.sign(tu) || 1, at = Math.abs(tu);
        const hr = .068 * H, hc = [fx + tu * .03 * H, neckY - .062 * H - s.pitch * .016 * H];
        const nose = [hc[0] + sg * hr * (.62 + .36 * at), hc[1] + hr * (.18 - s.pitch * .35)], nr = hr * .36 * Math.min(1, at * 1.5);
        const lx = cx, ly = Y - rd * .25;                      // where the light comes from
        // silhouette first (it hides the world), then the light on its edges
        c.globalAlpha = k; c.fillStyle = BG;
        c.beginPath(); s.poly.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](fx + x * H, fy + y * H)); c.closePath(); c.fill();
        c.fillRect(fx - .032 * H, neckY - .03 * H, .064 * H, .05 * H);
        c.beginPath(); c.ellipse(hc[0], hc[1], hr, hr * 1.08, 0, 0, Math.PI * 2); c.fill();
        if (nr > .5) { c.beginPath(); c.arc(nose[0], nose[1], nr, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = INK;
        for (const [x, y, rim, nx, ny] of s.body) {
          const X = fx + x * H, Yy = fy + y * H;
          if (!rim) { dot(c, X, Yy, .8, .05 * k); continue; }
          const vx = lx - X, vy = ly - Yy, vl = Math.hypot(vx, vy) || 1, lit = Math.max(0, (nx * vx + ny * vy) / vl);
          dot(c, X, Yy, 1.15, (.3 + .65 * lit) * k);
        }
        for (const [a, r, rim] of s.head) {
          const X = hc[0] + Math.cos(a) * r * hr, Yy = hc[1] + Math.sin(a) * r * hr * 1.08;
          if (!rim) { dot(c, X, Yy, .8, .05 * k); continue; }
          const vx = lx - X, vy = ly - Yy, vl = Math.hypot(vx, vy) || 1, lit = Math.max(0, (Math.cos(a) * vx + Math.sin(a) * vy) / vl);
          dot(c, X, Yy, 1.15, (.25 + .6 * lit + .25 * Math.max(0, Math.cos(a) * sg) * at) * k);
        }
        if (nr > .5) for (let j = 0; j < 18; j++) { const a = j / 18 * Math.PI * 2; if (Math.cos(a) * sg < -.1) continue; dot(c, nose[0] + Math.cos(a) * nr, nose[1] + Math.sin(a) * nr, 1.1, .8 * k); }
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
      init(w, h) { return { cols: Math.round((phone ? 54 : 110)), rows: phone ? 20 : 28, lift: 0 }; },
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
            dot(c, X, yb - hgt * (10 + z * 26), .7 + z * 1.4, (.1 + z * .55) * k * (.7 + .3 * hgt));
          }
        }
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
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : go();
})();
