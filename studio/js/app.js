// RASA Studio shell: navigation, scenes, the command sheet and every shared action.
import { S, save, log, ev, on, emit, nextId, reset, clock } from './store.js';
import { SCENES, DIRS, planFor } from './scenes.js';
import { conduct, parseBrief } from './agent.js';
import { connect, disconnect } from './connectors.js';
import { VENUES, AGENTS } from './data.js';
import { $, $$, esc, ic, toast } from './ui.js';

const NAV = [
  [null, [['home', 'Home', 'home'], ['briefs', 'Briefs', 'inbox', ['producer']], ['events', 'Events', 'cal']]],
  ['Plan', [['creative', 'Creative', 'spark', ['producer', 'brand']], ['venues', 'Venues', 'pin', ['producer']], ['talent', 'Talent', 'mic', ['producer']]]],
  ['Guests', [['audience', 'Audience', 'users', ['producer', 'brand']], ['partners', 'Partners', 'hand', ['producer', 'partner']]]],
  ['Run', [['live', 'Live', 'live', ['producer']], ['insights', 'Insights', 'chart']]],
  ['System', [['crew', 'Crew', 'crew', ['producer']], ['connections', 'Connections', 'plug', ['producer']]]],
];
const ROLES = [['producer', 'RASA'], ['brand', 'Brand'], ['partner', 'Partner']];
const WS = { producer: ['RASA Atelier', 'Producer workspace', 'img/m-purple.webp'], brand: ['Aston Martin', 'Brand workspace', 'img/ev-aston.webp'], partner: ['Rivian', 'Partner workspace', 'img/ev-rivian.webp'] };
const allowed = r => !r || r.includes(S.role);
const items = () => NAV.flatMap(([, it]) => it).filter(x => allowed(x[3]));

/* ---------- shell */
function shell(cur) {
  const wait = S.approvals.filter(a => a.state === 'waiting').length;
  $('#nav').innerHTML = NAV.map(([g, it]) => { const vis = it.filter(x => allowed(x[3])); if (!vis.length) return ''; return (g ? `<p class="ng">${g}</p>` : '') + vis.map(([id, nm, icn]) => `<a class="ni ${cur === id || (cur === 'event' && id === 'events') ? 'on' : ''} ${id === 'live' ? 'live' : ''}" href="#/${id}">${ic(icn)}<span>${nm}</span>${id === 'home' && wait ? `<em class="hot">${wait}</em>` : id === 'briefs' ? `<em>${S.briefs.length}</em>` : id === 'events' ? `<em>${S.role === 'producer' ? S.events.length : ''}</em>` : ''}</a>`).join(''); }).join('');
  const rb = ROLES.map(([id, nm]) => `<button type="button" class="${S.role === id ? 'on' : ''}" data-act="role" data-id="${id}">${nm}</button>`).join('');
  $('#role').innerHTML = rb; $('#roleM').innerHTML = rb;
  const w = WS[S.role]; $('#wsName').textContent = w[0]; $('#wsSub').textContent = w[1]; $('#wsAv').src = w[2];
  const third = S.role === 'producer' ? ['live', 'Live', 'live'] : S.role === 'partner' ? ['partners', 'Partners', 'hand'] : ['insights', 'Insights', 'chart'];
  const tab = ([id, nm, icn]) => `<a href="#/${id}" class="${cur === id || (cur === 'event' && id === 'events') ? 'on' : ''}">${ic(icn)}<span>${nm}</span></a>`;
  $('#tabbar').innerHTML = tab(['home', 'Home', 'home']) + tab(['events', 'Events', 'cal']) + `<button type="button" class="tc" data-act="cmd" aria-label="Ask Studio">${ic('spark')}</button>` + tab(third) + tab(['more', 'More', 'grid']);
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

/* ---------- router */
let cleanup = null, curKey = '';
const MORE = { bg: 'img/bg-crew.webp', crumb: () => 'All scenes', render() { return `<header class="sh rv"><div class="t"><span class="mono">RASA Studio</span><h1>Every <span class="acc">scene.</span></h1></div></header><div class="grid" style="gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${items().map(([id, nm, icn], i) => `<a class="card rv" style="--i:${i};text-decoration:none;display:flex;align-items:center;gap:12px" href="#/${id}"><span class="rb">${ic(icn)}</span><b style="font:500 16px/1.1 var(--display)">${nm}</b></a>`).join('')}</div>`; } };
function parse() { const h = location.hash.replace(/^#\/?/, '') || 'home'; const [name, ...p] = h.split('/'); return { name, p }; }
function render(keepScroll) {
  const { name, p } = parse();
  const sc = name === 'more' ? MORE : SCENES[name] || SCENES.home;
  const key = name + '/' + p.join('/');
  const y = keepScroll ? scrollY : 0;
  const draw = () => {
    if (cleanup) { cleanup(); cleanup = null; }
    shell(name);
    const view = $('#view'); view.innerHTML = sc.render(p);
    const c = typeof sc.crumb === 'function' ? sc.crumb(p) : '';
    $('#crumb').innerHTML = `<span class="mono">RASA Studio</span>${ic('right')}<b>${esc(c)}</b>`;
    document.title = (c ? c + ' · ' : '') + 'RASA Studio';
    setBg(sc.bg || (name === 'event' ? (ev(p[0])?.hero || ev(p[0])?.img) : null) || 'img/bg-home.webp');
    if (sc.mount) { const r = sc.mount(view, p); if (typeof r === 'function') cleanup = r; }
    // keep the active tab of a scrolling tab row in view
    $$('.tabs', view).forEach(row => { const on = $('.on', row); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; });
    $$('.board', view).forEach(b => { const f = () => b.classList.toggle('more', b.scrollLeft + b.clientWidth < b.scrollWidth - 8); f(); b.addEventListener('scroll', f, { passive: true }); });
    window.scrollTo(0, y);
  };
  const changed = key !== curKey; curKey = key;
  if (changed && !keepScroll && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(draw);
  else draw();
}
addEventListener('hashchange', () => render(false));
on(what => { if (what === 'conn' || what === 'data' || what === 'approvals') render(true); });

/* ---------- command sheet (the Conductor) */
const sheet = $('#sheet'), scrim = $('#scrim'), thread = $('#thread'), inp = $('#cmdIn');
let busy = false;
function openCmd(q, voice) {
  sheet.classList.add('on'); scrim.classList.add('on');
  if (!thread.children.length) say(`I'm the crew's conductor. Tell me what you need in one sentence. I'll show the plan before anything runs, and I'll stop before anything costs money or reaches a guest.`, [['Plan a launch for 300 VIPs in LA this April', 'ask'], ["What's waiting for approval?", 'ask'], ['How is Nights of Wonder doing tonight?', 'ask']]);
  if (q) { inp.value = q; send(); } else setTimeout(() => inp.focus(), 60);
  if (voice) listen();
}
function closeCmd() { sheet.classList.remove('on'); scrim.classList.remove('on'); }
function say(html, actions, who = 'crew') {
  const m = document.createElement('div'); m.className = 'msg rv ' + (who === 'me' ? 'mine' : '');
  m.innerHTML = (who === 'me' ? '' : `<span class="who"><i class="rl"></i></span>`) + `<div class="bub">${html}${actions && actions.length ? `<div class="out">${actions.map(([l, h]) => h === 'ask' ? `<button class="chip" type="button" data-act="ask" data-q="${esc(l)}">${ic('spark')}${esc(l)}</button>` : `<a class="btn sm" href="${h}" data-act="closego">${esc(l)}${ic('arrow')}</a>`).join('')}</div>` : ''}</div>`;
  thread.appendChild(m); thread.scrollTop = thread.scrollHeight;
}
function plan(steps) {
  const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
  const m = document.createElement('div'); m.className = 'msg rv';
  m.innerHTML = `<span class="who"><i class="rl"></i></span><div class="plan working" style="flex:1;min-width:0"><span class="beam"></span><div class="ch" style="margin-bottom:4px"><span class="mono muted">Plan · ${steps.length} steps</span></div>${steps.map(s => `<div class="step"><span class="ic">${ic(AG[s.agent]?.icon || 'crew')}</span><div><b>${esc(s.label)}</b><small>${esc(s.detail || AG[s.agent]?.name || '')}</small></div><span></span></div>`).join('')}</div>`;
  thread.appendChild(m); thread.scrollTop = thread.scrollHeight;
  const rows = $$('.step', m), card = $('.plan', m);
  return {
    set(i, st, res) { const r = rows.at(i); if (!r) return; r.className = 'step ' + st; if (res) r.querySelector('small').textContent = res; r.lastElementChild.innerHTML = st === 'wait' ? '<span class="chip warn"><i></i>Needs you</span>' : st === 'ok' ? '<span class="chip good"><i></i>Done</span>' : ''; thread.scrollTop = thread.scrollHeight; },
    done() { card.classList.remove('working'); },
  };
}
async function send() {
  const q = inp.value.trim(); if (!q || busy) return;
  busy = true; inp.value = ''; say(esc(q), null, 'me');
  try { await conduct(q, { say, plan }); } catch (e) { say('Something went wrong: ' + esc(e.message)); }
  busy = false; render(true);
}
$('#cmdForm').addEventListener('submit', e => { e.preventDefault(); send(); });
inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
// voice: the browser's speech recognition where it exists
function listen() {
  const SR = self.SpeechRecognition || self.webkitSpeechRecognition, mic = $('#micBtn');
  if (!SR) { toast('Voice input isn’t available in this browser. Type instead.'); return; }
  const r = new SR(); r.lang = 'en-US'; r.interimResults = true; mic.classList.add('rec');
  r.onresult = e => { inp.value = [...e.results].map(x => x[0].transcript).join(''); };
  r.onend = () => { mic.classList.remove('rec'); if (inp.value.trim()) send(); };
  r.onerror = () => mic.classList.remove('rec');
  r.start();
}
$('#micBtn').addEventListener('click', listen);
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); sheet.classList.contains('on') ? closeCmd() : openCmd(); } if (e.key === 'Escape') closeCmd(); });

/* ---------- actions */
const wait = ms => new Promise(r => setTimeout(r, ms));
// an approval answered inside the chat updates its own row there too
const inThread = (el, st) => { const ac = el.closest('#thread') && el.closest('.ac'); if (ac) ac.innerHTML = `<span class="chip ${st === 'declined' ? '' : 'good'}"><i></i>${st === 'held' ? 'Held' : st === 'declined' ? 'Declined' : 'Approved'}</span>`; };
const A = {
  cmd: el => openCmd(el.dataset.q, el.dataset.voice),
  ask: el => { inp.value = el.dataset.q; send(); },
  close: closeCmd,
  closego: () => closeCmd(),
  role: el => { S.role = el.dataset.id; save(); toast('Viewing as ' + WS[S.role][0]); location.hash === '#/home' ? render(false) : (location.hash = '#/home'); },
  approve: el => { const a = S.approvals.find(x => x.id === el.dataset.id); if (!a || a.state !== 'waiting') return; a.state = a.kind === 'venue' ? 'held' : 'approved'; inThread(el, a.state); log('conductor', `Approved: ${a.title}`, a.ev); toast(a.kind === 'venue' ? 'Hold placed. It isn’t booked until the contract is signed.' : 'Approved. The crew carries on from here.'); render(true); },
  decline: el => { const a = S.approvals.find(x => x.id === el.dataset.id); if (!a || a.state !== 'waiting') return; a.state = 'declined'; inThread(el, a.state); log('conductor', `Declined: ${a.title}`, a.ev); toast('Declined. Nothing was sent.'); render(true); },
  hold: el => { const v = VENUES.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), ev: 'e1', title: 'Venue hold: ' + v.name, detail: v.free[0] + ' · requested, not held yet', who: 'You', state: 'waiting', kind: 'venue' }); log('producer', 'Requested a hold at ' + v.name, 'e1'); save(); toast('Hold requested. It waits for your approval on Home.'); render(true); },
  'gen-plan': async el => { const b = S.briefs.find(x => x.id === el.dataset.id), box = $('#bplan'); box.classList.add('working'); el.disabled = true; el.innerHTML = 'The crew is drafting…'; await wait(1700); b.plan = planFor(b); log('strategist', 'Drafted a preliminary plan for ' + b.company); save(); render(true); },
  'send-plan': el => { const b = S.briefs.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), ev: 'e7', title: 'Send plan to ' + b.name, detail: b.company + ' · email draft ready', who: 'You', state: 'waiting', kind: 'message' }); save(); toast('The email is drafted. It sends when you approve it on Home.'); render(true); },
  'brief-event': el => { const b = S.briefs.find(x => x.id === el.dataset.id), pb = parseBrief(b.needs + ' for ' + b.company), id = nextId('e'); S.events.unshift({ id, name: b.company + ' ' + (b.build[0] || 'Event').replace(/s$/, ''), brand: 'rasa', stage: 'plan', date: pb.date, city: pb.city, venue: null, format: b.build[0], guests: pb.guests, budget: pb.budget, spent: 0, img: (b.plan?.refs || ['img/m-purple.webp'])[0], outcome: { label: pb.outcome, target: Math.round(pb.guests * .6), now: 0, unit: '' }, health: 'good', next: 'Scope to the client' }); log('conductor', 'Created an event from ' + b.company + '’s brief', id); save(); location.hash = '#/event/' + id + '/overview'; },
  'gen-dir': async () => { const box = $('#dirs'); box.style.opacity = .6; toast('The creative agent is drafting another direction…'); await wait(1500); S.extraDir = { id: 'd4', name: 'Velvet Hour', line: 'Deep red velvet, candlelight and a hidden bar behind the reveal.', imgs: ['img/m-club.webp', 'img/m-lasers.webp', 'img/m-thrill.webp'], pal: ['#1a0b10', '#ff9fb0', '#ffd6a8', '#f3f2f7'] }; log('creative', 'Drafted a fourth direction: Velvet Hour', 'e3'); save(); render(true); },
  'pick-dir': el => { S.directions.e3 = el.dataset.id; const a = S.approvals.find(x => x.id === 'a3'); if (a) a.state = 'approved'; log('creative', 'Delta chose ' + (DIRS.find(d => d.id === el.dataset.id)?.name || 'a direction'), 'e3'); save(); toast('Direction chosen. The producer agent starts the build list.'); render(true); },
  place: el => { const d = S.draftAct, k = el.dataset.id; d.places = d.places.includes(k) ? d.places.filter(x => x !== k) : [...d.places, k]; save(); render(true); },
  'send-act': () => { const d = S.draftAct; S.approvals.unshift({ id: nextId('a'), ev: d.ev, title: `Send activation to ${d.partner}`, detail: `${d.outcome} · $${d.price} each · target ${d.target}`, who: 'You', state: 'waiting', kind: 'partner' }); log('partners', `Drafted a ${d.outcome.toLowerCase()} activation for ${d.partner}`, d.ev); save(); toast(`Drafted for ${d.partner}. It goes out when you approve it.`); render(true); },
  scan: () => { SCENES.live._arrive && SCENES.live._arrive(1); toast('Checked in. Profile enriched in Tabulah.'); },
  incident: () => { S.incidents.unshift({ t: clock(), text: 'Bar 2 low on ice, runner sent from back of house', ok: false }); log('producer', 'Logged an incident: Bar 2 low on ice', 'e5'); save(); render(true); },
  'share-report': el => { const e = ev(el.dataset.id); S.approvals.unshift({ id: nextId('a'), ev: e.id, title: 'Share report: ' + e.name, detail: 'PDF and live link for the client', who: 'You', state: 'waiting', kind: 'message' }); save(); toast('Report ready. It shares when you approve it.'); render(true); },
  level: el => { S.agents[el.dataset.id] = el.dataset.v; log('conductor', `${AGENTS.find(a => a.id === el.dataset.id).name} set to ${el.dataset.v}`); save(); render(true); },
  connect: el => connect(el.dataset.id),
  disconnect: el => disconnect(el.dataset.id),
  reset: () => reset(),
  notes: () => { location.hash = '#/home'; },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = A[el.dataset.act]; if (!fn) return;
  if (el.tagName !== 'A' || el.dataset.act !== 'closego') e.preventDefault();
  fn(el, e);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-set]'); if (!el || !S.draftAct) return; const k = el.dataset.set; S.draftAct[k] = el.type === 'number' ? Math.max(1, +el.value || 1) : el.value; save(); render(true); });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'run') { const id = f.dataset.id; (S.run[id] = S.run[id] || []).push([d.t, d.w, 'Added by you']); log('producer', 'Added to the run of show: ' + d.w, id); save(); render(true); }
  if (f.dataset.form === 'model') { S.cfg.modelUrl = (d.url || '').trim(); S.conn.model = S.cfg.modelUrl ? 'on' : 'off'; save(); toast(S.cfg.modelUrl ? 'Saved. The conductor asks this model first.' : 'Cleared. The local crew handles everything.'); render(true); }
});

/* ---------- boot: show once fonts and the first picture are ready, so nothing jumps */
render(false);
{ const first = new Image(); first.src = 'img/bg-home.webp';
  let shown = false; const show = () => { if (shown) return; shown = true; document.documentElement.classList.remove('boot'); };
  Promise.all([document.fonts ? document.fonts.ready : 0, first.decode ? first.decode().catch(() => 0) : 0]).then(show); setTimeout(show, 1400); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
