// Window kinds. Each renders its body from state; buttons carry data-act and are handled below.
// Rule kept everywhere: Studio briefs, publishes and tracks. The creative itself is made by RASA's team.
import { S, save, nid, ev, evs, cur, mine, forEv, receipt, esc, ic, money, num, chip, bar, day, daysTo, cls, sample, appOn, toast, act, render, me, can, avatar, ws } from './core.js?v=17';
import { FREE, LANGS, VOICES, vcfg, setVcfg, say as speakIt, prepare, natural } from '../../studio/js/speak.js?v=27';
import { liveTest } from '../../studio/js/livemodel.js?v=27';
import { im, VENUES, TALENT, RUN, APPS, CH, AGENTS, LEVELS, DOCS, BUDGET_SPLIT, budgetLines, WORKSPACES, ROLES, PERMS, NEWS, MODELS, JOBS } from './data.js?v=17';

export const D = { newsAll: false, mAdd: false, stab: 'you', bview: 'list', doc: null, inv: { name: '', email: '', role: 'team' }, cap: '', asset: null, chans: ['ig'], when: 'Tomorrow 9:00 am', btype: 'Reel or video', bwhat: '', q: '', ans: null, reply: {}, chg: {}, inboxF: 'all', actF: 'all', appQ: '', adsAll: false };
const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l || v)}</option>`;
const empty = t => `<p class="empty">${esc(t)}</p>`;
const ago = s => s;
const mono = (m, color) => `<span class="mono-b" style="--c:${color}">${esc(m)}</span>`;
const appOf = id => APPS.flatMap(g => g[1]).find(a => a.id === id);
const chMono = id => { const a = appOf(id) || appOf(id === 'meta' ? 'meta' : id); return a ? mono(a.mono, a.color) : mono(id, '#fff'); };
const open = (k, l) => `<button class="lnk" data-open="${k}">${esc(l)} ${ic('right')}</button>`;
const stat = (v, l, extra = '') => `<div class="st"><b>${v}</b><small>${esc(l)}</small>${extra}</div>`;
const needFor = id => S.needs.find(n => n.link === id && n.state !== 'done' && n.state !== 'declined');

/* ================================================================== the registry */
export const KINDS = {
  today: { t: 'Today', i: 'home', w: 460, h: 560, body: today },
  event: { t: 'Event', i: 'cal', w: 440, h: 560, body: eventW, sub: true },
  needs: { t: 'Needs you', i: 'bell', w: 460, h: 560, body: needsW },
  creative: { t: 'Creative desk', i: 'wand', w: 460, h: 580, body: creative, sub: true },
  deliveries: { t: 'Deliveries', i: 'eye', w: 540, h: 560, body: deliveries, sub: true },
  social: { t: 'Social', i: 'camera', w: 640, h: 620, body: social, sub: true },
  inbox: { t: 'Social inbox', i: 'msg', w: 460, h: 560, body: inbox },
  ads: { t: 'Ads', i: 'chart', w: 540, h: 520, body: ads, sub: true },
  sales: { t: 'On Tabulah', i: 'ticket', w: 420, h: 480, body: sales, sub: true },
  budget: { t: 'Budget', i: 'cash', w: 420, h: 500, body: budget, sub: true },
  run: { t: 'Run of show', i: 'clock', w: 440, h: 520, body: run, sub: true },
  venues: { t: 'Venues', i: 'pin', w: 440, h: 540, body: venues, sub: true },
  talent: { t: 'Talent', i: 'star', w: 440, h: 540, body: talent, sub: true },
  apps: { t: 'Apps', i: 'plug', w: 760, h: 640, body: apps },
  agents: { t: 'Agents', i: 'crew', w: 540, h: 560, body: agents },
  brain: { t: 'Brain', i: 'file', w: 480, h: 560, body: brain },
  activity: { t: 'Activity', i: 'shield', w: 480, h: 560, body: activity },
  news: { t: 'News', i: 'globe', w: 520, h: 600, body: news },
  dashboard: { t: 'Dashboard', i: 'chart', w: 760, h: 620, body: dashboard },
  settings: { t: 'Settings', i: 'gear', w: 520, h: 680, body: settings },
  guide: { t: 'Guide', i: 'play', w: 480, h: 620, body: guide },
};

/* ================================================================== Today */
function today() {
  const list = evs().filter(e => e.stage !== 'done').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const n = mine(S.needs).filter(x => x.state === 'open' || !x.state).length;
  const week = mine(S.posts).filter(p => p.state === 'scheduled').length;
  const done = mine(S.receipts).filter(r => r.t.startsWith('Today')).slice(0, 4);
  return `<p class="mono muted">Wednesday, Dec 16 · ${esc(WORKSPACES.find(w => w.id === S.ws).name)}</p>
  <button class="note gl" data-act="tour-play">${ic('play')}<span><b>New here?</b> Take the tour: it shows every view and window. The Guide walks the marketing loop.</span>${ic('right')}</button>
  ${newsFor().slice(0, 1).map(x => `<button class="note gl nwa" data-open="news">${ic('alert')}<span><b>From the news:</b> ${esc(x.title)}</span>${ic('right')}</button>`).join('')}
  <div class="sts">${stat(n, 'need you')}${stat(week, 'posts scheduled')}${stat(money(S.gate.month), 'ad spend this month', `<div class="mini">${bar(S.gate.month / S.gate.cap, S.gate.month / S.gate.cap * 100 >= S.gate.alert ? 'warn' : '')}</div>`)}</div>
  <h4>Coming up</h4>${list.map(e => `<button class="li" data-ev="${e.id}"><img class="th" src="${im(e.img)}" alt=""><span class="tx"><b>${esc(e.name)}</b><small>${e.stage === 'live' ? 'Live now' : daysTo(e.date) + ' days'} · ${esc(e.next || '')}</small></span>${ic('right')}</button>`).join('') || empty('No events in this workspace yet.')}
  <h4>Done today</h4>${done.map(r => `<div class="rc">${cls(r.cls)}<span>${esc(r.what)}</span><small>${esc(r.who)} · ${esc(r.t.replace('Today ', ''))}</small></div>`).join('') || empty('Nothing yet today.')}
  <h4>Quick actions</h4><div class="qa">${[['social', 'Post an approved asset', 'camera'], ['creative', 'Brief RASA’s creative team', 'wand'], ['deliveries', 'Review deliveries', 'eye'], ['ads', 'Check ad pacing', 'chart']].map(([k, l, i]) => `<button class="qb" data-open="${k}">${ic(i)}<span>${esc(l)}</span></button>`).join('')}</div>`;
}

/* ================================================================== Demo guide: the whole loop, in order */
const GSTEPS = [
  ['Pick the client and the event', 'The workspace and event pickers at the top. Every window follows them.', null],
  ['Brief RASA’s creative team', 'Creative desk: say what you need and what it’s for. RASA’s designers and editors make it.', 'creative'],
  ['Get the draft back', 'In the demo, press “Play RASA’s delivery” on the brief. In the live product the team delivers it.', 'creative'],
  ['Approve it, or ask for changes', 'Deliveries: approve in one tap, or send a line back for the next version.', 'deliveries'],
  ['Post it', 'Social: pick the approved asset, the channels, a caption and a time. Pressing Schedule is your approval; it goes on the calendar with a receipt.', 'social'],
  ['Approve what the crew proposes', 'When the Conductor or an agent wants to post, send or spend, it waits in Needs you (the bell) with exactly what will happen. It runs once and leaves a receipt.', 'needs'],
  ['Run the ads', 'Ads: pause what doesn’t work, raise what does. Any spend waits for you, under the monthly cap in Settings.', 'ads'],
  ['Answer comments and DMs', 'Social inbox: Studio drafts the replies; they send only after you approve.', 'inbox'],
  ['Tickets and guests', 'On Tabulah: sales and RSVPs read live. Guest messages are Ophelia’s, in Tabulah.', 'sales'],
  ['Show day and wrap', 'Switch the layout at the top, or ask the Conductor: “Set up the show day board”.', null],
  ['See where guests drop off', 'Funnel: from reach to tickets, the biggest leak in one sentence, and one tap to push the people who stalled or save the ones going cold.', 'funnel'],
];
function guide() {
  return `<div class="row wrap" style="margin-bottom:10px"><button class="btn sm go" data-act="tour-play">${ic('play')}Play the tour</button><button class="btn sm" data-act="tour">Step through it</button></div><p class="muted sm">The whole marketing loop for one event, in order. Hover any button to see what it does; the Conductor at the bottom can do most of it from one sentence.</p>
  <div class="gds">${GSTEPS.map(([t, d, k], i) => `<div class="gd"><i>${i + 1}</i><div class="tx"><b>${t}</b><p>${d}</p>${k ? open(k, 'Open ' + KINDS[k].t) : i === 9 ? `<div class="row wrap"><button class="btn sm" data-q="Set up the show day board">Show day</button><button class="btn sm" data-q="Set up the wrap board">Wrap</button></div>` : ''}</div></div>`).join('')}</div>
  <h4>Or just say it</h4><p class="muted sm">Type in the bar below, tap the mic to dictate, or tap the wave to talk it through hands-free, like a call.</p><div class="row wrap"><button class="btn sm" data-act="c-talk">${ic('wave')}Start a voice conversation</button></div><div class="row wrap" style="margin-top:8px">${['Make a teaser video for the launch', 'Post the carousel tomorrow', 'Raise the best ad by $3K', 'Reply to the comments', 'What needs me?', 'What time is the curfew?'].map(q => `<button class="chip q" data-q="${q}">${ic('spark')}${q}</button>`).join('')}</div>`;
}

/* ================================================================== Event */
const STG = { brief: 'Brief', plan: 'Plan', approve: 'Approve', produce: 'Produce', invite: 'On sale', live: 'Live', done: 'Wrapped' };
function eventW() {
  const e = cur(); if (!e) return empty('Pick an event.');
  const v = VENUES.find(x => x.id === e.venue), ms = ['Brief signed', 'Venue held', 'Creative approved', 'On sale on Tabulah', 'Run of show locked', 'Show day', 'Proof report'];
  const at = { brief: 0, plan: 1, approve: 2, produce: 3, invite: 4, live: 5, done: 7 }[e.stage] ?? 2;
  return `<div class="hero"><img src="${im(e.hero || e.img)}" alt=""><div><span class="mono">${esc(e.format)} · ${esc(e.model)}</span><h3>${esc(e.name)}</h3></div></div>
  <div class="kv">${[['When', day(e.date) + (e.end ? ' – ' + day(e.end) : '') + ', ' + e.date.slice(0, 4)], ['Where', (v ? v.name + ', ' : '') + e.city], ['Guests', num(e.guests)], ['Stage', STG[e.stage] || e.stage]].map(([k, x]) => `<div><small>${k}</small><b>${esc(x)}</b></div>`).join('')}</div>
  ${e.budget ? `<div class="line"><span>Budget</span><b>${money(e.spent)} of ${money(e.budget)}</b></div>${bar(e.spent / e.budget)}` : `<div class="line"><span>Budget</span><b class="muted">Not set yet</b></div>`}
  <div class="line"><span>${esc(e.outcome.label)}</span><b>${e.outcome.unit === '%' ? Math.round(e.outcome.now * 100) + '% of ' + Math.round(e.outcome.target * 100) + '%' : e.outcome.unit === '$' ? money(e.outcome.now) + ' of ' + money(e.outcome.target) : num(e.outcome.now) + ' of ' + num(e.outcome.target)}</b></div>
  <h4>Milestones</h4><ol class="ms">${ms.map((m, i) => `<li class="${i < at ? 'ok' : i === at ? 'now' : ''}">${esc(m)}</li>`).join('')}</ol>
  <p class="muted sm">Next: ${esc(e.next || '—')}</p>
  <div class="row wrap">${open('run', 'Run of show')}${open('budget', 'Budget')}${open('sales', 'Sales on Tabulah')}</div>`;
}

/* ================================================================== Needs you: every outward action, with class, payload, cost, expiry */
function needsW() {
  const list = mine(S.needs).filter(n => !n.state || n.state === 'open');
  const past = mine(S.needs).filter(n => n.state === 'done' || n.state === 'declined').slice(0, 3);
  return `<p class="muted sm">Anything that posts, sends or spends waits here. You see exactly what will happen; it runs once.</p>
  ${list.map(n => needCard(n)).join('') || `<div class="calm">${ic('check')}<b>Nothing needs you.</b><small>Agents keep working inside the limits you set.</small></div>`}
  ${past.length ? `<h4>Recently decided</h4>${past.map(n => `<div class="rc">${cls(n.cls)}<span>${esc(n.title)}</span><small>${n.state === 'done' ? 'Approved, ran once' : 'Declined'}</small></div>`).join('')}` : ''}`;
}
export function needCard(n) {
  const e = ev(n.ev), a = AGENTS.find(x => x.id === n.agent);
  return `<article class="need"><div class="row">${cls(n.cls)}<b class="fl">${esc(n.title)}</b>${n.cost ? `<span class="cost">${money(n.cost)}</span>` : ''}</div>
  <small class="muted">${esc(e?.name || '')}${a ? ' · from ' + esc(a.name) : ''} · expires ${esc(n.exp)}</small>
  <details class="pl"><summary>Exactly what happens</summary><dl>${n.payload.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
  <div class="row acts"><button class="btn sm" data-act="n-no" data-id="${n.id}">Decline</button><button class="btn sm go" data-act="n-ok" data-id="${n.id}">${ic('check')}Approve${n.cost ? ' ' + money(n.cost) : ''}</button></div></article>`;
}
export function runNeed(n) {
  n.state = 'done';
  if (n.link) {
    const p = S.posts.find(x => x.id === n.link); if (p) p.state = 'scheduled';
    const c = S.campaigns.find(x => x.id === n.link); if (c) { if (n.title.startsWith('Raise')) { c.budget += n.cost; } else { c.state = 'live'; } }
    if (n.cls === 'spend') S.gate.month += n.cost || 0;
    const m = S.inbox.find(x => x.id === n.link); if (m) m.state = 'replied';
  }
  if (n.brief) S.briefs.forEach(b => { if (b.id === n.brief) b.state = 'with'; });
  receipt('You', n.cls, 'Approved: ' + n.title + (n.cost ? ' (' + money(n.cost) + ')' : ''), n.ev, n.cost);
}
act('n-ok', el => { const n = S.needs.find(x => x.id === el.dataset.id); if (!n) return;
  if (n.cls === 'spend' && S.gate.stop && S.gate.month + n.cost > S.gate.cap) { toast(`That would pass the monthly cap of ${money(S.gate.cap)}. Raise the cap in Settings first.`); return; }
  runNeed(n); save(); toast('Approved. It ran once, and the receipt is in Activity.'); render(); });
act('n-no', el => { const n = S.needs.find(x => x.id === el.dataset.id); if (!n) return; n.state = 'declined'; receipt('You', n.cls, 'Declined: ' + n.title, n.ev); save(); toast('Declined. Nothing was sent or spent.'); render(); });

// agents propose; you approve
export function propose(n) { const x = { id: nid('n'), state: 'open', exp: 'in 2 days', cost: 0, ...n }; S.needs.unshift(x); return x; }

/* ================================================================== Creative desk: brief RASA's team */
const BTYPES = ['Event site', 'Key art', 'Reel or video', 'Story set', 'Carousel', 'Press kit', 'Sponsor deck', 'Photo and video crew'];
function creative() {
  const e = cur(), bs = S.briefs.filter(b => b.ev === e?.id), inRev = forEv(S.deliveries).filter(d => d.state === 'review').length;
  return `<div class="note">${ic('users')}<span><b>Made by RASA’s creative team.</b> You brief it here, RASA’s designers and editors make it, you approve it in Deliveries, then Studio posts and runs it.</span></div>
  <form class="bf" data-form="brief"><label><small>What do you need?</small><select class="inp" data-d="btype">${BTYPES.map(t => opt(t, t, t === D.btype)).join('')}</select></label>
  <label><small>What it’s for</small><textarea class="inp" rows="3" data-d="bwhat" placeholder="e.g. A 15-second teaser for the test-drive lane, for TikTok and Reels">${esc(D.bwhat)}</textarea></label>
  <div class="row"><span class="muted sm fl">For ${esc(e?.name || 'this event')} · first draft in 3 working days</span><button class="btn sm pri" type="submit">${ic('arrow')}Send to RASA</button></div></form>
  <h4>Open briefs</h4>${bs.filter(b => b.state !== 'delivered').map(b => `<div class="li br"><span class="tx"><b>${esc(b.type)}</b><small>${esc(b.what)}</small></span>${chip('With RASA · draft in 3 days', 'warn')}<button class="btn sm playb" data-act="b-deliver" data-id="${b.id}" title="Demo only. In the live product RASA’s team delivers the draft. Play it to review it now.">${ic('play')}Play RASA’s delivery</button></div>`).join('') || empty('No open briefs for this event.')}
  <div class="row wrap" style="margin-top:12px">${chip(inRev + ' in review', inRev ? 'sky' : '')}${open('deliveries', 'Review deliveries')}</div>`;
}
act('brief', () => { const e = cur(); if (!D.bwhat.trim()) { toast('Say in a line what it’s for, so the team can start.'); return; }
  S.briefs.unshift({ id: nid('b'), ev: e.id, type: D.btype, what: D.bwhat.trim(), state: 'with' });
  receipt('You', 'write', `Briefed RASA’s creative team: ${D.btype} for ${e.name}`, e.id); D.bwhat = ''; save();
  toast('Sent to RASA’s creative team. The first draft lands in Deliveries.'); render(); });

/* ================================================================== Deliveries from RASA */
function deliveries() {
  const e = cur(), list = forEv(S.deliveries);
  return `<p class="muted sm">Cuts and designs from RASA’s team, ready for you. Approve to use them in posts and ads, or ask for changes in a line.</p>
  <div class="dg">${list.map(d => `<article class="dv"><div class="dimg"><img src="${d.img}" alt="" loading="lazy">${chip(d.state === 'approved' ? 'Approved' : d.state === 'changes' ? 'Changes asked' : 'Ready for review', d.state === 'approved' ? 'good' : d.state === 'changes' ? 'warn' : 'sky')}</div>
  <b>${esc(d.title)}</b><small>${esc(d.kind)} · v${d.v} · ${esc(d.by)}</small>
  ${d.state === 'review' ? (D.chg[d.id] != null ? `<div class="row"><input class="inp sm" data-d="chg.${d.id}" placeholder="What should change?" value="${esc(D.chg[d.id])}"><button class="btn sm" data-act="d-chg" data-id="${d.id}">Send</button></div>` : `<div class="row acts"><button class="btn sm" data-act="d-ask" data-id="${d.id}">Ask for changes</button><button class="btn sm go" data-act="d-ok" data-id="${d.id}">${ic('check')}Approve</button></div>`)
    : d.state === 'approved' ? `<button class="btn sm" data-act="d-use" data-id="${d.id}">${ic('camera')}Use in a post</button>` : `<div class="row acts"><small class="muted fl">v${d.v + 1} due ${esc(d.due)}</small><button class="btn sm playb" data-act="d-v2" data-id="${d.id}" title="Demo only: RASA’s team sends the next version">${ic('play')}Play v${d.v + 1}</button></div>`}</article>`).join('') || empty(`Nothing delivered yet for ${e?.name || 'this event'}. Brief the team in the Creative desk.`)}</div>`;
}
// demo: play RASA's side, so a brief comes back as a draft to review
const KIND_OF = { 'Event site': 'Site', 'Key art': 'Key art', 'Reel or video': 'Reel · 0:15', 'Story set': 'Story set · 6', 'Carousel': 'Carousel · 5', 'Press kit': 'Press kit', 'Sponsor deck': 'Deck', 'Photo and video crew': 'Crew booking' };
act('b-deliver', el => { const b = S.briefs.find(x => x.id === el.dataset.id); if (!b) return; const e = ev(b.ev); b.state = 'delivered';
  S.deliveries.unshift({ id: nid('d'), ev: b.ev, title: b.type, kind: KIND_OF[b.type] || b.type, img: im(e?.hero || e?.img), by: 'RASA creative team', v: 1, state: 'review', due: 'This week' });
  receipt('RASA creative team', 'write', `Delivered ${b.type} v1 for ${e?.name}`, b.ev); save(); toast('Delivered. It’s in Deliveries for you to approve or send back.'); window.__os?.openWin('deliveries'); render(); });
act('d-v2', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); if (!d) return; d.v++; d.state = 'review'; receipt('RASA creative team', 'write', `Delivered ${d.title} v${d.v}`, d.ev); save(); toast(`v${d.v} delivered for review.`); render(); });
act('d-ok', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); d.state = 'approved'; receipt('You', 'write', `Approved ${d.title} v${d.v}`, d.ev); save(); toast('Approved. It’s ready for posts and ads.'); render(); });
act('d-ask', el => { D.chg[el.dataset.id] = ''; render(); });
act('d-chg', el => { const d = S.deliveries.find(x => x.id === el.dataset.id), t = (D.chg[d.id] || '').trim(); if (!t) return; d.state = 'changes'; delete D.chg[d.id]; receipt('You', 'write', `Asked for changes on ${d.title}: “${t}”`, d.ev); save(); toast(`Sent to ${d.by.split(',')[0]}. The next version lands here.`); render(); });
act('d-use', el => { D.asset = el.dataset.id; window.__os?.openWin('social'); render(); });

/* ================================================================== Social: post and schedule approved assets */
const WHEN = ['Now', 'Tonight 6:00 pm', 'Tomorrow 9:00 am', 'Friday 5:00 pm', 'Saturday 11:00 am'];
const DAYS = Array.from({ length: 7 }, (_, i) => { const d = new Date(2026, 11, 14 + i); return [d.toISOString().slice(0, 10), 'MTWTFSS'[i], d.getDate()]; });
function social() {
  const e = cur(), ok = forEv(S.deliveries).filter(d => d.state === 'approved'), chans = ['ig', 'tt', 'li', 'x', 'yt', 'th'];
  if (D.asset && !ok.some(d => d.id === D.asset)) D.asset = null; const sel = D.asset || ok[0]?.id;
  const posts = mine(S.posts).filter(p => !e || p.ev === e.id);
  return `<div class="comp2"><div class="assets">${ok.map(d => `<button class="as${d.id === sel ? ' on' : ''}" data-act="s-asset" data-id="${d.id}" title="${esc(d.title)}"><img src="${d.img}" alt=""><small>${esc(d.kind)}</small></button>`).join('') || `<p class="empty">No approved assets for this event yet. ${open('deliveries', 'Deliveries')}</p>`}</div>
  <div class="chs">${chans.map(c => { const on = appOn(c), act2 = D.chans.includes(c); return `<button class="chb${act2 && on ? ' on' : ''}${on ? '' : ' off'}" data-act="${on ? 's-ch' : 's-connect'}" data-c="${c}" title="${on ? '' : 'Connect ' + CH[c][0] + ' in Apps'}">${chMono(c)}<span>${esc(CH[c][0])}</span>${on ? '' : '<em>Connect</em>'}</button>`; }).join('')}</div>
  <textarea class="inp" rows="3" data-d="cap" placeholder="Caption. Say the date and the place.">${esc(D.cap)}</textarea>
  <div class="row wrap"><select class="inp sm" data-d="when" style="width:auto">${WHEN.map(w => opt(w, w, w === D.when)).join('')}</select><span class="fl"></span><span class="muted sm">${D.cap.length}/2,200</span><button class="btn sm pri" data-act="s-post" ${sel ? '' : 'disabled'}>${ic('arrow')}${D.when === 'Now' ? 'Post now' : 'Schedule'}</button></div></div>
  <h4>This week</h4><div class="wk">${DAYS.map(([iso, w, n]) => { const ps = posts.filter(p => p.at.slice(0, 10) === iso); return `<div class="dcol${iso === '2026-12-16' ? ' now' : ''}"><small>${w} ${n}</small>${ps.map(p => { const d = S.deliveries.find(x => x.id === p.asset); return `<div class="pc ${p.state}" title="${esc(p.caption)}"><img src="${d?.img || ''}" alt=""><span>${p.ch.map(c => esc(CH[c]?.[1] || c)).join(' ')}</span></div>`; }).join('')}</div>`; }).join('')}</div>
  <h4>Posted</h4>${posts.filter(p => p.state === 'posted').map(p => `<div class="li"><span class="tx"><b>${esc(p.caption)}</b><small>${p.ch.map(c => CH[c][0]).join(', ')} · ${day(p.at)}</small></span><span class="mt">${p.reach ? num(p.reach) + ' reach' : 'Just now'}</span></div>`).join('') || empty('Nothing posted for this event yet.')} ${sample()}`;
}
act('s-asset', el => { D.asset = el.dataset.id; render(); });
act('s-ch', el => { const c = el.dataset.c, i = D.chans.indexOf(c); i < 0 ? D.chans.push(c) : D.chans.splice(i, 1); render(); });
act('s-connect', el => { window.__os?.openWin('apps'); toast(`Connect ${CH[el.dataset.c][0]} in Apps to post there.`); });
act('s-post', () => { const e = cur(), ok = forEv(S.deliveries).filter(d => d.state === 'approved'), asset = D.asset || ok[0]?.id, chans = D.chans.filter(appOn);
  if (!asset) return; if (!chans.length) { toast('Pick at least one connected channel.'); return; } if (!D.cap.trim()) { toast('Add a caption first.'); return; }
  const at = { Now: '2026-12-16T12:00', 'Tonight 6:00 pm': '2026-12-16T18:00', 'Tomorrow 9:00 am': '2026-12-17T09:00', 'Friday 5:00 pm': '2026-12-18T17:00', 'Saturday 11:00 am': '2026-12-19T11:00' }[D.when];
  S.posts.unshift({ id: nid('p'), ev: e.id, ch: chans, asset, caption: D.cap.trim(), at, state: D.when === 'Now' ? 'posted' : 'scheduled' });
  receipt('You', 'send', `${D.when === 'Now' ? 'Posted' : 'Scheduled for ' + D.when.toLowerCase()} on ${chans.map(c => CH[c][0]).join(', ')}: “${D.cap.trim().slice(0, 60)}”`, e.id);
  D.cap = ''; save(); toast(D.when === 'Now' ? 'Posted. Reach shows up here within the hour.' : 'Scheduled. It’s on the calendar.'); render(); });

/* ================================================================== Social inbox */
const isGuest = m => m.guest || /ticket|refund|email|order|wrong|transfer|rsvp/i.test(m.text);
const suggest = m => isGuest(m) ? '' : /press|crew|motor|journal/i.test(m.who + m.text) ? 'Yes, we’d love to have you. We’ll email the press slot details today.' : /partner|collab|collective/i.test(m.text) ? 'Thanks for reaching out. Send us your deck at partners@rasa.world and we’ll come back this week.' : /headlin|lineup|who/i.test(m.text) ? 'Lineup drops Friday at 5 pm. Turn on notifications 👀' : /free|ticket/i.test(m.text) ? 'Test drives are free with your RSVP. Sign up on the event page.' : 'Thank you. See you there.';
function inbox() {
  const list = mine(S.inbox).filter(m => D.inboxF === 'all' || m.kind === D.inboxF);
  return `<div class="tabs sm">${[['all', 'All'], ['comment', 'Comments'], ['dm', 'Messages']].map(([k, l]) => `<button class="${D.inboxF === k ? 'on' : ''}" data-act="i-f" data-f="${k}">${l}</button>`).join('')}</div>
  ${list.map(m => { const e = ev(m.ev), g = isGuest(m); return `<article class="msg2 ${m.state}"><div class="row">${chMono(m.ch)}<b class="fl">${esc(m.who)}</b><small class="muted">${esc(m.t)}</small></div><p>${esc(m.text)}</p><small class="muted">${esc(e?.name || '')} · ${m.kind === 'dm' ? 'Message' : 'Comment'}</small>
    ${m.state === 'replied' ? `<div class="row acts">${chip('Replied', 'good')}</div>` : m.state === 'handed' ? `<div class="row acts">${chip('With Ophelia in Tabulah', 'acc2')}</div>` : g ? `<div class="row acts"><span class="muted sm fl">A ticket question: Tabulah’s Ophelia handles guests.</span><button class="btn sm" data-act="i-hand" data-id="${m.id}">${ic('ticket')}Hand to Ophelia</button></div>`
      : D.reply[m.id] != null ? `<div class="row"><input class="inp sm" data-d="reply.${m.id}" value="${esc(D.reply[m.id])}"><button class="btn sm go" data-act="i-send" data-id="${m.id}">Send</button></div>` : `<div class="row acts"><button class="btn sm" data-act="i-draft" data-id="${m.id}">${ic('pen')}Draft a reply</button></div>`}</article>`; }).join('') || empty('No messages here.')}`;
}
act('i-f', el => { D.inboxF = el.dataset.f; render(); });
act('i-draft', el => { const m = S.inbox.find(x => x.id === el.dataset.id); D.reply[m.id] = suggest(m); render(); });
act('i-send', el => { const m = S.inbox.find(x => x.id === el.dataset.id), t = (D.reply[m.id] || '').trim(); if (!t) return; m.state = 'replied'; delete D.reply[m.id]; const n = S.needs.find(x => x.link === m.id && (!x.state || x.state === 'open')); if (n) n.state = 'done'; receipt('You', 'send', `Replied to ${m.who} on ${CH[m.ch]?.[0] || m.ch}: “${t.slice(0, 60)}”`, m.ev); save(); toast('Sent.'); render(); });
act('i-hand', el => { const m = S.inbox.find(x => x.id === el.dataset.id); m.state = 'handed'; receipt('Social', 'write', `Handed ${m.who}’s ticket question to Ophelia in Tabulah`, m.ev); save(); toast('Handed to Ophelia. She answers from Tabulah, where the order lives.'); render(); });

/* ================================================================== Ads */
function ads() {
  const e = cur(), list = D.adsAll ? mine(S.campaigns) : forEv(S.campaigns), g = S.gate, used = g.month / g.cap;
  return `<div class="row wrap"><div class="tabs sm"><button class="${D.adsAll ? '' : 'on'}" data-act="a-all" data-v="0">This event</button><button class="${D.adsAll ? 'on' : ''}" data-act="a-all" data-v="1">All events</button></div><span class="fl"></span>${sample()}</div>
  ${list.map(c => { const p = c.budget ? c.spent / c.budget : 0, hot = p * 100 >= g.alert, pend = needFor(c.id); return `<article class="cp"><div class="row">${chMono(c.ch)}<span class="tx fl"><b>${esc(c.name)}</b><small>${esc(appOf(c.ch)?.name || c.ch)}${D.adsAll ? ' · ' + esc(ev(c.ev)?.name || '') : ''}</small></span>${chip(c.state === 'live' ? 'Live' : c.state === 'paused' ? 'Paused' : 'Waiting for you', c.state === 'live' ? 'good' : 'warn')}</div>
    <div class="line"><span>${money(c.spent)} of ${money(c.budget)}</span><b class="${hot ? 'w' : ''}">${Math.round(p * 100)}%</b></div>${bar(p, hot ? 'warn' : '')}
    <div class="kv k3"><div><small>Cost per result</small><b>${c.cpa ? '$' + c.cpa : '—'}</b></div><div><small>${esc(c.unit)}</small><b>${num(c.conv)}</b></div><div><small>Return on spend</small><b>${c.roas ? c.roas + '×' : '—'}</b></div></div>
    <div class="row acts">${pend ? chip('Budget change waiting in Needs you', 'warn') : c.state === 'review' ? '' : `<button class="btn sm" data-act="a-pause" data-id="${c.id}">${c.state === 'paused' ? 'Resume' : 'Pause'}</button><button class="btn sm" data-act="a-raise" data-id="${c.id}">${ic('plus')}Raise budget $2K</button>`}</div></article>`; }).join('') || empty('No campaigns for this event. Brief one in the Creative desk; RASA makes the ads, Studio runs them.')}
  <div class="gate"><div class="line"><span>Ad spend this month</span><b>${money(g.month)} of ${money(g.cap)}</b></div>${bar(used, used * 100 >= g.alert ? 'warn' : '')}<small class="muted">Alert at ${g.alert}% · ${g.stop ? 'hard stop at the cap' : 'no hard stop'} · approvals above ${money(g.above)} · ${open('settings', 'Limits')}</small></div>`;
}
act('a-all', el => { D.adsAll = el.dataset.v === '1'; render(); });
act('a-pause', el => { const c = S.campaigns.find(x => x.id === el.dataset.id); c.state = c.state === 'paused' ? 'live' : 'paused'; receipt('You', 'write', `${c.state === 'paused' ? 'Paused' : 'Resumed'} ${c.name}`, c.ev); save(); toast(c.state === 'paused' ? 'Paused. No more spend until you resume.' : 'Resumed.'); render(); });
act('a-raise', el => { const c = S.campaigns.find(x => x.id === el.dataset.id), amt = 2000;
  if (amt > S.gate.above) { propose({ cls: 'spend', ev: c.ev, agent: 'ads', title: 'Raise ' + c.name, payload: [['Campaign', (appOf(c.ch)?.name || '') + ' · ' + c.name], ['Change', money(c.budget) + ' → ' + money(c.budget + amt)], ['Why', 'You asked from the Ads window']], cost: amt, link: c.id }); save(); toast(`Above your ${money(S.gate.above)} limit, so it waits in Needs you.`); render(); return; }
  c.budget += amt; receipt('You', 'spend', `Raised ${c.name} by ${money(amt)}`, c.ev, amt); save(); render(); });

/* ================================================================== Sales on Tabulah */
const PRICE = { Festival: 95, 'Ticketed event': 65, Launch: 0, 'VIP event': 0, Landmark: 180 };
function sales() {
  const e = cur(); if (!e) return empty('Pick an event.');
  const sold = e.sold ?? (e.outcome.label === 'Tickets sold' ? e.outcome.now : null), price = PRICE[e.format] ?? 0, rev = sold != null ? sold * price : null;
  const pts = [0.08, 0.15, 0.22, 0.31, 0.4, 0.47, 0.55, 0.62, 0.68], w = 360, h = 70, pace = pts.map((v, i) => `${(i / (pts.length - 1) * w).toFixed(1)},${(h - v * h).toFixed(1)}`).join(' ');
  return `<div class="note">${ic('ticket')}<span><b>Tabulah sells it.</b> Tickets, tables, guests and the door live in Tabulah. Studio reads the numbers you plan around.</span></div>
  ${sold == null || !price ? `<p class="muted">${price ? 'Not on sale yet.' : 'Invitation only: no ticket sales. Guests and RSVPs live in Tabulah.'}</p>` : `<div class="sts">${stat(num(sold), 'tickets sold')}${stat(money(rev), 'ticket revenue')}${stat(money(rev - (e.spent || 0)), 'profit so far')}</div>
  <svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pace}" fill="none" stroke="url(#holoS)" stroke-width="2"/></svg><small class="muted">Sales pace, last 9 weeks</small>`}
  ${e.stage === 'live' ? `<div class="line"><span>Checked in tonight</span><b>${num(e.outcome.now)} of ${num(e.outcome.target)}</b></div>${bar(e.outcome.now / e.outcome.target)}` : ''}
  <div class="row wrap" style="margin-top:14px"><a class="btn sm" href="../final/pages/tabulah.html" target="_blank" rel="noopener">${ic('arrow')}Open in Tabulah</a><button class="btn sm" data-q="Who should we invite to ${esc(e.name)}?">${ic('ticket')}Ask Ophelia</button></div> ${sample()}`;
}

/* ================================================================== Budget */
function budget() {
  const e = cur(); if (!e?.budget) return empty('No budget set for this event yet. Ask the Conductor to draft one.');
  return `<div class="line big"><span>${money(e.spent)} spent</span><b>of ${money(e.budget)}</b></div>${bar(e.spent / e.budget)}
  <div class="bl">${budgetLines(e).map(([l, plan, sp]) => `<div class="br"><span>${l}</span><small>${money(sp)} / ${money(plan)}</small>${bar(sp / plan)}</div>`).join('')}</div>
  <small class="muted">Payments above ${money(S.gate.above)} wait for your approval. ${open('settings', 'Limits')}</small>`;
}

/* ================================================================== Run of show */
function run() {
  const e = cur(), rows = RUN[e?.id] || [['4:00 pm', 'Crew call', 'Production'], ['6:00 pm', 'Doors', 'Guest flow'], ['7:00 pm', 'Welcome', 'Show'], ['8:00 pm', 'Main moment', 'Show'], ['9:00 pm', 'Headline set', 'Talent'], ['11:00 pm', 'Close', 'Production']];
  return `<p class="mono muted">${esc(e?.name || '')} · ${day(e?.date)}</p><ol class="ros">${rows.map(([t, w, k]) => `<li><b>${esc(t)}</b><span>${esc(w)}</span><small>${esc(k)}</small></li>`).join('')}</ol>
  <div class="row wrap"><button class="btn sm" data-act="r-send">${ic('arrow')}Send the call sheet to the crew</button>${appOn('slack') ? chip('Slack connected', 'good') : ''}</div>`;
}
act('r-send', () => { const e = cur(); propose({ cls: 'send', ev: e.id, agent: 'producer', title: 'Send the call sheet for ' + e.name, payload: [['To', 'Crew channel on Slack, and vendors by email'], ['What', 'Run of show, call times, load-in and contacts'], ['When', 'On approval']] }); save(); toast('Ready. It waits in Needs you, because it sends.'); render(); });

/* ================================================================== Venues and Talent (short versions; the full finders live in Studio 1) */
function venues() {
  const e = cur(), score = v => { let n = v.fit; if (e) { if (v.cap < e.guests) n -= 30; if (v.city.split(' ')[0] !== (e.city || '').split(' ')[0]) n -= 10; } return Math.max(30, Math.min(98, n)); };
  const list = VENUES.map(v => ({ v, n: score(v) })).sort((a, b) => b.n - a.n).slice(0, 6);
  return `<p class="muted sm">Scored for ${esc(e?.name || 'your brief')}: ${num(e?.guests || 0)} guests in ${esc(e?.city || '—')}.</p>${list.map(({ v, n }) => `<div class="li"><img class="th" src="${im(v.img)}" alt=""><span class="tx"><b>${esc(v.name)}</b><small>${esc(v.city)} · up to ${num(v.cap)} · free ${esc(v.free[0])}</small></span><b class="sc">${n}</b><button class="btn sm" data-act="v-hold" data-id="${v.id}">Hold</button></div>`).join('')}`;
}
act('v-hold', el => { const v = VENUES.find(x => x.id === el.dataset.id), e = cur(); propose({ cls: 'write', ev: e.id, agent: 'producer', title: 'Hold ' + v.name, payload: [['Venue', v.name + ', ' + v.city], ['Date', v.free[0]], ['Terms', 'Soft hold, no fee for 7 days']] }); save(); toast('Hold request waits in Needs you.'); render(); });
function talent() {
  const e = cur(), on = new Set(e?.talent || []);
  return `<p class="muted sm">People RASA has booked before. RASA’s producer sends the offer and handles the contract.</p>${TALENT.map(t => `<div class="li"><img class="th r" src="${im(t.img)}" alt=""><span class="tx"><b>${esc(t.name)}</b><small>${esc(t.role)} · from ${money(t.fee)}</small></span>${on.has(t.id) ? chip('Booked', 'good') : `<button class="btn sm" data-act="t-book" data-id="${t.id}">Ask to book</button>`}</div>`).join('')}`;
}
act('t-book', el => { const t = TALENT.find(x => x.id === el.dataset.id), e = cur(); propose({ cls: 'spend', ev: e.id, agent: 'producer', title: 'Offer to ' + t.name, payload: [['For', e.name + ', ' + day(e.date)], ['Fee', money(t.fee) + ', 50% on signing'], ['Sent by', 'RASA’s producer, with the rider']], cost: t.fee }); save(); toast('Offer waits in Needs you, because it commits spend.'); render(); });

/* ================================================================== Apps hub */
function apps() {
  const all = APPS.flatMap(g => g[1]), live = all.filter(a => S.apps[a.id] === 'live').length, q = D.appQ.toLowerCase();
  return `<div class="row wrap"><label class="inp sm srch">${ic('search')}<input data-d="appQ" placeholder="Search apps" value="${esc(D.appQ)}" autocomplete="off"></label><span class="fl"></span>${chip(live + ' connected', 'good')}${chip(all.length - live + ' not set up')}</div>
  <p class="muted sm">Connecting asks the app for exactly the permissions shown. Anything that posts, sends or spends still waits for you in Needs you.</p>
  ${can('apps') ? '' : `<p class="note">${ic('lock')}<span>Only an owner or admin connects or removes apps, so nobody breaks a live connection by accident. You can see what’s connected.</span></p>`}
  ${APPS.map(([g, list]) => { const l = list.filter(a => !q || (a.name + ' ' + a.does).toLowerCase().includes(q)); return l.length ? `<h4>${esc(g)}</h4><div class="ag">${l.map(a => { const on = S.apps[a.id] === 'live'; return `<article class="app${on ? ' on' : ''}">${mono(a.mono, a.color)}<span class="tx"><b>${esc(a.name)}</b><small>${esc(a.does)}</small><span class="perm">${a.perms.map(p => cls(p)).join('')}</span></span>${can('apps') ? `<button class="btn sm${on ? '' : ' go'}" data-act="app" data-id="${a.id}">${on ? 'Connected' : 'Connect'}</button>` : chip(on ? 'Connected' : 'Not set up', on ? 'good' : '')}</article>`; }).join('')}</div>` : ''; }).join('')}
  <div class="note">${ic('shield')}<span><b>Honest status.</b> “Connected” in this demo means sample data. Numbers from an app that isn’t connected show as —, never as 0.</span></div>`;
}
act('app', el => { const a = APPS.flatMap(g => g[1]).find(x => x.id === el.dataset.id), on = S.apps[a.id] === 'live';
  if (on && !confirm(`Disconnect ${a.name}? Studio stops reading and posting there.`)) return;
  S.apps[a.id] = on ? 'off' : 'live'; receipt('You', 'write', `${on ? 'Disconnected' : 'Connected'} ${a.name}`, null); save(); toast(on ? `${a.name} disconnected.` : `${a.name} connected (sample). Studio can now ${a.perms.includes('send') ? 'post and reply' : a.perms.includes('spend') ? 'run budgets you approve' : 'read it'}.`); render(); });

/* ================================================================== Agents */
function agents() {
  return `<p class="muted sm">Each agent has a job, a schedule and a limit. You decide how far each one goes.</p>${AGENTS.map(a => `<article class="ag2"><div class="row"><span class="ico">${ic(a.icon)}</span><span class="tx fl"><b>${esc(a.name)}</b><small>${esc(a.does)}</small></span></div>
  <div class="row wrap">${a.level === 'external' ? chip('Runs in Tabulah', 'acc2') : `<select class="inp sm" data-act-change="ag-level" data-id="${a.id}" style="width:auto"${lock('agents')}>${LEVELS.map(([k, l]) => opt(k, l, S.agents[a.id] === k)).join('')}</select>`}<span class="muted sm fl">${ic('clock')} ${esc(a.every)} · last ${esc(a.last)}</span>${a.level === 'external' ? '' : `<button class="btn sm" data-act="ag-run" data-id="${a.id}">Run now</button>`}</div></article>`).join('')}`;
}
act('ag-run', el => { const a = AGENTS.find(x => x.id === el.dataset.id), e = cur();
  const out = { producer: `Run of show for ${e.name}: no gaps, two vendor confirmations due Friday.`, promoter: `${forEv(S.deliveries).filter(d => d.state === 'review').length} deliveries waiting for you; nothing late.`, social: `${mine(S.inbox).filter(m => m.state === 'new').length} new comments and messages; replies drafted for you.`, ads: `Pacing checked. ${mine(S.campaigns).filter(c => c.budget && c.spent / c.budget > S.gate.alert / 100).length} campaigns above ${S.gate.alert}% of budget.`, finance: `Spend this month ${money(S.gate.month)} of ${money(S.gate.cap)}.`, scout: `News checked: ${newsFor().length} stories could change an event; the rest is in News.` }[a.id];
  receipt(a.name, 'read', out, e.id); save(); toast(out); render(); });
export const onChange = { 'ag-level': el => { S.agents[el.dataset.id] = el.value; receipt('You', 'write', `Set ${AGENTS.find(a => a.id === el.dataset.id).name} to “${LEVELS.find(l => l[0] === el.value)[1]}”`); save(); render(); } };

/* ================================================================== Brain: answers with sources */
const STOP = new Set('what when where which who how the and for are was our you your does did with this that from have has time tell about can there their them any need show'.split(' '));
const SYN = { curfew: ['sound ends', 'ends'], noise: ['sound'], loud: ['sound'], deposit: ['deposit', 'balance'], pay: ['deposit', 'balance', 'fee'], paid: ['deposit', 'balance'], load: ['load-in'], setup: ['load-in'], rain: ['weather', 'tent'], weather: ['weather', 'tent'], guests: ['guests'], capacity: ['guests'], press: ['press'], goal: ['goal'], colors: ['colour', 'color'], font: ['type'], logo: ['logo'] };
export const allDocs = () => [...(S.uploads || []), ...DOCS];
export function brainAnswer(q) {
  const raw = q.toLowerCase().match(/[a-z0-9$-]{3,}/g) || [], e = cur();
  const words = raw.filter(w => !STOP.has(w)); const terms = [...new Set(words.flatMap(w => [w, ...(SYN[w] || [])]))];
  const hit = t => terms.reduce((n, w) => n + (t.includes(w) ? (w.includes(' ') ? 4 : 2) : 0), 0);
  const scored = allDocs().map(d => { const ss = d.text.split(/(?<=\.)\s+/).map(x => ({ x, s: hit(x.toLowerCase()) })).sort((a, b) => b.s - a.s); return { d, best: ss[0], s: ss[0].s + hit(d.title.toLowerCase()) + (d.ev === e?.id ? 1 : 0) }; })
    .filter(x => x.best.s > 0).sort((a, b) => b.s - a.s);
  if (!scored.length) return { text: 'I don’t find that in the documents yet. Add the doc, or ask the producer.', cites: [] };
  const top = scored.filter((x, i) => i === 0 || (i === 1 && x.s >= scored[0].s * 0.75)).slice(0, 2);
  return { text: top.map((x, i) => x.best.x + ` [${i + 1}]`).join(' '), cites: top.map(x => x.d), score: scored[0].s };
}
function brain() {
  const docs = allDocs(), v = D.bview;
  const head = `<form class="row" data-form="brain"><label class="inp srch fl">${ic('search')}<input data-d="q" placeholder="Ask the documents: curfew, rider, deposit…" value="${esc(D.q)}" autocomplete="off"></label><button class="btn sm" type="submit">Ask</button><button class="btn sm" type="button" data-act="c-att" data-tip="Add contracts, riders, briefs">${ic('plus')}Add files</button></form>
  ${D.ans ? `<div class="ans"><p>${esc(D.ans.text)}</p>${D.ans.cites.map((d, i) => `<span class="cite">[${i + 1}] ${esc(d.title)}</span>`).join('')}</div>` : ''}
  <div class="row bvh"><p class="muted sm fl">What the crew knows: every contract, rider, brief and file, read once and cited in every answer. ${docs.length} documents.</p><div class="tabs sm">${[['list', 'List'], ['map', 'Map']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="b-view" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  if (v === 'map') return head + brainMap(docs);
  return head + `<h4>Documents</h4>${docs.map(d => `<button class="li" data-act="b-doc" data-id="${d.id}"><span class="ico">${ic('file')}</span><span class="tx"><b>${esc(d.title)}</b><small>${esc(d.kind)}${d.ev ? ' · ' + esc(ev(d.ev)?.name || '') : ''}</small></span>${ic('right')}</button>${D.doc === d.id ? docCard(d) : ''}`).join('')}`;
}
const docCard = d => `<div class="dcx"><p>${esc(d.text.slice(0, 260))}${d.text.length > 260 ? '…' : ''}</p><div class="row wrap"><button class="btn sm" data-q="What does ${esc(d.title)} say?">${ic('spark')}Ask the crew about it</button>${d.ev ? `<button class="btn sm" data-ev="${d.ev}">${ic('cal')}Open the event</button>` : ''}</div></div>`;
// the Brain as a map: the workspace in the middle, its events around it, each event's documents around the event
function brainMap(docs) {
  const ph = innerWidth < 760, W = ph ? 380 : 680, H = ph ? 470 : 440, R1 = ph ? [92, 125] : [128, 112], R2 = ph ? [158, 200] : [236, 178], cut = ph ? 18 : 22, cx = W / 2, cy = H / 2, list = evs().filter(e => docs.some(d => d.ev === e.id)), loose = docs.filter(d => !d.ev || !list.some(e => e.id === d.ev));
  const groups = [...list.map(e => ({ e, ds: docs.filter(d => d.ev === e.id) })), ...(loose.length ? [{ e: null, ds: loose }] : [])], n = groups.length || 1;
  let lines = '', nodes = '';
  groups.forEach((g, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n, ex = cx + Math.cos(a) * R1[0], ey = cy + Math.sin(a) * R1[1];
    lines += `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" class="l1"/>`;
    g.ds.forEach((d, j) => {
      const b = a + (j - (g.ds.length - 1) / 2) * Math.min(.5, 1.9 / n), dx = cx + Math.cos(b) * R2[0], dy = cy + Math.sin(b) * R2[1], on = D.doc === d.id;
      lines += `<line x1="${ex.toFixed(1)}" y1="${ey.toFixed(1)}" x2="${dx.toFixed(1)}" y2="${dy.toFixed(1)}" class="l2${on ? ' on' : ''}"/>`;
      nodes += `<g class="bn d${on ? ' on' : ''}" data-act="b-doc" data-id="${d.id}" transform="translate(${dx.toFixed(1)} ${dy.toFixed(1)})"><circle r="7"/>${!ph && Math.cos(b) > .35 ? '<text x="13" y="4" text-anchor="start">' : !ph && Math.cos(b) < -.35 ? '<text x="-13" y="4" text-anchor="end">' : `<text y="${dy > cy ? 21 : -13}" text-anchor="middle">`}${esc(d.title.length > cut ? d.title.slice(0, cut - 1) + '…' : d.title)}</text></g>`;
    });
    nodes += `<g class="bn e" ${g.e ? `data-ev="${g.e.id}"` : ''} transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)})"><circle r="15"/><text y="4" text-anchor="middle" class="n">${g.ds.length}</text><text y="${Math.sin(a) > .5 ? 32 : -23}" text-anchor="middle" class="t">${esc(g.e ? g.e.name : 'Workspace files')}</text></g>`;
  });
  const d = docs.find(x => x.id === D.doc);
  return `<div class="bmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the documents the crew knows">${lines}${nodes}<g class="bn c" transform="translate(${cx} ${cy})"><circle r="34"/><text y="4" text-anchor="middle">${esc(ws().name)}</text></g></svg></div>
  <p class="muted sm">Tap an event to open it, or a document to read what the crew knows from it.</p>${d ? `<h4>${esc(d.title)}</h4><p class="muted sm">${esc(d.kind)}${d.ev ? ' · ' + esc(ev(d.ev)?.name || '') : ''}</p>${docCard(d)}` : ''}`;
}
act('b-view', el => { D.bview = el.dataset.k; render(); });
act('b-doc', el => { D.doc = D.doc === el.dataset.id ? null : el.dataset.id; render(); });

/* ================================================================== News: Scout reads it all and only pings you when it could change an event */
export const newsLevel = sc => sc >= 80 ? ['Urgent', 'bad'] : sc >= 60 ? ['Important', 'warn'] : ['For context', ''];
export const newsFor = () => { const ids = new Set(evs().map(e => e.id)); return NEWS.filter(x => (!x.ev || ids.has(x.ev)) && !S.newsOff.includes(x.id) && x.score >= S.newsAt); };
function news() {
  const ids = new Set(evs().map(e => e.id)), all = NEWS.filter(x => !x.ev || ids.has(x.ev)), hot = newsFor(), list = D.newsAll ? all : hot;
  const at = [[80, 'Only urgent'], [60, 'Important and up'], [0, 'Everything']];
  return `<p class="muted sm">Scout reads the news around your events, cities, venues and platforms every 30 minutes. You hear about it only when it could change an event; the rest waits here.</p>
  <div class="row wrap"><div class="tabs sm">${[[false, `Matters now · ${hot.length}`], [true, `Everything · ${all.length}`]].map(([k, l]) => `<button class="${D.newsAll === k ? 'on' : ''}" data-act="nw-all" data-k="${k ? 1 : ''}">${l}</button>`).join('')}</div><span class="fl"></span><label class="row sm muted">Ping me for <select class="inp sm" data-act-change="news-at" style="width:auto">${at.map(([v, l]) => opt(v, l, S.newsAt === v)).join('')}</select></label></div>
  ${list.map(x => { const [l, c] = newsLevel(x.score), e = x.ev && ev(x.ev), off = S.newsOff.includes(x.id); return `<article class="nw${off ? ' off' : ''}"><div class="row">${chip(l, c)}<small class="muted fl">${esc(x.tag)} · ${esc(x.src)} · ${esc(x.t)}</small><b class="nsc" data-tip="How much it could change an event, out of 100">${x.score}</b></div>
  <b class="nt">${esc(x.title)}</b><p class="sm">${e && !x.why.startsWith(e.name) ? `<span class="acc2">${esc(e.name)}:</span> ` : ''}${esc(x.why)}</p>
  <div class="row wrap"><button class="btn sm" data-q="${esc(x.q)}">${ic('spark')}Ask the crew</button>${e ? `<button class="btn sm" data-ev="${e.id}">${ic('cal')}Open the event</button>` : ''}<span class="fl"></span>${off ? '' : `<button class="btn sm" data-act="nw-off" data-id="${x.id}" data-tip="It stays in Everything">Got it</button>`}</div></article>`; }).join('') || `<div class="calm">${ic('check')}<b>Nothing that changes an event.</b><small>Scout keeps reading. See Everything for the rest.</small></div>`}
  <span class="smp">Sample headlines for the demo</span>`;
}
act('nw-all', el => { D.newsAll = !!el.dataset.k; render(); });
act('nw-off', el => { S.newsOff.push(el.dataset.id); save(); render(); toast('Got it. It stays in Everything.'); });

/* ================================================================== Dashboard: the numbers across every event in the workspace */
const fmtO = (v, u) => u === '%' ? Math.round(v * 100) + '%' : u === '$' ? money(v) : num(v);
function dashboard() {
  const list = evs(), live = list.filter(e => e.stage !== 'done'), camps = mine(S.campaigns), posts = mine(S.posts), dl = mine(S.deliveries), ib = mine(S.inbox);
  const bud = live.reduce((a, e) => a + e.budget, 0), spent = live.reduce((a, e) => a + e.spent, 0), adB = camps.reduce((a, c) => a + c.budget, 0), adS = camps.reduce((a, c) => a + c.spent, 0);
  const needs = mine(S.needs).filter(n => !n.state || n.state === 'open').length, reach = posts.reduce((a, p) => a + (p.reach || 0), 0);
  const kpi = (l, v, s, o) => `<button class="kpi" ${o}><small>${esc(l)}</small><b>${v}</b><span>${s}</span></button>`;
  const byCh = ['meta', 'tta'].map(c => { const cs = camps.filter(x => x.ch === c); return { c, n: c === 'meta' ? 'Meta ads' : 'TikTok ads', b: cs.reduce((a, x) => a + x.budget, 0), s: cs.reduce((a, x) => a + x.spent, 0), conv: cs.reduce((a, x) => a + x.conv, 0) }; }).filter(x => x.b);
  const st = k => dl.filter(d => d.state === k).length;
  return `<div class="kpis">${kpi('Events in motion', live.length, `${list.filter(e => e.health === 'warn').length} need a look`, 'data-open="events"')}${kpi('Event budgets used', Math.round(spent / (bud || 1) * 100) + '%', `${money(spent)} of ${money(bud)}`, 'data-open="budget"')}${kpi('Ad spend', money(adS), `${num(camps.reduce((a, c) => a + c.conv, 0))} results · ${Math.round(adS / (adB || 1) * 100)}% of budget`, 'data-open="ads"')}${kpi('Waiting on you', needs, needs ? 'approvals in Needs you' : 'all clear', 'data-open="needs"')}</div>
  <h4>Every event</h4><div class="acc dt"><table><thead><tr><th>Event</th><th>Stage</th><th>Goal</th><th>Budget</th><th></th></tr></thead><tbody>${list.map(e => { const o = e.outcome, p = o ? o.now / o.target : 0; return `<tr data-ev="${e.id}"><td><b>${esc(e.name)}</b><small>${esc(e.city || '')} · ${day(e.date)}</small></td><td>${chip(e.stage === 'done' ? 'Wrapped' : e.stage === 'live' ? 'Live' : e.stage[0].toUpperCase() + e.stage.slice(1), e.health === 'warn' ? 'warn' : e.stage === 'live' ? 'good' : '')}</td><td>${o ? `<small>${esc(o.label)}: ${fmtO(o.now, o.unit)} of ${fmtO(o.target, o.unit)}</small>${bar(p, p >= 1 ? 'good' : '')}` : '<small class="muted">—</small>'}</td><td>${e.budget ? `<small>${money(e.spent)} of ${money(e.budget)}</small>${bar(e.spent / e.budget, e.spent / e.budget > .9 ? 'warn' : '')}` : '<small class="muted">Not set yet</small>'}</td><td>${ic('right')}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="dg2"><div><h4>Ads by channel</h4>${byCh.map(x => `<div class="line"><span>${esc(x.n)}</span><b>${money(x.s)} <small class="muted">of ${money(x.b)} · ${num(x.conv)} results</small></b></div>${bar(x.s / x.b, x.s / x.b > .9 ? 'warn' : '')}`).join('') || empty('No campaigns here.')}</div>
  <div><h4>Content</h4><div class="line"><span>Deliveries to review</span><b>${st('review')}</b></div><div class="line"><span>Approved, ready to post</span><b>${st('approved')}</b></div><div class="line"><span>Posts scheduled</span><b>${posts.filter(p => p.state === 'scheduled').length}</b></div><div class="line"><span>Reach from posts</span><b>${num(reach)}</b></div><div class="line"><span>Unanswered messages</span><b>${ib.filter(m => m.state === 'new').length}</b></div></div></div>
  <p class="muted sm">Live from the connected apps. Tap an event to open it, or a number to open its window.</p>`;
}

act('brain', () => { if (!D.q.trim()) return; D.ans = brainAnswer(D.q); render(); });

/* ================================================================== Activity: receipts */
function activity() {
  const list = mine(S.receipts).filter(r => D.actF === 'all' || r.cls === D.actF);
  return `<div class="tabs sm">${['all', 'read', 'write', 'send', 'spend'].map(k => `<button class="${D.actF === k ? 'on' : ''}" data-act="ac-f" data-f="${k}">${k === 'all' ? 'All' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
  <p class="muted sm">Every action leaves a receipt: who, what, which class, what it cost. Nothing here can be edited or deleted.</p>
  ${list.map(r => `<div class="rc">${cls(r.cls)}<span>${esc(r.what)}</span><small>${esc(r.who)} · ${esc(r.t)}${r.cost ? ' · ' + money(r.cost) : ''}</small></div>`).join('') || empty('No receipts yet.')}`;
}
act('ac-f', el => { D.actF = el.dataset.f; render(); });

/* ================================================================== Settings */
/* ================================================================== Settings: you, the team, look and feel, voice, limits, notices */
const STABS = [['you', 'You'], ['team', 'Team and access'], ['look', 'Look and feel'], ['models', 'Models'], ['voice', 'Voice'], ['limits', 'Spend limits'], ['notify', 'Notifications']];
const THEMES = [['glass', 'Glass', 'Frosted panels over a soft glow'], ['flat', 'Flat', 'Solid and quiet, like a chat app'], ['light', 'Light', 'Flat and bright, for daytime']];
const BACKS = [['aurora', 'Glow'], ['none', 'Plain'], ['board', 'Changes with the board'], ['cycle', 'Changing photos'], ['bg-live', 'Show night'], ['bg-venues', 'Poolside'], ['bg-audience', 'Villa'], ['bg-crew', 'Light show'], ['bg-events', 'Gold'], ['bg-home', 'Chandeliers']];
const CAPS = [['Connect apps', 'apps'], ['Manage the team', 'team'], ['Spend limits', 'limits'], ['Agents and schedules', 'agents'], ['Run posts, ads and inbox', 'operate'], ['Approve in Needs you', null], ['Brief RASA, review deliveries', null], ['Chat with the crew', null]];
const lock = p => can(p) ? '' : ' disabled';
function settings() {
  const t = D.stab, u = me();
  const tabs = `<div class="stabs">${STABS.map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="st-tab" data-k="${k}">${esc(l)}</button>`).join('')}</div>`;
  let b = '';
  if (t === 'you') b = `<div class="meh big">${avatar(u)}<span><b>${esc(u.name)}</b><small>${esc(u.title)}</small></span>${chip(ROLES[u.role][0], u.role === 'client' ? 'sky' : 'acc2')}</div>
    <p class="muted sm">${esc(ROLES[u.role][1])}</p>
    <h4>Workspaces you see</h4><div class="row wrap">${WORKSPACES.filter(w => u.ws.includes(w.id)).map(w => chip(w.name)).join('')}</div>
    <h4>Your chats</h4><p class="muted sm">Each person has their own chats with the crew; nobody else reads them. What the crew does is shared: Needs you, Activity and the Brain belong to the workspace.</p>
    <h4>Switch person</h4><p class="muted sm">See Studio the way each role does.</p><div class="ul">${S.team.map(x => `<button class="li${x.id === u.id ? ' on' : ''}" data-user="${x.id}">${avatar(x)}<span class="tx"><b>${esc(x.name)}</b><small>${ROLES[x.role][0]} · ${esc(x.title)}</small></span>${x.id === u.id ? chip('You', 'good') : ic('right')}</button>`).join('')}</div>
    <h4>Start over</h4><div class="row wrap"><button class="btn sm" data-act="reset">${ic('undo')}Reset the demo</button><a class="btn sm" href="../studio/">${ic('arrow')}Open Studio 1</a></div>`;
  if (t === 'team') b = `<p class="muted sm">Who uses Studio, and what each role may do. ${can('team') ? 'You can change roles and invite people.' : 'Only an owner or admin can change this.'}</p>
    <div class="ul">${S.team.map(x => `<div class="li">${avatar(x)}<span class="tx"><b>${esc(x.name)}</b><small>${esc(x.title)} · ${x.ws.length === 3 ? 'All workspaces' : esc(WORKSPACES.filter(w => x.ws.includes(w.id)).map(w => w.name).join(', '))}</small></span>${x.role === 'owner' ? chip('Owner', 'acc2') : `<select class="inp sm" data-act-change="team-role" data-id="${x.id}" style="width:auto"${lock('team')}>${Object.entries(ROLES).filter(([k]) => k !== 'owner').map(([k, r]) => opt(k, r[0], x.role === k)).join('')}</select>${can('team') ? `<button class="ib" data-act="team-rm" data-id="${x.id}" aria-label="Remove ${esc(x.name)}" data-tip="Remove from the team">${ic('trash')}</button>` : ''}`}</div>`).join('')}</div>
    ${can('team') ? `<form class="inv" data-form="team-add"><input class="inp sm" data-d="inv.name" placeholder="Name" value="${esc(D.inv.name)}"><input class="inp sm" data-d="inv.email" placeholder="Email" value="${esc(D.inv.email)}"><select class="inp sm" data-d="inv.role">${Object.entries(ROLES).filter(([k]) => k !== 'owner').map(([k, r]) => opt(k, r[0], D.inv.role === k)).join('')}</select><button class="btn sm go" type="submit">${ic('plus')}Invite</button></form>` : ''}
    <h4>What each role can do</h4><div class="acc"><table><thead><tr><th></th>${Object.values(ROLES).map(r => `<th>${esc(r[0])}</th>`).join('')}</tr></thead><tbody>${CAPS.map(([l, p]) => `<tr><td>${esc(l)}</td>${Object.keys(ROLES).map(r => `<td>${!p || PERMS[p].includes(r) ? ic('check') : '<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="muted sm">Clients only ever see their own workspace. Everything that posts, sends or spends still waits in Needs you, whoever asks for it.</p>`;
  if (t === 'look') b = `<h4>Theme</h4><div class="themes">${THEMES.map(([k, l, d]) => `<button class="th-c${(S.theme || 'flat') === k ? ' on' : ''}" data-act="theme" data-k="${k}"><i class="sw sw-${k}"><b></b><b></b><b></b></i><b>${esc(l)}</b><small>${esc(d)}</small></button>`).join('')}</div>
    <h4>Background</h4><div class="backs">${BACKS.map(([k, l]) => `<button class="bk${(S.bg || 'aurora') === k ? ' on' : ''}" data-act="bg" data-k="${k}">${/^bg-/.test(k) ? `<img src="../studio/img/${k}.webp" alt="">` : `<i class="bk-${k}"></i>`}<small>${esc(l)}</small></button>`).join('')}</div>
    <p class="muted sm">Saved in this browser. “Changes with the board” picks a photo for each layout; “Changing photos” moves to the next one every 30 seconds.</p>`;
  if (t === 'voice') { const c = vcfg(), n = natural();
    b = `<p class="muted sm">How the crew sounds when it answers out loud, and how it hears you.</p>
    <label class="fs1"><small>Voice (free, natural, runs on this device)</small><select class="inp sm" data-act-change="v-free">${FREE.map(([k, l]) => opt(k, l, c.free === k)).join('')}</select></label>
    <p class="muted sm">${n.state === 'ready' ? `${ic('check')} Ready on this device.` : n.state === 'loading' ? `Getting it ready, one time only: ${Math.round(n.progress * 100)}%.` : 'It installs on its own when Studio opens (about 90 MB, one time), then it’s instant.'}</p>
    <label class="fs1"><small>I speak in</small><select class="inp sm" data-act-change="v-lang">${LANGS.map(([k, l]) => opt(k, l, c.lang === k)).join('')}</select></label>
    <label class="tg"><input type="checkbox" data-act-change="v-aloud" ${c.aloud !== false ? 'checked' : ''}><span>Read the answer out loud when I ask with the mic</span></label>
    <div class="row wrap"><button class="btn sm go" data-act="v-sample">${ic('play')}Play a sample</button><button class="btn sm" data-act="c-talk">${ic('wave')}Start a voice conversation</button></div>
    <details class="pl"${c.key ? ' open' : ''}><summary>Studio voice with ElevenLabs (optional)</summary><form class="fs1" data-form="v-key"><input class="inp sm" type="password" id="vkey" autocomplete="off" placeholder="${c.key ? 'Key saved in this browser · paste a new one to replace it' : 'Paste your ElevenLabs API key'}"><select class="inp sm" id="vvoice">${VOICES.map(([k, l]) => opt(k, l, c.voice === k)).join('')}</select><div class="row wrap"><button class="btn sm" type="submit">Save</button>${c.key ? '<button class="btn sm" type="button" data-act="v-nokey">Remove the key</button>' : ''}</div><small class="muted">The key stays in this browser only.</small></form></details>`; }
  if (t === 'models') { const on = S.models.filter(m => m.on), fit = { text: ['Reasoning', 'Fast', 'Vision'], vision: ['Vision'], voice: ['Voice'], listen: ['Listening'] };
    b = `<p class="muted sm">The crew runs on more than one model. The Conductor reads each ask and hands it to an agent; each job runs on the model you pick here. Add a model once, then route any job to it.</p>
    <div class="flow">${['You ask', 'Conductor', 'Agent', 'Needs you'].map((x, i) => `<span class="${i === 1 ? 'on' : ''}">${esc(x)}${i === 1 ? `<small>${esc(S.models.find(m => m.id === S.route.conductor)?.name || '')}</small>` : ''}</span>`).join(ic('right'))}</div>
    <label class="tg"><input type="checkbox" data-act-change="smart" ${S.smart ? 'checked' : ''}${lock('agents')}><span>Smart routing: quick asks go to a fast model, plans and long documents to a reasoning one</span></label>
    <h4>Who runs each job</h4><div class="jobs">${JOBS.map(([k, l, ty]) => `<label class="job"><span>${esc(l)}</span><select class="inp sm" data-act-change="route" data-j="${k}"${lock('agents')}>${on.filter(m => fit[ty].includes(m.kind)).map(m => opt(m.id, `${m.name} · ${m.by}`, S.route[k] === m.id)).join('')}</select></label>`).join('')}</div>
    <h4>Models</h4><div class="ul">${S.models.map(m => `<div class="li"><span class="ico">${ic(m.kind === 'Voice' ? 'wave' : m.kind === 'Listening' ? 'mic' : m.kind === 'Vision' ? 'eye' : 'spark')}</span><span class="tx"><b>${esc(m.name)} <small class="muted">· ${esc(m.by)}</small></b><small>${esc(m.kind)} · ${esc(m.where)} · ${esc(m.note)}</small></span>${can('apps') ? `<label class="tg sw2"><input type="checkbox" data-act-change="m-on" data-id="${m.id}" ${m.on ? 'checked' : ''}><span>${m.on ? 'On' : 'Off'}</span></label>` : chip(m.on ? 'On' : 'Off', m.on ? 'good' : '')}</div>`).join('')}</div>
    ${can('apps') ? (D.mAdd ? `<form class="mform" data-form="m-add"><select class="inp sm" id="mby">${['Anthropic', 'OpenAI', 'Google', 'Mistral', 'Meta, open weights', 'Your own endpoint'].map(x => opt(x, x)).join('')}</select><input class="inp sm" id="mname" placeholder="Model name"><select class="inp sm" id="mkind">${['Reasoning', 'Fast', 'Vision', 'Voice', 'Listening'].map(x => opt(x, x)).join('')}</select><input class="inp sm" type="password" id="mkey" placeholder="API key (stays with RASA, never shown again)" autocomplete="off"><div class="row"><button class="btn sm go" type="submit">${ic('plus')}Add the model</button><button class="btn sm" type="button" data-act="m-add-x">Cancel</button></div></form>` : `<button class="btn sm" data-act="m-add-o">${ic('plus')}Add a model</button>`) : `<p class="note">${ic('lock')}<span>Only an owner or admin adds models or keys. The team can route jobs.</span></p>`}
    <p class="muted sm">Every answer says which agent wrote it; the receipt in Activity also says which model. Switching a model never changes what waits for your OK.</p>
    ${can('apps') ? `<h4>Live model (beta)</h4><p class="muted sm">Off by default: the scripted crew answers everything. Paste your Conductor endpoint (the small worker in tools/conductor-worker, with your key on the server, never in the browser) and questions the crew has no script for go to the real model, with this workspace’s events as context.</p>
    <form class="mform" data-form="live-save"><input class="inp sm" id="liveurl" type="url" autocomplete="off" placeholder="https://conductor.your-team.workers.dev" value="${esc(S.live?.url || '')}"><button class="btn sm go">${S.live?.on ? 'Save' : 'Connect'}</button>${S.live?.url ? `<button class="btn sm" type="button" data-act="live-test">${ic('wave')}Test</button><button class="btn sm" type="button" data-act="live-off">${S.live.on ? 'Turn off' : 'Turn on'}</button>` : ''}</form>
    <p class="muted sm">${S.live?.on && S.live.url ? `${ic('check')} On. Off-script questions go to the live model first; if it doesn’t answer in 9 seconds, the crew answers.` : 'Off. The scripted crew answers everything.'}</p>` : ''}`; }
  if (t === 'limits') { const g = S.gate;
    b = `${can('limits') ? '' : `<p class="note">${ic('lock')}<span>Only an owner or admin can change the limits.</span></p>`}<div class="fs2"><label><small>Ask me before any spend above</small><select class="inp sm" data-act-change="g-above"${lock('limits')}>${[0, 500, 1000, 5000, 10000].map(v => opt(v, v ? money(v) : 'Always ask', v === g.above)).join('')}</select></label>
    <label><small>Monthly ad cap</small><select class="inp sm" data-act-change="g-cap"${lock('limits')}>${[40000, 60000, 80000, 120000].map(v => opt(v, money(v), v === g.cap)).join('')}</select></label>
    <label><small>Alert me at</small><select class="inp sm" data-act-change="g-alert"${lock('limits')}>${[70, 80, 90].map(v => opt(v, v + '% of a budget', v === g.alert)).join('')}</select></label>
    <label class="tg"><input type="checkbox" data-act-change="g-stop" ${g.stop ? 'checked' : ''}${lock('limits')}><span>Hard stop at the cap: nothing spends past it</span></label></div>
    <div class="line"><span>This month</span><b>${money(g.month)} of ${money(g.cap)}</b></div>${bar(g.month / g.cap, g.month / g.cap * 100 >= g.alert ? 'warn' : '')}`; }
  if (t === 'notify') { const n = S.notify;
    b = `<p class="muted sm">What pings you. Approvals always show in Needs you.</p>${[['needs', 'Something needs my approval'], ['spend', 'A budget passes the alert line'], ['daily', 'A summary every morning at 9:00'], ['wins', 'Wins: sell-outs, milestones, great posts'], ['push', 'On my phone too']].map(([k, l]) => `<label class="tg"><input type="checkbox" data-act-change="nt" data-k="${k}" ${n[k] ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}
    <label class="fs1"><small>News that could change an event</small><select class="inp sm" data-act-change="news-at">${[[80, 'Only urgent'], [60, 'Important and up'], [0, 'Everything']].map(([v, l]) => opt(v, l, S.newsAt === v)).join('')}</select></label>
    <h4>Connections</h4><p class="muted sm">${Object.values(S.apps).filter(v => v === 'live').length} apps connected. ${can('apps') ? 'Add or remove them in Apps.' : 'An owner or admin adds or removes them.'}</p><div class="row wrap"><button class="btn sm" data-open="apps">${ic('plug')}Open Apps</button></div>`; }
  return tabs + `<div class="stb">${b}</div>`;
}
act('st-tab', el => { D.stab = el.dataset.k; render(); });
act('theme', el => { S.theme = el.dataset.k; save(); render(); toast(`Theme: ${THEMES.find(t => t[0] === S.theme)[1]}.`); });
act('bg', el => { S.bg = el.dataset.k; save(); render(); });
act('team-add', () => { const v = D.inv; if (!v.name.trim()) { toast('Add a name first.'); return; } S.team.push({ id: nid('u'), name: v.name.trim(), title: (v.email || 'Invited').trim(), role: v.role, ws: v.role === 'client' ? [S.ws === 'hq' ? 'rivian' : S.ws] : ['hq', 'rivian', 'aston'] }); receipt('You', 'write', `Invited ${v.name.trim()} as ${ROLES[v.role][0]}`); D.inv = { name: '', email: '', role: 'team' }; save(); render(); toast('Invited. They get an email to join.'); });
act('open-models', () => { D.stab = 'models'; window.__os.openWin('settings'); render(); });
act('m-add-o', () => { D.mAdd = true; render(); });
act('live-save', () => { const url = (document.getElementById('liveurl')?.value || '').trim(); if (url && !/^https:\/\//.test(url)) { toast('Use an https:// address.'); return; } S.live = { url, on: !!url }; save(); render(); toast(url ? 'Saved. Off-script questions go to the live model first.' : 'Cleared. The scripted crew answers everything.'); });
act('live-off', () => { if (!S.live?.url) return; S.live.on = !S.live.on; save(); render(); toast(S.live.on ? 'Live model on.' : 'Live model off. The scripted crew answers everything.'); });
act('live-test', async () => { if (!S.live?.url) return; toast('Testing the live model…'); try { const r = await liveTest(S.live.url); toast('The live model answered: ' + String(r || '').slice(0, 90)); } catch (e) { toast('No answer yet (' + (e.message || 'no reply') + '). Check the address and the key on the worker.'); } });
act('m-add-x', () => { D.mAdd = false; render(); });
act('m-add', () => { const name = document.getElementById('mname')?.value.trim(); if (!name) { toast('Add the model’s name.'); return; } const m = { id: nid('m'), name, by: document.getElementById('mby').value, kind: document.getElementById('mkind').value, where: 'Cloud', note: 'Added by ' + me().name, on: true }; S.models.push(m); receipt('You', 'write', `Added the model ${name} (${m.by})`); D.mAdd = false; save(); render(); toast(`${name} added. Route a job to it above.`); });
act('team-rm', el => { const i = S.team.findIndex(u => u.id === el.dataset.id); if (i < 0 || S.team[i].role === 'owner' || S.team[i].id === S.user) { toast('You can’t remove yourself or the owner.'); return; } const x = S.team[i]; if (!confirm(`Remove ${x.name}? They lose access straight away; their past work stays in Activity.`)) return; S.team.splice(i, 1); receipt('You', 'write', `Removed ${x.name} from the team`); save(); render(); toast(`${x.name} removed.`); });
act('v-sample', async () => { const c = vcfg(); if (!c.key && natural().state !== 'ready') { toast('The voice is still installing, one time only. It speaks as soon as it’s ready.'); const t = setInterval(render, 1500); try { await prepare(); } catch (e) { toast('The voice couldn’t load on this browser.'); } clearInterval(t); render(); } speakIt('Hi, I’m your RASA crew. Ask me anything about your events, and I’ll answer out loud.', toast); });
act('v-key', () => { const c = vcfg(), k = document.getElementById('vkey')?.value.trim(); if (k) c.key = k; c.voice = document.getElementById('vvoice')?.value || c.voice; setVcfg(c); toast(c.key ? 'Saved. Answers use ElevenLabs.' : 'Saved.'); render(); });
act('v-nokey', () => { const c = vcfg(); delete c.key; setVcfg(c); toast('Key removed. Answers use the free voice.'); render(); });
Object.assign(onChange, {
  'g-above': el => { S.gate.above = +el.value; save(); render(); }, 'g-cap': el => { S.gate.cap = +el.value; save(); render(); },
  'g-alert': el => { S.gate.alert = +el.value; save(); render(); }, 'g-stop': el => { S.gate.stop = el.checked; save(); render(); },
  'team-role': el => { const x = S.team.find(u => u.id === el.dataset.id); x.role = el.value; if (el.value === 'client' && x.ws.length > 1) x.ws = [x.ws.find(w => w !== 'hq') || 'rivian']; if (el.value !== 'client') x.ws = ['hq', 'rivian', 'aston']; receipt('You', 'write', `Made ${x.name} ${ROLES[el.value][0]}`); save(); render(); },
  'v-free': el => { const c = vcfg(); c.free = el.value; setVcfg(c); prepare().catch(() => {}); render(); toast('Voice saved. Play a sample to hear it.'); },
  'v-lang': el => { const c = vcfg(); c.lang = el.value; setVcfg(c); toast('Saved. The mic listens in ' + (LANGS.find(l => l[0] === el.value)?.[1] || 'your language') + '.'); },
  'news-at': el => { S.newsAt = +el.value; save(); render(); toast(S.newsAt >= 80 ? 'You’ll hear only about urgent news.' : S.newsAt >= 60 ? 'You’ll hear about important and urgent news.' : 'You’ll hear about everything Scout finds.'); },
  route: el => { S.route[el.dataset.j] = el.value; receipt('You', 'write', `Routed “${JOBS.find(j => j[0] === el.dataset.j)[1].split(':')[0]}” to ${S.models.find(m => m.id === el.value)?.name}`); save(); render(); },
  smart: el => { S.smart = el.checked; save(); render(); },
  'v-aloud': el => { const c = vcfg(); c.aloud = el.checked; setVcfg(c); },
  'm-on': el => { const m = S.models.find(x => x.id === el.dataset.id); if (!el.checked && Object.values(S.route).includes(m.id)) { el.checked = true; toast(`${m.name} still runs a job. Route that job to another model first.`); return; } m.on = el.checked; save(); render(); },
  nt: el => { S.notify[el.dataset.k] = el.checked; save(); toast('Saved.'); },
});

