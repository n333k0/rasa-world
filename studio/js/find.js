// Venues and Talent, scored against the event you are planning.
// Venues: the RASA network (photos, dates on file, a hold in one tap) and, beyond it, rooms RASA scouts for you.
// Talent: the artists, hosts, chefs and creators RASA has booked before. You pick; RASA's producer sends the offer,
// handles the rider, the contract and the payout. Nothing here is a public marketplace.
import { S, save, ev, nextId, log } from './store.js?v=13';
import { ROUTES } from './routes.js?v=13';
import { kind, acctId, acct, scoped, isHQ, canWrite, nameOf } from './accounts.js?v=13';
import { VENUES, TALENT } from './data.js?v=13';
import { esc, ic, money, num, head, chip, ring, toast, avatar } from './ui.js?v=13';
import { act, refresh } from './bus.js?v=13';

const F = () => (S.find = S.find || { city: 'All', size: 'any', type: 'any', cat: 'all', ev: null, scout: [], asked: [], q: '', tq: '' });

/* ------------------------------------------------------------------ data */
// what kind of room each network venue is, for the type filter
const VG = { v1: 'land', v2: 'park', v3: 'land', v4: 'hall', v5: 'roof', v6: 'estate', v7: 'estate', v8: 'club', v9: 'hall', v10: 'hall', v11: 'land', v12: 'estate', v13: 'club', v14: 'roof', v15: 'ind' };
const TYPES = [['any', 'Any kind of room'], ['land', 'Landmarks'], ['hall', 'Halls and museums'], ['roof', 'Rooftops and terraces'], ['club', 'Clubs and restaurants'], ['estate', 'Estates and beaches'], ['ind', 'Hangars and warehouses'], ['park', 'Theme parks']];
const SIZES = [['any', 'Any size', 0, 1e9], ['s', 'Up to 300', 0, 300], ['m', '300 to 1,000', 300, 1000], ['l', '1,000 to 5,000', 1000, 5000], ['xl', '5,000 and up', 5000, 1e9]];
const NET = [...VENUES, { id: 'v15', name: 'Google Bay View campus', city: 'San Francisco', cap: 2000, type: 'Corporate campus', img: '../final/assets/img/final/venues/google-campus.webp', fit: 80, free: ['May 6', 'Jun 3'] }];
// rooms outside the network: RASA's venue team checks dates and terms. Capacities are approximate.
const SCOUT = [
  ['s1', 'Petersen Automotive Museum', 'Los Angeles', 1000, 'hall', 'Car museum, rooftop deck'],
  ['s2', 'Hollywood Palladium', 'Los Angeles', 3700, 'hall', 'Concert hall'],
  ['s3', 'Hangar 8, Santa Monica Airport', 'Los Angeles', 2000, 'ind', 'Aircraft hangar'],
  ['s4', 'Vibiana', 'Los Angeles', 1200, 'hall', 'Former cathedral'],
  ['s5', 'Avalon Hollywood', 'Los Angeles', 1500, 'club', 'Club'],
  ['s6', 'Exploratorium, Pier 15', 'San Francisco', 1500, 'hall', 'Science museum on the bay'],
  ['s7', 'Bill Graham Civic Auditorium', 'San Francisco', 8500, 'hall', 'Arena hall'],
  ['s8', 'The Midway', 'San Francisco', 2000, 'ind', 'Warehouse, art and music'],
  ['s9', 'Faena Forum', 'Miami', 1200, 'hall', 'Arts venue'],
  ['s10', 'Pérez Art Museum Miami', 'Miami', 2000, 'hall', 'Museum on the bay'],
  ['s11', 'Mana Wynwood', 'Miami', 5000, 'ind', 'Warehouse campus'],
  ['s12', 'Cipriani Wall Street', 'New York', 1500, 'hall', 'Historic ballroom'],
  ['s13', 'Duggal Greenhouse, Brooklyn Navy Yard', 'New York', 3000, 'ind', 'Glass hall on the water'],
  ['s14', 'Spring Studios', 'New York', 2000, 'roof', 'Studios and rooftop'],
  ['s15', 'Palais de Tokyo', 'Paris', 2000, 'hall', 'Contemporary art museum'],
  ['s16', 'Pavillon Cambon', 'Paris', 800, 'hall', 'Hall by the Tuileries'],
  ['s17', 'Ushuaïa Ibiza', 'Ibiza', 7000, 'club', 'Open-air club'],
  ['s18', 'Museum of the Future', 'Dubai', 1000, 'land', 'Landmark museum'],
  ['s19', 'Old Billingsgate', 'London', 3000, 'hall', 'Victorian market hall'],
  ['s20', 'Tate Modern, Turbine Hall', 'London', 3000, 'land', 'Landmark museum'],
].map(([id, name, city, cap, g, type]) => ({ id, name, city, cap, g, type }));

// talent RASA has booked before. cat: the filter tab. fits: the event formats it suits.
const CATS = [['all', 'All'], ['dj', 'DJs'], ['live', 'Live music'], ['show', 'Performers and shows'], ['host', 'Hosts and speakers'], ['creator', 'Creators and photo'], ['food', 'Chefs and bars']];
const XT = {
  t1: ['dj', ['festival', 'ticketed', 'launch'], 6], t2: ['show', ['festival', 'landmark', 'gala'], 4], t3: ['dj', ['launch', 'vip', 'ticketed', 'festival'], 9],
  t4: ['show', ['festival', 'gala', 'landmark'], 5], t5: ['live', ['festival', 'gala', 'vip'], 3], t6: ['show', ['festival', 'landmark'], 2],
};
const MORE = [
  ['t7', 'Arrow Quartet', 'String quartet', 'live', 12000, ['vip', 'gala', 'launch'], ['Classical', 'Pop covers'], 7],
  ['t8', 'The Gilded Hour', 'Jazz trio', 'live', 6000, ['vip', 'gala'], ['Jazz', 'Dinner sets'], 5],
  ['t9', 'Luz Rivera', 'Live percussion', 'live', 10000, ['festival', 'ticketed', 'launch'], ['Latin', 'With DJ'], 4],
  ['t10', 'Mira Sol', 'Sunset DJ', 'dj', 20000, ['festival', 'vip', 'landmark'], ['Melodic', 'Ibiza'], 3],
  ['t11', 'Neon Drift', 'Drone light show', 'show', 45000, ['festival', 'landmark', 'launch'], ['300 drones', 'Outdoor'], 2],
  ['t12', 'Echo Chamber', 'Projection artists', 'show', 30000, ['launch', 'landmark', 'gala'], ['Mapping', 'Immersive'], 3],
  ['t13', 'Marcus Hale', 'Host and MC', 'host', 8000, ['launch', 'gala', 'festival', 'summit'], ['Bilingual', 'Live TV'], 8],
  ['t14', 'Dr. Lena Ortiz', 'Keynote speaker', 'host', 25000, ['summit', 'launch'], ['Mobility', 'Design'], 2],
  ['t15', 'Juno Park', 'Creator, 1.2M followers', 'creator', 15000, ['launch', 'vip', 'festival'], ['Fashion', 'TikTok'], 4],
  ['t16', 'Theo Laurent', 'Photo and content crew', 'creator', 9000, ['launch', 'vip', 'festival', 'gala', 'ticketed'], ['Same-night edits'], 11],
  ['t17', 'Amara Diallo', 'Chef’s table', 'food', 18000, ['vip', 'gala'], ['West African', 'Tasting menu'], 3],
  ['t18', 'Smoke & Mirror', 'Cocktail bar team', 'food', 7000, ['vip', 'launch', 'gala', 'ticketed'], ['Signature drinks'], 6],
].map(([id, name, role, cat, fee, fits, tags, shows], i) => ({ id, name, role, cat, fee, fits, tags, shows, match: [84, 79, 76, 82, 80, 77, 83, 74, 78, 86, 73, 81][i] }));
const ROSTER = [...TALENT.map(t => ({ ...t, cat: XT[t.id][0], fits: XT[t.id][1], shows: XT[t.id][2] })), ...MORE];

/* ------------------------------------------------------------------ scoring against an event */
const METRO = c => /los angeles|santa monica|beverly hills|hollywood|malibu/i.test(c) ? 'la' : /san francisco|mountain view|oakland/i.test(c) ? 'sf' : String(c).toLowerCase();
const fmt = e => { const f = String(e?.format || '').toLowerCase();
  return /launch/.test(f) ? 'launch' : /festival|flagship/.test(f) ? 'festival' : /vip|dinner|salon/.test(f) ? 'vip' : /gala|milestone|award/.test(f) ? 'gala' : /summit|conference/.test(f) ? 'summit' : /landmark/.test(f) ? 'landmark' : 'ticketed'; };
const FMT = { launch: 'a launch', festival: 'a festival', vip: 'a VIP night', gala: 'a gala', summit: 'a summit', landmark: 'a landmark takeover', ticketed: 'a ticketed night' };
const clamp = n => Math.max(30, Math.min(98, Math.round(n)));
function vfit(v, e) {
  if (!e) return { n: v.fit || 70, why: '' };
  let n = v.fit || 72; const g = e.guests || 300, r = v.cap / g, why = [`Holds ${num(v.cap)}, you expect ${num(g)}`];
  if (r < 1) { n -= 35 * (1 - r) + 12; why[0] = `Too small: holds ${num(v.cap)}, you expect ${num(g)}`; }
  else if (r > 6) { n -= 14; why.push('a big room for the guest count'); }
  else n += 4;
  if (METRO(v.city) === METRO(e.city)) { n += 6; why.push('same city'); } else { n -= 14; why.push(`in ${v.city}`); }
  return { n: clamp(n), why: why.join(' · ') };
}
function tfit(t, e) {
  if (!e) return { n: t.match, why: '' };
  const f = fmt(e), ok = t.fits.includes(f), cap = Math.max(6000, (e.budget || 200000) * 0.1);
  let n = (t.match || 75) + (ok ? 12 : -16); const why = [ok ? `Suits ${FMT[f]}` : `Less usual for ${FMT[f]}`];
  if (t.fee > cap) { n -= 14; why.push('above a typical talent budget'); } else why.push('within budget');
  return { n: clamp(n), why: why.join(' · ') };
}

/* ------------------------------------------------------------------ shared bits */
const mineEvents = () => scoped().filter(e => e.stage !== 'done').sort((a, b) => (a.date || '').localeCompare(b.date || ''));
const curEv = () => { const f = F(), list = mineEvents(); if (f.ev === 'none') return null; return list.find(e => e.id === f.ev) || list.find(e => e.stage !== 'live') || list[0] || null; };
const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
const evSelect = e => { const list = mineEvents(); return list.length ? `<select class="inp" data-fd="ev" aria-label="Score for which event">${list.map(x => opt(x.id, 'For ' + x.name, e && x.id === e.id)).join('')}${opt('none', 'Not for an event yet', !e)}</select>` : ''; };
const who = () => isHQ() ? 'RASA' : nameOf(acctId());

/* ------------------------------------------------------------------ Venues */
const venues = {
  bg: 'img/bg-venues.webp', crumb: () => 'Venues',
  render(p) {
    const f = F(); if (p[0]) f.city = decodeURIComponent(p[0]);
    const e = curEv(), sz = SIZES.find(s => s[0] === f.size) || SIZES[0];
    const cities = ['All', ...new Set([...NET, ...SCOUT].map(v => v.city))];
    const keep = v => (f.city === 'All' || v.city === f.city || METRO(v.city) === METRO(f.city)) && v.cap > sz[2] && v.cap <= sz[3] && (f.type === 'any' || (v.g || VG[v.id]) === f.type);
    const net = NET.filter(keep).map(v => ({ v, s: vfit(v, e) })).sort((a, b) => b.s.n - a.s.n);
    const far = SCOUT.filter(keep).map(v => ({ v, s: vfit({ ...v, fit: 70 }, e) })).sort((a, b) => b.s.n - a.s.n);
    const held = new Set(S.approvals.filter(a => a.kind === 'venue' && (e ? a.ev === e.id : a.who === who())).map(a => a.vid || a.title.replace('Venue hold: ', '')));
    const key = v => esc(`${v.name} ${v.city} ${v.type}`.toLowerCase());
    return `${head('Venues · the RASA network and beyond', 'Find the room,', 'RASA gets the yes.', `Fit is scored against ${e ? esc(e.name) : 'your brief'}: capacity, city and format. Network venues have dates on file. Anywhere else, RASA’s venue team scouts it for you.`)}
    <div class="fbar rv" style="--i:1"><label class="inp q">${ic('search')}<input id="fdQ" data-fq="q" placeholder="Search venues, cities, kinds of room" value="${esc(f.q)}" autocomplete="off"></label>${evSelect(e)}
      <select class="inp" data-fd="city" aria-label="City">${cities.map(c => opt(c, c === 'All' ? 'Every city' : c, c === f.city)).join('')}</select>
      <select class="inp" data-fd="size" aria-label="Size">${SIZES.map(s => opt(s[0], s[1], s[0] === f.size)).join('')}</select>
      <select class="inp" data-fd="type" aria-label="Kind of room">${TYPES.map(t => opt(t[0], t[1], t[0] === f.type)).join('')}</select></div>
    <div id="fdRes">
    <div class="row rv" style="--i:2;margin:4px 4px 12px"><p class="mono muted" style="margin:0" data-n="net">RASA network · ${net.length}</p><span class="fl"></span>${e ? chip(`${num(e.guests)} guests · ${e.city}`, 'sky') : ''}</div>
    <div class="grid g3">${net.map(({ v, s }, i) => `<article class="card pad0 rv fd-vc" data-k="${key(v)}" style="--i:${Math.min(i + 2, 9)}"><div style="position:relative"><img src="${v.img}" alt="" loading="lazy" style="width:100%;aspect-ratio:16/10;object-fit:cover"><span class="st" style="position:absolute;left:12px;top:12px"><i></i>${esc(v.type)}</span></div><div style="padding:16px"><div class="row"><div class="fl"><h3 style="font:500 19px/1.15 var(--display)">${esc(v.name)}</h3><p class="muted" style="margin:4px 0 0;font-size:13px">${esc(v.city)} · up to ${num(v.cap)}</p></div>${ring(s.n / 100, s.n, 'fit', 'sm')}</div>${s.why ? `<p class="fd-why">${esc(s.why)}</p>` : ''}<div class="row" style="flex-wrap:wrap;gap:6px;margin:12px 0">${v.free.map(d => chip(d, 'good')).join('')}</div>${held.has(v.id) || held.has(v.name) ? chip('Hold requested', 'warn') : `<button class="btn sm" data-act="hold" data-id="${v.id}">${ic('lock')}Request a hold</button>`}</div></article>`).join('')}</div>
    ${net.length ? '' : `<p class="muted rv" style="margin:0 4px 8px">No network venue matches these filters. Try a bigger size or every city, or ask RASA to scout one below.</p>`}
    <section class="card rv" style="--i:4;margin-top:16px"><div class="ch"><h3>Beyond the network</h3><span class="fl"></span>${chip('RASA scouts it, then asks for dates', 'acc2')}</div>
      <p class="muted" style="margin:-4px 0 12px;font-size:13.5px">Rooms RASA has not booked yet. Capacities are approximate. Your producer checks dates, terms and permits, then brings back a hold for you to approve.</p>
      <div class="fd-list">${far.map(({ v, s }, i) => `<div class="li" data-k="${key(v)}"${i >= 6 && !f.more ? ' data-x hidden' : ''}><div class="tx"><b>${esc(v.name)}</b><small style="white-space:normal">${esc(v.city)} · ${esc(v.type)} · about ${num(v.cap)}${s.why ? ' · ' + esc(s.why.replace(/^Holds [\d,]+, /, '')) : ''}</small></div>${e ? `<b class="fd-n">${s.n}</b>` : ''}${f.scout.includes(v.id) ? chip('Scouting', 'sky') : `<button class="btn sm" data-act="fd-scout" data-id="${v.id}">Ask RASA to scout</button>`}</div>`).join('') || '<p class="muted" style="margin:0">Nothing here for these filters.</p>'}</div>
      ${far.length > 6 && !f.more ? `<button class="btn sm" id="fdMore" style="margin-top:10px" data-fm="1">Show all ${far.length}</button>` : ''}
      <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px"><span class="muted fl" style="font-size:13px">Have a place in mind that is not listed?</span><button class="btn sm" data-act="cmd" data-q="Find a venue for ${esc(e ? e.name : 'my next event')}">${ic('spark')}Ask Studio to find one</button></div></section>
    <p class="muted" id="fdNone" hidden style="margin:14px 4px">Nothing matches that search. Clear it, or ask RASA to scout the place you have in mind.</p></div>`;
  },
};

/* ------------------------------------------------------------------ Talent */
const talent = {
  bg: 'img/bg-live.webp', crumb: () => 'Talent',
  render() {
    const f = F(), e = curEv();
    const scored = ROSTER.map(t => ({ t, s: tfit(t, e) })).sort((a, b) => b.s.n - a.s.n);
    const list = scored.filter(x => f.cat === 'all' || x.t.cat === f.cat);
    const best = e ? scored.slice(0, 3) : [];
    const booked = (e ? [e] : mineEvents()).flatMap(x => (x.talent || []).map(id => [x, ROSTER.find(t => t.id === id)])).filter(r => r[1]);
    const asked = new Set(f.asked.filter(a => !e || a.ev === e.id).map(a => a.t));
    const key = t => esc(`${t.name} ${t.role} ${t.tags.join(' ')}`.toLowerCase());
    const btn = t => asked.has(t.id) ? chip(isHQ() ? 'Offer drafted' : 'Asked RASA', 'sky') : `<button class="btn sm" data-act="fd-ask" data-id="${t.id}">${isHQ() ? 'Draft an offer' : 'Ask RASA to book'}</button>`;
    const row = ({ t, s }) => `<div class="li fd-t" data-k="${key(t)}">${avatar(t.name, t.img)}<div class="tx"><b>${esc(t.name)}</b><small style="white-space:normal">${esc(t.role)} · from ${money(t.fee)} · ${t.shows} RASA show${t.shows === 1 ? '' : 's'}${s.why ? '<br>' + esc(s.why) : ''}</small></div>${e ? `<b class="fd-n">${s.n}</b>` : ''}${btn(t)}</div>`;
    return `${head('Talent · the RASA network', 'Artists who already', 'play RASA rooms.', `Everyone here has worked a RASA event${e ? ', scored for ' + esc(e.name) : ''}. You choose, and RASA’s producer handles the offer, the rider and the contract.`)}
    <div class="fbar rv" style="--i:1"><label class="inp q">${ic('search')}<input id="fdQ" data-fq="tq" placeholder="Search names, styles, roles" value="${esc(f.tq)}" autocomplete="off"></label>${evSelect(e)}</div>
    <div class="tabs rv" style="--i:2;margin-bottom:14px">${CATS.map(([c, l]) => `<a href="#/talent" data-fc="${c}" class="${c === f.cat ? 'on' : ''}">${esc(l)}</a>`).join('')}</div>
    <div id="fdRes">
    ${booked.length ? `<section class="card rv" style="--i:2;margin-bottom:14px"><div class="ch"><h3>${e ? 'Already on ' + esc(e.name) : 'Already on your events'}</h3><span class="fl"></span>${chip(booked.length + ' booked', 'good')}</div><div class="fd-list">${booked.map(([x, t]) => `<div class="li">${avatar(t.name, t.img)}<div class="tx"><b>${esc(t.name)}</b><small>${esc(t.role)} · ${esc(x.name)}</small></div>${chip('Booked', 'good')}</div>`).join('')}</div></section>` : ''}
    ${best.length && f.cat === 'all' && !f.tq ? `<section class="card rv" style="--i:3;margin-bottom:14px"><div class="ch"><h3>Best for ${esc(e.name)}</h3><span class="fl"></span>${chip(`${FMT[fmt(e)].replace(/^an? /, '')} · ${money(e.budget || 0)} budget`, 'acc2')}</div><div class="fd-list">${best.map(row).join('')}</div></section>` : ''}
    <section class="card rv" style="--i:4"><div class="ch"><h3>${f.cat === 'all' ? 'The whole roster' : esc(CATS.find(c => c[0] === f.cat)[1])}</h3><span class="fl"></span>${chip(list.length + ' in the network', 'sky')}</div><div class="fd-list fd-g2">${list.map(row).join('')}</div>
      <p class="muted" id="fdNone" hidden style="margin:10px 0 0">No one matches that search. Ask RASA: the producers know who is touring.</p>
      <div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px"><span class="muted fl" style="font-size:13px">Want someone who is not in the network?</span><button class="btn sm" data-act="cmd" data-q="Find talent for ${esc(e ? e.name : 'my next event')}">${ic('spark')}Ask Studio</button></div></section>
    <section class="card rv" style="--i:5;margin-top:14px"><div class="ch"><h3>Tastemaker network</h3><span class="fl"></span>${chip('130K+ people', 'acc2')}</div><p class="muted" style="margin:-4px 0 12px;font-size:13.5px">The people who make a room worth being in. RASA adds them to your guest brief; the invites themselves go out from Tabulah.</p><div class="grid g3">${[['Creators and editors', 18400], ['Nightlife hosts', 6200], ['Collectors and patrons', 3900], ['Founders and investors', 11800], ['Fashion insiders', 7600], ['Music industry', 9300]].map(r => `<div class="li"><div class="tx"><b>${r[0]}</b><small>${num(r[1])} people</small></div><button class="btn sm" data-act="fd-tm" data-n="${r[0]}">Add to brief</button></div>`).join('')}</div></section></div>`;
  },
};

['hq', 'brand', 'agency', 'organizer'].forEach(k => { if (ROUTES[k]) { ROUTES[k].venues = venues; ROUTES[k].talent = talent; } });

/* ------------------------------------------------------------------ actions */
const needWrite = () => { if (!canWrite()) { toast('Preview is read-only.'); return false; } return true; };
act('hold', el => { if (!needWrite()) return; const v = NET.find(x => x.id === el.dataset.id), e = curEv(); if (!v) return;
  S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e?.id || null, vid: v.id, title: 'Venue hold: ' + v.name, detail: `${v.free[0]}${e ? ' · for ' + e.name : ''} · asked by ${who()}, not held yet`, who: who(), state: 'waiting', kind: 'venue' });
  log('producer', `Hold requested at ${v.name}${e ? ' for ' + e.name : ''}`, e?.id); save();
  toast(isHQ() ? 'Hold requested. It waits in your inbox.' : 'Sent to your RASA producer. They place the hold and confirm here.'); refresh(); });
act('fd-scout', el => { if (!needWrite()) return; const v = SCOUT.find(x => x.id === el.dataset.id), e = curEv(); F().scout.push(v.id);
  log('producer', `Scout ${v.name}${e ? ' for ' + e.name : ''}`, e?.id); save(); toast(`RASA’s venue team is on ${v.name}. Dates and terms usually come back within two days.`); refresh(); });
act('fd-ask', el => { if (!needWrite()) return; const t = ROSTER.find(x => x.id === el.dataset.id), e = curEv(); F().asked.push({ t: t.id, ev: e?.id || null });
  S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e?.id || null, title: 'Talent offer: ' + t.name, detail: `From ${money(t.fee)} · ${t.role}${e ? ' · ' + e.name : ''} · asked by ${who()}`, who: who(), state: 'waiting', kind: 'talent' });
  log('talent', `${isHQ() ? 'Offer drafted' : 'Booking asked'}: ${t.name}${e ? ' for ' + e.name : ''}`, e?.id); save();
  toast(isHQ() ? 'Offer drafted. Approve it in your inbox to send.' : 'Sent to your RASA producer. The offer comes back to you to approve.'); refresh(); });
addEventListener('click', x => { const m = x.target.closest?.('[data-fm]'); if (m) { x.preventDefault(); F().more = true; save(); refresh(); return; } const a = x.target.closest?.('[data-fc]'); if (!a) return; x.preventDefault(); F().cat = a.dataset.fc; save(); refresh(); });
act('fd-tm', el => { const e = curEv(); toast(`${el.dataset.n} added to the guest brief${e ? ' for ' + e.name : ''}. Invites go out from Tabulah.`); });

// filters: selects re-render, the search box filters in place
addEventListener('change', x => { const s = x.target.closest?.('select[data-fd]'); if (!s) return; F()[s.dataset.fd] = s.value; if (s.dataset.fd === 'city' && location.hash.startsWith('#/venues/')) history.replaceState(null, '', '#/venues'); save(); refresh(); });
const filterNow = () => { const i = document.getElementById('fdQ'), root = document.getElementById('fdRes'); if (!i || !root) return;
  const q = i.value.trim().toLowerCase(); let shown = 0;
  root.querySelectorAll('[data-k]').forEach(n => { const ok = q ? q.split(/\s+/).every(w => n.dataset.k.includes(w)) : !n.hasAttribute('data-x'); n.hidden = !ok; if (ok) shown++; });
  const more = document.getElementById('fdMore'); if (more) more.hidden = !!q;
  const none = document.getElementById('fdNone'); if (none) none.hidden = shown > 0; };
addEventListener('input', x => { if (x.target.id !== 'fdQ') return; F()[x.target.dataset.fq] = x.target.value; filterNow(); clearTimeout(filterNow.t); filterNow.t = setTimeout(save, 400); });
venues.mount = talent.mount = () => { requestAnimationFrame(filterNow); };
