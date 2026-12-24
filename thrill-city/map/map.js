// Thrill City night map. The park comes from the same data as the 3D park (v2/js/parkmap.js -> osm.js); nothing is copied here.
import { PARK, RIDES, RIDDEN, TOWERS, STAGE_SPOTS, PATHS, CHAINS, EDGE } from '../v2/js/parkmap.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s);
const svgEl = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- layout: the same conversion as v2/js/park.js (world = (grid - centre) * scale), drawn at U px per world unit ----------
const U = 5;
const S = PARK.scale * U; // one grid unit = S map units. Grid: x west->east, z north->south, so north (the entrance) is up.
const toW = (gx, gz) => [(gx - PARK.center[0]) * S, (gz - PARK.center[1]) * S];
const MX = 9.7, MZ = 10.9; // metres per grid unit (from osm.js)

function smooth(pts, closed, sub = 4) {
  const n = pts.length; if (n < 3) return pts.slice();
  const P = (i) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  const out = []; const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    for (let j = 0; j < sub; j++) {
      const t = j / sub, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function line(world, closed) {
  const pts = smooth(world, closed);
  if (closed) pts.push(pts[0]);
  const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, acc, L: acc[acc.length - 1] || 1, closed, d: 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') };
}
function chainLine(ch) {
  let g = ch.pts; const a = g[0], b = g[g.length - 1];
  if (ch.closed && g.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.75) g = g.slice(0, -1);
  return line(g.map((p) => toW(p[0], p[1])), !!ch.closed);
}
function at(pl, s) {
  s = pl.closed ? ((s % pl.L) + pl.L) % pl.L : clamp(s, 0, pl.L);
  let lo = 0, hi = pl.acc.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pl.acc[m] <= s) lo = m; else hi = m; }
  const f = (s - pl.acc[lo]) / (pl.acc[hi] - pl.acc[lo] || 1), a = pl.pts[lo], b = pl.pts[hi];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function distTo(pl, x, y) {
  let best = Infinity; const p = pl.pts;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], ay = p[i - 1][1], dx = p[i][0] - ax, dy = p[i][1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < best) best = d;
  }
  return best;
}

// ---------- the footpath network (for walking order and the route demo) ----------
const G = (() => {
  const nodes = [], adj = [], idx = new Map();
  const m = (a, b) => Math.hypot((a[0] - b[0]) * MX, (a[1] - b[1]) * MZ);
  const id = (p) => { const key = p[0].toFixed(1) + ',' + p[1].toFixed(1); let i = idx.get(key); if (i === undefined) { i = nodes.length; idx.set(key, i); nodes.push(p); adj.push([]); } return i; };
  const link = (a, b) => { if (a === b || adj[a].some((e) => e[0] === b)) return; const w = m(nodes[a], nodes[b]); adj[a].push([b, w]); adj[b].push([a, w]); };
  const segs = [], ends = [];
  PATHS.forEach((path, pi) => {
    for (let i = 0; i < path.length - 1; i++) { const a = id(path[i]), b = id(path[i + 1]); link(a, b); segs.push([a, b, pi]); }
    if (path.length > 1) ends.push([id(path[0]), pi], [id(path[path.length - 1]), pi]);
  });
  // OSM ways do not always share a node where they meet. 1: ways that cross get a node at the crossing
  const nSegs = segs.length;
  for (let i = 0; i < nSegs; i++) for (let j = i + 1; j < nSegs; j++) {
    const [a, b, pa] = segs[i], [c, d, pb] = segs[j]; if (pa === pb || a === c || a === d || b === c || b === d) continue;
    const A = nodes[a], Bn = nodes[b], C = nodes[c], D = nodes[d];
    const rx = Bn[0] - A[0], ry = Bn[1] - A[1], sx = D[0] - C[0], sy = D[1] - C[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) continue;
    const t = ((C[0] - A[0]) * sy - (C[1] - A[1]) * sx) / den, u = ((C[0] - A[0]) * ry - (C[1] - A[1]) * rx) / den;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    const n = id([+(A[0] + rx * t).toFixed(1), +(A[1] + ry * t).toFixed(1)]); for (const e of [a, b, c, d]) link(n, e);
  }
  // 2: a way that stops just short of another way joins it at the closest point
  for (const [e, pe] of ends) {
    const E = nodes[e]; let best = null, bd = 1.6;
    for (let i = 0; i < nSegs; i++) {
      const [a, b, pa] = segs[i]; if (pa === pe || a === e || b === e) continue;
      const A = nodes[a], Bn = nodes[b], dx = Bn[0] - A[0], dy = Bn[1] - A[1];
      const t = clamp(((E[0] - A[0]) * dx + (E[1] - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = A[0] + dx * t, py = A[1] + dy * t, d = Math.hypot(E[0] - px, E[1] - py);
      if (d < bd) { bd = d; best = [a, b, px, py]; }
    }
    if (best) { const n = id([+best[2].toFixed(1), +best[3].toFixed(1)]); link(e, n); link(n, best[0]); link(n, best[1]); }
  }
  // 3: join near-duplicates, then bridge the closest gaps until it is one network
  const uf = nodes.map((_, i) => i); const find = (i) => { while (uf[i] !== i) i = uf[i] = uf[uf[i]]; return i; };
  adj.forEach((es, x) => es.forEach(([y]) => { uf[find(x)] = find(y); }));
  const pairs = [];
  for (let x = 0; x < nodes.length; x++) for (let y = x + 1; y < nodes.length; y++) { const d = Math.hypot(nodes[x][0] - nodes[y][0], nodes[x][1] - nodes[y][1]); if (d < 9) pairs.push([d, x, y]); }
  pairs.sort((p, q) => p[0] - q[0]);
  for (const [d, x, y] of pairs) { if (d < 0.7 || find(x) !== find(y)) { link(x, y); uf[find(x)] = find(y); } }
  const nearest = (gx, gz) => { let best = 0, bd = Infinity; for (let i = 0; i < nodes.length; i++) { const d = Math.hypot(nodes[i][0] - gx, nodes[i][1] - gz); if (d < bd) { bd = d; best = i; } } return [best, bd]; };
  const dijkstra = (src) => {
    const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false); dist[src] = 0;
    for (let k = 0; k < n; k++) { let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || dist[u] === Infinity) break; done[u] = true; for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }
    return { dist, prev };
  };
  // 4: plazas are not mapped as ways, so a dead end that sits a few steps from the rest of the network, but a long walk around, crosses the gap
  for (let e = 0; e < nodes.length; e++) {
    if (adj[e].length !== 1) continue;
    const { dist } = dijkstra(e); let best = -1, bd = 8;
    for (let y = 0; y < nodes.length; y++) { if (y === e) continue; const d = Math.hypot(nodes[e][0] - nodes[y][0], nodes[e][1] - nodes[y][1]); if (d < bd && dist[y] > 5 * m(nodes[e], nodes[y])) { bd = d; best = y; } }
    if (best >= 0) link(e, best);
  }
  const cache = new Map();
  const from = (src) => { if (!cache.has(src)) cache.set(src, dijkstra(src)); return cache.get(src); };
  const path = (a, b) => { const { prev } = from(a); const out = [b]; let c = b; while (c !== a && prev[c] >= 0) { c = prev[c]; out.push(c); } return out.reverse(); };
  return { nodes, nearest, from, path, m };
})();

// ---------- what is on the map ----------
const RAN_2025 = ['tatsu', 'throttle', 'viper', 'revolution', 'ninja', 'carousel']; // X2 also ran in 2025; it has since closed, so it is not on this map
const TBC = '2027 ride list to be confirmed';
const tidy = (note) => note.replace(/\s*\(colou?rs? \?\)/g, '').trim();
const sentence = (s) => { s = tidy(s); return s.charAt(0).toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? '' : '.'); };
const items = [];
const add = (it) => { items.push(it); return it; };

for (const r of RIDES) {
  const ran = RAN_2025.includes(r.id);
  const rev = r.id === 'revolution'; // RASA's 2025 ride list calls it The New Revolution
  add({ id: r.id, layer: 'rides', kind: 'coaster', name: rev ? 'The New Revolution' : r.name, color: r.track, colors: [r.track, r.track2 || r.track], chains: CHAINS[r.chain] || [], ran,
    tag: ran ? 'Ride · Ran in 2025' : 'Ride · ' + TBC, short: ran ? 'Ride · ran in 2025' : 'Ride · 2027 to be confirmed', sub: ran ? 'Ran in 2025' : '2027 to be confirmed',
    lines: [sentence(r.note) + (rev ? ` Also known as ${r.name}.` : ''), ran ? 'It ran after dark at Thrill City 2025. ' + TBC + '.' : 'It did not run at Thrill City 2025.'],
    prio: ran ? 80 : 40, minPpg: ran ? 0 : 6.4 });
}
add({ id: RIDDEN.id, layer: 'rides', kind: 'coaster', name: RIDDEN.name, color: RIDDEN.track, colors: [RIDDEN.track, RIDDEN.track], chains: CHAINS[RIDDEN.layout] || [], ran: true,
  tag: 'Ride · Ran in 2025', short: 'Ride · ran in 2025', sub: 'Ran in 2025', lines: [tidy(RIDDEN.note) + ', 188 ft, seven inversions.', 'It ran after dark at Thrill City 2025. ' + TBC + '.'], prio: 82, minPpg: 0 });

for (const t of TOWERS) {
  if (t.kind === 'drop') add({ id: 'drop', layer: 'rides', kind: 'poi', glyph: 'drop', name: t.name.split(' / ').pop(), color: t.neon, x: t.x, z: t.z, chains: CHAINS.superman || [], colors: [t.neon, t.neon], minor: true,
    tag: 'Ride · ' + TBC, short: 'Ride · 2027 to be confirmed', sub: '2027 to be confirmed', lines: ['Drop tower on the side of the Superman tower.', 'It did not run at Thrill City 2025.'], prio: 38, minPpg: 6.4 });
  if (t.kind === 'sky') add({ id: 'sky', layer: 'rides', kind: 'poi', glyph: 'sky', name: t.name, color: 'var(--lilac)', x: t.x, z: t.z, minor: true,
    tag: 'Landmark', short: 'Landmark', lines: ['Observation tower on the summit, above Tatsu and Ninja.', 'A meeting point you can spot from most of the park.'], prio: 60, minPpg: 5.2 });
  if (t.kind === 'carousel') add({ id: 'carousel', layer: 'rides', kind: 'poi', glyph: 'carousel', name: 'The ' + t.name, color: 'var(--cream)', x: t.x, z: t.z, ran: true,
    tag: 'Ride · Ran in 2025', short: 'Ride · ran in 2025', sub: 'Ran in 2025', lines: ['The one ride on this map with no drop.', 'It ran at Thrill City 2025. ' + TBC + '.'], prio: 78, minPpg: 0 });
  if (t.kind === 'gate') add({ id: 'gate', layer: 'ess', kind: 'poi', glyph: 'gate', name: 'Entrance', color: 'var(--cream)', x: t.x, z: t.z,
    tag: 'Essentials · Main gate', short: 'Essentials · main gate', lines: ['The main gate, at the north end of the park.', 'The 2025 night ran from 8 PM to 3 AM.'], prio: 90, minPpg: 0 });
}

const STAGE_COLOR = ['var(--teal)', 'var(--amber)', 'var(--violet)'];
const STAGE_WORLD = ['Neon Jungle, the teal one.', 'Gold Rush, the amber one.', 'The violet one.'];
STAGE_SPOTS.forEach((s, i) => {
  const [name, spot] = s.label.split(' · ');
  add({ id: 's' + (i + 1), layer: 'stages', kind: 'stage', num: name.replace(/\D/g, ''), name, color: STAGE_COLOR[i], x: s.x, z: s.z,
    tag: 'Stage · Lineup drops soon', short: 'Stage · lineup drops soon', sub: 'Lineup drops soon', lines: [name + ', lineup drops soon.', STAGE_WORLD[i] + ' Concept spot at ' + spot + '; 2027 stage positions are to be confirmed.'], prio: 100, minPpg: 0 });
});

// Illustrative spots. Each is snapped to the nearest footpath node; none is a real 2025 position.
const ART_TAG = '2025 installation; 2027 artists to be confirmed';
const ART_ILL = 'Illustrative position, not where it stood in 2025.';
[['a1', 'Olivia Steele', 'Neon text.', 31.9, 37.5],
  ['a2', "Maejor's Vibration Forest", 'A forest of healing-frequency sound.', 13.3, 69.8],
  ['a3', 'Secular Sabbath', 'Ambient calm area. Sit down for a minute.', 27.4, 87.7],
  ['a4', 'Punkmetender', 'Butterfly street art.', 39.7, 48.8],
  ['a5', 'Liquid PXL', 'LED sculpture, from Los Angeles.', 52.7, 81.2],
].forEach(([id, name, what, x, z]) => add({ id, layer: 'art', kind: 'poi', glyph: 'art', name, color: 'var(--pink)', x, z, minor: true, snap: true, tag: ART_TAG, short: '2025 installation', sub: '2025 installation', lines: [what], ill: ART_ILL, prio: 30, minPpg: 6.4 }));

const FOOD_ILL = 'Illustrative position';
[['f1', 'Bar by the gate', 'bar', 'Full bar with cocktails and mocktails, as in 2025.', 27.2, 21.8],
  ['f2', 'Bar by Stage 02', 'bar', 'Full bar with cocktails and mocktails, as in 2025.', 48.0, 66.5],
  ['f3', 'Bar on the west side', 'bar', 'Full bar with cocktails and mocktails, as in 2025.', 17.4, 60.2],
  ['f4', 'Food trucks, centre', 'food', 'Food trucks, as in 2025.', 40.3, 40.1],
  ['f5', 'Food trucks, south', 'food', 'Food trucks, as in 2025.', 47.6, 86.3],
].forEach(([id, name, glyph, what, x, z]) => add({ id, layer: 'food', kind: 'poi', glyph, name, color: 'var(--cherry)', x, z, minor: true, snap: true, tag: 'Food and bars', short: 'Food and bars', lines: [what], ill: FOOD_ILL, prio: 20, minPpg: 9 }));

const ESS_LINE = 'The final services map comes with the venue.';
[['e1', 'First aid', 'aid', 28.5, 16.0],
  ['e2', 'Lockers', 'lock', 22.0, 26.6],
  ['e3', 'Restrooms', 'wc', 24.2, 38.2],
  ['e4', 'Restrooms', 'wc', 53.1, 75.0],
  ['e5', 'Restrooms', 'wc', 18.0, 84.7],
  ['e6', 'Water', 'water', 41.0, 54.4],
  ['e7', 'Water', 'water', 37.7, 85.1],
  ['e8', 'Water', 'water', 19.1, 54.3],
].forEach(([id, name, glyph, x, z]) => add({ id, layer: 'ess', kind: 'poi', glyph, name, color: 'var(--cream)', x, z, minor: true, snap: true, tag: 'Essentials', short: 'Essentials', lines: [ESS_LINE], ill: 'Illustrative position', prio: 10, minPpg: 9 }));

const byId = new Map(items.map((it) => [it.id, it]));
const GATE = byId.get('gate');

// geometry per item: track lines, a label point, the footpath node you walk to
for (const it of items) {
  it.lines2 = (it.chains || []).map(chainLine);
  if (it.kind === 'coaster') {
    const all = it.chains.flatMap((c) => c.pts); const xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
    it.x = (Math.min(...xs) + Math.max(...xs)) / 2; it.z = (Math.min(...zs) + Math.max(...zs)) / 2;
    let best = [0, Infinity]; for (const p of all) { const n = G.nearest(p[0], p[1]); if (n[1] < best[1]) best = n; }
    it.node = best[0];
  } else {
    const n = G.nearest(it.x, it.z);
    it.node = n[0];
    if (it.snap) { it.x = G.nodes[n[0]][0]; it.z = G.nodes[n[0]][1]; }
    it.spur = !it.snap && n[1] > 1.2;
  }
  [it.wx, it.wy] = toW(it.x, it.z);
}

// ---------- drawing ----------
// Two layers. The still drawing (ground, paths, tracks) is a canvas, cheap to redraw while the map moves.
// Everything you can tap or that moves by itself (pins, labels, cars, beams, routes) is SVG on top, so it stays crisp and accessible.
const svg = $('#map'), defs = $('#defs'), over = $('#over'), fx = $('#fx'), pinsG = $('#pins'), stage = $('#stage');
const base = $('#base'), ctx = base.getContext('2d'); let bdpr = 1, baseDirty = true;
const cssv = getComputedStyle(document.documentElement), rgbaMemo = new Map();
function rgba(c, a) { // '#rrggbb', '--token' or 'var(--token)' -> canvas colour with alpha
  const key = c + a; if (rgbaMemo.has(key)) return rgbaMemo.get(key);
  const m = /(--[\w-]+)/.exec(c); let x = (m ? cssv.getPropertyValue(m[1]) : c).trim().replace('#', ''); if (x.length === 3) x = [...x].map((q) => q + q).join('');
  const n = parseInt(x, 16), out = `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; rgbaMemo.set(key, out); return out;
}
const glowIds = new Map();
function glow(color) {
  if (glowIds.has(color)) return glowIds.get(color);
  const id = 'glow' + glowIds.size; const g = svgEl('radialGradient', { id }, defs);
  [[0, 0.55], [0.35, 0.22], [1, 0]].forEach(([o, a]) => { const s = svgEl('stop', { offset: o, 'stop-opacity': a }, g); s.style.stopColor = color; });
  glowIds.set(color, id); return id;
}

// park outline: EDGE is the radius every 2 degrees around the centre, in grid units
const outline = EDGE.map((r, i) => { const a = (i / EDGE.length) * Math.PI * 2; return [Math.cos(a) * r * S, Math.sin(a) * r * S]; });
const outlineP = new Path2D('M' + outline.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z');
const B = { x0: Math.min(...outline.map((p) => p[0])), x1: Math.max(...outline.map((p) => p[0])), y0: Math.min(...outline.map((p) => p[1])), y1: Math.max(...outline.map((p) => p[1])) };
const contourP = new Path2D(); // the hills as contour rings: the summit and the south ridge
for (const [gx, gz, rad, height] of PARK.hills) { const [cx, cy] = toW(gx, gz); const n = Math.min(6, Math.round(height / 2.2)); if (n > 1) for (let i = 1; i <= n; i++) { const r = (rad * S * i) / (n + 0.4); contourP.moveTo(cx + r, cy); contourP.arc(cx, cy, r, 0, Math.PI * 2); } }
const walkP = new Path2D(PATHS.filter((p) => p.length > 1).map((p) => line(p.map((q) => toW(q[0], q[1])), false).d).join(''));
const trackItems = items.filter((i) => i.lines2.length).sort((a, b) => (a.ran ? 1 : 0) - (b.ran ? 1 : 0)); // dim ones first, the 2025 rides on top
for (const it of trackItems) for (const pl of it.lines2) pl.p2 = new Path2D(pl.d + (pl.closed ? 'Z' : ''));
const stageItems = items.filter((i) => i.kind === 'stage');
for (const it of stageItems) { const g = ctx.createRadialGradient(it.wx, it.wy, 0, it.wx, it.wy, 9 * S); g.addColorStop(0, rgba(it.color, 0.5)); g.addColorStop(0.35, rgba(it.color, 0.2)); g.addColorStop(1, rgba(it.color, 0)); it.pool = g; }

function drawBase() {
  baseDirty = false;
  const k = view.k, u = density() / k; // u: map units per design pixel, so lines thicken gently as you zoom in
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, base.width, base.height);
  ctx.setTransform(bdpr * k, 0, 0, bdpr * k, bdpr * view.tx, bdpr * view.ty);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const st = (p, c, a, w) => { ctx.strokeStyle = rgba(c, a); ctx.lineWidth = w * u; ctx.stroke(p); };
  st(outlineP, '--violet', 0.07, 10); ctx.fillStyle = rgba('--ink-2', 0.62); ctx.fill(outlineP);
  ctx.save(); ctx.clip(outlineP); st(contourP, '--lilac', 0.085, 1); ctx.restore();
  st(outlineP, '--lilac', 0.34, 1.1);
  if (state.layers.stages) for (const it of stageItems) { ctx.fillStyle = it.pool; ctx.beginPath(); ctx.arc(it.wx, it.wy, 9 * S, 0, Math.PI * 2); ctx.fill(); }
  st(walkP, '--amber', 0.075, 7); st(walkP, '--cream', 0.5, 1.15); // footpaths: a warm halo and a pale core
  if (!state.layers.rides) return;
  for (const it of trackItems) {
    const sel = it.id === state.sel, hot = it === hov;
    it.lines2.forEach((pl, ci) => {
      const c = it.colors[Math.min(ci, 1)];
      if (it.ran || sel) { st(pl.p2, c, sel ? 0.16 : 0.085, sel ? 24 : 16); st(pl.p2, c, sel || hot ? 0.34 : 0.2, 8); st(pl.p2, c, 1, 2.8); st(pl.p2, '--cream', 0.78, 0.9); } // neon: three halos and a hot core
      else st(pl.p2, c, hot ? 0.8 : 0.4, 1.5);
    });
  }
}

const planPath = svgEl('path', { class: 'plan' }, over);
const demoHalo = svgEl('path', { class: 'demo-h' }, over), demoPath = svgEl('path', { class: 'demo' }, over);
const beamsG = svgEl('g', {}, fx), carsG = svgEl('g', { class: 'cars' }, fx), walkerG = svgEl('g', { style: 'display:none' }, fx);
svgEl('circle', { class: 'walker-h', r: 11 }, walkerG); svgEl('circle', { class: 'walker', r: 4.2 }, walkerG);

// coaster cars: small dots that run each footprint in a loop
const cars = [];
for (const it of trackItems) it.lines2.forEach((pl, ci) => {
  if (pl.L < 60) return;
  const n = it.ran ? 3 : 1; const speed = (it.ran ? 9 : 5.5) * S; const off = ((ci * 0.37 + items.indexOf(it) * 0.21) % 1) * pl.L;
  for (let j = 0; j < n; j++) {
    const cg = svgEl('g', {}, carsG); cg.style.setProperty('--c', it.colors[Math.min(ci, 1)]);
    if (it.ran) svgEl('circle', { class: 'car-h', r: 6.5 - j * 1.2 }, cg);
    svgEl('circle', { class: 'car' + (it.ran ? '' : ' dim'), r: it.ran ? 2.7 - j * 0.45 : 1.9 }, cg);
    cars.push({ el: cg, pl, off: off - j * 0.95 * S, speed, it });
  }
});

// stages: two sweeping beams each (the pool of light on the ground is drawn on the canvas)
for (const it of stageItems) {
  const lg = svgEl('linearGradient', { id: 'beam-' + it.id }, defs);
  [[0, 0.6], [1, 0]].forEach(([o, a]) => { const s = svgEl('stop', { offset: o, 'stop-opacity': a }, lg); s.style.stopColor = it.color; });
  const g = svgEl('g', { class: 'beams' }, beamsG); const w = svgEl('g', { class: 'beamwrap' }, g); it.beamEl = g;
  // each beam is a wedge whose bounding box starts at the stage, so the gradient runs from the lamp outwards
  const mk = (cls, len, wide, rot) => { const r = svgEl('g', { transform: `rotate(${rot})` }, w); svgEl('path', { class: 'beam ' + cls, d: `M0 0L${len} ${-wide}L${len} ${wide}Z`, fill: `url(#beam-${it.id})` }, r); };
  mk('b1', 96, 11, 20 + 110 * items.indexOf(it)); mk('b2', 74, 8, 200 + 70 * items.indexOf(it));
}

// pins and labels (screen space: they keep their size while the map zooms)
const GLYPH = {
  art: '<path class="gly fill" d="M0-5.6L1.5-1.5L5.6 0L1.5 1.5L0 5.6L-1.5 1.5L-5.6 0L-1.5-1.5Z"/>',
  bar: '<path class="gly" d="M-4.4-3.8H4.4L0 0.9ZM0 0.9V4.5M-2.5 4.5H2.5"/>',
  food: '<path class="gly" d="M-4.4-0.8A4.4 3.6 0 0 1 4.4-0.8ZM-4.8 1.5H4.8M-4.1 4H4.1"/>',
  aid: '<path class="gly" style="stroke-width:2.2" d="M0-4.2V4.2M-4.2 0H4.2"/>',
  lock: '<path class="gly" d="M-3.6-0.4H3.6V4.4H-3.6ZM-2.1-0.4V-2.5A2.1 2.1 0 0 1 2.1-2.5V-0.4"/>',
  wc: '<text class="glytxt" y="2.6">WC</text>',
  water: '<path class="gly" d="M0-5C2.4-1.8 3.9 0.2 3.9 1.8A3.9 3.9 0 0 1-3.9 1.8C-3.9 0.2-2.4-1.8 0-5Z"/>',
  gate: '<path class="gly" d="M-4.2 4.4V-0.6A4.2 4.2 0 0 1 4.2-0.6V4.4M-6 4.4H6"/>',
  carousel: '<path class="gly" d="M-5 -0.6L0-5L5-0.6ZM-3.6-0.6V4.4M0-0.6V4.4M3.6-0.6V4.4M-5 4.4H5"/>',
  drop: '<path class="gly" d="M0-5.2V5M-2.8 2.2L0 5L2.8 2.2M-2.4-5.2H2.4"/>',
  sky: '<path class="gly" d="M0 5.4V-1.6M-3.4-1.6H3.4L2.2-4.6H-2.2ZM-2.4 5.4H2.4"/>',
};
const pins = [];
const gateNode = GATE.node, fromGate = G.from(gateNode).dist;
items.slice().sort((a, b) => fromGate[a.node] - fromGate[b.node]).forEach((it, i) => {
  const g = svgEl('g', { class: `pin ${it.layer} ${it.kind}${it.ran ? ' ran' : ''}${it.minor ? ' minor' : ''}`, 'data-id': it.id, role: 'button', tabindex: 0, 'aria-label': `${it.name}. ${it.tag}` }, pinsG);
  g.style.setProperty('--c', it.color); g.style.setProperty('--i', i);
  const pop = svgEl('g', { class: 'pop' }, g);
  const p = { it, el: g, R: 0, rect: null, w1: 40, w2: 0 }; it.pin = p;
  if (it.kind === 'stage') {
    svgEl('circle', { class: 'pulse', r: 9 }, pop); svgEl('circle', { class: 'pulse p2', r: 9 }, pop);
    svgEl('circle', { class: 'glow', r: 26, fill: `url(#${glow(it.color)})` }, pop);
    svgEl('circle', { class: 'ring', r: 14 }, pop); svgEl('circle', { class: 'sdot', r: 10 }, pop);
    svgEl('text', { class: 'snum', y: 3.2 }, pop).textContent = it.num; p.R = 11;
  } else if (it.kind === 'poi') {
    svgEl('circle', { class: 'glow', r: 19, fill: `url(#${glow(it.color)})` }, pop);
    svgEl('circle', { class: 'ring', r: 13 }, pop);
    const ico = svgEl('g', { class: 'ico' }, pop); svgEl('circle', { class: 'chipc', r: 9.5 }, ico); ico.insertAdjacentHTML('beforeend', GLYPH[it.glyph]);
    svgEl('circle', { class: 'mini', r: 3.4 }, pop); p.R = 10.5;
  }
  const lbl = svgEl('g', { class: 'lbl' }, pop); p.lbl = lbl;
  if (it.kind === 'coaster') p.tick = svgEl('circle', { class: 'tick', r: it.ran ? 2.4 : 1.6, cy: -3.4 }, lbl);
  p.t1 = svgEl('text', { class: 't1' }, lbl); p.t1.textContent = it.name.toUpperCase();
  if (it.sub) { p.t2 = svgEl('text', { class: 't2', y: 11 }, lbl); p.t2.textContent = it.sub.toUpperCase(); }
  const b = svgEl('g', { class: 'badge' }, it.kind === 'coaster' ? lbl : pop); svgEl('circle', { r: 7 }, b); p.badge = b; p.bnum = svgEl('text', { y: 3.1 }, b);
  if (it.kind !== 'coaster') b.setAttribute('transform', it.kind === 'stage' ? 'translate(12 -12)' : 'translate(9 -10)');
  pins.push(p);
});

// ---------- state ----------
const LS = 'tc-map-night-v1';
const state = { sel: null, plan: [], layers: { rides: true, stages: true, art: true, food: true, ess: true }, prevPlan: null, shared: false };
const view = { k: 1, tx: 0, ty: 0 };
let k0 = 1, sw = 1, sh = 1, sx0 = 0, sy0 = 0, isHome = true, dirty = true, labelsDue = true, tween = null;
const ppg = () => view.k * S;
const kMax = () => clamp(k0 * 10, 3.2, 6);
const isPhone = () => innerWidth <= 820;
const visible = (it) => state.layers[it.layer];

let topInset = 80;
function freeRect() { // the part of the stage the map should sit in when it is at rest
  const top = topInset; const phone = isPhone();
  return { x0: phone ? 12 : 28, x1: sw - (phone ? 12 : 28), y0: top, y1: sh - (phone ? 58 : 72) };
}
function homeView() {
  const f = freeRect(); const pad = isPhone() ? 4 : 10;
  const k = Math.min((f.x1 - f.x0 - pad * 2) / (B.x1 - B.x0), (f.y1 - f.y0 - pad * 2) / (B.y1 - B.y0));
  return { k, tx: (f.x0 + f.x1) / 2 - ((B.x0 + B.x1) / 2) * k, ty: (f.y0 + f.y1) / 2 - ((B.y0 + B.y1) / 2) * k };
}
function limit(v) {
  v.k = clamp(v.k, k0 * 0.8, kMax());
  const cx = clamp((sw / 2 - v.tx) / v.k, B.x0, B.x1), cy = clamp((sh / 2 - v.ty) / v.k, B.y0, B.y1);
  v.tx = sw / 2 - cx * v.k; v.ty = sh / 2 - cy * v.k; return v;
}
function setView(v) { Object.assign(view, limit({ ...view, ...v })); dirty = true; labelsDue = true; }
const ease = (t) => 1 - Math.pow(1 - t, 4);
function flyTo(v, ms = 520) { const to = limit({ ...view, ...v }); if (REDUCED) ms = 1; tween = { from: { ...view }, to, t0: performance.now(), ms }; }
let uiRects = [];
function measure() {
  const r = stage.getBoundingClientRect(); sw = r.width; sh = r.height; sx0 = r.left; sy0 = r.top;
  bdpr = Math.min(devicePixelRatio || 1, 2); const bw = Math.round(sw * bdpr), bh = Math.round(sh * bdpr); if (base.width !== bw || base.height !== bh) { base.width = bw; base.height = bh; } topInset = $('.over-top').getBoundingClientRect().bottom - sy0 + 10; stage.style.setProperty('--top', Math.round(topInset) + 'px');
  // the controls that float over the map: labels keep clear of them
  uiRects = [isPhone() ? '.over-top' : '#chips', '.legend', '.zoom', '#route', '#night-open', '.mapkey', '.head .cta'].map((q) => $(q)?.getBoundingClientRect())
    .filter((b) => b && b.width && b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom)
    .map((b) => [b.left - sx0 - 5, b.top - sy0 - 5, b.right - sx0 + 5, b.bottom - sy0 + 5, null]);
  k0 = homeView().k; if (isHome) Object.assign(view, homeView()); else setView({}); dirty = true; labelsDue = true;
}
function zoomAt(x, y, f) { const k = clamp(view.k * f, k0 * 0.8, kMax()); const wx = (x - view.tx) / view.k, wy = (y - view.ty) / view.k; setView({ k, tx: x - wx * k, ty: y - wy * k }); labelsDue = true; }
function userMoved() { isHome = false; tween = null; if (demo) demo.follow = false; }

// ---------- labels: highest priority first, a label that would touch another one waits for a closer zoom ----------
function measureLabels() {
  for (const p of pins) { p.w1 = p.t1.getComputedTextLength() || p.w1; p.w2 = p.t2 ? p.t2.getComputedTextLength() || 0 : 0; }
  labelsDue = true;
}
function relabel() {
  labelsDue = false;
  const d = ppg(), near = d >= 10, far = d < 5.2, placed = uiRects.slice();
  stage.classList.toggle('znear', near); stage.classList.toggle('zfar', far);
  const vis = pins.filter((p) => visible(p.it));
  const planIx = (p) => state.plan.indexOf(p.it.id);
  for (const p of vis) {
    p.sx = p.it.wx * view.k + view.tx; p.sy = p.it.wy * view.k + view.ty;
    const mini = far && p.it.minor && p.it.id !== state.sel && planIx(p) < 0;
    p.r = p.R ? (mini ? 5 : p.R) : 0;
    if (p.r) placed.push([p.sx - p.r, p.sy - p.r, p.sx + p.r, p.sy + p.r, p]);
  }
  const pr = (p) => (p.it.id === state.sel ? 1000 : planIx(p) >= 0 ? 900 : p.it.prio);
  for (const p of vis.slice().sort((a, b) => pr(b) - pr(a))) {
    const it = p.it, forced = pr(p) >= 900, two = near && p.t2, w = Math.max(p.w1, two ? p.w2 : 0), lead = it.kind === 'coaster' ? (planIx(p) >= 0 ? 20 : 9) : 0, r = p.r; // a stop's number sits where the dot was and needs a little more room
    let pick = null;
    const inside = p.sx > 0 && p.sx < sw && p.sy > (isPhone() ? topInset - 10 : 0) && p.sy < sh; // a pin that is off the map area gets no label, so no label is ever cut by the edge
    if (inside && (forced || d >= it.minPpg)) {
      const top = -8.5, bot = two ? 13 : 1.5; // the capitals' box around the first baseline
      const cands = it.kind === 'coaster'
        ? [[lead / 2, 3.5, 'middle'], [lead / 2, -12, 'middle'], [lead / 2, 20, 'middle'], [lead / 2, -26, 'middle'], [lead / 2, 34, 'middle']]
        : [[r + 6, 3.5, 'start'], [-r - 6, 3.5, 'end'], [0, r + 13, 'middle'], [0, -r - (two ? 17 : 6), 'middle']];
      if (it.id === 'gate') cands.unshift(cands.pop());
      for (const c of cands) {
        const xa = c[2] === 'start' ? c[0] : c[2] === 'end' ? c[0] - w : c[0] - w / 2;
        const rc = [p.sx + xa - lead - 2, p.sy + c[1] + top - 1, p.sx + xa + w + 2, p.sy + c[1] + bot + 1, p];
        if (rc[0] < 4 || rc[2] > sw - 4) continue;
        if (placed.some((q) => q[4] !== p && rc[0] < q[2] && rc[2] > q[0] && rc[1] < q[3] && rc[3] > q[1])) continue;
        pick = { c, rc, xa }; break;
      }
      if (!pick && forced) { const c = cands[p.sx > sw / 2 && it.kind !== 'coaster' ? 1 : 0], xa = c[2] === 'start' ? c[0] : c[2] === 'end' ? c[0] - w : c[0] - w / 2; pick = { c, xa, rc: [p.sx + xa - lead, p.sy + c[1] + top, p.sx + xa + w, p.sy + c[1] + bot, p] }; }
    }
    p.lbl.classList.toggle('hide', !pick);
    if (pick) {
      p.lbl.setAttribute('transform', `translate(${pick.xa.toFixed(1)} ${pick.c[1]})`);
      if (p.tick) p.tick.setAttribute('cx', -7);
      if (it.kind === 'coaster') p.badge.setAttribute('transform', 'translate(-11 -3.4)');
      placed.push(pick.rc); p.rect = [pick.rc[0] - p.sx, pick.rc[1] - p.sy, pick.rc[2] - p.sx, pick.rc[3] - p.sy];
    } else p.rect = null;
  }
}

// ---------- frame loop ----------
const density = () => clamp(Math.pow(ppg() / 7.5, 0.6), 0.6, 2.6);
let lastT = performance.now(), lastU = '', lastB = '', lastLabel = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - lastT) / 1000); lastT = now;
  if (tween) { const t = clamp((now - tween.t0) / tween.ms, 0, 1), e = ease(t); for (const q of ['k', 'tx', 'ty']) view[q] = tween.from[q] + (tween.to[q] - tween.from[q]) * e; if (t >= 1) tween = null; dirty = true; labelsDue = true; }
  if (demo) stepDemo(now, dt);
  if (dirty) {
    dirty = false;
    drawBase(); over.setAttribute('transform', `translate(${view.tx.toFixed(2)} ${view.ty.toFixed(2)}) scale(${view.k.toFixed(5)})`);
    const dn = density(), uStr = (dn / view.k).toFixed(4), bStr = clamp(dn, 0.7, 1.5).toFixed(2);
    if (uStr !== lastU) { lastU = uStr; over.style.setProperty('--u', uStr); } if (bStr !== lastB) { lastB = bStr; beamsG.style.setProperty('--bs', bStr); }
    for (const p of pins) p.el.setAttribute('transform', `translate(${(p.it.wx * view.k + view.tx).toFixed(1)} ${(p.it.wy * view.k + view.ty).toFixed(1)})`);
    drawScale();
    for (const it of items) if (it.beamEl) it.beamEl.setAttribute('transform', `translate(${(it.wx * view.k + view.tx).toFixed(1)} ${(it.wy * view.k + view.ty).toFixed(1)})`);
  }
  if (baseDirty) drawBase();
  if (labelsDue && !tween && now - lastLabel > (drag?.moved || demo ? 140 : 0)) { lastLabel = now; relabel(); } // while the map is moving, labels catch up a few times a second
  if (state.layers.rides) {
    const cs = clamp(density(), 0.7, 1.6);
    for (const c of cars) {
      if (!REDUCED) c.off += c.speed * dt;
      const [x, y] = at(c.pl, c.pl.closed ? c.off : ((c.off % c.pl.L) + c.pl.L) % c.pl.L);
      c.el.setAttribute('transform', `translate(${(x * view.k + view.tx).toFixed(1)} ${(y * view.k + view.ty).toFixed(1)}) scale(${cs.toFixed(2)})`);
    }
  }
  requestAnimationFrame(frame);
}

const scaleBar = $('#scale-bar'), scaleT = $('#scale-t'); let scaleM = 0;
function drawScale() { // east-west scale: one grid unit is about 9.7 m
  const m = [500, 200, 100, 50, 25, 10].find((v) => (v / MX) * ppg() <= 110) || 10;
  scaleBar.style.width = ((m / MX) * ppg()).toFixed(1) + 'px'; if (m !== scaleM) { scaleM = m; scaleT.textContent = `about ${m} m`; }
}

// ---------- picking: one pointer handler for the whole map, so a press that travels is always a drag ----------
function pick(x, y, coarse) {
  let best = null, bd = Infinity;
  for (const p of pins) {
    if (!visible(p.it)) continue;
    const dx = x - (p.it.wx * view.k + view.tx), dy = y - (p.it.wy * view.k + view.ty);
    if (p.R) { const d = Math.hypot(dx, dy); if (d < (coarse ? 22 : 15) && d < bd) { bd = d; best = p.it; } }
    if (p.rect && dx >= p.rect[0] - 3 && dx <= p.rect[2] + 3 && dy >= p.rect[1] - 4 && dy <= p.rect[3] + 4 && bd > 12) { bd = 12; best = p.it; }
  }
  if (best) return best;
  const wx = (x - view.tx) / view.k, wy = (y - view.ty) / view.k, lim = (coarse ? 16 : 9) / view.k; bd = lim;
  for (const it of items) { if (!visible(it)) continue; for (const pl of it.lines2) { const d = distTo(pl, wx, wy); if (d < bd) { bd = d; best = it; } } }
  return best;
}
const ptrs = new Map(); let drag = null, pinch = null, hov = null;
const local = (e) => [e.clientX - sx0, e.clientY - sy0];
svg.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  try { svg.setPointerCapture(e.pointerId); } catch {}
  const [x, y] = local(e); ptrs.set(e.pointerId, [x, y]); tween = null;
  if (ptrs.size === 1) drag = { x, y, tx: view.tx, ty: view.ty, moved: false, coarse: e.pointerType !== 'mouse' };
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: view.k, wx: (mx - view.tx) / view.k, wy: (my - view.ty) / view.k }; if (drag) drag.moved = true; userMoved(); }
});
svg.addEventListener('pointermove', (e) => {
  const [x, y] = local(e);
  if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') hover(pick(x, y, false)); return; }
  ptrs.set(e.pointerId, [x, y]);
  if (ptrs.size >= 2 && pinch) {
    const [a, b] = [...ptrs.values()]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const k = clamp(pinch.k * (Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d), k0 * 0.8, kMax());
    setView({ k, tx: mx - pinch.wx * k, ty: my - pinch.wy * k });
  } else if (drag) {
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) > 6) { drag.moved = true; drag.x = x; drag.y = y; svg.classList.add('dragging'); hover(null); userMoved(); }
    if (drag.moved) setView({ tx: drag.tx + x - drag.x, ty: drag.ty + y - drag.y });
  }
});
function release(e) {
  if (!ptrs.has(e.pointerId)) return;
  const [x, y] = local(e); ptrs.delete(e.pointerId);
  if (ptrs.size === 1) { const [p] = [...ptrs.values()]; pinch = null; drag = { x: p[0], y: p[1], tx: view.tx, ty: view.ty, moved: true, coarse: true }; return; }
  if (ptrs.size) return;
  const d = drag; drag = null; pinch = null; svg.classList.remove('dragging'); labelsDue = true;
  if (d && !d.moved && e.type === 'pointerup') { const it = pick(x, y, d.coarse); if (it) select(it.id); else { if (state.sel) select(null); closeNight(); } }
}
svg.addEventListener('pointerup', release); svg.addEventListener('pointercancel', release);
svg.addEventListener('pointerleave', () => hover(null));
function hover(it) {
  if (it === hov) return;
  hov = it; baseDirty = true;
  svg.classList.toggle('pointing', !!it);
}
svg.addEventListener('wheel', (e) => {
  e.preventDefault(); const [x, y] = local(e); userMoved();
  zoomAt(x, y, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 0.012 : 0.0018)));
}, { passive: false });
svg.addEventListener('keydown', (e) => {
  const pin = e.target.closest?.('.pin');
  if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(pin.dataset.id, true); return; }
  const step = 70, f = freeRect(), cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
  const move = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
  if (move) { e.preventDefault(); userMoved(); setView({ tx: view.tx + move[0], ty: view.ty + move[1] }); labelsDue = true; }
  else if (e.key === '+' || e.key === '=') { userMoved(); zoomAt(cx, cy, 1.4); }
  else if (e.key === '-') { userMoved(); zoomAt(cx, cy, 1 / 1.4); }
  else if (e.key === '0') goHome();
});
pinsG.addEventListener('click', (e) => { if (e.detail !== 0) return; const pin = e.target.closest('.pin'); if (pin) select(pin.dataset.id, true); }); // screen readers and switch access
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (state.sel) { const el = byId.get(state.sel).pin.el; select(null); if (card.contains(document.activeElement) || document.activeElement === card) el.focus(); } else closeNight(); });

function goHome() { isHome = true; if (demo) demo.follow = false; flyTo(homeView()); }
function zoomBtn(f) { userMoved(); const fr = freeRect(), x = (fr.x0 + fr.x1) / 2, y = (fr.y0 + fr.y1) / 2; const k = clamp(view.k * f, k0 * 0.8, kMax()); const wx = (x - view.tx) / view.k, wy = (y - view.ty) / view.k; flyTo({ k, tx: x - wx * k, ty: y - wy * k }, 320); }
$('#z-in').addEventListener('click', () => zoomBtn(1.6)); $('#z-out').addEventListener('click', () => zoomBtn(1 / 1.6)); $('#z-reset').addEventListener('click', goHome);

// ---------- layers ----------
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); state.layers[b.dataset.layer] = on;
  applyLayers(); if (state.sel && !visible(byId.get(state.sel))) select(null);
});
function applyLayers() {
  for (const p of pins) p.el.classList.toggle('off', !visible(p.it));
  for (const l in state.layers) stage.classList.toggle('off-' + l, !state.layers[l]);
  labelsDue = true; baseDirty = true; drawPlan();
}

// ---------- the info card ----------
const card = $('#card');
function select(id, viaKeyboard) {
  const prev = state.sel && byId.get(state.sel);
  if (prev) prev.pin.el.classList.remove('sel');
  baseDirty = true;
  state.sel = id; const it = id && byId.get(id);
  if (!it) { card.classList.remove('open'); card.setAttribute('inert', ''); labelsDue = true; return; }
  closeNight();
  it.pin.el.classList.add('sel');
  renderCard(it); card.removeAttribute('inert'); card.classList.add('open'); labelsDue = true;
  if (viaKeyboard) card.focus({ preventScroll: true });
  reveal(it);
}
function renderCard(it) {
  card.style.setProperty('--c', it.color); card.replaceChildren();
  const x = h('button', 'x'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
  x.addEventListener('click', () => { const el = it.pin.el; select(null); if (document.activeElement === document.body) el.focus?.({ preventScroll: true }); });
  const tag = h('p', 'tagline'); tag.append(h('i'), h('span', '', it.tag));
  card.append(x, tag, h('h2', '', it.name), ...it.lines.map((l) => h('p', 'ln', l)));
  if (it.ill) card.append(h('p', 'ill', it.ill));
  const inPlan = state.plan.includes(it.id); const addB = h('button', 'add' + (inPlan ? ' in' : ''), inPlan ? 'In my night · Remove' : 'Add to my night'); addB.type = 'button';
  addB.addEventListener('click', () => { togglePlan(it.id); renderCard(it); card.querySelector('.add').focus({ preventScroll: true }); });
  card.append(addB);
}
function reveal(it, zoomIn) { // bring a selected spot into the part of the map that the card does not cover
  const f = freeRect(); let { x0, x1, y0, y1 } = f; const m = 46;
  if (card.classList.contains('open')) { if (isPhone()) y1 = Math.min(y1, card.offsetTop - sy0 - 24); else x1 = Math.min(x1, card.offsetLeft - 30); }
  if (zoomIn && view.k < k0 * 1.7) { const k = k0 * 1.7; isHome = false; if (demo) demo.follow = false; flyTo({ k, tx: (x0 + x1) / 2 - it.wx * k, ty: (y0 + y1) / 2 - it.wy * k }, 460); return; }
  const px = it.wx * view.k + view.tx, py = it.wy * view.k + view.ty;
  const dx = x1 - x0 < m * 2 ? (x0 + x1) / 2 - px : clamp(px, x0 + m, x1 - m) - px, dy = y1 - y0 < m * 2 ? (y0 + y1) / 2 - py : clamp(py, y0 + m, y1 - m) - py;
  if (!dx && !dy) return;
  isHome = false; if (demo) demo.follow = false;
  flyTo({ tx: view.tx + dx, ty: view.ty + dy }, 420);
}

// ---------- my night ----------
const night = $('#night'), stopsEl = $('#stops'), pillN = $('#pill-n');
const metres = (a, b) => G.from(a.node).dist[b.node];
function walkingOrder(ids) { // nearest next stop along the footpaths, starting at the gate
  const left = ids.map((id) => byId.get(id)).filter(Boolean); const out = []; let cur = GATE, total = 0;
  while (left.length) { let bi = 0; for (let i = 1; i < left.length; i++) if (metres(cur, left[i]) < metres(cur, left[bi])) bi = i; total += metres(cur, left[bi]); cur = left.splice(bi, 1)[0]; out.push(cur); }
  return { order: out, total };
}
function legPoints(a, b) { const pts = G.path(a.node, b.node).map((n) => G.nodes[n]); if (a.spur) pts.unshift([a.x, a.z]); if (b.spur) pts.push([b.x, b.z]); return pts; }
function routeLine(stops) { let pts = []; for (let i = 1; i < stops.length; i++) { const leg = legPoints(stops[i - 1], stops[i]); pts = pts.concat(pts.length ? leg.slice(1) : leg); } return pts.length > 1 ? line(pts.map((p) => toW(p[0], p[1])), false) : null; }
function drawPlan() {
  const { order } = walkingOrder(state.plan); const shown = order.filter(visible);
  const pl = shown.length ? routeLine([GATE, ...shown]) : null;
  planPath.setAttribute('d', pl ? pl.d : '');
}
function savePlan() {
  try { localStorage.setItem(LS, JSON.stringify(state.plan)); } catch {}
  history.replaceState(null, '', state.plan.length ? '#n=' + state.plan.join('.') : location.pathname + location.search);
}
function renderNight(fresh) {
  const { order, total } = walkingOrder(state.plan); state.plan = order.map((it) => it.id);
  for (const p of pins) { const i = state.plan.indexOf(p.it.id); p.el.classList.toggle('inplan', i >= 0); if (i >= 0) p.bnum.textContent = i + 1; }
  const n = order.length;
  $('#night-count').textContent = n ? `${n} stop${n > 1 ? 's' : ''}` : '';
  $('#night-empty').hidden = n > 0; $('#night-acts').hidden = !n; $('#walk').hidden = !n; pillN.textContent = n;
  const note = $('#night-note'); note.hidden = !(state.shared && n); note.replaceChildren();
  if (state.shared && n) { note.append('Opened from a shared link. '); if (state.prevPlan?.length) { const b = h('button', '', 'Back to my own plan'); b.type = 'button'; b.addEventListener('click', () => { state.plan = state.prevPlan; state.prevPlan = null; state.shared = false; renderNight(); savePlan(); }); note.append(b); } }
  stopsEl.replaceChildren(...order.map((it, i) => {
    const li = h('li'); if (it.id !== fresh) li.style.animation = 'none';
    const go = h('button', 'go'); go.type = 'button'; go.style.setProperty('--c', it.color);
    const kd = h('span', 'kd'); kd.append(h('i'), it.short);
    go.append(h('span', 'num', i + 1), h('span', 'nm', it.name), kd);
    go.addEventListener('click', () => { if (!visible(it)) { state.layers[it.layer] = true; $(`.chip[data-layer="${it.layer}"]`).setAttribute('aria-pressed', 'true'); applyLayers(); } select(it.id); reveal(it, true); });
    const rm = h('button', 'x rm'); rm.type = 'button'; rm.setAttribute('aria-label', `Remove ${it.name} from my night`); rm.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
    rm.addEventListener('click', () => togglePlan(it.id));
    li.append(go, rm); return li;
  }));
  if (n) { const m = total; $('#walk').textContent = `Walking order from the gate. Roughly ${m >= 950 ? (m / 1000).toFixed(1) + ' km' : Math.max(50, Math.round(m / 50) * 50) + ' m'} on foot, measured along the mapped paths.`; }
  $('#share-msg').replaceChildren();
  drawPlan(); labelsDue = true;
}
function togglePlan(id) {
  const i = state.plan.indexOf(id); if (i >= 0) state.plan.splice(i, 1); else state.plan.push(id);
  state.shared = false; state.prevPlan = null; renderNight(i < 0 ? id : null); savePlan();
  const pill = $('#night-open'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
  if (state.sel === id) renderCard(byId.get(id));
}
const parseHash = () => { const m = /[#&]n=([a-z0-9.]+)/i.exec(location.hash); return m ? [...new Set(m[1].split('.'))].filter((id) => byId.has(id)) : null; };
function loadPlan() {
  let saved = []; try { saved = (JSON.parse(localStorage.getItem(LS)) || []).filter((id) => byId.has(id)); } catch {}
  const shared = parseHash();
  if (shared && shared.length && shared.slice().sort().join() !== saved.slice().sort().join()) { state.plan = shared; state.shared = true; state.prevPlan = saved; } else state.plan = saved;
}
addEventListener('hashchange', () => { const s = parseHash(); if (s && s.join() !== state.plan.join()) { state.prevPlan = state.plan; state.plan = s; state.shared = true; renderNight(); } });
$('#night-seed').addEventListener('click', () => { state.plan = ['s1', 's2', 's3']; state.shared = false; renderNight(); savePlan(); });
function openNight() { select(null); night.classList.add('open'); }
function closeNight() { night.classList.remove('open'); }
$('#night-open').addEventListener('click', () => (night.classList.contains('open') ? closeNight() : openNight()));
$('#night-x').addEventListener('click', closeNight);
$('#share').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '#n=' + state.plan.join('.'); const msg = $('#share-msg');
  const names = walkingOrder(state.plan).order.map((it) => it.name).join(', ');
  if (navigator.share) { try { await navigator.share({ title: 'My Thrill City night', text: 'My night at Thrill City: ' + names, url }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); msg.textContent = 'Link copied. A friend opens the same plan.'; }
  catch { const inp = h('input'); inp.readOnly = true; inp.value = url; inp.setAttribute('aria-label', 'Link to this plan'); msg.replaceChildren('Copy this link. A friend opens the same plan.', inp); inp.focus(); inp.select(); }
});

// ---------- tonight's route: a demo walk from the gate to each stage in turn ----------
let demo = null;
const routeBtn = $('#route'), caption = $('#caption');
let capTimer = 0;
function say(text, ms) { clearTimeout(capTimer); caption.textContent = text; caption.classList.toggle('on', !!text); if (text && ms) capTimer = setTimeout(() => caption.classList.remove('on'), ms); }
function startDemo() {
  const stops = [GATE, ...items.filter((i) => i.kind === 'stage')];
  if (!state.layers.stages) { state.layers.stages = true; $('.chip[data-layer="stages"]').setAttribute('aria-pressed', 'true'); applyLayers(); }
  select(null); closeNight();
  let pts = []; const marks = [];
  for (let i = 1; i < stops.length; i++) { const leg = legPoints(stops[i - 1], stops[i]).map((p) => toW(p[0], p[1])); pts = pts.concat(pts.length ? leg.slice(1) : leg); marks.push(pts.length - 1); }
  const pl = line(pts, false), acc = pl.acc; marks.forEach((m, i) => { marks[i] = m * 4; }); // smooth() puts 4 points on every segment
  demo = { pl, s: 0, hold: 0.5, leg: 0, stops, at: marks.map((m) => acc[m]), follow: true, speed: 15 * S };
  demoPath.setAttribute('d', pl.d); demoHalo.setAttribute('d', pl.d); walkerG.style.display = '';
  routeBtn.classList.add('on'); routeBtn.querySelector('span').textContent = 'Stop the route'; isHome = false;
  say(`Demo route · Gate to ${stops[1].name}`);
  const [x, y] = pl.pts[0], f = freeRect(), k = Math.max(view.k, k0 * (isPhone() ? 2.6 : 2.1));
  flyTo({ k, tx: (f.x0 + f.x1) / 2 - x * k, ty: (f.y0 + f.y1) / 2 - y * k }, 500);
}
function stopDemo(done) {
  if (!demo) return; demo = null; walkerG.style.display = 'none'; demoPath.setAttribute('d', ''); demoHalo.setAttribute('d', '');
  routeBtn.classList.remove('on'); routeBtn.querySelector('span').textContent = "Tonight's route";
  if (done) { say('End of the demo. Now add your own stops.', 3600); goHome(); } else say('');
}
function stepDemo(now, dt) {
  const d = demo;
  if (d.hold > 0) d.hold -= dt;
  else {
    d.s = Math.min(d.s + d.speed * dt, d.at[d.leg]);
    if (d.s >= d.at[d.leg] - 0.01) {
      const st = d.stops[d.leg + 1]; st.pin.el.classList.remove('arrive'); void st.pin.el.getBoundingClientRect(); st.pin.el.classList.add('arrive');
      d.leg++; d.hold = 1.15;
      if (d.leg >= d.at.length) { say(`${st.name} · lineup drops soon`); setTimeout(() => { if (demo === d) stopDemo(true); }, 1300); d.hold = 99; }
      else say(`${st.name} · lineup drops soon. Next: ${d.stops[d.leg + 1].name}`);
    }
  }
  const [x, y] = at(d.pl, d.s);
  const dash = `${d.s.toFixed(1)} ${(d.pl.L + 10).toFixed(1)}`; demoPath.setAttribute('stroke-dasharray', dash); demoHalo.setAttribute('stroke-dasharray', dash);
  if (d.follow && !tween) { const f = freeRect(), tx = (f.x0 + f.x1) / 2 - x * view.k, ty = (f.y0 + f.y1) / 2 - y * view.k, a = 1 - Math.pow(0.002, dt); view.tx += (tx - view.tx) * a; view.ty += (ty - view.ty) * a; dirty = true; labelsDue = true; }
  walkerG.setAttribute('transform', `translate(${(x * view.k + view.tx).toFixed(1)} ${(y * view.k + view.ty).toFixed(1)})`);
}
routeBtn.addEventListener('click', () => (demo ? stopDemo(false) : startDemo()));

// ---------- start ----------
card.setAttribute('inert', '');
loadPlan(); measure(); applyLayers(); renderNight();
if (state.plan.length) history.replaceState(null, '', '#n=' + state.plan.join('.'));
new ResizeObserver(measure).observe(stage);
addEventListener('resize', measure);
(document.fonts?.ready || Promise.resolve()).then(() => { measureLabels(); measure(); });
requestAnimationFrame((t) => { lastT = t; frame(t); document.documentElement.classList.add('ready'); });
window.tcMap = { items, view, G, get demo() { return demo; }, screen: (id) => { const it = byId.get(id); return [it.wx * view.k + view.tx + sx0, it.wy * view.k + view.ty + sy0]; }, select };
