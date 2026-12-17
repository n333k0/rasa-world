// The tour: Play or Next walks through every view and the main windows, doing a little of each
// (a plan, a brief, a delivery, a Brain answer) so the demo shows itself. Esc or × ends it.
import { S, save, A, render } from './core.js?v=6';
import { D, brainAnswer } from './kinds.js?v=6';
import { ask, C } from './conductor.js?v=6';

const $ = s => document.querySelector(s);
const os = () => window.__os;
const wait = ms => new Promise(r => setTimeout(r, ms));
const phone = () => innerWidth < 760;
const focusOn = async k => { os().openWin(k, true); const w = S.wins.find(x => x.k === k); S.focus = w.id; os().setView('focus'); await wait(150); };
const typeInto = async (t) => { const el = $('#cin'); el.value = ''; for (const ch of t) { el.value += ch; await wait(14); } };

const setTab = async (t, k = 'settings') => { D.stab = t; await focusOn(k); render(); };
const theme = t => { S.theme = t; if (t !== 'glass' && S.bg === 'aurora') S.bg = 'none'; render(); };
const asUser = id => { if (S.user !== id) os().switchUser(id); };

// every step has an id; a story is the list of steps it walks, with its own words where the story needs them
const STEPS = {
  welcome: { t: 'Welcome to RASA Studio', d: 'Everything marketing for your events, in windows you arrange. Pick a story to see how RASA uses it, or watch everything. Next goes step by step; Play runs on its own.', choose: true, pre: async () => { os().tray(false); asUser('neeko'); os().setView('space'); os().layout('today'); } },
  ws: { sel: '#wsb', click: '#wsb', t: 'Workspaces', d: 'RASA World, or one client at a time. Each workspace sees only its own events, and a client only ever sees theirs.', pre: async () => { os().setView('space'); } },
  ev: { sel: '.evp', t: 'The event', d: 'Every window follows the event picked here.' },
  views: { sel: '#views', phSel: '#tabs', t: 'Four views', d: 'The same windows, four ways to see them: Space, Grid, Focus and Chat.', ph: 'Chat and your windows, a tap apart in the tabs at the bottom.' },
  space: { sel: '#space', click: '#views [data-view=space]', t: 'Space', d: 'Windows on a canvas. Drag a window by its title, resize it from the corner, scroll to move around, ⌘ + scroll to zoom.', pre: async () => os().setView('space'), ph: 'On a phone the windows are a list; tap one to open it.' },
  zoom: { sel: '#zoom', t: 'Zoom, Fit and Tidy', d: 'Fit brings every window into view. Tidy lines them up again.', skipPhone: true },
  grid: { sel: '#plane', click: '#views [data-view=grid]', t: 'Grid', d: 'Every window in tidy columns: the quickest way to scan everything at once.', pre: async () => os().setView('grid'), skipPhone: true },
  focus: { sel: '#strip', click: '#views [data-view=focus]', t: 'Focus', d: 'One window, big. The tabs switch between your open windows; “All windows” takes you back to the board.', pre: async () => os().setView('focus') },
  add: { sel: '#addm', click: '#top [data-act=add-menu]', t: 'Add any window', d: 'The + opens any window: Dashboard, News, Social, the Inbox, Brain and the rest. It lands on your board, ready to move.', pre: async () => { os().setView('space'); A['add-menu']($('#top [data-act=add-menu]')); }, skipPhone: true },
  layouts: { sel: '#laysel', click: '#laysel', t: 'Layouts for each phase', d: 'Today, Plan, Produce, Marketing, Show day and Wrap: each opens the windows that phase needs. Arrange your own and save it here.', pre: async () => { document.querySelectorAll('.menu').forEach(m => m.remove()); os().setView('space'); os().layout('marketing'); }, skipPhone: true },
  chat: { sel: '#chatv', click: '#views [data-view=chat]', phClick: '#tabs [data-view=chat]', t: 'Chat, yours alone', d: 'The conversation with the crew. Each person has their own chats: start a new one, or delete one, on the side. What the crew does (approvals, Activity, the Brain) is shared with the team.', pre: async () => os().setView('chat') },
  conductor: { sel: '#cond', click: '#cin', t: 'The Conductor', d: 'Ask a question, build a board, or tell the crew what to do. Type it, or say it.', pre: async () => { os().setView('space'); C.mode = 'do'; render(); await typeInto('Make a teaser video for the launch'); } },
  plan: { sel: '#ans', click: '#cform .send', phSel: '#log', phPre: async () => { $('#cin').value = ''; ask('Make a teaser video for the launch'); os().setView('chat'); await wait(250); }, t: 'A plan before anything runs', d: 'Each step is labelled: read and write run right away; send and spend always wait for you. Video is never generated here: it’s briefed to RASA’s creative team.', pre: async () => { $('#cin').value = ''; ask('Make a teaser video for the launch'); await wait(250); } },
  talk: { sel: '#cform', t: 'Talk to it', d: 'The wave button starts a voice conversation: talk it through hands-free, like a call, and say “run it” to run a plan. The mic dictates, and + adds files to the Brain.', ph: 'The wave button starts a voice conversation, hands-free. + adds files to the Brain.', point: '[data-act=c-talk]' },
  creative: { sel: '.win[data-k=creative]', click: '#ans [data-act=plan-run]', t: 'Creative desk', d: 'The plan ran: the brief is with RASA’s team. In the demo, “Play RASA’s delivery” brings the draft back right away.', pre: async () => { const b = $('#ans [data-act=plan-run]'); if (b) A['plan-run'](b); const a = $('#ans'); if (a) a.hidden = true; await focusOn('creative'); } },
  deliveries: { sel: '.win[data-k=deliveries]', click: '.win[data-k=creative] [data-act=b-deliver]', t: 'Deliveries', d: 'Drafts from RASA land here. Approve in one tap, or send a line back for the next version.', pre: async () => { const b = S.briefs.find(x => x.ev === S.ev && x.state !== 'delivered'); if (b) A['b-deliver']({ dataset: { id: b.id } }); await focusOn('deliveries'); } },
  social: { sel: '.win[data-k=social]', t: 'Social', d: 'Pick an approved asset, the channels and the time; the post waits in Needs you until you say yes. The week shows what’s going out.', pre: async () => focusOn('social') },
  inbox: { sel: '.win[data-k=inbox]', t: 'The social inbox', d: 'Every comment and DM from every channel in one list. Social drafts the reply; guest and ticket questions go to Ophelia in Tabulah; partnerships go to you.', pre: async () => focusOn('inbox') },
  needs: { sel: '#tray', click: '#rail [data-act=tray]', phClick: '#tabs [data-act=tray]', t: 'Needs you', d: 'Anything that posts, sends or spends waits here, with exactly what will happen and what it costs. Approve runs it once and leaves a receipt.', pre: async () => { os().tray(true); } },
  approve: { sel: '#tray .need', click: '#tray .need [data-act=n-ok]', t: 'Approve, once', d: 'Approved: it ran once, exactly as shown, and the receipt is in Activity. Decline and nothing is sent or spent.', pre: async () => { const b = $('#tray .need [data-act=n-ok]'); if (b) A['n-ok'](b); await wait(200); } },
  news: { sel: '.win[data-k=news]', click: '#rail [data-open=news]', t: 'News that matters', d: 'Scout reads the news around your events, cities, venues and platforms. You hear only about what could change an event, like rain on a show night; the rest waits here.', pre: async () => { os().tray(false); await focusOn('news'); } },
  dashboard: { sel: '.win[data-k=dashboard]', click: '#rail [data-open=dashboard]', t: 'Dashboard', d: 'Every event’s numbers in one place: goals, budgets, ad spend, content and what waits on you. Tap a row to open the event.', pre: async () => { os().tray(false); await focusOn('dashboard'); } },
  ads: { sel: '.win[data-k=ads]', t: 'Ads', d: 'Pacing for every campaign. The Ads agent flags what runs hot; raising a budget always waits for you.', pre: async () => focusOn('ads') },
  run: { sel: '.win[data-k=run]', t: 'Run of show', d: 'Tonight minute by minute, with who owns each cue. Changes go to the crew in one tap.', pre: async () => focusOn('run') },
  apps: { sel: '.win[data-k=apps]', click: '#rail [data-open=apps]', phClick: '#tabs [data-open=apps]', t: 'Apps', d: 'Instagram, TikTok, the ad platforms, Tabulah, Stripe, RASA’s creative tools and more. Only an owner or admin connects them, here, never through the chat, so nobody breaks a live connection.', pre: async () => { os().tray(false); await focusOn('apps'); } },
  agents: { sel: '.win[data-k=agents]', click: '#rail [data-open=agents]', t: 'Agents', d: 'The crew: Producer, Promoter, Social, Ads, Finance and Scout, plus Ophelia on Tabulah’s side. Set how much each may do on its own, and when it runs.', pre: async () => focusOn('agents') },
  models: { sel: '.win[data-k=settings]', t: 'Models and orchestration', d: 'The Conductor hands each ask to an agent, and each job runs on the model you pick: a reasoning model for plans, a fast one for replies, a vision model for photos. Admins add new models here.', pre: async () => setTab('models') },
  brain: { sel: '.win[data-k=brain]', click: '#rail [data-open=brain]', t: 'Brain', d: 'Everything the crew knows: contracts, riders, briefs, reports. It answers with the source; here it found the curfew in the pier contract.', pre: async () => { D.bview = 'list'; D.q = 'What time is the curfew?'; D.ans = brainAnswer(D.q); await focusOn('brain'); } },
  brainmap: { sel: '.bmap', click: '.win[data-k=brain] [data-act=b-view][data-k=map]', t: 'The Brain as a map', d: 'The same knowledge as a map: the workspace in the middle, each event around it, and every document around its event. Tap one to read what the crew knows.', pre: async () => { D.bview = 'map'; D.doc = 'b1'; render(); } },
  activity: { sel: '.win[data-k=activity]', click: '#rail [data-open=activity]', t: 'Activity', d: 'Every action leaves a receipt: who, what, which kind, what it cost. Nothing here can be edited.', pre: async () => focusOn('activity') },
  share: { sel: '.shb', click: '#top [data-act=share-all]', t: 'Share this board view', d: 'One link opens exactly this board: the same windows, layout and event. Choose view, comment or edit. Each window has its own share and comments too.', pre: async () => { os().setView('space'); A['share-all']($('#top [data-act=share-all]')); }, skipPhone: true },
  comments: { sel: '.win .cmt', t: 'Comments on a window', d: 'Leave a note on any window for the team or the client. The count shows on the window.', pre: async () => { document.querySelectorAll('.menu').forEach(m => m.remove()); await focusOn('deliveries'); const b = $('.win[data-k=deliveries] [data-wa=comment]'); if (b) b.click(); await wait(100); } },
  team: { sel: '.win[data-k=settings]', click: '#rail [data-open=settings]', t: 'Team and access', d: 'Owner, Admin, RASA team and Client: each role sees and does what it should. Clients see only their own workspace; anything that posts, sends or spends still waits in Needs you.', pre: async () => { document.querySelectorAll('.menu').forEach(m => m.remove()); await setTab('team'); } },
  asclient: { sel: '#wsb', t: 'Studio, as the client sees it', d: 'Marcus, at Rivian: only the Rivian workspace, its events, its deliveries to approve and the comments. No apps, no limits, no other clients.', pre: async () => { asUser('marcus'); await focusOn('deliveries'); } },
  look: { sel: '.win[data-k=settings]', t: 'Look and feel: Flat', d: 'Three themes. Flat is solid and quiet, like a chat app.', pre: async () => { asUser('neeko'); await setTab('look'); theme('flat'); } },
  light: { sel: '.win[data-k=settings]', t: 'Light, and your own background', d: 'Light is flat and bright for daytime. The background can be a glow, plain, a photo that changes with the board, or one you pick.', pre: async () => { theme('light'); } },
  end: { sel: '.tourp', t: 'That’s the tour', d: 'Take it again from Tour any time, or pick another story. The Guide walks the marketing loop step by step.', pre: async () => { restore(); os().tray(false); os().setView('space'); os().layout('today'); }, ph: 'Take it again from Tour on Today any time.' },
};
// how RASA uses it: stories through the same steps, with the event and words each story needs
const STORIES = {
  all: { name: 'Everything', ids: ['welcome', 'ws', 'ev', 'views', 'space', 'zoom', 'grid', 'focus', 'add', 'layouts', 'chat', 'conductor', 'plan', 'talk', 'creative', 'deliveries', 'social', 'inbox', 'needs', 'approve', 'news', 'dashboard', 'apps', 'agents', 'models', 'brain', 'brainmap', 'activity', 'share', 'comments', 'team', 'asclient', 'look', 'light', 'end'] },
  launch: { name: 'Launch week', ev: 'e1', ids: ['welcome', 'ev', 'conductor', 'plan', 'creative', 'deliveries', 'social', 'needs', 'approve', 'ads', 'end'],
    say: { ev: 'Launch week for the Rivian R2: Feb 26 on the Santa Monica Pier, 600 guests. Every window now follows it.', conductor: 'Neeko needs a teaser for the launch. One sentence to the crew starts it.' } },
  showday: { name: 'Show night', ev: 'e5', ids: ['welcome', 'ev', 'news', 'run', 'inbox', 'needs', 'activity', 'end'],
    say: { ev: 'Nights of Wonder is live in San Francisco tonight: 1,200 guests, doors at 7.', news: 'Scout spotted heavy rain for Dec 19–21. It pinged you because the walk is outdoors; one tap asks the crew for a rain plan.', inbox: 'Guests ask about parking and doors. Social drafts the replies; ticket questions go to Ophelia in Tabulah.' } },
  client: { name: 'Client approvals', ev: 'e1', ids: ['welcome', 'asclient', 'deliveries', 'comments', 'share', 'end'],
    say: { deliveries: 'Marcus approves the teaser in one tap, or sends a line back for the next version.', comments: 'He leaves a note on the window. RASA sees it straight away.' } },
  monday: { name: 'Monday numbers', ids: ['welcome', 'dashboard', 'ads', 'news', 'agents', 'models', 'end'],
    say: { dashboard: 'Monday morning: every event’s goals, budgets and ad spend on one screen, before the team call.' } },
  wrap: { name: 'Wrap and report', ev: 'e6', ids: ['welcome', 'dashboard', 'brain', 'brainmap', 'activity', 'share', 'end'],
    say: { brain: 'Thrill City is wrapped. The Brain holds the report, and answers with the source when the sponsor asks.', share: 'Send the sponsor this exact board, view only.' } },
  setup: { name: 'Set up the studio', ids: ['welcome', 'team', 'apps', 'models', 'look', 'light', 'end'] },
};
let story = 'all', before = null;
function restore() { if (!before) return; const b = before; before = null; S.theme = b.theme; S.bg = b.bg; save(); if (S.user !== b.user) os().switchUser(b.user); else render(); }
const steps = () => STORIES[story].ids.map(id => ({ id, ...STEPS[id] })).filter(s => !(phone() && s.skipPhone));
let i = 0, playing = false, timer = null, box = null, busy = false, queued = null;
function ui() {
  if (box) return box;
  box = document.createElement('div'); box.id = 'tour';
  box.innerHTML = `<div class="tring"></div><div class="tcur" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.6L9.6 19.5z"/></svg><i></i></div><div class="tbub" role="dialog" aria-live="polite"><button class="tx" data-t="x" aria-label="End the tour">×</button><small class="tn"></small><b class="tt"></b><p class="td"></p><div class="tch"></div><div class="tnav"><button class="btn sm" data-t="back">Back</button><span class="tdots"></span><button class="btn sm playt" data-t="play"></button><button class="btn sm go" data-t="next">Next</button></div></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', e => { const st = e.target.closest('[data-story]'); if (st) { pick(st.dataset.story); return; } const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; if (t === 'x') end(); if (t === 'next') { stop(); next(); } if (t === 'back') { stop(); show(i - 1); } if (t === 'play') playing ? stop() : play(); });
  addEventListener('resize', place);
  return box;
}
// the cursor: glides to what the step is about, and clicks what it presses
const vis = el => { const r = el?.getBoundingClientRect(); return r && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden' ? r : null; };
async function glide(sel, tap) {
  const c = box?.querySelector('.tcur'), el = sel && $(sel), r = vis(el); if (!c) return;
  if (!r) { c.classList.remove('on'); return; }
  c.classList.add('on'); c.style.left = Math.round(r.left + Math.min(r.width / 2, 60)) + 'px'; c.style.top = Math.round(r.top + r.height / 2) + 'px';
  await wait(reduce ? 0 : 620);
  if (tap) { c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); await wait(220); }
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function place() {
  if (!box || !box.classList.contains('on')) return;
  const s = steps()[i], ring = box.querySelector('.tring'), bub = box.querySelector('.tbub');
  const sel = phone() && s.phSel ? s.phSel : s.sel, el = sel && $(sel), r = el && el.getBoundingClientRect(), ok = r && r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' && !el.hidden;
  box.classList.toggle('none', !ok);
  if (ok) { const p = 6, x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), w = Math.min(innerWidth - 8, r.width + p * 2), h = Math.min(innerHeight - 8 - y, r.height + p * 2); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
  const bw = bub.offsetWidth, bh = bub.offsetHeight;
  let bx, by;
  if (phone()) { bx = 10; by = ok && r.top > innerHeight / 2 ? 76 : innerHeight - bh - 160; }
  else if (!ok) { bx = (innerWidth - bw) / 2; by = (innerHeight - bh) / 2; }
  else {
    const room = { right: innerWidth - r.right, left: r.left, below: innerHeight - r.bottom, above: r.top };
    if (r.width > innerWidth * .55 && r.height > innerHeight * .5) { bx = innerWidth - bw - 28; by = innerHeight - bh - 120; }
    else if (room.below > bh + 24) { bx = r.left + r.width / 2 - bw / 2; by = r.bottom + 14; }
    else if (room.right > bw + 24) { bx = r.right + 14; by = r.top; }
    else if (room.left > bw + 24) { bx = r.left - bw - 14; by = r.top; }
    else { bx = r.left + r.width / 2 - bw / 2; by = r.top - bh - 14; }
  }
  bub.style.left = Math.max(10, Math.min(innerWidth - bw - 10, bx)) + 'px'; bub.style.top = Math.max(10, Math.min(innerHeight - bh - 10, by)) + 'px';
}
async function show(n) {
  const L = steps(); if (n < 0) return; if (busy) { queued = n; return; } if (n >= L.length) return end();
  busy = true; i = n; const s = L[i], b = ui(); b.classList.add('on', 'moving'); document.documentElement.classList.add('touring');
  try { await glide(phone() && s.phClick ? s.phClick : s.click, true); const pre = phone() && s.phPre ? s.phPre : s.pre; if (pre) await pre(); } catch (e) { console.warn('tour step', e); }
  await wait(220);
  b.querySelector('.tn').textContent = `${i + 1} of ${L.length}`;
  b.querySelector('.tt').textContent = s.t;
  b.querySelector('.td').textContent = STORIES[story].say?.[s.id] || (phone() && s.ph ? s.ph : s.d);
  b.querySelector('.tch').innerHTML = s.choose ? Object.entries(STORIES).map(([k, x]) => `<button class="${k === story ? 'on' : ''}" data-story="${k}">${x.name}</button>`).join('') : `<span>${STORIES[story].name}</span>`;
  b.querySelector('.tdots').innerHTML = `<i style="width:${((i + 1) / L.length * 100).toFixed(1)}%"></i>`;
  b.querySelector('[data-t=back]').disabled = i === 0;
  b.querySelector('[data-t=next]').textContent = i === L.length - 1 ? 'Done' : 'Next';
  b.querySelector('[data-t=play]').innerHTML = playing ? '❚❚ Pause' : '▶ Play';
  place(); setTimeout(place, 450); b.classList.remove('moving'); busy = false;
  if (!s.click || s.point) glide(s.point || (phone() && s.phSel ? s.phSel : s.sel), false).catch(() => {});
  if (queued != null) { const q = queued; queued = null; return show(q); }
  if (playing) { clearTimeout(timer); timer = setTimeout(() => (i < L.length - 1 ? next() : stop()), 6200); }
}
const next = () => show((queued ?? i) + 1);
function play() { playing = true; show(i === steps().length - 1 ? 0 : i + 1); }
function stop() { playing = false; clearTimeout(timer); if (box) box.querySelector('[data-t=play]').innerHTML = '▶ Play'; }
function pick(k) { story = k; const x = STORIES[k]; if (x.ev) S.ev = x.ev; if (k !== 'all') { stop(); playing = true; } show(1); }
function end() { stop(); restore(); box?.classList.remove('on'); box?.querySelector('.tcur')?.classList.remove('on'); document.documentElement.classList.remove('touring'); localStorage.setItem('rasa-os-toured', '1'); }
export function startTour(auto, k = 'all') { story = k; before = { theme: S.theme, bg: S.bg, user: S.user }; playing = !!auto; show(0); }
addEventListener('keydown', e => { if (!box?.classList.contains('on')) return; if (e.key === 'Escape') { e.stopPropagation(); end(); } if (e.key === 'ArrowRight' && document.activeElement?.id !== 'cin') { stop(); next(); } if (e.key === 'ArrowLeft' && document.activeElement?.id !== 'cin') { stop(); show(i - 1); } }, true);
// first visit: offer it
export function offerTour() { if (localStorage.getItem('rasa-os-toured') || /[?&]tour=0/.test(location.search)) return; setTimeout(() => show(0), 700); }
