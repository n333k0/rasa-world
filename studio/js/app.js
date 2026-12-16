// RASA Studio shell: sign-in, the account's navigation, scenes, the Ask sheet and every shared action.
import { S, save, log, ev, on, emit, nextId, reset, clock, audit } from './store.js?v=10';
import { ROUTES, DIRS, planFor, liveScene } from './routes.js?v=10';
import { conduct, parseBrief } from './agent.js?v=10';
import { connect, disconnect } from './connectors.js?v=10';
import { VENUES, AGENTS } from './data.js?v=10';
import { ACCOUNTS, USERS, KINDS, NAV, TABS, DEMO, me, viewer, acct, acctId, kind, previewing, isHQ, signIn, signOut, preview, canWrite, sees, nameOf, prefs } from './accounts.js?v=10';
import { $, $$, esc, ic, toast, avatar } from './ui.js?v=10';
import { A, FORMS, setRefresh, wait, hooks } from './bus.js?v=10';
import { feed } from './parts.js?v=10';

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
function shell(cur) {
  const k = kind(), u = me(), a = acct();
  document.documentElement.dataset.kind = k || 'out';
  $$('.brand').forEach(b => b.innerHTML = brandMark());
  const isOn = id => cur === id || (cur === 'event' && id === 'events');
  const off = offList(); document.documentElement.style.setProperty('--acc', prefs().accent || '#c3b2ff');
  $('#nav').innerHTML = (NAV[k] || []).map(([g, it]) => [g, it.filter(x => !off.includes(x[0]))]).filter(([, it]) => it.length).map(([g, it]) => (g ? `<p class="ng">${g}</p>` : '') + it.map(([id, nm, icn]) => `<a class="ni ${isOn(id) ? 'on' : ''} ${id === 'live' && k === 'hq' ? 'live' : ''}" href="#/${id}">${ic(icn)}<span>${nm}</span>${badge(id)}</a>`).join('')).join('');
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
function setBg(src) {
  if (!src || src === bgSrc) return; bgSrc = src;
  const box = $('#bg'), ly = document.createElement('div'); ly.className = 'ly';
  const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = src; ly.appendChild(img); box.appendChild(ly);
  const show = () => { requestAnimationFrame(() => ly.classList.add('on')); setTimeout(() => { [...box.children].slice(0, -1).forEach(n => n.remove()); }, 1200); };
  img.decode ? img.decode().then(show, show) : (img.onload = show);
}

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
let cleanup = null, curKey = '', drawnKey = '';
const MORE = { bg: 'img/bg-crew.webp', crumb: () => 'Everything', render() { return `<header class="sh rv"><div class="t"><span class="mono">${esc(acct().name)}</span><h1>Every <span class="acc">scene.</span></h1></div></header><div class="grid" style="gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${navItems().map(([id, nm, icn], i) => `<a class="card rv" style="--i:${i};text-decoration:none;display:flex;align-items:center;gap:12px" href="#/${id}"><span class="rb">${ic(icn)}</span><b style="font:500 16px/1.1 var(--display)">${nm}</b></a>`).join('')}</div>`; } };
function parse() { const h = location.hash.replace(/^#\/?/, '') || 'home'; const [name, ...p] = h.split('/'); return { name, p }; }
function render(keepScroll) {
  let { name, p } = parse();
  const out = !S.session || !USERS[S.session.user];
  document.documentElement.classList.toggle('signedout', out);
  if (out) { $('#tour').innerHTML = ''; $('#gatebox').innerHTML = gate(); document.title = 'Sign in · RASA Studio'; setBg('img/bg-home.webp'); return; }
  $('#gatebox').innerHTML = '';
  if (name === 'signin') { location.replace('#/home'); return; }
  // a route this account doesn't have, or an event it may not see, goes home: the URL is never a way around access
  const R = routes();
  if (name !== 'more' && (!R[name] || offList().includes(name))) { name = 'home'; p = []; }
  if (name === 'event' && !sees(ev(p[0]))) { name = 'home'; p = []; }
  const sc = name === 'more' ? MORE : R[name];
  const key = acctId() + ':' + name + '/' + p.join('/');
  const y = keepScroll ? scrollY : 0;
  const draw = () => {
    if (cleanup) { cleanup(); cleanup = null; }
    shell(name);
    const view = $('#view'), keep = key === drawnKey ? $('.ithread.on', view) : null, keepText = keep && $('form.comp.inline textarea', view)?.value;
    view.innerHTML = sc.render(p); drawnKey = key;
    // a conversation under a page's composer survives a refresh of the same page
    if (keep) { const slot = $('.ithread', view); if (slot) { slot.replaceWith(keep); if (thread && !thread.isConnected) thread = keep; const ta = $('form.comp.inline textarea', view); if (ta && keepText) ta.value = keepText; } }
    const c = typeof sc.crumb === 'function' ? sc.crumb(p) : '';
    $('#crumb').innerHTML = `<span class="mono">${esc(acct().name)}</span>${ic('right')}<b>${esc(c)}</b>`;
    document.title = (c ? c + ' · ' : '') + 'RASA Studio';
    setBg(sc.bg || (name === 'event' ? (ev(p[0])?.hero || ev(p[0])?.img) : null) || 'img/bg-home.webp');
    if (sc.mount) { const r = sc.mount(view, p); if (typeof r === 'function') cleanup = r; }
    if (name === 'home' && hooks.home) hooks.home(view);
    if (hooks.tour) hooks.tour();
    $$('.tabs', view).forEach(row => { const o = $('.on', row); if (o && row.scrollWidth > row.clientWidth) row.scrollLeft = o.offsetLeft - (row.clientWidth - o.offsetWidth) / 2; });
    $$('.board', view).forEach(b => { const f = () => b.classList.toggle('more', b.scrollLeft + b.clientWidth < b.scrollWidth - 8); f(); b.addEventListener('scroll', f, { passive: true }); });
    window.scrollTo(0, y);
  };
  const changed = key !== curKey; curKey = key;
  if (changed && !keepScroll && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const vt = document.startViewTransition(draw); vt.ready.catch(() => {}); vt.finished.catch(() => {}); }
  else draw();
}
addEventListener('hashchange', () => render(false));
on(what => { if (['conn', 'data', 'approvals'].includes(what)) render(true); });

/* ---------- popovers: account menu and Preview as */
function popover(html, anchor) {
  const m = $('#menu'); m.innerHTML = html; m.classList.add('on');
  const r = anchor.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
  m.style.width = w + 'px'; m.style.top = Math.round(r.bottom + 8) + 'px'; m.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.right - w))) + 'px';
}
function closeMenu() { $('#menu').classList.remove('on'); }
function meMenu(el) {
  const u = me(), real = USERS[S.session.user], a = ACCOUNTS[real.acct];
  popover(`<div class="mh">${avatar(u.name, u.img)}<div><b>${esc(real.name)}</b><small>${esc(real.title)} · ${esc(a.name)}</small></div></div>
    <a class="mi" href="#/${kind() === 'guest' ? 'profile' : 'settings'}" data-act="menu-close">${ic('gear')}Settings</a>
    <button class="mi" type="button" data-act="spot">${ic('eye')}Take the tour</button>
    <button class="mi" type="button" data-act="switch">${ic('users')}Switch account</button>
    <button class="mi" type="button" data-act="reset">${ic('undo')}Reset sample data</button>
    <button class="mi" type="button" data-act="signout">${ic('arrow')}Sign out</button>`, el);
}
function pvMenu(el) {
  const by = {}; Object.entries(ACCOUNTS).forEach(([id, a]) => { if (id !== 'hq') (by[a.kind] = by[a.kind] || []).push([id, a]); });
  popover(`<p class="mono muted" style="margin:4px 8px 8px">Preview a portal, read-only</p>${previewing() ? `<button class="mi" type="button" data-act="exit-preview">${ic('undo')}Back to RASA HQ</button>` : ''}
    ${Object.entries(by).map(([k, list]) => `<p class="ng" style="margin:10px 8px 4px">${esc(KINDS[k].who)}</p>` + list.map(([id, a]) => `<button class="mi ${acctId() === id ? 'on' : ''}" type="button" data-act="preview" data-id="${id}"><img src="${a.img}" alt="">${esc(a.name)}${KINDS[k].discarded ? '<em class="tag disc">Discarded</em>' : ''}</button>`).join('')).join('')}`, el);
}
document.addEventListener('click', e => { if (!e.target.closest('#menu,[data-act=me],[data-act=pv]')) closeMenu(); });

/* ---------- Ask: the crew conversation. On a page with a composer you type right there and the answer appears under it;
   from anywhere else the Ask sheet opens, centred. Search (⌘K) is a separate palette that jumps to places. */
const sheet = $('#sheet'), scrim = $('#scrim'), sheetForm = $('#cmdForm');
let thread = $('#thread'), inp = $('#cmdIn'), form = sheetForm;
let busy = false, threadFor = '';
const STARTERS = {
  hq: ['Plan a launch for 300 VIPs in LA this April', "What's waiting for approval?", 'Which sponsorships are still open for Pier Play?'],
  brand: ['What needs my approval?', 'How are RSVPs going?', 'Start a new brief'],
  agency: ['What needs approval across my clients?', 'Prepare the Northwind update', 'Start a new brief for a client'],
  organizer: ['How are Solstice sales?', 'Invite my returning guests to the rooftop series', 'What would RASA production add?'],
  venue: ['Which holds need an answer?', 'What is programmed in June?', 'How much did we earn this year?'],
  supplier: ['Which offers are open?', 'When is my next load-in?', 'When do I get paid?'],
  sponsor: ['How many leads did Pier Play bring?', 'What do I still owe for Thrill City?', 'What can I book for 2027?'],
  guest: ['When are doors tonight?', 'What can I do with my points?', 'Who else is going to Pier Play?'],
};
const pageComposer = () => $('#view form.comp.inline');
// point the conversation at a form: the sheet's, or a composer on the page
function target(f) {
  if (vo && form !== f) vo.stop(false);
  form = f; inp = $('textarea', f);
  thread = f === sheetForm ? $('#thread') : (f.nextElementSibling?.classList.contains('ithread') ? f.nextElementSibling : f);
}
function openCmd(q, voice) {
  const pc = pageComposer();
  if (pc) { target(pc); pc.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (q) { inp.value = q; spokeLast = false; send(); } else if (voice) listen(); else inp.focus({ preventScroll: true }); return; }
  target(sheetForm);
  sheet.classList.add('on'); scrim.classList.add('on');
  if (threadFor !== acctId()) { thread.innerHTML = ''; threadFor = acctId(); }
  if (!thread.children.length) say(isHQ() ? `I'm the crew's conductor. Tell me what you need in one sentence. I'll show the plan before anything runs, and I'll stop before anything costs money or reaches a guest.` : kind() === 'guest' ? `Hi ${esc(viewer().name.split(' ')[0])}. Ask me about your tickets, the night, or your membership.<br>I only answer from what the organizers have confirmed.` : `Ask about anything on ${esc(acct().name)}'s events.<br>I only see what your account can see, and I never approve for you.`, (STARTERS[kind()] || []).map(s => [s, 'ask']), 'crew', true);
  if (q) { inp.value = q; spokeLast = false; send(); } else if (!voice) setTimeout(() => inp.focus(), 60);
  if (voice) listen();
}
function closeCmd() { if (vo) vo.stop(false); if (self.speechSynthesis) speechSynthesis.cancel(); sheet.classList.remove('on'); scrim.classList.remove('on'); }
const scrollThread = () => { if (thread === $('#thread')) thread.scrollTop = thread.scrollHeight; else { const r = thread.lastElementChild?.getBoundingClientRect(); if (r && r.bottom > innerHeight - 90) scrollBy({ top: r.bottom - innerHeight + 110, behavior: 'smooth' }); } };
function say(html, actions, who = 'crew', quiet) {
  if (who !== 'me' && !quiet) speak(html);
  const m = document.createElement('div'); m.className = 'msg rv ' + (who === 'me' ? 'mine' : '');
  m.innerHTML = (who === 'me' ? '' : `<span class="who"><i class="rl"></i></span>`) + `<div class="bub">${html}${actions && actions.length ? `<div class="out">${actions.map(([l, h]) => h === 'ask' ? `<button class="chip" type="button" data-act="ask" data-q="${esc(l)}">${ic('spark')}${esc(l)}</button>` : `<a class="btn sm" href="${h}" data-act="closego">${esc(l)}${ic('arrow')}</a>`).join('')}</div>` : ''}</div>`;
  thread.appendChild(m); scrollThread();
}
function plan(steps) {
  const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
  const m = document.createElement('div'); m.className = 'msg rv';
  m.innerHTML = `<span class="who"><i class="rl"></i></span><div class="plan working" style="flex:1;min-width:0"><span class="beam"></span><div class="ch" style="margin-bottom:4px"><span class="mono muted">Plan · ${steps.length} steps</span></div>${steps.map(s => `<div class="step"><span class="ic">${ic(AG[s.agent]?.icon || s.icon || 'crew')}</span><div><b>${esc(s.label)}</b><small>${esc(s.detail || AG[s.agent]?.name || '')}</small></div><span></span></div>`).join('')}</div>`;
  thread.appendChild(m); scrollThread();
  const rows = $$('.step', m), card = $('.plan', m);
  return {
    set(i, st, res) { const r = rows.at(i); if (!r) return; r.className = 'step ' + st; if (res) r.querySelector('small').textContent = res; r.lastElementChild.innerHTML = st === 'wait' ? '<span class="chip warn"><i></i>Needs you</span>' : st === 'ok' ? '<span class="chip good"><i></i>Done</span>' : ''; scrollThread(); },
    done() { card.classList.remove('working'); },
  };
}
async function send() {
  const q = inp.value.trim(); if (!q || busy) return;
  busy = true; inp.value = ''; inp.style.height = ''; say(esc(q), null, 'me');
  if (thread.classList.contains('ithread')) thread.classList.add('on');
  try { await conduct(q, { say, plan }); } catch (e) { say('Something went wrong: ' + esc(e.message)); }
  busy = false; render(true);
}
// every composer (the sheet's and the ones on pages) answers the same way: Enter sends, the mic talks
document.addEventListener('submit', e => { const f = e.target.closest('form.comp'); if (!f) return; e.preventDefault(); target(f); spokeLast = false; send(); }, true);
document.addEventListener('keydown', e => { const ta = e.target.closest?.('form.comp textarea'); if (!ta || e.key !== 'Enter' || e.shiftKey || e.isComposing) return; e.preventDefault(); target(ta.form); spokeLast = false; send(); });
document.addEventListener('input', e => { const ta = e.target.closest?.('form.comp.inline textarea'); if (!ta) return; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'; });
document.addEventListener('click', e => {
  const b = e.target.closest('form.comp [data-mic], form.comp [data-vok], form.comp [data-vx]'); if (!b) return; e.preventDefault();
  const f = b.closest('form.comp');
  if (b.hasAttribute('data-mic')) { if (vo && form === f) vo.stop(true); else { target(f); listen(); } }
  else if (vo) vo.stop(b.hasAttribute('data-vok'));
});
/* ---------- voice: tap once to talk (the wave shows it's listening), tap ✓ to send, ✕ to cancel. Like Claude's dictation.
   Keeps listening through pauses until you tap; answers to a spoken question are read back. */
let vo = null, spokeLast = false;
function listen() {
  if (vo) { vo.stop(true); return; }
  const SR = self.SpeechRecognition || self.webkitSpeechRecognition;
  if (!SR) { toast('Voice needs Chrome, Edge or Safari. You can still type, or use your keyboard’s dictation.'); return; }
  if (self.speechSynthesis) speechSynthesis.cancel();
  const f = form, box = inp, hint = $('.vbar small', f), mic = $('[data-mic]', f);
  const r = new SR(); r.lang = navigator.language || 'en-US'; r.interimResults = true; r.continuous = true;
  let base = box.value ? box.value.trim() + ' ' : '', live = true, quiet;
  f.classList.add('voice'); mic?.classList.add('rec'); if (hint) hint.textContent = 'Listening… speak, then tap ✓';
  const talk = () => { f.classList.add('talk'); clearTimeout(quiet); quiet = setTimeout(() => f.classList.remove('talk'), 700); };
  r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; box.value = (base + t).trimStart(); if (hint) hint.textContent = 'Tap ✓ to send'; talk(); };
  r.onspeechstart = talk;
  r.onend = () => { if (!live) return; base = box.value ? box.value.trim() + ' ' : ''; try { r.start(); } catch (e) {} };
  r.onerror = e => {
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    stop(false); toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Allow the microphone for this site (the lock icon by the address), then tap the mic again.' : e.error === 'audio-capture' ? 'No microphone found. Check it’s connected and not used by another app.' : 'Voice stopped. Tap the mic to try again.');
  };
  function stop(go) {
    if (!live) return; live = false; vo = null; clearTimeout(quiet);
    try { r.stop(); } catch (e) {}
    f.classList.remove('voice', 'talk'); mic?.classList.remove('rec');
    if (go && box.value.trim()) { target(f); spokeLast = true; send(); } else if (!go) box.value = '';
  }
  vo = { stop, f };
  try { r.start(); } catch (e) { stop(false); }
}
// read the crew's answer aloud when the question was spoken
function speak(html) {
  if (!spokeLast || !self.speechSynthesis) return;
  const d = document.createElement('div'); d.innerHTML = html; const t = d.textContent.replace(/\s+/g, ' ').trim().slice(0, 420); if (!t) return;
  const u = new SpeechSynthesisUtterance(t); u.lang = navigator.language || 'en-US'; u.rate = 1.04; speechSynthesis.speak(u);
}
addEventListener('keydown', e => {
  if (!S.session) return;
  const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'k') { e.preventDefault(); A.search && A.search(); }
  if ((e.metaKey || e.ctrlKey) && k === 'j') { e.preventDefault(); sheet.classList.contains('on') ? closeCmd() : openCmd(); }
  if (e.key === 'Escape') { closeCmd(); closeMenu(); }
});

/* ---------- actions */
const inThread = (el, st) => { const ac = el.closest('#thread, .ithread') && el.closest('.ac'); if (ac) ac.innerHTML = `<span class="chip ${st === 'declined' ? '' : 'good'}"><i></i>${st === 'held' ? 'Held' : st === 'declined' ? 'Declined' : st === 'changes' ? 'Changes asked' : 'Approved'}</span>`; };
import { trail } from './accounts.js?v=10';
// actions that only read or move around stay available in preview; everything else is blocked there
const SAFE = new Set(['search', 'notes', 'note-go', 'notes-read', 'pal-go', 'spot-noop', 'kb-dump', 'kb-export',  'spot', 'spot-next', 'spot-back', 'spot-end', 'kb-mic', 'tour-next', 'tour-back', 'tour-skip', 'source', 'file', 'cmd', 'ask', 'close', 'closego', 'me', 'pv', 'preview', 'exit-preview', 'switch', 'signout', 'menu-close', 'signin', 'sso', 'tab', 'filter']);
Object.assign(A, {
  cmd: el => openCmd(el.dataset.q, el.dataset.voice),
  ask: el => { const f = el.closest('#thread') ? sheetForm : (el.closest('.ithread')?.previousElementSibling || pageComposer() || sheetForm); target(f); inp.value = el.dataset.q; spokeLast = false; send(); },
  close: closeCmd,
  closego: () => closeCmd(),
  me: el => meMenu(el),
  pv: el => pvMenu(el),
  'menu-close': closeMenu,
  preview: el => { closeMenu(); preview(el.dataset.id); trail(`Previewed the ${nameOf(el.dataset.id)} portal (read-only)`); toast(`Previewing ${nameOf(el.dataset.id)}. Nothing you click changes their account.`); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  'exit-preview': () => { closeMenu(); preview(null); toast('Back to RASA HQ.'); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  signin: el => { signIn(el.dataset.id); trail('Signed in'); location.hash = '#/home'; render(false); },
  sso: () => toast('SSO (Google, Microsoft, Okta) signs you into your company’s account. Pick a preview account below for now.'),
  switch: () => { closeMenu(); signOut(); thread.innerHTML = ''; render(false); },
  signout: () => { closeMenu(); trail('Signed out'); signOut(); thread.innerHTML = ''; location.hash = '#/signin'; render(false); },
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
  scan: () => { liveScene()._arrive && liveScene()._arrive(1); toast('Checked in. Profile enriched in Tabulah.'); },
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
  if (name === 'model') { S.cfg.modelUrl = (d.url || '').trim(); S.conn.model = S.cfg.modelUrl ? 'on' : 'off'; save(); toast(S.cfg.modelUrl ? 'Saved. The conductor asks this model first.' : 'Cleared. The local crew handles everything.'); render(true); }
  if (FORMS[name]) FORMS[name](d, f);
});

/* ---------- boot: show once fonts and the first picture are ready, so nothing jumps */
import('./portals.js?v=10').then(() => import('./hq.js?v=10')).then(() => import('./custom.js?v=10')).then(() => import('./kit.js?v=10')).finally(() => {
  render(false);
  const first = new Image(); first.src = 'img/bg-home.webp';
  let shown = false; const show = () => { if (shown) return; shown = true; document.documentElement.classList.remove('boot'); };
  Promise.all([document.fonts ? document.fonts.ready : 0, first.decode ? first.decode().catch(() => 0) : 0]).then(show); setTimeout(show, 1400);
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
