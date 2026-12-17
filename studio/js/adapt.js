// Assets, shared by Studio and Studio OS: the cuts every approved piece comes in, and sample pieces and posts for
// every event, so no event is ever empty in the demo. RASA's creative team makes the pieces and their cuts; the apps
// only show them, pick the right cut per channel, and ask for a new one.

// the cuts a piece comes in, by what it is: [name, ratio, where it runs]
export const CUTS = {
  video: [['Story and Reels', '9:16', 'Instagram, TikTok, YouTube Shorts'], ['Feed', '4:5', 'Instagram, Facebook'], ['Square', '1:1', 'LinkedIn, X'], ['Wide', '16:9', 'YouTube, the event site, screens']],
  still: [['Story', '9:16', 'Instagram and TikTok stories'], ['Feed', '4:5', 'Instagram, Facebook'], ['Square', '1:1', 'LinkedIn, X, ads'], ['Banner', '16:9', 'Event site, email header'], ['Poster', '2:3', 'Print and out-of-home']],
  carousel: [['Feed slides', '4:5', 'Instagram, LinkedIn'], ['Square slides', '1:1', 'LinkedIn, Facebook']],
  site: [['Desktop', '16:10', 'The event site'], ['Phone', '9:19', 'The event site on phones']],
  deck: [['Slides', '16:9', 'Sponsor and press decks'], ['Page', '3:4', 'PDF one-pager']],
};
export const ALL_RATIOS = ['9:16', '4:5', '1:1', '16:9', '2:3', '16:10', '9:19', '3:4'];
// the extra sizes worth asking for, by type (a billboard, a cinema screen, a print page, a square ad)
const EXTRA = { video: ['2:3', '3:4', '21:9', '4:3'], still: ['3:4', '4:3', '21:9', '1.91:1'], carousel: ['9:16', '16:9', '3:4'], site: ['4:5', '1:1', '16:9'], deck: ['1:1', '4:5', '9:16'] };
export const moreCuts = a => { const have = cutsOf(a).map(x => x[1]); return EXTRA[typeOf(a.kind || a.name)].filter(r => !have.includes(r) && !(a.pend || []).includes(r)); };
export const typeOf = (kind = '') => /reel|video|film|cut|teaser/i.test(kind) ? 'video' : /carousel|slides/i.test(kind) ? 'carousel' : /site|page|rsvp/i.test(kind) ? 'site' : /deck|kit|press/i.test(kind) ? 'deck' : 'still';
export const TYPE_NAMES = { video: 'Video', still: 'Stills', carousel: 'Carousels', site: 'Site and pages', deck: 'Decks' };
// the cuts of one piece: the standard set for its type, plus any extra cut asked for later
export const cutsOf = a => [...CUTS[typeOf(a.kind || a.name)], ...(a.extra || []).map(r => ['Extra cut', r, 'Asked for by you'])];

// shared look, added once to whichever app uses it
const CSS = `
.cuts{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;margin:8px 0 4px}
.cut{display:grid;gap:5px;justify-items:center;width:var(--cw,92px)}
.cut>i{display:block;width:100%;aspect-ratio:var(--ar);border-radius:10px;overflow:hidden;background:rgba(255,255,255,.06);box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.cut>i img{width:100%;height:100%;object-fit:cover;display:block}
.cut>b{font-size:11.5px;font-weight:500;line-height:1.2;text-align:center}
.cut>small{font-size:10.5px;line-height:1.25;opacity:.6;text-align:center}
.cut.ask>i{display:grid;place-items:center;background:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 6px,rgba(255,255,255,.02) 6px 12px);font-size:20px;opacity:.7}
.cut.pend>i{opacity:.45}.cut.pend>small{color:#ffd6a8;opacity:1}
[data-theme=light] .cut>i{background:rgba(0,0,0,.05);box-shadow:0 0 0 1px rgba(0,0,0,.1)}
`;
export function css() { if (document.getElementById('adapt-css')) return; const s = document.createElement('style'); s.id = 'adapt-css'; s.textContent = CSS; document.head.appendChild(s); }
const ar = r => { const [a, b] = r.split(':').map(Number); return `${a}/${b}`; };
// each cut drawn at its real shape, all the same height so they read as a family
export function cutTiles(img, a, { h = 120, pending = [] } = {}) {
  css();
  return `<div class="cuts">${cutsOf(a).map(([n, r, where]) => { const [x, y] = r.split(':').map(Number), w = Math.round(h * x / y), p = pending.includes(r);
    return `<div class="cut${p ? ' pend' : ''}" style="--ar:${ar(r)};--cw:${Math.max(56, w)}px" title="${where}"><i><img src="${img}" alt="" loading="lazy"></i><b>${n}</b><small>${p ? 'Being made' : r}</small></div>`; }).join('')}</div>`;
}

/* ---------- sample pieces and posts, worked out from each event so every one has something */
const POOL = ['img/m-lasers.webp', 'img/m-purple.webp', 'img/m-carousel.webp', 'img/m-club.webp', 'img/m-thrill.webp', 'img/m-lafw.webp', 'img/m-veuve.webp', 'img/m-rivian4.webp'];
const PEOPLE = ['Ana Ruiz, editor', 'Leo Park, designer', 'Mila Chen, motion', 'Sam Okafor, designer'];
const short = e => e.name.split(':')[0].replace(/\s+(2026|2027)$/, '');
const md = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const ticketed = e => /Festival|Ticketed|Landmark/.test(e.format || '');
// [title, kind, image, state, version, due]
export function piecesFor(e, i = 0) {
  const done = e.stage === 'done', early = e.stage === 'brief' || e.stage === 'plan';
  const list = [
    ['Key art, all sizes', 'Key art', e.hero || e.img, 'approved', early ? 1 : 2, 'Dec 12'],
    [done ? 'Aftermovie' : 'Teaser reel', done ? 'Video · 0:45' : 'Reel · 0:15', e.img || e.hero, early ? 'changes' : 'approved', 1 + (i % 2), 'Dec 14'],
    [done ? 'Recap carousel' : 'Announcement carousel', 'Carousel · 5', POOL[i % POOL.length], done ? 'approved' : 'review', 1, 'Dec 18'],
  ];
  if (!early && !done) list.push([ticketed(e) ? 'Presale story set' : 'Invitation story set', 'Story set · 6', POOL[(i + 3) % POOL.length], 'approved', 1, 'Dec 15']);
  return list.map(([title, kind, img, state, v, due], k) => ({ title, kind, img, state, v, due, by: PEOPLE[(i + k) % PEOPLE.length] }));
}
// three posts this week: one out, two on the calendar (a finished event gets its recap)
export function postsFor(e, i = 0) {
  const s = short(e), when = md(e.date), city = e.city || 'the city', tk = ticketed(e);
  if (e.stage === 'done') return [
    { caption: `Thank you, ${city}. ${s}, ${e.guests ? e.guests.toLocaleString('en-US') + ' guests, ' : ''}one night. The aftermovie is up.`, at: '2026-12-15T19:00', state: 'posted', reach: 18000 + i * 4100, ch: ['ig', 'tt'], piece: 1 },
    { caption: `${s} in ten frames. Swipe.`, at: '2026-12-18T12:00', state: 'scheduled', ch: ['ig', 'li'], piece: 2 },
  ];
  return [
    { caption: `Save the date: ${s}. ${when}, ${city}.`, at: `2026-12-1${4 + (i % 2)}T18:00`, state: 'posted', reach: 9000 + i * 3700, ch: ['ig'], piece: 0 },
    { caption: tk ? `${s}: presale opens Friday. ${when}, ${city}. Tickets on Tabulah.` : `${s}. ${when}, ${city}. Invitation only: request yours.`, at: `2026-12-1${7 + (i % 3)}T17:00`, state: 'scheduled', ch: ['ig', 'tt'], piece: 1 },
    { caption: `Behind the scenes at ${s}: the team is building it now.`, at: `2026-12-${19 + (i % 2)}T11:00`, state: 'scheduled', ch: ['li'], piece: 0 },
  ];
}
