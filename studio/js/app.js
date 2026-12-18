// RASA Studio shell: sign-in, the account's navigation, scenes, menus and every shared action. The agent panel lives in dock.js.
import { S, save, log, ev, on, emit, nextId, reset, clock, audit } from './store.js?v=27';
import { ROUTES, DIRS, planFor, liveScene } from './routes.js?v=27';
import { parseBrief } from './agent.js?v=27';
import { sync as dockSync, dockSave } from './dock.js?v=27';
import { connect, disconnect } from './connectors.js?v=27';
import { VENUES, AGENTS } from './data.js?v=27';
import { ACCOUNTS, USERS, KINDS, NAV, TABS, DEMO, me, viewer, acct, acctId, kind, previewing, isHQ, signIn, signOut, preview, canWrite, sees, nameOf, prefs } from './accounts.js?v=27';
import { $, $$, esc, ic, toast, avatar, sheetAt, eatTap } from './ui.js?v=27';
import { A, FORMS, setRefresh, wait, hooks } from './bus.js?v=27';
import { feed } from './parts.js?v=27';
import './tips.js?v=27';
import { warm } from './speak.js?v=27';
import { applyLook, onLook, pickBg } from './look.js?v=27';
setTimeout(warm, 1200);

const routes = () => ROUTES[kind()] || {};
const offList = () => (S.cfg.off || {})[kind()] || [];
const navItems = () => (NAV[kind()] || []).flatMap(([, it]) => it).filter(x => !offList().includes(x[0]));

/* ---------- shell: the account decides the brand mark, navigation and tab bar */
function brandMark() {
  const a = acct(), k = a?.kind;
  const wl = k === 'agency' ? a.label : a?.via ? ACCOUNTS[a.via]?.label : null;
  document.documentElement.style.setProperty('--wl', wl ? wl.color : '');
  if (wl) return `<span class="wl"><i style="background:${wl.color}"></i>${esc(wl.name)}</span>`;
  if (k === 'guest') return `<i class="rl" aria-label="RASA"></i><span>Pass</span>`;
  return `<i class="rl" aria-label="RASA"></i><span>Studio</span>${k === 'hq' ? '<span class="ver">HQ</span>' : ''}`;
}
function badge(id) {
  const n = { home: 0, inbox: S.approvals.filter(a => a.state === 'waiting' && a.for === 'hq').length,
    approvals: routes().approvals?.count?.() || 0, messages: routes().messages?.count?.() || 0, offers: routes().offers?.count?.() || 0, dates: routes().dates?.count?.() || 0 }[id];
  return n ? `<em class="hot">${n}</em>` : '';
}
// what each place is for, shown on hover in the sidebar
const NTIP = { home: 'What needs you and what’s next', inbox: 'Briefs from clients, the site and Brain dump', pipeline: 'Deals from lead to won', clients: 'Every client and their events', events: 'All events, by stage', approvals: 'Decisions waiting on you, and the record', calendar: 'RASA’s own events in 2027', dump: 'Talk an idea through; it becomes a brief', budget: 'Price an event line by line', production: 'Every event’s production, step by step', creative: 'Assets made by RASA’s creative team', promote: 'Site, ads and content: briefed to RASA, approved by you', network: 'Venues, talent and suppliers', partners: 'Sponsors and their placements', tabulah: 'Listings, tickets and guests live in Tabulah', live: 'The night, live: arrivals and run of show', insights: 'What worked, across events', finance: 'Invoices, deposits and margins', venues: 'Search venues and score them against your event', talent: 'Search talent and score it against your event', review: 'Comment on and approve creative', guests: 'Invitations and RSVPs, from Tabulah', sponsorships: 'Placements you bought at RASA events', reports: 'Results against the outcome you agreed', roi: 'What an event could return', files: 'Contracts, decks and assets', messages: 'Your RASA team', billing: 'Invoices and payments', team: 'Who can see and approve', settings: 'Your home, shortcuts and preferences', guide: 'The whole demo, step by step', crew: 'The AI crew and what each agent may do', access: 'Roles and permissions', connections: 'Apps Studio connects to', platform: 'Every kind of account Studio serves', whitelabel: 'Your brand on Studio' };
function shell(cur) {
  const k = kind(), u = me(), a = acct();
  document.documentElement.dataset.kind = k || 'out';
  $$('.brand').forEach(b => b.innerHTML = brandMark());
  const isOn = id => cur === id || (cur === 'event' && id === 'events');
  const off = offList(); document.documentElement.style.setProperty('--acc', prefs().accent || '#c3b2ff');
  $('#nav').innerHTML = (NAV[k] || []).map(([g, it]) => [g, it.filter(x => !off.includes(x[0]))]).filter(([, it]) => it.length).map(([g, it]) => (g ? `<p class="ng">${g}</p>` : '') + it.map(([id, nm, icn]) => `<a class="ni ${isOn(id) ? 'on' : ''} ${id === 'live' && k === 'hq' ? 'live' : ''}" href="#/${id}"${NTIP[id] ? ` data-tip="${NTIP[id]}"` : ''}>${ic(icn)}<span>${nm}</span>${badge(id)}</a>`).join('')).join('');
  $('#wsAv').src = a.img; $('#wsName').textContent = a.name; $('#wsSub').textContent = previewing() ? 'Preview, read-only' : a.sub;
  const tab = ([id, nm, icn]) => `<a href="#/${id}" class="${isOn(id) ? 'on' : ''}">${ic(icn)}<span>${nm}</span>${badge(id) ? '<i class="dot"></i>' : ''}</a>`;
  const t = TABS[k] || TABS.brand;
  $('#tabbar').innerHTML = tab(t[0]) + tab(t[1]) + `<button type="button" class="tc" data-act="cmd" aria-label="Ask">${ic('spark')}</button>` + tab(t[2]) + tab(t[3]);
  // who you are, and (for RASA) which client you are previewing
  const meHtml = avatar(u.name, u.img);
  $$('.mebtn').forEach(b => b.innerHTML = meHtml);
  const realHQ = USERS[S.session.user].acct === 'hq';
  $$('.pvbtn').forEach(b => { b.hidden = !realHQ; b.innerHTML = `${ic('eye')}<span>${previewing() ? esc(a.name) : 'Preview as'}</span>${ic('down')}`; b.classList.toggle('on', previewing()); });
  $('#pv').innerHTML = previewing() ? `<div class="pvbar rv">${ic('eye')}<span>Previewing <b>${esc(a.name)}</b> exactly as they see it. Read-only.</span><button class="btn sm" data-act="exit-preview">Exit preview</button></div>` : '';
}

/* ---------- backdrop: two layers, crossfaded */
let bgSrc = '';
let sceneSrc = null;
function setBg(scene) {
  if (scene) sceneSrc = scene; const src = pickBg(sceneSrc);
  if (!src || src === bgSrc) return; bgSrc = src;
  const box = $('#bg'), ly = document.createElement('div'); ly.className = 'ly';
  const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = src; ly.appendChild(img); box.appendChild(ly);
  const show = () => { requestAnimationFrame(() => ly.classList.add('on')); setTimeout(() => { [...box.children].slice(0, -1).forEach(n => n.remove()); }, 1200); };
  img.decode ? img.decode().then(show, show) : (img.onload = show);
}
onLook(() => setBg()); applyLook();

/* ---------- sign-in: in the product this is email link or SSO; the preview offers one demo account per kind */
function gate() {
  const groups = {};
  DEMO.forEach(uid => { const u = USERS[uid], a = ACCOUNTS[u.acct]; (groups[a.kind] = groups[a.kind] || []).push([uid, u, a]); });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return `<video class="gvid" ${still ? '' : 'autoplay'} muted loop playsinline preload="auto" aria-hidden="true" poster="../final/assets/img/final/hero-atelier-poster.webp" src="../final/assets/img/final/hero-atelier-bg.mp4"></video><div class="gshade"></div>
  <div class="gate"><div class="gcard rv">
    <div class="gbrand"><i class="rl"></i><span>Studio</span></div>
    <h1>Sign in to <span class="acc">RASA Studio.</span></h1>
    <p class="muted">One sign-in for everyone who makes a RASA event happen.<br>What you see depends on who you are.</p>
    <form class="gform" data-form="signin"><input class="inp" name="email" type="email" placeholder="you@company.com" autocomplete="email" required><button class="btn pri" type="submit">Email me a link${ic('arrow')}</button></form>
    <div class="sso"><button class="btn" type="button" data-act="sso">${ic('lock')}Continue with SSO</button></div>
    <p class="mono muted" style="margin:26px 0 10px">Preview accounts</p>
    <div class="demo">${Object.entries(groups).map(([k, list]) => list.map(([uid, u, a]) => `<button type="button" class="dac" data-act="signin" data-id="${uid}"><img src="${a.img}" alt="" loading="lazy"><span><small>${esc(KINDS[k].label)}${KINDS[k].discarded ? '<em class="tag disc">Discarded</em>' : KINDS[k].added || a.founder ? '<em class="tag new">New</em>' : KINDS[k].reframed ? '<em class="tag ref">Reframed</em>' : ''}</small><b>${esc(a.name)}</b><em>${esc(u.name)} · ${esc(KINDS[k].note)}</em></span>${ic('right')}</button>`).join('')).join('')}</div>
  </div></div>`;
}

/* ---------- router */
let cleanup = null, drawnKey = '', drawnScene = '';
const MORE = { bg: 'img/bg-crew.webp', crumb: () => 'Everything', render() { return `<header class="sh rv"><div class="t"><span class="mono">${esc(acct().name)}</span><h1>Every <span class="acc">scene.</span></h1></div></header><div class="grid" style="gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${navItems().map(([id, nm, icn], i) => `<a class="card rv" style="--i:${i};text-decoration:none;display:flex;align-items:center;gap:12px" href="#/${id}"><span class="rb">${ic(icn)}</span><b style="font:500 16px/1.1 var(--display)">${nm}</b></a>`).join('')}</div>`; } };
function parse() { const h = location.hash.replace(/^#\/?/, '') || 'home'; const [name, ...p] = h.split('/'); return { name, p }; }
function render(keepScroll) {
  let { name, p } = parse();
  const out = !S.session || !USERS[S.session.user];
  document.documentElement.classList.toggle('signedout', out);
  if (out) { drawnScene = ''; dockSync(); $('#tour').innerHTML = ''; $('#gatebox').innerHTML = gate(); document.title = 'Sign in · RASA Studio'; setBg('img/bg-home.webp'); return; }
  $('#gatebox').innerHTML = '';
  if (name === 'signin') { location.replace('#/home'); return; }
  // a route this account doesn't have, or an event it may not see, goes home: the URL is never a way around access
  const R = routes();
  if (name !== 'more' && (!R[name] || offList().includes(name))) { name = 'home'; p = []; }
  if (name === 'event' && !sees(ev(p[0]))) { name = 'home'; p = []; }
  const sc = name === 'more' ? MORE : R[name];
  const key = acctId() + ':' + name + '/' + p.join('/'), scene = acctId() + ':' + name + (name === 'event' ? '/' + p[0] : '');
  // a refresh, a toggle or a tab inside the same scene updates in place: no transition, no replayed reveals, same scroll
  const soft = scene === drawnScene;
  const y = soft ? scrollY : 0;
  const draw = () => {
    if (cleanup) { cleanup(); cleanup = null; }
    shell(name);
    const view = $('#view'), html = sc.render(p);
    if (soft) {
      const next = document.createElement('div'); next.innerHTML = html;
      if (name === 'home' && hooks.home) hooks.home(next);
      $$('.rv', next).forEach(n => n.classList.remove('rv'));
      morph(view, next);
    } else { view.innerHTML = html; if (name === 'home' && hooks.home) hooks.home(view); }
    drawnKey = key; drawnScene = scene;
    const c = typeof sc.crumb === 'function' ? sc.crumb(p) : '';
    $('#crumb').innerHTML = `<span class="mono">${esc(acct().name)}</span>${ic('right')}<b>${esc(c)}</b>`;
    document.title = (c ? c + ' · ' : '') + 'RASA Studio';
    setBg(sc.bg || (name === 'event' ? (ev(p[0])?.hero || ev(p[0])?.img) : null) || 'img/bg-home.webp');
    if (sc.mount) { const r = sc.mount(view, p); if (typeof r === 'function') cleanup = r; }
    if (hooks.tour) hooks.tour();
    dockSync();
    $$('.tabs', view).forEach(row => { const o = $('.on', row); if (o && row.scrollWidth > row.clientWidth) row.scrollLeft = o.offsetLeft - (row.clientWidth - o.offsetWidth) / 2; });
    $$('.board', view).forEach(b => { const f = () => b.classList.toggle('more', b.scrollLeft + b.clientWidth < b.scrollWidth - 8); f(); if (!b._sc) { b._sc = 1; b.addEventListener('scroll', f, { passive: true }); } });
    window.scrollTo(0, y);
  };
  if (!soft && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const vt = document.startViewTransition(draw); vt.ready.catch(() => {}); vt.finished.catch(() => {}); }
  else draw();
}
// bring the live page in line with a fresh render, touching only what changed (images, focus and scroll stay put)
function morph(a, b) {
  const xs = [...a.childNodes], ys = [...b.childNodes];
  if (xs.length !== ys.length) { a.replaceChildren(...ys); return; }
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], y = ys[i];
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { x.replaceWith(y); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    if (x.isEqualNode(y) || x.classList.contains('comp')) continue; // a composer keeps what you are typing, saying or attaching
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    const tag = x.tagName, mine = document.activeElement === x;
    if (tag === 'TEXTAREA') { if (!mine) x.value = y.value; continue; }
    if (tag === 'INPUT') { if (!mine) { if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); else x.value = y.getAttribute('value') ?? ''; } continue; }
    morph(x, y);
    if (tag === 'SELECT' && !mine) x.value = (y.querySelector('option[selected]') || y.querySelector('option'))?.value ?? x.value;
  }
}
addEventListener('hashchange', () => render(false));
on(what => { if (['conn', 'data', 'approvals'].includes(what)) render(true); });

/* ---------- popovers: account menu and Preview as */
function popover(html, anchor) { const m = $('#menu'); m.innerHTML = html; m.classList.add('on'); m.scrollTop = 0; sheetAt(m, anchor); }
function closeMenu() { $('#menu').classList.remove('on'); }
// the avatar is you: your profile, notifications, the tour, signing out, and switching to another account
// (admin accounts are RASA's own team and see everything; user accounts are clients, partners and guests)
function meMenu(el) {
  const u = me(), real = USERS[S.session.user], a = ACCOUNTS[real.acct];
  const who = id => { const x = USERS[id], ac = ACCOUNTS[x.acct]; return `<button class="mi who ${id === S.session.user ? 'on' : ''}" type="button" data-act="as-user" data-id="${id}">${avatar(x.name, x.img || ac.img)}<span><b>${esc(x.name)}</b><small>${esc(x.acct === 'hq' ? x.title : ac.name)}</small></span>${id === S.session.user ? '<em class="tag">You</em>' : ''}</button>`; };
  const admins = Object.keys(USERS).filter(id => USERS[id].acct === 'hq'), users = DEMO.filter(id => USERS[id].acct !== 'hq');
  popover(`<div class="mh">${avatar(u.name, u.img)}<div><b>${esc(real.name)}</b><small>${esc(real.title)} · ${esc(a.name)}</small></div></div>
    <a class="mi" href="#/${kind() === 'guest' ? 'profile' : 'settings'}" data-act="menu-close">${ic('users')}Your profile and preferences</a>
    <button class="mi" type="button" data-act="me-notes">${ic('bell')}Notifications</button>
    <button class="mi" type="button" data-act="spot">${ic('play')}Take the tour</button>
    ${['brand', 'agency', 'hq'].includes(kind()) ? `<a class="mi" href="#/guide" data-act="menu-close">${ic('eye')}Guide</a>` : ''}
    <button class="mi kb" type="button" data-act="shortcuts">${ic('grid')}Keyboard shortcuts</button>
    <button class="mi" type="button" data-act="reset">${ic('undo')}Reset sample data</button>
    <button class="mi" type="button" data-act="signout">${ic('arrow')}Sign out</button>
    <p class="ng mg">Switch account</p><p class="ng sub">Admin accounts · RASA, sees everything</p>${admins.map(who).join('')}
    <p class="ng sub">User accounts · clients, partners and guests</p>${users.map(who).join('')}`, el);
}
// the workspace button is the account you're working in: its plan, its people, its settings, and switching to another
function wsMenu(el) {
  const a = acct(), k = kind(), ids = navItems().map(x => x[0]), realHQ = USERS[S.session.user].acct === 'hq';
  const link = (id, label, icn) => ids.includes(id) || id === 'settings' ? `<a class="mi" href="#/${id}" data-act="menu-close">${ic(icn)}${label}</a>` : '';
  popover(`<div class="mh"><img class="av" src="${a.img}" alt=""><div><b>${esc(a.name)}</b><small>${esc(KINDS[k]?.label || '')}${a.tier ? ' · ' + esc(a.tier) : ''}${previewing() ? ' · preview' : ''}</small></div></div>
    ${link('team', 'People and roles', 'users')}${link('billing', 'Plan and billing', 'cash')}${link('upgrade', 'What RASA adds', 'star')}${link('settings', 'Workspace settings', 'gear')}
    ${realHQ ? `<button class="mi" type="button" data-act="pv">${ic('eye')}Preview a client portal</button>` : ''}
    <button class="mi" type="button" data-act="switch">${ic('right')}Switch account</button>`, el);
}
function pvMenu(el) {
  const by = {}; Object.entries(ACCOUNTS).forEach(([id, a]) => { if (id !== 'hq') (by[a.kind] = by[a.kind] || []).push([id, a]); });
  popover(`<p class="mono muted" style="margin:4px 8px 8px">Preview a portal, read-only</p>${previewing() ? `<button class="mi" type="button" data-act="exit-preview">${ic('undo')}Back to RASA HQ</button>` : ''}
    ${Object.entries(by).map(([k, list]) => `<p class="ng" style="margin:10px 8px 4px">${esc(KINDS[k].who)}</p>` + list.map(([id, a]) => `<button class="mi ${acctId() === id ? 'on' : ''}" type="button" data-act="preview" data-id="${id}"><img src="${a.img}" alt="">${esc(a.name)}${KINDS[k].discarded ? '<em class="tag disc">Discarded</em>' : ''}</button>`).join('')).join('')}`, el);
}
// any tap outside closes it (pointerdown, so a tap on plain space counts on iPhone too)
document.addEventListener('pointerdown', e => { if ($('#menu.on') && !e.target.closest('#menu,[data-act=me],[data-act=pv],[data-act=ws],#gtour')) { closeMenu(); eatTap(); } });
addEventListener('resize', () => { if (innerWidth < 760 !== $('#menu').classList.contains('sheet')) closeMenu(); });

addEventListener('keydown', e => {
  if (!S.session) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); A.search && A.search(); }
  if (e.key === 'Escape') closeMenu();
});

/* ---------- actions */
const inThread = (el, st) => { const ac = el.closest('#thread') && el.closest('.ac'); if (ac) { ac.innerHTML = `<span class="chip ${st === 'declined' ? '' : 'good'}"><i></i>${st === 'held' ? 'Held' : st === 'declined' ? 'Declined' : st === 'changes' ? 'Changes asked' : 'Approved'}</span>`; dockSave(); } };
import { trail } from './accounts.js?v=27';
// actions that only read or move around stay available in preview; everything else is blocked there
const SAFE = new Set(['mb-read', 'mb-mail', 'mb-copy', 'mb-ask', 'co-press', 'share-link', 'lib-tab', 'lib-usepost', 'lib-askcut', 'lib-type', 'doc-open', 'doc-close', 'inv-open', 'g-filter', 'ev-menu', 'doc-dl', 'g-export', 'look-theme', 'look-bg', 'spot-play', 'spot-pause', 'ws', 'me-notes', 'dk-new', 'dk-hist', 'dk-load', 'dk-del', 'dk-close', 'ag-edit', 'ag-venue', 'shortcuts', 'search', 'notes', 'note-go', 'notes-read', 'pal-go', 'spot-noop', 'kb-dump', 'kb-export',  'spot', 'spot-next', 'spot-back', 'spot-end', 'kb-mic', 'tour-next', 'tour-back', 'tour-skip', 'source', 'file', 'cmd', 'ask', 'close', 'closego', 'me', 'pv', 'preview', 'exit-preview', 'switch', 'signout', 'menu-close', 'signin', 'sso', 'tab', 'filter']);
Object.assign(A, {
  me: el => meMenu(el),
  ws: el => wsMenu(el),
  'me-notes': () => { closeMenu(); const b = $$('[data-act=notes]').find(x => x.offsetParent); if (b) A.notes(b); },
  shortcuts: () => { closeMenu(); toast('⌘K search · ⌘J the agent · 1 to 9 jump to a page · Esc closes'); },
  pv: el => pvMenu(el.closest('#menu') ? $('#ws') : el),
  'menu-close': closeMenu,
  preview: el => { closeMenu(); preview(el.dataset.id); trail(`Previewed the ${nameOf(el.dataset.id)} portal (read-only)`); toast(`Previewing ${nameOf(el.dataset.id)}. Nothing you click changes their account.`); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  'exit-preview': () => { closeMenu(); preview(null); toast('Back to RASA HQ.'); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  signin: el => { signIn(el.dataset.id); trail('Signed in'); location.hash = '#/home'; render(false); },
  sso: () => toast('SSO (Google, Microsoft, Okta) signs you into your company’s account. Pick a preview account below for now.'),
  switch: () => { closeMenu(); signOut(); render(false); },
  'as-user': el => { closeMenu(); const id = el.dataset.id; if (id === S.session.user) return; if (previewing()) preview(null); signIn(id); trail('Signed in'); toast(`Signed in as ${USERS[id].name}, ${USERS[id].acct === 'hq' ? 'RASA admin' : ACCOUNTS[USERS[id].acct].name}.`); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  signout: () => { closeMenu(); trail('Signed out'); signOut(); location.hash = '#/signin'; render(false); },
  approve: el => { const a = S.approvals.find(x => x.id === el.dataset.id); if (!a || a.state !== 'waiting') return; a.state = a.kind === 'venue' ? 'held' : 'approved'; inThread(el, a.state); log('conductor', `${nameOf(acctId())} approved: ${a.title}`, a.ev); trail(`Approved: ${a.title}`); feed(a.ev, `Approved: ${a.title}`); toast(a.kind === 'venue' ? 'Hold confirmed. It isn’t booked until the contract is signed.' : 'Approved. Your RASA team has been told.'); render(true); },
  decline: el => { const a = S.approvals.find(x => x.id === el.dataset.id); if (!a || a.state !== 'waiting') return; a.state = 'declined'; inThread(el, a.state); log('conductor', `${nameOf(acctId())} declined: ${a.title}`, a.ev); trail(`Declined: ${a.title}`); toast('Declined. Nothing was sent.'); render(true); },
  changes: el => { const a = S.approvals.find(x => x.id === el.dataset.id); if (!a || a.state !== 'waiting') return; a.state = 'changes'; inThread(el, 'changes'); trail(`Asked for changes: ${a.title}`); feed(a.ev, `Asked for changes: ${a.title}`); toast('Change request sent to your RASA team.'); render(true); },
  hold: el => { const v = VENUES.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: 'e1', title: 'Venue hold: ' + v.name, detail: v.free[0] + ' · requested, not held yet', who: 'You', state: 'waiting', kind: 'venue' }); log('producer', 'Requested a hold at ' + v.name, 'e1'); trail('Requested a hold at ' + v.name); save(); toast('Hold requested. It waits in your inbox.'); render(true); },
  'gen-plan': async el => { const b = S.briefs.find(x => x.id === el.dataset.id), box = $('#bplan'); box.classList.add('working'); el.disabled = true; el.innerHTML = 'The crew is drafting…'; await wait(1700); b.plan = planFor(b); log('strategist', 'Drafted a preliminary plan for ' + b.company); save(); render(true); },
  'send-plan': el => { const b = S.briefs.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: 'e7', title: 'Send plan to ' + b.name, detail: b.company + ' · email draft ready', who: 'You', state: 'waiting', kind: 'message' }); save(); toast('The email is drafted. It sends when you approve it in your inbox.'); render(true); },
  'brief-event': el => { const b = S.briefs.find(x => x.id === el.dataset.id), pb = parseBrief(b.needs + ' for ' + b.company), id = nextId('e'); S.events.unshift({ id, client: 'hq', model: 'Elevate', name: b.company + ' ' + (b.build[0] || 'Event').replace(/s$/, ''), brand: 'rasa', stage: 'plan', date: pb.date, city: pb.city, venue: null, format: b.build[0], guests: pb.guests, budget: pb.budget, spent: 0, img: (b.plan?.refs || ['img/m-purple.webp'])[0], outcome: { label: pb.outcome, target: Math.round(pb.guests * .6), now: 0, unit: '' }, health: 'good', next: 'Scope to the client' }); log('conductor', 'Created an event from ' + b.company + '’s brief', id); save(); location.hash = '#/event/' + id + '/overview'; },
  'gen-dir': async () => { const box = $('#dirs'); box.style.opacity = .6; toast('The creative agent is drafting another direction…'); await wait(1500); S.extraDir = { id: 'd4', name: 'Velvet Hour', line: 'Deep red velvet, candlelight and a hidden bar behind the reveal.', imgs: ['img/m-club.webp', 'img/m-lasers.webp', 'img/m-thrill.webp'], pal: ['#1a0b10', '#ff9fb0', '#ffd6a8', '#f3f2f7'] }; log('creative', 'Drafted a fourth direction: Velvet Hour', 'e3'); save(); render(true); },
  'pick-dir': el => { S.directions.e3 = el.dataset.id; const a = S.approvals.find(x => x.id === 'a3'); if (a) a.state = 'approved'; log('creative', 'Delta chose ' + (DIRS.find(d => d.id === el.dataset.id)?.name || 'a direction'), 'e3'); trail('Chose a creative direction for Delta One Lounge Night'); save(); toast('Direction chosen. The producer agent starts the build list.'); render(true); },
  place: el => { const d = S.draftAct, k = el.dataset.id; d.places = d.places.includes(k) ? d.places.filter(x => x !== k) : [...d.places, k]; save(); render(true); },
  'send-act': () => { const d = S.draftAct; S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: d.ev, title: `Send activation to ${d.partner}`, detail: `${d.outcome} · $${d.price} each · target ${d.target}`, who: 'You', state: 'waiting', kind: 'partner' }); log('partners', `Drafted a ${d.outcome.toLowerCase()} activation for ${d.partner}`, d.ev); save(); toast(`Drafted for ${d.partner}. It goes out when you approve it.`); render(true); },
  incident: () => { S.incidents.unshift({ t: clock(), text: 'Bar 2 low on ice, runner sent from back of house', ok: false }); log('producer', 'Logged an incident: Bar 2 low on ice', 'e5'); save(); render(true); },
  'share-report': el => { const e = ev(el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e.id, title: 'Share report: ' + e.name, detail: 'PDF and live link for the client', who: 'You', state: 'waiting', kind: 'message' }); save(); toast('Report ready. It shares when you approve it.'); render(true); },
  level: el => { S.agents[el.dataset.id] = el.dataset.v; log('conductor', `${AGENTS.find(a => a.id === el.dataset.id).name} set to ${el.dataset.v}`); trail(`Set ${AGENTS.find(a => a.id === el.dataset.id).name} to ${el.dataset.v}`); save(); render(true); },
  connect: el => connect(el.dataset.id),
  disconnect: el => disconnect(el.dataset.id),
  reset: () => reset(),
});
setRefresh(() => render(true));
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const name = el.dataset.act, fn = A[name]; if (!fn) return;
  if (el.tagName !== 'A' || name !== 'closego' && name !== 'menu-close') e.preventDefault();
  if (!canWrite() && !SAFE.has(name)) { toast(`Preview is read-only. Nothing changes for ${nameOf(acctId())}.`); return; }
  fn(el, e);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-set]'); if (!el) return;
  if (!canWrite()) { toast('Preview is read-only.'); return; }
  const tgt = ({ label: S.label, draftEv: S.draftEv, limits: S.cfg.limits })[el.dataset.on] || S.draftAct; if (!tgt) return;
  const k = el.dataset.set; tgt[k] = el.type === 'number' ? Math.max(1, +el.value || 1) : el.type === 'checkbox' ? el.checked : el.value; save(); render(true);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(f)), name = f.dataset.form;
  if (name === 'signin') { toast('In the live product this emails you a sign-in link. For the preview, pick an account below.'); return; }
  if (!canWrite()) { toast('Preview is read-only.'); return; }
  if (name === 'run') { const id = f.dataset.id; (S.run[id] = S.run[id] || []).push([d.t, d.w, 'Added by you']); log('producer', 'Added to the run of show: ' + d.w, id); save(); render(true); }
  if (name === 'model') { S.cfg.modelUrl = (d.url || '').trim(); S.conn.model = S.cfg.modelUrl ? 'on' : 'off'; save(); toast(S.cfg.modelUrl ? 'Saved. Off-script questions go to the live model first.' : 'Cleared. The scripted crew answers everything.'); render(true); }
  if (FORMS[name]) FORMS[name](d, f);
});

/* ---------- boot: show once fonts and the first picture are ready, so nothing jumps */
import('./portals.js?v=27').then(() => import('./hq.js?v=27')).then(() => import('./custom.js?v=27')).then(() => import('./kit.js?v=27')).then(() => import('./tabulah.js?v=27')).then(() => import('./find.js?v=27')).then(() => import('./guide.js?v=27')).then(() => import('./library.js?v=27')).then(() => import('./ops.js?v=27')).finally(() => {
  render(false);
  const first = new Image(); first.src = 'img/bg-home.webp';
  let shown = false; const show = () => { if (shown) return; shown = true; document.documentElement.classList.remove('boot'); };
  Promise.all([document.fonts ? document.fonts.ready : 0, first.decode ? first.decode().catch(() => 0) : 0]).then(show); setTimeout(show, 1400);
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
