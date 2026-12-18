// More windows: Assets (every approved piece and its cuts), Events, the Work board, Team, Reports, Playbooks,
// Audience, Timeline and Usage. Brought over from Founder OS and Remoto OS, worked out from the same state as the rest,
// so a change in one window shows in all of them. Sample numbers are labelled “Sample data”.
import { S, save, nid, ev, evs, cur, mine, forEv, receipt, esc, ic, money, num, chip, bar, day, daysTo, sample, toast, act, render, avatar, appOn } from './core.js?v=16';
import { CH, AGENTS, TEAM, im } from './data.js?v=16';
import { KINDS, D, propose } from './kinds.js?v=16';
import { funnelOf } from './more.js?v=16';
import { cutsOf, cutTiles, typeOf, TYPE_NAMES, moreCuts, viewHero, css as cutCss } from '../../studio/js/adapt.js?v=26';

const open = (k, l) => `<button class="lnk" data-open="${k}">${esc(l)} ${ic('right')}</button>`;
const empty = t => `<p class="empty">${esc(t)}</p>`;
const stat = (v, l, extra = '') => `<div class="st"><b>${v}</b><small>${esc(l)}</small>${extra}</div>`;
const tabs = (act_, cur_, list) => `<div class="tabs sm">${list.map(([k, l]) => `<button class="${cur_ === k ? 'on' : ''}" data-act="${act_}" data-k="${k}">${l}</button>`).join('')}</div>`;
const short = e => (e?.name || '').split(':')[0];
const STAGE = { brief: 'Brief', plan: 'Plan', approve: 'Approve', produce: 'Produce', invite: 'Invite', live: 'Live', done: 'Wrapped' };
const stageChip = e => chip(STAGE[e.stage] || e.stage, e.stage === 'live' ? 'good' : e.stage === 'done' ? '' : e.health === 'warn' ? 'warn' : 'sky');
Object.assign(D, { aTab: 'ready', aAll: false, aType: 'all', aSel: null, aCut: '', evF: 'now', tkNew: '', aud: null, rpSel: null });

/* ================================================================== Assets: the library of finished pieces
   Like a brand hub (Frame.io, Bynder, Air): every piece RASA's team made, its versions, every cut it comes in,
   where it runs, and one tap to post it, run it as an ad, download it or ask for another cut. */
const stName = d => d.state === 'approved' ? ['Ready to use', 'good'] : d.state === 'changes' ? ['Changes asked', 'warn'] : ['In review', 'sky'];
const usedIn = d => S.posts.filter(p => p.asset === d.id);
function assets() {
  const e = cur(), all = D.aAll ? mine(S.deliveries) : forEv(S.deliveries);
  const sel = D.aSel && S.deliveries.find(d => d.id === D.aSel);
  if (sel) return assetDetail(sel);
  const byTab = all.filter(d => D.aTab === 'all' || (D.aTab === 'ready' ? d.state === 'approved' : d.state !== 'approved'));
  const types = [...new Set(all.map(d => typeOf(d.kind)))], list = byTab.filter(d => D.aType === 'all' || typeOf(d.kind) === D.aType);
  cutCss(); const n = k => all.filter(d => k === 'all' || (k === 'ready' ? d.state === 'approved' : d.state !== 'approved')).length;
  return `<div class="row wrap">${tabs('as-tab', D.aTab, [['ready', `Ready to use · ${n('ready')}`], ['review', `In review · ${n('review')}`], ['all', `All · ${n('all')}`]])}<span class="fl"></span>
  <div class="tabs sm"><button class="${D.aAll ? '' : 'on'}" data-act="as-all" data-k="">This event</button><button class="${D.aAll ? 'on' : ''}" data-act="as-all" data-k="1">All events</button></div></div>
  ${types.length > 1 ? `<div class="chips2">${[['all', 'Every type'], ...types.map(t => [t, TYPE_NAMES[t]])].map(([k, l]) => `<button class="pchip${D.aType === k ? ' on' : ''}" data-act="as-type" data-k="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
  <div class="agrid">${list.map(d => { const [l, c] = stName(d), u = usedIn(d).length; return `<button class="acard" data-act="as-open" data-id="${d.id}"><span class="aimg"><img src="${d.img}" alt="" loading="lazy">${chip(l, c)}${typeOf(d.kind) === 'video' ? '<em class="cplay big"></em>' : ''}</span>
    <b>${esc(d.title)}</b><small>${esc(d.kind)} · v${d.v}${D.aAll ? ' · ' + esc(short(ev(d.ev))) : ''}</small><small class="acuts">${ic('grid')}${cutsOf(d).length} cuts${u ? ` · in ${u} post${u === 1 ? '' : 's'}` : ''}</small></button>`; }).join('')
    || empty(D.aTab === 'ready' ? `Nothing approved yet${D.aAll ? '' : ' for ' + (e?.name || 'this event')}. Approve a delivery, or ask RASA for a piece.` : 'Nothing here.')}</div>
  <div class="row wrap" style="margin-top:12px"><button class="btn sm" data-open="creative">${ic('wand')}Ask RASA for a new piece</button>${open('deliveries', 'Deliveries to review')}${open('social', 'Social calendar')}</div>`;
}
function assetDetail(d) {
  const e = ev(d.ev), [l, c] = stName(d), u = usedIn(d), cs = forEv(S.campaigns, e).filter(x => x.state === 'live'), have = cutsOf(d).map(x => x[1]), pend = d.pend || [];
  const more = moreCuts(d), slug = d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const isVid = typeOf(d.kind) === 'video', dur = (d.kind.match(/\d+:\d+/) || [])[0];
  const view = { title: d.title, sub: `${d.kind} · v${d.v} · ${e?.name || ''}`, handle: e?.brand && e.brand !== 'rasa' ? e.brand : 'rasa.world', caption: u[0]?.caption,
    actions: d.state === 'approved' ? `<button class="btn sm pri" data-act="d-use" data-id="${d.id}">${ic('camera')}Use in a post</button><button class="btn sm" data-act="as-ad" data-id="${d.id}">${ic('chart')}Run it as an ad</button>` : `<button class="btn sm pri" data-open="deliveries">${ic('eye')}Review it in Deliveries</button>` };
  return `<div class="row"><button class="btn sm" data-act="as-back">${ic('undo')}All assets</button><span class="fl"></span>${chip(l, c)}</div>
  <div class="adet"><div class="ahero">${viewHero(d.img, d, view, { pending: pend })}</div><div class="ainfo"><h3>${esc(d.title)}</h3><p class="muted sm">${esc(d.kind)} · ${esc(e?.name || '')}</p>
    <div class="line"><span>Made by</span><b>${esc(d.by)}</b></div><div class="line"><span>Version</span><b>v${d.v}${d.state === 'approved' ? ', approved' : ''}</b></div>
    <div class="line"><span>Format</span><b>${isVid ? 'MP4, H.264' + (dur ? ' · ' + dur : '') : typeOf(d.kind) === 'deck' ? 'PDF and Keynote' : 'PNG and WebP, 4K master'}</b></div>
    <div class="line"><span>Rights</span><b>Paid and organic, until ${day(e?.date)}${e?.stage === 'done' ? ' + 90 days' : ''}</b></div></div></div>
  <h4>Cuts <small class="muted">· every size it comes in, made by RASA’s team</small></h4>${cutTiles(d.img, d, { h: 104, pending: pend, view })}
  ${pend.length ? `<div class="row wrap"><small class="muted fl">${pend.join(', ')} being made by ${esc(d.by.split(',')[0])}, due in 2 working days.</small><button class="btn sm playb" data-act="as-cutdone" data-id="${d.id}" title="Demo only: RASA’s team delivers the cut">${ic('play')}Play the delivery</button></div>` : ''}
  ${d.state === 'approved' ? `<div class="row wrap acut"><select class="inp sm" data-d="aCut" style="width:auto">${more.map(r => `<option${D.aCut === r ? ' selected' : ''}>${r}</option>`).join('')}</select><button class="btn sm" data-act="as-cut" data-id="${d.id}" ${more.length ? '' : 'disabled'}>${ic('plus')}Ask for another cut</button></div>` : ''}
  <h4>Versions</h4>${Array.from({ length: d.v }, (_, i) => d.v - i).map(v => `<div class="li"><span class="tx"><b>v${v}${v === d.v ? ' · latest' : ''}</b><small>${v === d.v ? (d.state === 'approved' ? 'Approved by you' : d.state === 'changes' ? 'You asked for changes' : 'Waiting for your review') : 'Changes asked, replaced by v' + (v + 1)}</small></span><span class="mt">${v === d.v ? esc(d.due) : ''}</span></div>`).join('')}
  <h4>Where it runs</h4>${u.map(p => `<div class="li"><span class="tx"><b>${esc(p.caption)}</b><small>${p.ch.map(c2 => CH[c2]?.[0] || c2).join(', ')} · ${day(p.at)} · ${p.state === 'posted' ? (p.reach ? num(p.reach) + ' reach' : 'Posted') : 'Scheduled'}</small></span></div>`).join('') || empty('Not in a post or ad yet.')}
  <div class="row wrap" style="margin-top:12px">${d.state === 'approved' ? `<button class="btn sm pri" data-act="d-use" data-id="${d.id}">${ic('camera')}Use in a post</button><button class="btn sm" data-act="as-ad" data-id="${d.id}">${ic('chart')}Run it as an ad</button>` : `<button class="btn sm pri" data-open="deliveries">${ic('eye')}Review it in Deliveries</button>`}
  <a class="btn sm" href="${d.img}" download="${slug}-v${d.v}">${ic('down')}Download</a>${cs.length ? `<small class="muted">${cs.length} live campaign${cs.length === 1 ? '' : 's'} for this event</small>` : ''}</div>`;
}
act('as-tab', el => { D.aTab = el.dataset.k; render(); });
act('as-all', el => { D.aAll = !!el.dataset.k; render(); });
act('as-type', el => { D.aType = el.dataset.k; render(); });
act('as-open', el => { D.aSel = el.dataset.id; D.aCut = ''; render(); });
act('as-back', () => { D.aSel = null; render(); });
// open a piece straight in the viewer (from the chat, or a notification): the Assets window shows it underneath
act('as-view', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); if (!d) return; D.aAll = true; D.aTab = 'all'; D.aSel = d.id; window.__os?.openWin('assets'); render();
  setTimeout(() => document.querySelector('.win[data-k=assets] .avhero, #wins .avhero, .avhero')?.click(), 250); });
act('as-cut', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); if (!d) return; const m = moreCuts(d), r = m.includes(D.aCut) ? D.aCut : m[0]; if (!r) return;
  (d.pend = d.pend || []).push(r); S.briefs.unshift({ id: nid('b'), ev: d.ev, type: 'Extra cut', what: `${r} cut of ${d.title}`, state: 'with' });
  receipt('You', 'write', `Asked RASA’s team for a ${r} cut of ${d.title}`, d.ev); D.aCut = ''; save(); toast(`Asked ${d.by.split(',')[0]} for a ${r} cut. It lands here in 2 working days.`); render(); });
act('as-cutdone', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); if (!d?.pend?.length) return; d.extra = [...(d.extra || []), ...d.pend]; const n = d.pend.join(', ');
  S.briefs.filter(b => b.type === 'Extra cut' && b.ev === d.ev && b.what.endsWith(d.title)).forEach(b => b.state = 'delivered'); d.pend = [];
  receipt('RASA creative team', 'write', `Delivered the ${n} cut of ${d.title}`, d.ev); save(); toast(`The ${n} cut is in. It’s with the others, ready to post.`); render(); });
act('as-ad', el => { const d = S.deliveries.find(x => x.id === el.dataset.id); if (!d) return; const e = ev(d.ev);
  propose({ cls: 'spend', ev: d.ev, agent: 'ads', title: `Run ${d.title} as an ad`, payload: [['Asset', `${d.title} v${d.v}, approved`], ['Where', 'Meta and TikTok, feed and stories cuts'], ['Audience', `${e?.city || 'Local'} lookalikes of past guests`], ['Budget', '$2,000 over 7 days']], cost: 2000, link: d.id });
  receipt('Ads', 'write', `Drafted an ad with ${d.title}`, d.ev); save(); toast('The ad is drafted. It spends money, so it waits for you in Needs you.'); window.__os?.openWin('needs'); render(); });

/* ================================================================== Events: every event at a glance */
function eventsW() {
  const list = evs(), f = D.evF, now = list.filter(e => e.stage !== 'done'), shown = (f === 'now' ? now : f === 'done' ? list.filter(e => e.stage === 'done') : list).slice().sort((a, b) => f === 'done' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  return `<div class="row wrap">${tabs('evf', f, [['now', `In motion · ${now.length}`], ['done', `Wrapped · ${list.length - now.length}`], ['all', `All · ${list.length}`]])}<span class="fl"></span>${open('timeline', 'Timeline')}</div>
  <div class="evl">${shown.map(e => { const ok = S.deliveries.filter(d => d.ev === e.id && d.state === 'approved').length, ps = S.posts.filter(p => p.ev === e.id && p.state === 'scheduled').length, nd = S.needs.filter(n => n.ev === e.id && (!n.state || n.state === 'open')).length, o = e.outcome, d = daysTo(e.date);
    return `<button class="evr${e.id === cur()?.id ? ' on' : ''}" data-ev="${e.id}"><img src="${im(e.img)}" alt="" loading="lazy"><span class="tx"><b>${esc(e.name)}</b><small>${esc(e.city || '')} · ${day(e.date)}${e.stage !== 'done' && d >= 0 ? ` · in ${d} days` : ''}</small>
      <span class="evm">${stageChip(e)}${ok ? `<em>${ok} asset${ok === 1 ? '' : 's'} ready</em>` : ''}${ps ? `<em>${ps} post${ps === 1 ? '' : 's'} scheduled</em>` : ''}${nd ? `<em class="w">${nd} need you</em>` : ''}</span></span>
      ${o ? `<span class="evo"><small>${esc(o.label)}</small><b>${num(o.now)}<small> / ${num(o.target)}</small></b>${bar(o.now / (o.target || 1))}</span>` : ''}</button>`; }).join('') || empty('No events here.')}</div>
  <p class="muted sm">Tap an event to open it. Every window follows the event you pick at the top.</p>`;
}
act('evf', el => { D.evF = el.dataset.k; render(); });

/* ================================================================== Work: the board (Remoto's Work, Founder OS tasks)
   Briefs with RASA, deliveries to review and approvals waiting come in by themselves; the team adds the rest. */
const COLS = ['To do', 'Doing', 'Waiting on you', 'Done'];
const people = () => S.team || TEAM;
function tasks() {
  if (!S.tasks) { const ps = people().filter(u => u.role !== 'client'); S.tasks = [];
    evs().filter(e => e.stage !== 'done').slice(0, 6).forEach((e, i) => [[`Confirm the venue hold for ${short(e)}`, 1], [`Send the call sheet for ${short(e)}`, 0], [`Book the photo and video crew for ${short(e)}`, i % 2 ? 3 : 1]].forEach(([t, st], k) =>
      S.tasks.push({ id: `t${e.id}-${k}`, ev: e.id, t, st, who: ps[(i + k) % ps.length]?.id, due: day(new Date(Date.parse('2026-12-17') + (i + k * 2) * 864e5).toISOString()) }))); }
  const e = cur(), mineT = S.tasks.filter(t => !D.tkAll ? t.ev === e?.id : evs().some(x => x.id === t.ev));
  const auto = [...(D.tkAll ? mine(S.briefs) : forEv(S.briefs)).filter(b => b.state !== 'delivered').map(b => ({ id: b.id, t: `${b.type}: ${b.what}`, st: 1, who: 'RASA creative', auto: 'creative', ev: b.ev })),
    ...(D.tkAll ? mine(S.deliveries) : forEv(S.deliveries)).filter(d => d.state === 'review').map(d => ({ id: d.id, t: `Review ${d.title} v${d.v}`, st: 2, who: 'You', auto: 'deliveries', ev: d.ev })),
    ...(D.tkAll ? mine(S.needs) : forEv(S.needs)).filter(n => !n.state || n.state === 'open').map(n => ({ id: n.id, t: n.title, st: 2, who: 'You', auto: 'needs', ev: n.ev }))];
  const all = [...mineT, ...auto], who = id => people().find(u => u.id === id);
  return `<div class="row wrap"><div class="tabs sm"><button class="${D.tkAll ? '' : 'on'}" data-act="tk-all" data-k="">This event</button><button class="${D.tkAll ? 'on' : ''}" data-act="tk-all" data-k="1">All events</button></div><span class="fl"></span><small class="muted">${all.filter(t => t.st < 3).length} open</small></div>
  <form class="row tkadd" data-form="tk-add"><input class="inp sm" data-d="tkNew" placeholder="Add a task for ${esc(short(e) || 'this event')}…" value="${esc(D.tkNew)}"><button class="btn sm pri" type="submit">${ic('plus')}Add</button></form>
  <div class="kb k4">${COLS.map((n, i) => { const c = all.filter(t => t.st === i); return `<div class="kc"><div class="kh"><b>${n}</b><small>${c.length}</small></div>${c.map(t => { const u = who(t.who);
    return `<div class="kcard"><b>${esc(t.t)}</b><small>${esc(u?.name || t.who || 'Unassigned')}${t.due ? ' · ' + esc(t.due) : ''}${D.tkAll ? ' · ' + esc(short(ev(t.ev))) : ''}</small>${t.auto ? `<button class="btn sm" data-${t.auto === 'needs' ? 'act="tray"' : `open="${t.auto}"`}>${t.auto === 'needs' ? 'Open Needs you' : t.auto === 'creative' ? 'See the brief' : 'Review it'}</button>` : i < 3 ? `<button class="btn sm" data-act="tk-move" data-id="${t.id}">${i === 2 ? ic('check') + 'Done' : 'Move to ' + COLS[i + 1]}</button>` : ''}</div>`; }).join('') || '<small class="muted">Nothing here.</small>'}</div>`; }).join('')}</div>`;
}
act('tm-invite', () => { D.stab = 'team'; window.__os?.openWin('settings'); render(); });
act('tk-all', el => { D.tkAll = !!el.dataset.k; render(); });
act('tk-move', el => { const t = S.tasks.find(x => x.id === el.dataset.id); if (!t || t.st >= 3) return; t.st++; receipt('You', 'write', `${t.t}: ${COLS[t.st]}`, t.ev); save(); toast(t.st === 3 ? 'Done.' : `Moved to ${COLS[t.st]}.`); render(); });
act('tk-add', () => { const e = cur(), t = D.tkNew.trim(); if (!t || !e) { toast('Say what needs doing first.'); return; } S.tasks = S.tasks || []; S.tasks.unshift({ id: nid('t'), ev: e.id, t, st: 0, who: S.user, due: 'This week' }); D.tkNew = ''; receipt('You', 'write', `Added a task: ${t}`, e.id); save(); render(); });

/* ================================================================== Team: people and the AI crew (Remoto's Org) */
function team() {
  const ps = people(), open_ = id => (S.tasks || []).filter(t => t.who === id && t.st < 3).length;
  return `<div class="sts">${stat(ps.filter(u => u.role !== 'client').length, 'RASA team')}${stat(ps.filter(u => u.role === 'client').length, 'client seats')}${stat(AGENTS.length, 'AI agents')}</div>
  <h4>People</h4><div class="tm">${ps.map(u => `<div class="tmc">${avatar(u)}<span class="tx"><b>${esc(u.name)}</b><small>${esc(u.title || '')}</small><small>${u.role === 'owner' ? 'Owner' : u.role === 'client' ? 'Client' : u.role === 'admin' ? 'Admin' : 'RASA team'} · ${u.ws.length} workspace${u.ws.length === 1 ? '' : 's'}${open_(u.id) ? ` · ${open_(u.id)} open tasks` : ''}</small></span></div>`).join('')}</div>
  <h4>AI crew</h4><div class="tm crew">${AGENTS.map(a => `<div class="tmc"><span class="av avh agi">${ic(a.icon)}</span><span class="tx"><b>${esc(a.name)}</b><small>${esc(a.does)}</small><small>${esc(a.every)} · last ran ${esc(a.last)}</small></span>${chip({ suggest: 'Suggests', draft: 'Drafts', approve: 'Asks first', auto: 'Runs alone' }[S.agents[a.id]] || S.agents[a.id], S.agents[a.id] === 'auto' ? 'good' : 'sky')}</div>`).join('')}</div>
  <div class="row wrap" style="margin-top:12px"><button class="btn sm" data-act="tm-invite">${ic('users')}Invite someone</button>${open('agents', 'What each agent may do')}${open('tasks', 'Work board')}</div>`;
}

/* ================================================================== Reports: per-event recaps, ready to send */
function reportOf(e) {
  const f = funnelOf(e), ps = S.posts.filter(p => p.ev === e.id), cs = S.campaigns.filter(c => c.ev === e.id), reach = ps.reduce((a, p) => a + (p.reach || 0), 0);
  return { e, f, posts: ps.length, reach, spend: cs.reduce((a, c) => a + c.spent, 0), conv: cs.reduce((a, c) => a + c.conv, 0), assets: S.deliveries.filter(d => d.ev === e.id && d.state === 'approved').length };
}
function reports() {
  const list = evs().slice().sort((a, b) => (a.stage === 'done') - (b.stage === 'done') || a.date.localeCompare(b.date)), sel = ev(D.rpSel) || cur();
  const r = sel && reportOf(sel), o = sel?.outcome;
  return `<div class="row wrap"><select class="inp sm" data-d="rpSel" style="width:auto">${list.map(e => `<option value="${e.id}"${e.id === sel?.id ? ' selected' : ''}>${esc(e.name)}${e.stage === 'done' ? ' · wrapped' : ''}</option>`).join('')}</select><span class="fl"></span>${sample()}</div>
  ${r ? `<div class="rpt"><small class="muted">${sel.stage === 'done' ? 'Recap' : 'Weekly report'} · ${esc(sel.name)} · ${day(sel.date)}, ${esc(sel.city || '')}</small>
  <div class="sts">${o ? stat(num(o.now) + '<small> / ' + num(o.target) + '</small>', o.label) : ''}${stat(num(r.reach), 'reach from posts')}${stat(money(r.spend), 'ad spend')}${stat(num(r.conv), 'results from ads')}</div>
  <div class="line"><span>Approved pieces</span><b>${r.assets}</b></div><div class="line"><span>Posts</span><b>${r.posts}</b></div><div class="line"><span>Site visits</span><b>${num(r.f.steps[0][1])}</b></div><div class="line"><span>${r.f.ticketed ? 'Tickets' : 'RSVPs'}</span><b>${num(r.f.steps[3][1])}</b></div>
  <p class="sm">${sel.stage === 'done' ? `${esc(short(sel))} wrapped with ${o ? num(o.now) + ' ' + esc(o.label.toLowerCase()) : 'its goal met'}. The recap carousel and aftermovie are approved and ready to post.` : `${esc(short(sel))} is in the ${STAGE[sel.stage]?.toLowerCase() || sel.stage} stage, ${daysTo(sel.date)} days out. ${o && o.target ? Math.round(o.now / o.target * 100) + '% of the goal so far.' : ''}`}</p></div>
  <div class="row wrap"><button class="btn sm pri" data-act="rp-send" data-id="${sel.id}">${ic('arrow')}Send to the client</button><button class="btn sm" data-act="rp-dl" data-id="${sel.id}">${ic('down')}Download</button>${open('dashboard', 'Dashboard')}</div>` : empty('Pick an event.')}`;
}
act('rp-send', el => { const e = ev(el.dataset.id); if (!e) return; propose({ cls: 'send', ev: e.id, agent: 'producer', title: `Send the ${e.stage === 'done' ? 'recap' : 'weekly report'} for ${short(e)}`, payload: [['To', 'The client team, by email'], ['What', `${e.stage === 'done' ? 'Recap' : 'Weekly report'}: numbers, posts, ad results`], ['From', 'RASA Studio']], link: e.id, exp: 'in 1 day' });
  save(); toast('Ready to send. It goes out after you approve it in Needs you.'); window.__os?.openWin('needs'); render(); });
act('rp-dl', el => { const e = ev(el.dataset.id); if (!e) return; const r = reportOf(e), o = e.outcome;
  const txt = `${e.name}\n${e.stage === 'done' ? 'Recap' : 'Weekly report'} · ${day(e.date)}, ${e.city || ''}\n\n${o ? `${o.label}: ${num(o.now)} of ${num(o.target)}\n` : ''}Reach from posts: ${num(r.reach)}\nAd spend: ${money(r.spend)}\nResults from ads: ${num(r.conv)}\nApproved pieces: ${r.assets}\nPosts: ${r.posts}\n\nSample data from the RASA Studio demo.\n`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = e.name.replace(/[^a-z0-9]+/gi, '-') + '-report.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Downloaded.'); });

/* ================================================================== Playbooks: the way RASA runs things, one tap to start */
const PLAYBOOKS = [
  ['launch', 'Launch in eight weeks', 'From brief to show day for a brand launch', ['Lock the venue and date', 'Brief key art and a teaser reel', 'Open RSVPs on Tabulah', 'Press and creator list', 'Run of show sign-off', 'Show-day call sheet']],
  ['presale', 'Presale push', 'Two waves, alumni first, then lookalikes', ['Alumni email and SMS (Tabulah)', 'Presale story set', 'Meta alumni campaign', 'TikTok lineup drop', 'Last-call post']],
  ['showday', 'Show day', 'Doors, check-in, live posts and the curfew', ['Crew call and radio check', 'Check-in lanes open', 'Live stories every hour', 'Curfew and load-out']],
  ['recap', 'Recap and report', 'Within 72 hours of the event', ['Aftermovie and recap carousel', 'Thank-you post', 'Client report', 'Sponsor results']],
];
function playbooks() {
  const e = cur();
  return `<p class="muted sm">How RASA runs things, saved as steps. Start one on ${esc(e?.name || 'an event')} and its steps land on the Work board, assigned and dated.</p>
  ${PLAYBOOKS.map(([id, t, d, steps]) => { const on = (S.tasks || []).some(x => x.pb === id && x.ev === e?.id); return `<div class="pb"><div class="row"><span class="tx fl"><b>${esc(t)}</b><small>${esc(d)} · ${steps.length} steps</small></span>${on ? chip('Running', 'good') : `<button class="btn sm" data-act="pb-run" data-id="${id}">${ic('play')}Start</button>`}</div><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`; }).join('')}
  <div class="row wrap">${open('tasks', 'Work board')}<button class="btn sm" data-q="Write a playbook for a VIP dinner">${ic('pen')}Ask for a new playbook</button></div>`;
}
act('pb-run', el => { const e = cur(), pb = PLAYBOOKS.find(p => p[0] === el.dataset.id); if (!e || !pb) return; const ps = people().filter(u => u.role !== 'client'); S.tasks = S.tasks || []; tasks();
  pb[3].forEach((s, i) => S.tasks.push({ id: nid('t'), ev: e.id, t: s, st: 0, who: ps[i % ps.length]?.id, due: day(new Date(Date.parse('2026-12-17') + i * 3 * 864e5).toISOString()), pb: pb[0] }));
  receipt('You', 'write', `Started the ${pb[1]} playbook on ${e.name}`, e.id); save(); toast(`${pb[3].length} steps are on the Work board.`); window.__os?.openWin('tasks'); render(); });

/* ================================================================== Audience: who comes, and how to reach them */
function audiences(e) {
  const f = funnelOf(e), base = f.steps[0][1], lux = /VIP|summit|Gala|Dinner/i.test(e.format + e.name);
  return (lux ? [['Past guests and owners', .34, 'Email and SMS on Tabulah', 'A personal invitation, a name on the list'], ['Look-alikes of past guests', .29, 'Meta and LinkedIn', 'The car, the place, the few seats'], ['Press and creators', .12, 'Direct, by the team', 'First look, early access'], ['Partners’ clients', .25, 'Partner email', 'Hosted by the brand they know']]
    : [['Alumni of past events', .31, 'Email and SMS on Tabulah', 'First access and the lineup first'], ['21–34 in ' + (e.city || 'the city'), .38, 'TikTok and Instagram', 'The lineup, the night, the friends'], ['Look-alikes of buyers', .21, 'Meta', 'Presale price, ending soon'], ['Creators and press', .1, 'Direct, by the team', 'Guest list plus one']])
    .map(([n, s, ch, msg]) => ({ n, size: Math.round(base * s * 3.2), s, ch, msg }));
}
function audience() {
  const e = cur(); if (!e) return empty('Pick an event.');
  const a = audiences(e);
  return `<div class="row wrap"><p class="muted sm fl">Who ${esc(short(e))} is for, how big each group is and what lands with them. The Ads and Social agents use these.</p>${sample()}</div>
  ${a.map(x => `<div class="aud"><div class="row"><span class="tx fl"><b>${esc(x.n)}</b><small>${num(x.size)} people · ${esc(x.ch)}</small></span><b class="pc">${Math.round(x.s * 100)}%</b></div>${bar(x.s)}<small class="muted">What lands: ${esc(x.msg)}</small>
  <div class="row"><button class="btn sm" data-q="Post the carousel for ${esc(x.n.toLowerCase())}">${ic('camera')}Post for them</button><button class="btn sm" data-q="Raise the best ad by $2K">${ic('chart')}Put more budget here</button></div></div>`).join('')}
  ${open('funnel', 'See the funnel')}`;
}

/* ================================================================== Timeline: every event on one line (the roadmap) */
function timeline() {
  const list = evs().filter(e => e.stage !== 'done').sort((a, b) => a.date.localeCompare(b.date)), t0 = Date.parse('2026-12-01'), t1 = Date.parse('2027-10-01'), span = t1 - t0;
  // the track keeps the right 16% free for the show-day date, so nothing runs off the edge
  const x = iso => Math.max(0, Math.min(100, (Date.parse(iso) - t0) / span * 100)) * .84, months = Array.from({ length: 10 }, (_, i) => new Date(2026, 11 + i, 1));
  const today = x('2026-12-16');
  return `<p class="muted sm">Every event in motion, from planning to show day. Tap one to open it.</p>
  <div class="tl"><div class="tlm">${months.map(m => `<span style="left:${x(m.toISOString())}%">${m.toLocaleDateString('en-US', { month: 'short' })}</span>`).join('')}</div>
  ${list.map(e => { const start = new Date(Date.parse(e.date) - 70 * 864e5).toISOString(), a = x(start), b = x(e.date); return `<button class="tlr" data-ev="${e.id}"><small>${esc(e.name)}</small><span class="tlb" style="left:${a}%;width:${Math.max(2, b - a)}%;--c:${e.health === 'warn' ? '#ffb86b' : e.stage === 'live' ? '#7ee2a8' : '#a99bff'}"><i></i></span><em style="left:${b}%">${day(e.date)}</em></button>`; }).join('')}
  <i class="tln" style="left:${today}%"><b>Today</b></i></div>
  <div class="row wrap">${open('calendar', 'Calendar')}${open('events', 'All events')}</div>`;
}

/* ================================================================== Usage: what the AI crew costs (staff only) */
function usage() {
  const runs = AGENTS.map((a, i) => { const n = 40 + ((i * 37) % 90) + S.receipts.filter(r => r.who === a.name).length, tok = n * (a.id === 'brain' || a.id === 'producer' ? 5200 : 2100); return { a, n, tok, cost: tok / 1e6 * (a.id === 'social' || a.id === 'ads' || a.id === 'scout' ? 1 : 6) }; });
  const total = runs.reduce((s, r) => s + r.cost, 0), cap = 400;
  return `<div class="row wrap"><p class="muted sm fl">What the AI crew used this month, by agent. Staff only.</p>${sample()}</div>
  <div class="sts">${stat(money(total), 'this month')}${stat(num(runs.reduce((s, r) => s + r.n, 0)), 'runs')}${(t => stat(t >= 1e6 ? (t / 1e6).toFixed(1) + 'M' : num(Math.round(t / 1000)) + 'K', 'tokens'))(runs.reduce((s, r) => s + r.tok, 0))}</div>
  <div class="line"><span>Monthly AI limit</span><b>${money(total)} of ${money(cap)}</b></div>${bar(total / cap)}
  <h4>By agent</h4>${runs.sort((a, b) => b.cost - a.cost).map(r => `<div class="line"><span>${esc(r.a.name)} <small class="muted">· ${num(r.n)} runs</small></span><b>$${r.cost.toFixed(2)}</b></div>${bar(r.cost / runs[0].cost)}`).join('')}
  <div class="row wrap" style="margin-top:12px">${open('settings', 'Models and limits in Settings')}</div>`;
}

Object.assign(KINDS, {
  assets: { t: 'Assets', i: 'img', w: 720, h: 660, body: assets, sub: true },
  events: { t: 'Events', i: 'cal', w: 640, h: 620, body: eventsW },
  tasks: { t: 'Work board', i: 'kanban', w: 860, h: 600, body: tasks, sub: true },
  team: { t: 'Team', i: 'users', w: 520, h: 620, body: team },
  reports: { t: 'Reports', i: 'file', w: 520, h: 600, body: reports },
  playbooks: { t: 'Playbooks', i: 'book', w: 520, h: 640, body: playbooks, sub: true },
  audience: { t: 'Audience', i: 'target', w: 500, h: 600, body: audience, sub: true },
  timeline: { t: 'Timeline', i: 'flag', w: 760, h: 520, body: timeline },
  usage: { t: 'AI usage', i: 'gauge', w: 460, h: 560, body: usage },
});

/* ================================================================== Updates: every kind of notification, next to Needs you
   Needs you is what waits for your OK; Updates is what happened: deliveries, comments, mentions, spend alerts, sales
   milestones, news, agents that finished, deadlines, sponsors, reports. Each one opens where it happened. */
const NOTES = [
  ['delivery', 'eye', 'Delivery', 'Ana Ruiz delivered Launch teaser reel v2 for your review', 'e1', 'data-open="deliveries"', '12 min'],
  ['mention', 'msg', 'Mention', 'Sam Okafor: “@Ahmad can we move the carousel to Friday, 5 pm?”', 'e1', 'data-open="social"', '34 min'],
  ['spend', 'alert', 'Spend alert', 'Ads reached 69% of this month’s cap: $41.2K of $60K', null, 'data-open="ads"', '1 h'],
  ['sales', 'ticket', 'Sales milestone', 'Pier Play passed 3,400 tickets: 68% of the goal, 25 weeks out', 'e2', 'data-open="sales"', '2 h'],
  ['agent', 'crew', 'Agent finished', 'Social drafted a reply to Motor Trend on LinkedIn. It waits for you in Needs you', 'e1', 'data-act="tray-needs"', '2 h'],
  ['news', 'globe', 'News', 'Scout: heavy rain forecast for the Bay Area, Dec 19–21. Producer drafted a rain plan for the outdoor walk', 'e5', 'data-open="news"', '3 h'],
  ['client', 'users', 'Client comment', 'Marcus Lee (Rivian) on Key art: “Can the R2 sit higher in frame?”', 'e1', 'data-open="assets"', '4 h'],
  ['deadline', 'clock', 'Deadline', 'Run of show sign-off for Rivian R2 Launch Night is due Jan 12', 'e1', 'data-open="run"', '5 h'],
  ['sponsor', 'star', 'Sponsor', 'Liquid Death moved to Proposal for Pier Play: $25K', 'e2', 'data-open="sponsors"', 'Yesterday'],
  ['guests', 'ticket', 'From Tabulah', 'Ophelia: 112 invite requests since yesterday’s Vantage invitation', 'e4', 'data-open="sales"', 'Yesterday'],
  ['budget', 'cash', 'Budget', 'Delta One Lounge Night production is 12% over its line. Producer suggests a smaller stage', 'e3', 'data-open="budget"', 'Yesterday'],
  ['report', 'file', 'Report ready', 'The Thrill City 2026 recap is ready to send to the client', 'e6', 'data-open="reports"', 'Mon'],
  ['summary', 'home', 'Morning summary', '5 things need you, 6 posts go out today, ad spend on pace', null, 'data-open="today"', 'Mon 8:00'],
];
export function notes() {
  S.read = S.read || [];
  const live = S.receipts.filter(r => r.who !== 'You' && /^Today/.test(r.t)).slice(0, 5).map((r, i) => ['live' + i + r.what.length, 'spark', r.who, r.what, r.ev, r.ev ? `data-ev="${r.ev}"` : 'data-open="activity"', r.t]);
  const ids = new Set(evs().map(e => e.id));
  return [...live, ...NOTES.map(n => [n[0], ...n.slice(1)])].filter(n => !n[4] || ids.has(n[4]));
}
export const unread = () => notes().filter(n => !S.read.includes(n[0])).length;
export function notesHtml() {
  const list = notes();
  return `<div class="row" style="margin-bottom:8px"><small class="muted fl">${list.length} updates</small>${unread() ? '<button class="lnk" data-act="nt-read">Mark all read</button>' : ''}</div>` + list.map(([id, i, type, t, e, link, when]) => `<button class="nt${S.read.includes(id) ? '' : ' new'}" ${link} data-nt="${esc(id)}"><span class="nti">${ic(i)}</span><span class="tx"><small>${esc(type)}${e ? ' · ' + esc(short(ev(e))) : ''}</small><b>${esc(t)}</b></span><time>${esc(when)}</time></button>`).join('');
}
act('nt-read', () => { S.read = [...new Set([...(S.read || []), ...notes().map(n => n[0])])]; save(); render(); });
document.addEventListener('click', e => { const n = e.target.closest('[data-nt]'); if (!n) return; S.read = S.read || []; if (!S.read.includes(n.dataset.nt)) { S.read.push(n.dataset.nt); save(); } if (!n.dataset.act) document.documentElement.classList.remove("tray-on"); }, true);
