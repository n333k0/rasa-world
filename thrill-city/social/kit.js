// Thrill City 2027 social kit studio. Artboards are drawn in cqw, text is editable in place (saved on this computer),
// and ?only=<id> renders one piece alone for export: ?only=<id>[&date=0][&guide=1][&sc=1|2|3]
import { F, SETS, PIECES, GRID, GRID_ROWS } from './pieces.js?r=6';

const Q = new URLSearchParams(location.search);
const IMG = (n) => `../brand/img/${n}.jpg`;
const LOGO = '../brand/logo/thrill-city.png';   // the one logo (owner's rule, 2026-12-24): never another file, never recoloured
const S = { set: Q.get('set') || 'all', date: Q.get('date') || '1', guide: Q.get('guide') || '1', sc: Q.get('sc') || '0', ty: Q.get('ty') || '1' };
// heavy capitals run wider than the serif the sizes were drawn for: bring a headline down until its longest line fits its piece
function fit() {
  if (S.ty !== '1') return;
  document.querySelectorAll('#kit .head, #kit .en .q, #kit .an-b .word').forEach((el) => {
    el.style.removeProperty('--fit'); const ab = el.closest('.ab'), room = Math.min(el.clientWidth || 1e9, ab.clientWidth * .9); if (!ab.clientWidth) return;
    const r = document.createRange(); r.selectNodeContents(el); const wide = Math.max(...[...r.getClientRects()].map((x) => x.width));
    if (el.scrollWidth > el.clientWidth + 1 || wide > ab.clientWidth * .9) { const now = parseFloat(getComputedStyle(el).fontSize), base = el.matches('.q') || el.matches('.word') ? .82 : .9; el.style.setProperty('--fit', (base * (ab.clientWidth * (el.matches('.word') ? .9 : .86)) / Math.max(wide, el.scrollWidth)).toFixed(3)); }
  });
}
const only = Q.get('only');
const byId = Object.fromEntries(PIECES.map((p) => [p.id, p]));

// ---------- small parts ----------
let fi = 0;
const e = (t, cls = 'nw') => `<span class="e ${cls}" data-f="${fi++}">${t}</span>`;
const pad = (n) => String(n).padStart(2, '0');
const lg = () => `<img class="lg" src="${LOGO}" alt="Thrill City">`;
const cta = () => `<span class="cta">${e(F.cta)}<i>↗</i></span>`;
const count = (p) => `${e(`${pad(p.i)} / ${pad(p.n)}`)}<br>${e(p.i < p.n ? 'Swipe →' : F.link)}`;
const top = (p) => `${lg()}<div class="c tl m">${e(p.a)}<br>${e(p.b)}</div><div class="c tr m">${count(p)}</div>`;
const presents = (t) => `<div class="m sub"><i class="rasa"></i>${e(t)}</div>`;
const zone = (a, b, z) => `<div class="zone" style="${z ? `--zw:${z[0]}cqw;--zh:${z[1]}cqw;--zb:${z[2]}cqw` : ''}"><span>${a}</span>${b ? `<small>${b}</small>` : ''}</div>`;
const I = {
  heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
  talk: '<path d="M20 12a8 8 0 1 0-3.5 6.6L20 20l-1-3.8A8 8 0 0 0 20 12z"/>',
  send: '<path d="M21 4 10.5 13.5M21 4l-6.5 17-4-7.5L3 9.5z"/>',
  save: '<path d="M6 4h12v16l-6-4.5L6 20z"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  reel: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  grid: '<path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
  back: '<path d="m14 5-7 7 7 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  stack: '<path d="M8 4h10a2 2 0 0 1 2 2v10h-2V6H8z"/><rect x="4" y="8" width="12" height="12" rx="2"/>',
  reelb: '<path fill-rule="evenodd" d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm5 6v6l5-3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24">${I[k]}</svg>`;

// ---------- the line that crosses the slide edges ----------
// One path per carousel, drawn in a strip 100 units per slide and 125 high. Slide i shows the window [100(i-1), 100i].
const spline = (P) => { let d = `M${P[0][0]},${P[0][1]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], n = P[i + 2] || c;
  d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(2)},${(b[1] + (c[1] - a[1]) / 6).toFixed(2)} ${(c[0] - (n[0] - b[0]) / 6).toFixed(2)},${(c[1] - (n[1] - b[1]) / 6).toFixed(2)} ${c[0].toFixed(2)},${c[1].toFixed(2)}`; } return d; };
// a full loop the train enters from the left and leaves to the right; dir -1 hangs it under the track, ry flattens it
const loop = (cx, cy, r, dir = 1, ry = r) => { const o = []; for (let a = 110; a >= -290; a -= 25) o.push([cx + r * Math.cos(a * Math.PI / 180), cy + dir * ry * Math.sin(a * Math.PI / 180)]); return o; };
const wave = (base, amp, phase) => { const o = []; for (let x = -12; x <= 412; x += 8) o.push([x, base + amp * Math.sin(x / 400 * Math.PI * 6 + phase)]); return o; };
const LINES = {
  c1: [[-12, 80], [10, 76], [40, 66], [70, 48], [92, 37], [108, 34], [122, 44], [134, 60], ...loop(152, 51, 17), [176, 66], [190, 58], [203, 50], [214, 60], [226, 70], [238, 58], [250, 46], [262, 58], [274, 70], [286, 58], [297, 48], [310, 54], [324, 64], [340, 68], ...loop(358, 58, 9), [376, 66], [390, 58], [402, 52],
    [412, 60], [424, 70], [436, 56], [448, 70], [460, 54], [472, 70], [484, 52], [496, 62], [508, 70], [530, 62], [560, 46], [588, 32], [604, 28], [618, 30], [632, 44], [646, 64], [662, 76], [682, 74], [704, 71], [722, 72], ...loop(750, 44, 28), [786, 68], [802, 62], [816, 58]],
  c2: [[-12, 36], [20, 33], [50, 30], [80, 28], [100, 27], [110, 28], [122, 38], [132, 53], ...loop(145, 47, 11), [158, 57], ...loop(171, 48, 8.5), [184, 57], [196, 54], [208, 56], [224, 62], ...loop(250, 42, 21), [278, 62], [294, 56], [308, 48], [322, 36], [334, 31], ...loop(352, 46, 15, -1), [370, 31], [386, 36], [398, 44], [410, 54], [428, 61], ...loop(450, 45, 17), [474, 61], [492, 56],
    [506, 50], [520, 40], [536, 34], [552, 46], [566, 60], [582, 56], [596, 42], [610, 36], [624, 44], [634, 54], ...loop(654, 54, 18, 1, 6), [678, 60], [694, 62], [712, 62], [730, 70], [750, 74], [770, 70], [788, 62], [814, 54]],
  c3: [[-10, 54], [14, 48], [34, 40], [58, 42], [80, 52], [102, 56], [124, 48], [140, 36], [160, 32], [182, 40], [200, 52], [222, 56], [246, 50], [262, 38], [284, 32], [306, 40], [322, 52], [344, 56], [366, 48], [384, 36], [404, 32], [426, 40], [444, 52], [466, 56], [486, 46], [504, 36], [526, 32], [548, 40], [566, 52], [588, 58], [606, 52], [622, 44], [636, 46], [650, 52], [668, 60], [690, 66], [706, 69], [722, 72], ...loop(750, 44, 28), [786, 68], [814, 60]],
};
const D = Object.fromEntries(Object.entries(LINES).map(([k, v]) => [k, spline(v)]));
const TRI = [['--teal', wave(42, 9, 0)], ['--amber', wave(48, 8, 2.1)], ['--violet', wave(54, 9, 4.2)]].map(([c, p]) => [c, spline(p)]);
const svg = (i, cls, tc, inner) => `<svg class="trk ${cls}" viewBox="${(i - 1) * 100} 0 100 125" preserveAspectRatio="none" style="${tc ? `--tc:var(${tc})` : ''}">${inner}</svg>`;
const track = (p) => {
  if (p.set === 'c1') return svg(p.i, 'neon', '', `<path class="ties" d="${D.c1}"/><path class="tube" d="${D.c1}"/><path class="core" d="${D.c1}"/>`);
  if (p.set === 'c2') return svg(p.i, 'neon', '--cherry', `<path class="ties" d="${D.c2}"/><path class="tube" d="${D.c2}"/><path class="core" d="${D.c2}"/>`);
  if (p.set === 'c3') return svg(p.i, 'dots', '', `<path d="${D.c3}"/>`);
  if (p.set === 'c4') return TRI.map(([c, d]) => svg(p.i, 'neon tri', c, `<path class="tube" d="${d}"/><path class="core" d="${d}"/>`)).join('');
  return '';
};

// ---------- templates ----------
const T = {
  cover: (p) => `${track(p)}${top(p)}<div class="body"><h2 class="head">${e(p.head)}</h2><div class="k">${e(p.k)}</div><div class="m line">${e(p.line)}</div></div>`,
  word: (p) => `${track(p)}${top(p)}<div class="body">${p.tag ? `<span class="chip">${e(p.tag)}</span>` : ''}<h2 class="head">${e(p.head)}</h2><p class="lede">${e(p.lede, '')}</p></div>`,
  last: (p) => `${track(p)}${top(p)}<div class="body"><span class="chip">${e('Last time')}</span><h2 class="head">${e(p.head)}</h2>
    <div class="k">${e(F.last.date)}</div><div class="m where">${e(`${F.last.hours} · ${F.last.venue}`)}<br>${e(F.last.town + ' · 21+')}</div>
    <p class="quote">${e(`“${F.last.tag}”`, '')}</p></div>`,
  back: (p) => `${track(p)}${top(p)}<div class="body"><h2 class="head">${e(p.head)}</h2><div class="k">${e(p.k)}</div><p class="lede">${e(p.lede, '')}</p><div class="m d" style="margin-top:2.4cqw">${e(`${F.day} · ${F.date} · date to be confirmed`)}</div></div>`,
  close: (p) => `${track(p)}<img class="lg" src="${LOGO}" alt="Thrill City"><div class="c tl m">${e(p.a)}<br>${e(p.set === 'c3' ? 'of Thrill City' : p.b)}</div><div class="c tr m">${count(p)}</div>
    <div class="body"><h2 class="head">${e(p.head)}</h2>${cta()}${presents('presents · ' + F.link)}${p.fine ? `<div class="fine">${e(p.fine)}</div>` : ''}</div>`,
  ride: (p) => `${track(p)}${top(p)}<div class="body"><span class="chip">${e('Ran in 2025')}</span><h2 class="head">${e(p.head, '')}</h2><div class="stat">${e(p.stat)}</div><p class="lede">${e(p.lede, '')}</p></div>`,
  art: (p) => `${track(p)}${top(p)}<div class="body"><div class="m kick">${e(p.kind)}</div><h2 class="name">${e(p.who, '')}</h2><p class="lede">${e(p.lede, '')}</p>
    ${p.hd ? `<span class="chip hd">${e(p.hd)}</span>` : ''}<div class="fine">${e('Picture: campaign art, not the artist’s work')}</div></div>`,
  quest: (p) => `${track(p)}<i class="xm" style="left:50cqw;top:52cqw"></i>${top(p)}<div class="body"><span class="chip">${e(p.tag)}</span><h2 class="head">${e(p.head)}</h2><p class="lede">${e(p.lede, '')}</p></div>`,
  stagec: (p) => `${track(p)}${top(p)}<div class="body"><h2 class="head">${e(p.head)}</h2><div class="k">${e(p.k)}</div><div class="m line" style="margin-top:3cqw">${e(p.line)}</div></div>`,
  stage: (p) => `${track(p)}${top(p)}<div class="body"><h2 class="head">${e(p.head)}</h2><div class="m dot">${e(p.world)}</div><div class="bars"><i style="width:46cqw"></i><i style="width:30cqw"></i><i style="width:38cqw"></i></div><div class="m line">${e('Lineup drops soon')}</div></div>`,
  // artist announcement: the hatched block is the photo slot
  ana: (p, st) => `<div class="slot"><div class="lab m">Artist photo goes here<small>Full bleed · face in the top half</small></div></div><div class="sh"></div><img class="lg" src="${LOGO}" alt="Thrill City">
    <div class="body"><div class="tags m"><span class="dot">${e(st.stage)}</span><span class="chip">${e(F.day)}</span></div><h2 class="aname">${e('Artist Name')}</h2>
    <div class="when"><span class="d">${e(F.date)} · </span>${e(F.city)}</div><div class="m where">${e(F.venue + ' · 21+')}</div>${presents('presents · ' + F.link)}</div>`,
  anb: (p, st) => `<div class="slot"><div class="lab m">Artist photo goes here<small>Full bleed · keep the top clear for the name</small></div></div><div class="sh"></div><h2 class="word">${e('Artist Name')}</h2>${lg('cream')}
    <div class="c bl m"><div class="d">${e(F.day)}<br>${e(F.date)}</div>${e(F.city)}</div><div class="c br m"><span class="dot">${e(st.stage)}</span><br>${e(F.venue)}</div>`,
  anc: (p, st) => `<div class="slot"><div class="lab m">Artist photo<small>goes here</small></div></div><i class="edge"></i>
    <div class="side"><img class="lgi" src="${LOGO}" alt="Thrill City"><div class="mid"><div class="m"><span class="dot">${e(st.stage)}</span></div><h2 class="aname">${e('Artist <br>Name', '')}</h2>
    <div class="when">${e(F.day)}<span class="d"><br>${e(F.date)}</span></div><div class="m where">${e(F.city)}<br>${e(F.venue)}</div></div><div class="m sub"><i class="rasa"></i>${e('presents')}</div></div>`,
  and: (p, st) => `<i class="ring"></i><div class="slot"><div class="lab m">Artist photo<small>goes here</small></div></div>${lg()}
    <div class="c tl m"><div class="d">${e(F.day)}<br>${e(F.date)}</div></div><div class="c tr m">${e(F.city)}<br>${e(F.venue)}</div>
    <div class="body"><div class="m"><span class="dot">${e(st.stage)}</span></div><h2 class="aname">${e('Artist Name')}</h2>${presents('presents · ' + F.link)}</div>`,
  // stories
  count: (p) => `${lg()}<div class="c tl m">${e('Thrill City')}<br>${e(F.city)}</div><div class="c tr m">${e('Presale')}<br>${e('countdown')}</div>
    <div class="pre k">${e('Presale opens in')}</div><div class="num">${e(String(p.num))}</div><div class="unit">${e(p.num === 1 ? 'day' : 'days')}</div>
    <div class="ticks">${[7, 6, 5, 4, 3, 2, 1].map((n) => `<i class="${n >= p.num ? 'on' : ''}"></i>`).join('')}</div>${zone('Countdown sticker goes here', 'Set it to the presale time')}`,
  open: (p) => `${lg()}<div class="c tl m">${e('Thrill City')}<br>${e(F.city)}</div><div class="c tr m">${e('Presale')}<br>${e('sign-up open')}</div>
    <div class="body"><h2 class="head">${e(p.head, '')}</h2><div class="m line" style="margin-top:3.4cqw">${e('Tap the link · ' + F.cta)}</div></div>${p.stk ? `<span class="stk">${ic('link')}${F.cta}</span>` : zone('Link sticker goes here')}`,
  ask: (p) => `${lg()}<div class="c tl m">${e('Thrill City')}<br>${e(F.city)}</div><div class="c tr m">${e('Presale')}<br>${e('sign-up open')}</div>
    <h2 class="q">${e(p.q, '')}</h2>${zone(p.zone[0], p.zone[1], p.z)}<div class="line m">${e(p.line)}</div>`,
  // boards
  mfeed: () => `<div class="c tl m">${e('In the feed')}<br>${e('4:5 post')}</div><div class="c tr m">${e('Flyer p-loop')}<br>${e('the pick')}</div>
    <div class="ph"><div class="ph-s">${status()}<div class="ph-h">${ic('back')}<span>Posts</span><svg viewBox="0 0 24 24"></svg></div>${poster()}
    <div class="ph-m"><img src="../campaign/out/p-loop-feed.jpg" alt="Presale flyer: the logo inside a neon coaster loop"></div>
    <div class="ph-act">${ic('heart')}${ic('talk')}${ic('send')}${ic('save')}</div>
    <div class="ph-cp"><b>thrillcity</b> Presale sign-up is open. Link in bio.<div class="mu">— likes · — comments</div></div>${nav()}</div></div>
    <div class="cap m">${e('Mockup · counts left blank on purpose')}</div>`,
  mstory: () => `<div class="c tl m">${e('In stories')}<br>${e('9:16 + link sticker')}</div><div class="c tr m">${e('Countdown 08')}<br>${e('presale is open')}</div>
    <div class="ph"><div class="ph-s">${status()}<div class="ph-story">${build(byId['s1-count-08-open'], { mini: 1, stk: 1 })}
      <div class="top"><div class="prog"><i class="on"></i><i class="on"></i><i></i></div><div class="who"><i class="ph-av"></i>thrillcity <small>now</small>${ic('x')}</div></div></div>
    <div class="ph-rep"><span>Send message</span>${ic('heart')}${ic('send')}</div></div></div>
    <div class="cap m">${e('Mockup · the sticker lands in the clear zone')}</div>`,
  mswipe: () => `<div class="c tl m">${e('Mid-swipe')}<br>${e('slides 02 and 03')}</div><div class="c tr m">${e('Carousel 01')}<br>${e('one track, eight slides')}</div>
    <div class="ph"><div class="ph-s">${status()}<div class="ph-h">${ic('back')}<span>Posts</span><svg viewBox="0 0 24 24"></svg></div>${poster()}
    <div class="ph-m"><div class="rail">${build(byId['c1-what-02'], { mini: 1 })}${build(byId['c1-what-03'], { mini: 1 })}</div><span class="cnt">2/8</span></div>
    <div class="ph-act">${ic('heart')}${ic('talk')}${ic('send')}<span class="dots">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<i class="${n === 2 ? 'on' : ''}"></i>`).join('')}</span>${ic('save')}</div>
    <div class="ph-cp"><b>thrillcity</b> A theme park after closing time, with the sound turned up.<div class="mu">— likes · — comments</div></div>${nav()}</div></div>
    <div class="cap m">${e('Mockup · the track carries across the seam')}</div>`,
  mgrid: () => `<div class="ph long"><div class="ph-s">${status()}<div class="ph-h"><span>thrillcity</span>${ic('menu')}</div>
    <div class="ph-pr"><i class="ph-av"></i><dl><div><dt>12</dt><dd>posts</dd></div><div><dt>—</dt><dd>followers</dd></div><div><dt>—</dt><dd>following</dd></div></dl></div>
    <div class="ph-bio"><b>Thrill City</b>RASA’s after-hours park takeover. Los Angeles. 21+<br><u>Presale sign-up: link goes here</u></div>
    <div class="ph-btn"><span>Follow</span><span>Message</span></div>
    <div class="ph-tabs"><span>${ic('grid')}</span><span>${ic('reel')}</span></div>
    <div class="ph-g">${GRID.map((g) => `<div class="ph-t">${g.flyer ? `<img src="../campaign/out/${g.flyer}.jpg" alt="${g.what}">` : build(byId[g.id], { mini: 1 })}${g.badge ? ic(g.badge === 'reel' ? 'reelb' : 'stack') : ''}</div>`).join('')}</div></div></div>
    <div class="rows"><div class="m">${e('Profile grid · launch weeks')}<br>${e('Newest first, as Instagram shows it')}</div>
    ${GRID_ROWS.map((r, i) => `<section><h3>${e(r[0])}</h3><div class="m">${e(r[1])}</div><ol>${GRID.slice(i * 3, i * 3 + 3).map((g) => `<li style="--dc:${g.dc}">${e(g.what)}</li>`).join('')}</ol></section>`).join('')}
    <div class="m" style="opacity:.6">${e('Post in threes so the rows hold')}<br>${e('Mockup · counts left blank')}</div></div>`,
};
const status = () => '<div class="ph-st"><span>9:41</span><i><u></u><b></b></i></div>';
const poster = () => `<div class="ph-ph"><i class="ph-av"></i><div><b>thrillcity</b><small>Los Angeles, California</small></div><svg viewBox="0 0 24 24">${I.more}</svg></div>`;
const nav = () => `<div class="ph-nav">${ic('home')}${ic('find')}${ic('plus')}${ic('reel')}<i class="ph-av"></i></div>`;

// ---------- build one artboard ----------
function build(p, o = {}) {
  const prev = fi; fi = 0;
  const sc = p.set === 'an' && S.sc !== '0' ? +S.sc : p.sc;
  const st = { stage: `Stage ${pad(sc || 1)}` };
  const vars = Object.entries(p.v || {}).map(([k, v]) => `${k}:${v}`).join(';');
  const cls = ['ab', p.fmt, p.set, p.t, p.cls || '', sc ? `s${sc}` : '', p.t.startsWith('an') ? `an an-${p.t[2]}` : '', p.set === 'cd' ? 'cd' : '', p.set === 'en' ? 'en' : '',
    { word: 'wd', back: 'wd', quest: 'wd', cover: 'cv', stagec: 'cv', ride: 'rd', art: 'ar', stage: 'stg' }[p.t] || '', S.date === '0' ? 'nodate' : '', S.guide === '0' || o.mini ? 'noguide' : '', o.mini ? 'mini' : '', p.t === 'mgrid' ? 'wide' : ''].join(' ');
  const inner = T[p.t]({ ...p, ...o }, st) + (p.set === 'an' && p.fmt === 'story' ? zone('Link sticker goes here') : '');
  const html = `<div class="${cls}" data-id="${p.id}" style="${vars}">${p.img ? `<img class="bg" src="${IMG(p.img)}" alt=""><div class="sh"></div>` : ''}${inner}<div class="gr"></div></div>`;
  fi = prev; return html;
}

const card = (p) => `<figure class="card" id="${p.id}">${build(p)}<figcaption><span><b>${p.i ? pad(p.i) + ' · ' : ''}${p.name}</b></span>
  <span class="tools"><a class="p-btn" href="?only=${p.id}&view=1&date=${S.date}${p.set === 'an' && S.sc !== '0' ? '&sc=' + S.sc : ''}" target="_blank" rel="noopener">Full size</a><a class="p-btn" href="out/${p.id}.jpg" target="_blank" rel="noopener">JPG</a></span></figcaption></figure>`;

function render() {
  document.body.classList.toggle('heavy', S.ty === '1');
  const main = document.getElementById('kit');
  if (only) main.innerHTML = `<div class="grid">${build(byId[only] || PIECES[0])}</div>`;
  else main.innerHTML = SETS.filter((s) => S.set === 'all' || s.k === S.set).map((s) => `<section class="grp" id="g-${s.k}"><header class="p-h"><span class="p-n" aria-hidden="true">${SETS.indexOf(s) + 1}</span><div><h2 class="t-wide">${s.k === 'c1' ? 'What it is' : s.name}</h2><p>${s.note}</p></div></header>
    <div class="grid">${PIECES.filter((p) => p.set === s.k).map(card).join('')}</div></section>`).join('');
  main.querySelectorAll('.e').forEach((el) => {
    const k = `tcs:${el.closest('.ab').dataset.id}:${el.dataset.f}`;
    const saved = localStorage.getItem(k); if (saved !== null && !only) el.innerHTML = saved;
    if (!only && !el.closest('.mini')) { el.contentEditable = 'true'; el.spellcheck = false; el.addEventListener('input', () => localStorage.setItem(k, el.innerHTML)); }
  });
  document.querySelectorAll('#sets button').forEach((b) => { b.classList.toggle('on', b.dataset.v === S.set); b.setAttribute('aria-pressed', b.dataset.v === S.set); });
  document.getElementById('pick-set').value = S.set;
  document.querySelectorAll('.seg').forEach((seg) => seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', String(S[seg.dataset.k]) === b.dataset.v)));
  fit();
}

// the index: one group at a time or all of them. Buttons on a computer, one menu on a phone.
// the first carousel is called “What it is” here: the name is only ever drawn by the logo, so it is never a display title
const SHORT = { c1: 'What it is', c2: 'Rides', c3: 'Art', c4: 'Stages', an: 'Artists', cd: 'Countdown', en: 'Stickers', mk: 'In the phone' };
document.getElementById('sets').innerHTML = `<button type="button" data-v="all"><b>${PIECES.length}</b>All</button>${SETS.map((s, i) => `<button type="button" data-v="${s.k}"><b>${i + 1}</b>${SHORT[s.k]}</button>`).join('')}`;
document.getElementById('pick-set').innerHTML = `<option value="all">All ${PIECES.length} pieces</option>${SETS.map((s, i) => `<option value="${s.k}">${i + 1}. ${s.k === 'c1' ? 'What it is' : s.name}</option>`).join('')}`;
// a new group starts at its own title, right under the bar that stays
const go = (k) => { S.set = k; render(); const m = document.getElementById('kit'), y = m.getBoundingClientRect().top + scrollY - document.querySelector('.p-stick').offsetHeight; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); };
document.getElementById('pick-set').addEventListener('change', (ev) => go(ev.target.value));
document.addEventListener('click', (ev) => {
  const sb = ev.target.closest('#sets button'); if (sb) { go(sb.dataset.v); return; }
  const b = ev.target.closest('.seg button'); if (b) { S[b.closest('.seg').dataset.k] = b.dataset.v; render(); return; }
  if (ev.target.id === 'reset') { Object.keys(localStorage).filter((k) => k.startsWith('tcs:')).forEach((k) => localStorage.removeItem(k)); render(); }
});

if (only) { document.body.classList.add('only'); document.body.classList.remove('tc'); if (Q.get('view')) document.body.classList.add('view'); } if (only && Q.get('guide') === '1') document.body.classList.add('guide');
render();
if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: 'center' }); }
Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; }))])
  .then(() => Promise.all(['400 20px "Instrument Serif"', 'italic 400 20px "Instrument Serif"', '800 20px Montserrat', '700 20px Montserrat', '500 20px "JetBrains Mono"', '600 20px Inter', '400 20px Anton', '600 20px Archivo'].map((f) => document.fonts.load(f))))
  .then(() => { fit(); document.documentElement.classList.add('ready'); });
