// Thrill City 2027 flyer studio. One list of pieces, five sets (presale, lineup, series, on sale, poster type), two formats.
// Text is editable in the page (saved on this computer). Exports: ?only=<id>&fmt=feed|story[&date=0][&days=2][&clean=1][&guide=1]
const Q = new URLSearchParams(location.search);
const IMG = (n) => `../brand/img/${n}.jpg`;
const LOGO = '../brand/logo/thrill-city.png';   // the one logo (owner's rule, 2026-12-24): never another file, never recoloured
const POOL = ['neon-loop-moon', 'eclipse-palms', 'chrome-grip', 'poppy-la', 'star-sky', 'cherries-red', 'bubble', 'moth', 'prism-rider', 'cherries-pink', 'helmet', 'crowd-rainbow', 'fairy-swing', 'bumper-car', 'speaker-coaster', 'ferris-vinyl', 'red-boots', 'snake', 'carousel-horse', 'poppy-track', 'headphones', 'scream', 'couple', 'island-pink'];

// ---- the facts, all tentative (ClickUp, Dec 2026). Change them here and every piece follows. ----
const F = {
  day1: ['Saturday', 'May 1, 2027'], day2: ['Sunday', 'May 2, 2027'],
  dates1: 'May 1, 2027', dates2: 'May 1 + 2, 2027',
  city: 'Los Angeles', venue: 'Venue TBA', cta: 'Sign up for presale', link: 'Link in bio',
};
// Placeholder lineup: three stages, two days. Names are stand-ins until the booking is confirmed.
const STAGES = ['Stage 01', 'Stage 02', 'Stage 03'];
const LINE = [
  [['Headliner One', 'Artist Name', 'Artist Name <small>b2b</small> Artist Name', 'Artist Name <small>(live)</small>', 'Special Guest'],
   ['Headliner Two', 'Artist Name', 'Artist Name', 'Artist Name <small>(hybrid set)</small>', 'Local Hero'],
   ['Headliner Three', 'Artist Name', 'Artist Name <small>b2b</small> Artist Name', 'Artist Name', 'Opening Set']],
  [['Headliner Four', 'Artist Name', 'Artist Name <small>(live)</small>', 'Artist Name', 'Special Guest'],
   ['Headliner Five', 'Artist Name <small>b2b</small> Artist Name', 'Artist Name', 'Artist Name', 'Local Hero'],
   ['Headliner Six', 'Artist Name', 'Artist Name', 'Artist Name <small>(sunrise set)</small>', 'Opening Set']],
];

let fi = 0; const e = (t, cls = 'nw') => `<span class="e ${cls}" data-f="${fi++}">${t}</span>`;
const dateBlock = (d = F.day1) => `<div class="d">${e(d[0])}<br>${e(d[1])}</div>`;
const cta = (label = F.cta) => `<span class="cta">${e(label)}<i>↗</i></span>`;
const rasaLine = () => `<div class="m rl"><i class="rasa"></i>${e('presents')}</div>`;
const lg = () => `<img class="lg" src="${LOGO}" alt="Thrill City">`;

const T = {
  // ---------- presale ----------
  loop: (o) => `${lg()}
    <div class="c tl m">${dateBlock()}</div><div class="c tr m">${e('Presale')}<br>${e('Sign-up open')}</div>
    <h2 class="city">${e(o.head || F.city)}</h2>
    <div class="foot">${cta()}${rasaLine()}</div>`,
  marq: (o) => `<h2 class="word">${e(o.head || F.city)}</h2>${lg()}
    <div class="c bl m">${dateBlock()}${e('RASA presents')}</div>
    <div class="c br m"><b>${e(F.cta)}</b></div>`,
  cmd: (o) => `${lg()}
    <div class="c tl m">${dateBlock()}</div><div class="c tr m">${e(F.city)}<br>${e('California')}</div>
    <h2 class="head">${e(o.head)}</h2>
    ${o.nocta ? `<div class="line m">${e(o.line || 'Thrill City · presale sign-up open')}</div>` : `<div class="foot">${cta()}<div class="m sub">${e('RASA presents · ' + F.link)}</div></div>`}`,
  // ---------- on sale: the posts for the days tickets are moving. Every status here is a claim: only post what is true. ----------
  sale: (o) => `${lg()}
    <div class="c tl m">${dateBlock()}</div><div class="c tr m">${e(o.tr ? o.tr[0] : 'Tickets')}<br>${e(o.tr ? o.tr[1] : F.city)}</div>
    <h2 class="head">${e(o.head)}</h2>
    ${o.rungs ? `<div class="rungs m">${o.rungs.map(([n, st, k]) => `<div class="rung ${k}"><span>${e(n)}</span><b>${e(st)}</b></div>`).join('')}</div>` : ''}
    <div class="foot">${cta(o.cta || 'Get tickets')}<div class="m sub">${e(o.sub || 'RASA presents · ' + F.link)}</div></div>`,
  orig: (o) => `${lg()}
    <div class="stack"><div class="k1">${e("We're back")}</div><div class="k2">${e('Thrill seekers')}</div>
      <div class="k3">${e(F.city)}</div><div class="k4 m"><span class="d">${e(F.dates1)} · </span>${e('RASA presents')}</div></div>
    <div class="foot">${cta()}</div>`,
  frame: (o) => `${lg()}
    <div class="c tl m">${dateBlock()}</div><div class="c tr m">${e('Presale')}<br>${e('Sign-up open')}</div>
    <h2 class="city">${e(o.head || F.city)}</h2>
    <div class="foot">${cta()}</div>`,
  // ---------- lineup ----------
  az: (o, s) => {
    const days = s.days === 2 ? [0, 1] : [0];
    const block = (d) => { const all = LINE[d].flat(); const heads = LINE[d].map((x) => x[0]); const rest = all.filter((n) => !heads.includes(n));
      return `${s.days === 2 ? `<div class="dayh">${e(d ? 'Day two' : 'Day one')}<small class="d">${e((d ? F.day2 : F.day1).join(' · '))}</small></div>` : ''}
        <div class="tier t1">${heads.map((n) => e(n)).join('<i>•</i>')}</div><div class="tier">${rest.map((n) => e(n)).join('<i>•</i>')}</div>`; };
    return `${lg()}<div class="names">${days.map(block).join('')}</div>
      <div class="where"><div class="big"><span class="d">${e(s.days === 2 ? F.dates2 : F.dates1)}</span></div><div class="m">${e(F.city + ' · ' + F.venue)}</div></div>
      <div class="pres m"><i class="rasa"></i>${e('presents · three stages · 21+')}</div>`; },
  stg: (o, s) => {
    const days = s.days === 2 ? [0, 1] : [0];
    return `${lg()}<div class="meta m"><span class="d">${e(s.days === 2 ? F.dates2 : F.dates1)} · </span>${e(F.city + ' · ' + F.venue)}</div>
      <div class="days">${days.map((d) => `<section class="dayb">${s.days === 2 ? `<header class="dayh"><span>${e(d ? 'Day two' : 'Day one')}</span><span class="m d">${e((d ? F.day2 : F.day1).join(' · '))}</span></header>` : ''}
        <div class="cols">${LINE[d].map((names, i) => `<div class="col s${i + 1}"><div class="st">${e(STAGES[i])}</div><ul>${names.slice(0, s.days === 2 ? 4 : 5).map((n, j) => `<li class="${j ? '' : 'hl'}">${e(n)}</li>`).join('')}</ul></div>`).join('')}</div></section>`).join('')}</div>
      <div class="pres m"><i class="rasa"></i>${e('presents · 21+ · ' + F.link)}</div>`; },
  lmq: (o, s) => {
    const days = s.days === 2 ? [0, 1] : [0];
    return `<div class="heads">${days.map((d) => `${s.days === 2 ? `<small>${e(d ? 'Day two' : 'Day one')}<span class="d"> · ${e((d ? F.day2 : F.day1)[1])}</span></small>` : ''}${LINE[d].map((x) => `<div>${e(x[0])}</div>`).join('')}`).join('')}</div>
      <div class="rest">${[0, 1, 2].map((i) => `<span class="sn s${i + 1}">${e(STAGES[i])}</span>${days.flatMap((d) => LINE[d][i].slice(1, s.days === 2 ? 3 : 5)).map((n) => e(n)).join('<i>•</i>')}`).join('')}</div>
      ${lg()}
      <div class="c bl m"><div class="d">${e(s.days === 2 ? 'Sat + Sun' : F.day1[0])}<br>${e(s.days === 2 ? F.dates2 : F.dates1)}</div></div>
      <div class="c br m">${e(F.city)}<br>${e(F.venue)}</div>`; },
};

// ---- the pieces. v = feed position vars, sv = story overrides, band = keep the whole picture in the Story ----
const PIECES = [
  // presale
  { id: 'p-loop', set: 'presale', t: 'loop', name: 'Loop', pick: 1, img: 'neon-loop-moon', band: 1, v: { '--lt': '27cqw', '--lw': '43cqw', '--ct': '63.5cqw', '--cs': '11cqw', '--shade': 'linear-gradient(rgba(7,6,13,.55), rgba(7,6,13,0) 18%, rgba(7,6,13,0) 74%, rgba(7,6,13,.86))' }, sv: { '--lt': '53cqw', '--ct': '89.5cqw', '--iy': '26cqw' } },
  { id: 'p-marq', set: 'presale', t: 'marq', name: 'Marquee', pick: 1, img: 'eclipse-palms', v: { '--pos': '50% 60%' } },
  { id: 'p-hold', set: 'presale', t: 'cmd', name: 'Command', img: 'chrome-grip', head: 'Hold tight', v: { '--pos': '50% 40%' } },
  { id: 'p-orig', set: 'presale', t: 'orig', name: 'Original', img: 'bubble', v: { '--lt': '4cqw', '--lw': '44cqw', '--kt': '85cqw', '--shade': 'linear-gradient(rgba(7,6,13,.5), rgba(7,6,13,0) 30%, rgba(7,6,13,0) 62%, rgba(7,6,13,.9) 80%)' }, band: 1, sv: { '--iy': '5cqw', '--slt': '27cqw', '--shade': 'linear-gradient(rgba(7,6,13,.55), rgba(7,6,13,0) 22%, rgba(7,6,13,0) 50%, rgba(7,6,13,.7) 62%)' } },
  { id: 'p-day', set: 'presale', t: 'loop', name: 'Dusk', img: 'star-sky', cls: 'day', v: { '--lt': '12cqw', '--lw': '52cqw', '--ct': '71cqw', '--cs': '13cqw' }, sv: { '--lt': '40cqw', '--ct': '100cqw' } },
  { id: 'p-more', set: 'presale', t: 'cmd', name: 'Command · red', img: 'cherries-red', head: 'One more', v: { '--pos': '50% 30%', '--hb': '29cqw' } },
  { id: 'p-poppy', set: 'presale', t: 'marq', name: 'Marquee · poppy', img: 'poppy-la', v: { '--wt': '63cqw', '--ws': '20cqw', '--shade': 'linear-gradient(rgba(7,6,13,0) 50%, rgba(7,6,13,.8))' }, sv: { '--swt': '80cqw' } },
  { id: 'p-frame', set: 'presale', t: 'frame', name: 'Frame', img: 'moth' },
  // lineup
  { id: 'l-az', set: 'lineup', t: 'az', name: 'A to Z', pick: 1, img: 'neon-loop-moon', band: 1, v: { '--shade': 'linear-gradient(rgba(7,6,13,.4), rgba(7,6,13,.25) 40%, rgba(7,6,13,.5) 70%, rgba(7,6,13,.92))' }, sv: { '--iy': '18cqw' } },
  { id: 'l-stg', set: 'lineup', t: 'stg', name: 'By stage', img: 'w-loop-stage', src: 'w' },
  { id: 'l-marq', set: 'lineup', t: 'lmq', name: 'Marquee', img: 'eclipse-palms', v: { '--pos': '50% 70%', '--shade': 'linear-gradient(rgba(7,6,13,.72), rgba(7,6,13,.45) 45%, rgba(7,6,13,.82))' } },
  { id: 'l-stg2', set: 'lineup', t: 'stg', name: 'By stage · jungle', img: 'w-jungle', src: 'w' },
  // on sale: status posts. Tier names, counts and deadlines are placeholders until ticketing is set up.
  { id: 'o-live', set: 'sale', t: 'sale', cls: 'cmd', name: 'Presale is live', img: 'bubble', head: 'Presale <br>is live', tr: ['Presale', 'Open now'], cta: 'Get presale tickets', sub: 'Sign-up list first · ' + F.link, v: { '--hs': '17cqw', '--pos': '50% 30%' } },
  { id: 'o-24', set: 'sale', t: 'sale', cls: 'cmd', name: '24 hours left', img: 'prism-rider', head: '24 hours <br>left', tr: ['Presale', 'Ends tomorrow'], cta: 'Get presale tickets', sub: 'Presale price ends at midnight', v: { '--hs': '17cqw' } },
  { id: 'o-tier', set: 'sale', t: 'sale', cls: 'cmd rg', name: 'Tier moved', img: 'cherries-red', head: 'Tier 1 <br>is gone', tr: ['Tickets', 'Moving fast'], cta: 'Get tier 2', sub: 'Price goes up with each tier',
    rungs: [['Tier 1', 'Sold out', 'out'], ['Tier 2', 'On sale now', 'on'], ['Tier 3', 'Next', 'next']], v: { '--hs': '15cqw', '--hb': '50cqw', '--pos': '50% 20%', '--shade': 'linear-gradient(rgba(7,6,13,.55), rgba(7,6,13,.1) 26%, rgba(7,6,13,.55) 52%, rgba(7,6,13,.92))' } },
  { id: 'o-sale', set: 'sale', t: 'sale', cls: 'cmd', name: 'On sale now', img: 'neon-loop-moon', head: 'On sale <br>now', tr: ['Tickets', 'General sale'], cta: 'Get tickets', v: { '--hs': '17cqw' } },
  { id: 'o-low', set: 'sale', t: 'sale', cls: 'cmd', name: 'Last tickets', img: 'chrome-grip', head: 'Last <br>tickets', tr: ['Tickets', 'Final release'], cta: 'Get the last ones', sub: 'When these go, the gates are full', v: { '--hs': '18cqw', '--pos': '50% 40%' } },
  { id: 'o-out', set: 'sale', t: 'sale', cls: 'cmd', name: 'Sold out', img: 'eclipse-palms', head: 'Sold out', tr: ['Tickets', 'All gone'], cta: 'Join the waitlist', sub: 'Returned tickets go to the waitlist first', v: { '--hs': '21cqw', '--pos': '50% 60%' } },
  // series: ride commands for the weeks before the lineup
  { id: 's-hold', set: 'series', t: 'cmd', nocta: 1, name: 'Hold tight', img: 'chrome-grip', head: 'Hold tight', v: { '--pos': '50% 40%' } },
  { id: 's-dark', set: 'series', t: 'cmd', nocta: 1, name: 'After dark', img: 'prism-rider', head: 'After dark' },
  { id: 's-drop', set: 'series', t: 'cmd', nocta: 1, name: 'Double drop', img: 'cherries-pink', head: 'Double drop', cls: 'pale' },
  { id: 's-eyes', set: 'series', t: 'cmd', nocta: 1, name: 'Eyes open', img: 'helmet', head: 'Eyes open' },
  { id: 's-hands', set: 'series', t: 'cmd', nocta: 1, name: 'Hands up', img: 'crowd-rainbow', head: 'Hands up' },
  { id: 's-go', set: 'series', t: 'cmd', nocta: 1, name: 'Let go', img: 'fairy-swing', head: 'Let go' },
  { id: 's-brakes', set: 'series', t: 'cmd', nocta: 1, name: 'No brakes', img: 'bumper-car', head: 'No brakes' },
  { id: 's-loud', set: 'series', t: 'cmd', nocta: 1, name: 'Turn it up', img: 'speaker-coaster', head: 'Turn it up' },
  // poster type (owner's reference, 2026-12-25): the same centred layout in the heavy condensed capitals of brand/type2.css
  { id: 'x-hold', set: 'poster', t: 'cmd', cls: 'pst', name: 'Hold tight', img: 'chrome-grip', head: 'Hold <br>tight', v: { '--pos': '50% 40%' } },
  { id: 'x-dark', set: 'poster', t: 'cmd', cls: 'pst', name: 'After dark', img: 'eclipse-palms', head: 'After <br>dark', v: { '--pos': '50% 60%' } },
  { id: 'x-go', set: 'poster', t: 'cmd', cls: 'pst', name: 'Let go', img: 'fairy-swing', head: 'Let go', v: { '--hs': '30cqw' } },
  { id: 'x-night', set: 'poster', t: 'cmd', cls: 'pst', name: 'All night', img: 'scream', head: 'All <br>night' },
  { id: 'x-drop', set: 'poster', t: 'cmd', cls: 'pst pale', name: 'Double drop', img: 'cherries-pink', head: 'Double <br>drop' },
  { id: 'x-brakes', set: 'poster', t: 'cmd', cls: 'pst', name: 'No brakes', img: 'bumper-car', head: 'No <br>brakes' },
  { id: 'x-more', set: 'poster', t: 'cmd', cls: 'pst', name: 'One more', img: 'cherries-red', head: 'One <br>more' },
  { id: 'x-la', set: 'poster', t: 'cmd', cls: 'pst edge', name: 'Los Angeles', img: 'poppy-la', head: 'Los <br>Angeles' },
  { id: 'x-live', set: 'poster', t: 'sale', cls: 'cmd pst', name: 'Presale is live', img: 'bubble', head: 'Presale <br>is live', tr: ['Presale', 'Open now'], cta: 'Get presale tickets', sub: 'Sign-up list first · ' + F.link, v: { '--pos': '50% 30%' } },
  { id: 'x-24', set: 'poster', t: 'sale', cls: 'cmd pst', name: '24 hours left', img: 'prism-rider', head: '24 hours <br>left', v: { '--hs': '24cqw' }, tr: ['Presale', 'Ends tomorrow'], cta: 'Get presale tickets', sub: 'Presale price ends at midnight' },
  { id: 'x-sale', set: 'poster', t: 'sale', cls: 'cmd pst', name: 'On sale now', img: 'neon-loop-moon', head: 'On sale <br>now', tr: ['Tickets', 'General sale'], cta: 'Get tickets' },
  { id: 'x-out', set: 'poster', t: 'sale', cls: 'cmd pst', name: 'Sold out', img: 'w-eclipse-red', src: 'w', head: 'Sold <br>out', tr: ['Tickets', 'All gone'], cta: 'Join the waitlist', sub: 'Returned tickets go to the waitlist first' },
];

const S = { set: Q.get('set') || 'presale', fmt: Q.get('fmt') || 'feed', date: Q.get('date') || '1', days: +(Q.get('days') || 1), guide: Q.get('guide') || '0' };
const only = Q.get('only');
const key = (p, f) => `tc27:${p.id}:${S.fmt}:${S.days}:${f}`;

function build(p) {
  fi = 0;
  const st = S.fmt === 'story';
  const vars = Object.entries({ ...(p.v || {}), ...(st ? p.sv || {} : {}) }).map(([k, v]) => `${k}:${v}`).join(';');
  const cls = ['ab', p.t, p.cls || '', st ? 'story' : '', st && p.band ? 'band' : '', S.date === '0' ? 'nodate' : '', S.days === 2 ? 'two' : 'one', p.nocta ? 'nocta' : '', Q.get('clean') ? 'clean' : '', S.guide === '1' ? 'guide' : ''].join(' ');
  const img = localStorage.getItem(`tc27:${p.id}:img`) || p.img;
  return `<div class="${cls}" id="ab-${p.id}" style="${vars}">
    <img class="back" src="${IMG(img)}" alt=""><img class="bg" src="${IMG(img)}" alt=""><div class="sh"></div>
    ${T[p.t](p, { ...S, days: S.days })}
    <div class="sticker">Link sticker goes here</div><div class="gr"></div>
    ${p.src ? '' : '<button class="swap" title="Next picture">Swap picture</button>'}</div>`;
}

function render() {
  const grid = document.getElementById('grid');
  const list = only ? PIECES.filter((p) => p.id === only) : PIECES.filter((p) => p.set === S.set);
  grid.innerHTML = list.map((p) => `<figure class="card" data-id="${p.id}">${build(p)}
    <figcaption><span><b>${p.name}</b>${p.pick ? '<span class="pick">Pick</span>' : ''}</span>
    <span class="tools"><a class="p-btn" href="?only=${p.id}&view=1&fmt=${S.fmt}&date=${S.date}&days=${S.days}" target="_blank">Full size</a><button type="button" class="p-btn png">PNG</button></span></figcaption></figure>`).join('');
  grid.querySelectorAll('.e').forEach((el) => {
    const p = PIECES.find((x) => x.id === el.closest('.card').dataset.id); const k = key(p, el.dataset.f);
    const saved = localStorage.getItem(k); if (saved !== null && !only) el.innerHTML = saved;
    if (!only) { el.contentEditable = 'true'; el.spellcheck = false; el.addEventListener('input', () => localStorage.setItem(k, el.innerHTML)); }
  });
  requestAnimationFrame(tidy);
  document.querySelectorAll('.seg').forEach((seg) => {
    const k = seg.dataset.k; seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', String(S[k]) === b.dataset.v));
    if (seg.dataset.for) seg.hidden = seg.dataset.for === 'lineup' ? S.set !== 'lineup' : S.fmt !== 'story';
  });
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('.seg button');
  if (b) { const k = b.closest('.seg').dataset.k; S[k] = k === 'days' ? +b.dataset.v : b.dataset.v; render(); return; }
  const sw = ev.target.closest('.swap');
  if (sw) { const id = sw.closest('.card').dataset.id; const p = PIECES.find((x) => x.id === id); const cur = localStorage.getItem(`tc27:${id}:img`) || p.img;
    localStorage.setItem(`tc27:${id}:img`, POOL[(POOL.indexOf(cur) + 1) % POOL.length]); render(); return; }
  const png = ev.target.closest('.png');
  if (png) { const card = png.closest('.card'); const node = card.querySelector('.ab'); png.textContent = '…';
    window.htmlToImage.toPng(node, { pixelRatio: 1080 / node.clientWidth, filter: (n) => !(n.classList && (n.classList.contains('swap') || n.classList.contains('sticker'))) })
      .then((url) => { const a = document.createElement('a'); a.href = url; a.download = `thrill-city-${card.dataset.id}-${S.fmt}.png`; a.click(); png.textContent = 'PNG'; })
      .catch(() => { png.textContent = 'Use Full size'; }); return; }
  if (ev.target.id === 'reset') { Object.keys(localStorage).filter((k) => k.startsWith('tc27:')).forEach((k) => localStorage.removeItem(k)); render(); }
});

// A bullet never starts or ends a line: where two names break onto separate lines, the bullet between them becomes the line break.
function tidy() {
  document.querySelectorAll('.tier, .rest').forEach((t) => {
    const seps = [...t.querySelectorAll(':scope > i')]; seps.forEach((s) => { s.style.cssText = ''; });
    seps.forEach((s) => { const n = s.nextElementSibling, p = s.previousElementSibling; if (!n || !p) return;
      if (n.offsetTop > p.offsetTop + 2) s.style.cssText = 'display:block;height:0;overflow:hidden;margin:0'; });
  });
}
if (only) { document.body.classList.add('only'); document.body.classList.remove('tc'); if (Q.get('view')) document.body.classList.add('view'); } if (only && S.guide === '1') document.body.classList.add('guide');
render();
Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; }))])
  .then(() => document.fonts.load('400 20px "Instrument Serif"')).then(() => { tidy(); document.documentElement.classList.add('ready'); });
