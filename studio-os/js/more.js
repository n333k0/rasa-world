// More windows: Funnel, Sponsors, Finance, Goals and Calendar.
// Sample numbers for the demo, worked out from each event so they stay consistent; the live product reads Tabulah, the ad
// platforms and the site. Everything here is labelled “Sample data”.
import { S, save, ev, evs, cur, mine, forEv, receipt, esc, ic, money, num, chip, bar, sample, toast, act, render } from './core.js?v=16';
import { budgetLines } from './data.js?v=16';
import { KINDS, D, propose } from './kinds.js?v=16';

const open = (k, l) => `<button class="lnk" data-open="${k}">${esc(l)} ${ic('right')}</button>`;
const empty = t => `<p class="empty">${esc(t)}</p>`;
const stat = (v, l, extra = '') => `<div class="st"><b>${v}</b><small>${esc(l)}</small>${extra}</div>`;
const pct = (v, d = 1) => (v * 100).toFixed(v < .1 ? d : 0) + '%';
// the same event always gets the same sample numbers
const seed = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };
const PRICE = { Festival: 95, 'Ticketed event': 65, Landmark: 180 };
const PROG = { plan: .06, brief: .04, invite: .38, produce: .56, live: .96, done: 1 };

/* ================================================================== the funnel model */
const BENCH = [.09, .27, .4];
export function funnelOf(e) {
  const r = seed(e.id), ticketed = !!PRICE[e.format], cap = e.guests || e.outcome?.target || 300;
  const conf = Math.max(4, Math.round(e.sold ?? cap * (PROG[e.stage] ?? .3)));
  const rates = BENCH.map(b => b * (.82 + r() * .4)); rates[Math.floor(r() * 3)] *= .7; // one step leaks more than the rest
  const signups = Math.round(conf / rates[2]), visits = Math.round(signups / rates[1]), reach = Math.round(visits / rates[0]);
  const checked = e.stage === 'done' ? Math.round(conf * (.86 + r() * .08)) : e.stage === 'live' ? Math.round(conf * .62) : null;
  const steps = [['Reached', reach, 'Saw a post, an ad or a story'], ['Site visits', visits, 'Opened the event page'], [ticketed ? 'Pre-sale sign-ups' : 'RSVP requests', signups, ticketed ? 'Left an email for the pre-sale' : 'Asked for an invite'], [ticketed ? 'Tickets' : 'Confirmed guests', conf, ticketed ? 'Bought on Tabulah' : 'Approved and confirmed'], ['Checked in', checked, 'Scanned at the door']];
  const conv = steps.map((s, i) => i && s[1] != null && steps[i - 1][1] ? s[1] / steps[i - 1][1] : null);
  let leak = 1, worst = Infinity; for (let i = 1; i < 4; i++) { const g = conv[i] / BENCH[i - 1]; if (g < worst) { worst = g; leak = i; } }
  const split = [['Meta ads', .22 + r() * .14], ['TikTok ads', .14 + r() * .14], ['Organic social', .2 + r() * .14], ['Email and CRM', .08 + r() * .08], ['Press and partners', .05 + r() * .08]];
  const tot = split.reduce((a, x) => a + x[1], 0); split.forEach(x => (x[1] /= tot));
  const trend = Array.from({ length: 9 }, (_, i) => Math.pow((i + 1) / 9, 1.4) * (.85 + r() * .3));
  const heat = [['Site visits', [.46, .28, .16, .1]], [steps[2][0], [.52, .27, .13, .08]], [steps[3][0] === 'Tickets' ? 'Cart, not paid' : 'Invited, no reply', [.4, .33, .17, .1]]].map(([l, w]) => [l, w.map(x => Math.round(x * (.8 + r() * .4) * (l === 'Site visits' ? visits - signups : signups - conf) / 3))]);
  return { steps, conv, leak, gap: worst, split, trend, heat, ticketed, price: PRICE[e.format] || 0, stalled: Math.max(0, signups - conf), cold: heat[1][1][1] + heat[0][1][1] };
}

/* ================================================================== Funnel */
D.fTab = D.fTab || 'over';
const SPLIT_C = ['var(--acc)', '#8fd3ff', '#ffb3d9', '#9be7c4', '#ffd29a'];
function funnel() {
  const e = cur(); if (!e) return empty('Pick an event.');
  const f = funnelOf(e), t = D.fTab, last = f.steps[3][1], conv = last / f.steps[0][1];
  const tabs = `<div class="row wrap"><div class="tabs sm">${[['over', 'Overview'], ['attr', 'Content to guests'], ['jour', 'Journeys']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="fn-tab" data-k="${k}">${l}</button>`).join('')}</div><span class="fl"></span>${sample()}</div>`;
  if (t === 'attr') return tabs + attribution(e, f);
  if (t === 'jour') return tabs + journeys(e, f);
  const mx = f.steps[0][1], L = f.steps[f.leak], P = f.steps[f.leak - 1];
  return `${tabs}
  <div class="fnl-top"><div><b class="fnl-big">${pct(conv, 2)}</b><small>of everyone reached became ${f.ticketed ? 'a ticket' : 'a confirmed guest'}</small></div>
  <p class="fnl-leak">${ic('alert')}<span><b>Biggest leak: ${esc(P[0].toLowerCase())} → ${esc(L[0].toLowerCase())}.</b> ${pct(f.conv[f.leak])} move on; events like this keep about ${pct(BENCH[f.leak - 1])}. Fixing it is worth about <b>${num(Math.round(P[1] * (BENCH[f.leak - 1] - f.conv[f.leak]) * (f.leak < 3 ? f.conv[3] * (f.leak < 2 ? f.conv[2] : 1) : 1)))}</b> more ${f.ticketed ? 'tickets' : 'guests'}.</span></p></div>
  <div class="fnl">${f.steps.map(([l, v, d], i) => `<button class="fnl-r${i === f.leak ? ' leak' : ''}" data-act="fn-tab" data-k="jour" title="${esc(d)}"><span class="fnl-l"><b>${esc(l)}</b><small>${esc(d)}</small></span><span class="fnl-b"><i style="width:${v == null ? 0 : Math.max(2, Math.sqrt(v / mx) * 100).toFixed(1)}%"></i></span><span class="fnl-n"><b>${v == null ? '—' : num(v)}</b><small>${v == null ? (e.stage === 'done' ? '' : 'on the night') : i ? pct(f.conv[i]) + ' of the step before' : 'people'}</small></span></button>`).join('')}</div>
  <div class="fnl-acts">
    <div class="fnl-a push"><small class="mono">Push now</small><b>${num(f.stalled)} ${f.ticketed ? 'signed up, no ticket yet' : 'asked, not confirmed yet'}</b><p>A reminder with the line-up and a deadline usually moves 8 to 12% of them.</p><button class="btn sm go" data-act="fn-push">${ic('msg')}Draft the reminder</button></div>
    <div class="fnl-a save"><small class="mono">Save now</small><b>${num(f.cold)} going cold, quiet 8 to 21 days</b><p>Retarget them before they forget: a short ad to people who visited or signed up.</p><button class="btn sm" data-act="fn-save">${ic('chart')}Retarget them, $1.5K</button></div>
  </div>
  <h4>Where they came from</h4>
  <div class="fnl-split">${f.split.map(([l, v], i) => `<i style="width:${(v * 100).toFixed(1)}%;background:${SPLIT_C[i]}" title="${esc(l)} ${pct(v)}"></i>`).join('')}</div>
  <div class="fnl-key">${f.split.map(([l, v], i) => `<span><i style="background:${SPLIT_C[i]}"></i>${esc(l)} <b>${pct(v)}</b></span>`).join('')}</div>
  <div class="sts">${stat(num(f.steps[1][1] - f.steps[2][1]), 'visited, didn’t sign up')}${stat(num(f.stalled), 'stalled before the end')}${stat(Math.round(6 + seed(e.id + 'd')() * 9) + ' days', 'median, first touch to yes')}</div>
  <h4>${f.ticketed ? 'Tickets' : 'Confirmed guests'} by week</h4>
  <svg class="spark" viewBox="0 0 360 70" preserveAspectRatio="none"><polyline points="${f.trend.map((v, i) => `${(i / 8 * 360).toFixed(1)},${(70 - v / Math.max(...f.trend) * 62).toFixed(1)}`).join(' ')}" fill="none" stroke="url(#holoS)" stroke-width="2"/></svg>
  <h4>Going cold</h4><p class="muted sm">People stuck at a step, by how long they’ve been quiet. The darker the cell, the more people.</p>
  <div class="heat"><span></span>${['0–7 days', '8–21', '22–45', '46–90'].map(x => `<small>${x}</small>`).join('')}${f.heat.map(([l, row]) => { const m = Math.max(...f.heat.flatMap(h => h[1])) || 1; return `<small class="hl">${esc(l)}</small>${row.map(v => `<b style="--a:${(.08 + v / m * .72).toFixed(2)}">${num(v)}</b>`).join('')}`; }).join('')}</div>
  <div class="row wrap" style="margin-top:14px">${open('ads', 'Ads')}${open('social', 'Social')}${open('sales', 'On Tabulah')}</div>`;
}
function attribution(e, f) {
  const posts = forEv(S.posts).filter(p => p.state === 'posted'), camps = forEv(S.campaigns);
  const rows = [...camps.map(c => ({ n: c.name, k: c.ch === 'tta' ? 'TikTok ads' : 'Meta ads', w: Math.max(.08, c.spent / 20000) })), ...posts.map(p => ({ n: (p.caption || '').slice(0, 42) + ((p.caption || '').length > 42 ? '…' : ''), k: 'Post', w: (p.reach || 20000) / 90000 })), { n: 'Newsletter and CRM', k: 'Email', w: .3 }, { n: 'Press and partner posts', k: 'Earned', w: .22 }];
  const tw = rows.reduce((a, x) => a + x.w, 0), r = seed(e.id + 'a');
  const out = rows.map(x => { const sh = x.w / tw, cl = Math.round(f.steps[1][1] * sh * (1.25 + r() * .3)), vi = Math.round(f.steps[1][1] * sh), su = Math.round(f.steps[2][1] * sh * (.7 + r() * .6)), cf = Math.round(f.steps[3][1] * sh * (.7 + r() * .6)); return { ...x, cl, vi, su, cf }; }).sort((a, b) => b.cf - a.cf);
  return `<p class="muted sm" style="margin-top:10px">Each post, ad and email, followed from the click to the ${f.ticketed ? 'ticket' : 'confirmed guest'}. The top line is what to do more of.</p>
  <div class="acc dt"><table><thead><tr><th>Source</th><th>Clicks</th><th>Visits</th><th>Sign-ups</th><th>${f.ticketed ? 'Tickets' : 'Guests'}</th>${f.ticketed ? '<th>Revenue</th>' : ''}</tr></thead><tbody>${out.map(x => `<tr><td><b>${esc(x.n)}</b><small>${esc(x.k)}</small></td><td>${num(x.cl)}</td><td>${num(x.vi)}</td><td>${num(x.su)}</td><td><b>${num(x.cf)}</b></td>${f.ticketed ? `<td>${money(x.cf * f.price)}</td>` : ''}</tr>`).join('')}</tbody></table></div>
  <p class="fnl-leak" style="margin-top:12px">${ic('spark')}<span><b>Do more of: ${esc(out[0].n)}.</b> It brought the most ${f.ticketed ? 'tickets' : 'guests'} per click. Ask the Conductor to brief another one like it.</span></p>
  <div class="row wrap"><button class="btn sm" data-q="Brief RASA's team on another piece like ${esc(out[0].n)}">${ic('wand')}Brief another like it</button></div>`;
}
const PEOPLE = [['Maya Torres', 'TikTok ad', 3], ['Jon Bell', 'Instagram post', 9], ['Priya Shah', 'Newsletter', 2], ['Leo Park', 'Meta ad', 14], ['Ama Mensah', 'Partner post', 5], ['Sam Ortiz', 'TikTok ad', 21], ['Nora Klein', 'Press', 7]];
function journeys(e, f) {
  const r = seed(e.id + 'j');
  return `<p class="muted sm" style="margin-top:10px">A few real paths, step by step. Names are samples; the live product shows people who opted in.</p>
  ${PEOPLE.map(([n, src, d]) => { const k = Math.min(4, 1 + Math.floor(r() * 4)), path = ['Saw it on ' + src, 'Visited the page', f.steps[2][0].replace(/s$/, ''), f.ticketed ? 'Bought a ticket' : 'Confirmed'].slice(0, k); const st = k >= 4 ? ['Converted', 'good'] : d > 12 ? ['Going cold', 'warn'] : ['In progress', '']; return `<div class="jr"><span class="av">${esc(n.split(' ').map(x => x[0]).join(''))}</span><span class="tx"><b>${esc(n)}</b><small>${path.map(esc).join(' → ')} · ${d} days</small></span>${chip(st[0], st[1])}</div>`; }).join('')}`;
}
act('fn-tab', el => { D.fTab = el.dataset.k; render(); });
act('fn-push', () => { const e = cur(), f = funnelOf(e); propose({ cls: 'send', ev: e.id, agent: 'social', title: `Reminder to ${num(f.stalled)} people who ${f.ticketed ? 'signed up' : 'asked'} for ${e.name}`, payload: [['To', `${num(f.stalled)} ${f.ticketed ? 'pre-sale sign-ups with no ticket' : 'RSVP requests not confirmed'}`], ['Sent by', 'Tabulah, by email and text'], ['Message', `${e.name}: places are going. ${f.ticketed ? 'Your pre-sale link' : 'Confirm your place'} closes Friday.`]] }); receipt('Conductor', 'write', `Drafted a reminder for ${e.name}`, e.id); save(); toast('Drafted. It waits in Needs you until you approve it.'); render(); });
act('fn-save', () => { const e = cur(), f = funnelOf(e); propose({ cls: 'spend', ev: e.id, agent: 'ads', title: `Retarget ${num(f.cold)} people going cold · ${e.name}`, cost: 1500, payload: [['Audience', `${num(f.cold)} who visited or signed up, quiet 8 to 21 days`], ['Channels', 'Meta and TikTok'], ['Budget', '$1.5K over 7 days']] }); receipt('Conductor', 'write', `Proposed a retargeting ad for ${e.name}`, e.id); save(); toast('Proposed. Spend waits in Needs you.'); render(); });

/* ================================================================== Sponsors: the pipeline */
export const SSTAGES = ['Prospect', 'Deck sent', 'Call', 'Proposal', 'Signed'], ODDS = [.1, .25, .4, .6, 1];
const SPONS0 = [
  ['Nomad', 'e2', 'Presenting partner', 100000, 4, 'Activation plan due Jan 9'], ['Rivian', 'e2', 'Brand village', 40000, 4, 'Logo files received'],
  ['Liquid Death', 'e2', 'Bar partner', 25000, 3, 'Waiting on their legal'], ['Oura', 'e2', 'Wellness zone', 20000, 2, 'Call Thu 2pm'],
  ['Spotify', 'e2', 'Stage partner', 60000, 1, 'Follow up Monday'], ['Polestar', 'e2', 'Test-drive lane', 35000, 0, 'Warm intro via Rivian'],
  ['Erewhon', 'e1', 'Food partner', 18000, 3, 'Menu tasting Jan 6'], ['Leica', 'e1', 'Photo booth', 12000, 1, 'Deck opened twice'],
  ['Aesop', 'e3', 'Amenity partner', 15000, 2, 'Samples on the way'], ['Dom Pérignon', 'e3', 'Champagne partner', 30000, 0, 'Researching'],
].map(([brand, ev, tier, val, st, next], i) => ({ id: 'sp' + i, brand, ev, tier, val, st, next }));
export const spons = () => (S.spons ||= JSON.parse(JSON.stringify(SPONS0)));
D.spAll = D.spAll ?? true;
function sponsors() {
  const e = cur(), all = mine(spons()), list = D.spAll ? all : all.filter(s => s.ev === e?.id);
  const pipe = list.filter(s => s.st < 4).reduce((a, s) => a + s.val, 0), wt = list.filter(s => s.st < 4).reduce((a, s) => a + s.val * ODDS[s.st], 0), won = list.filter(s => s.st === 4).reduce((a, s) => a + s.val, 0);
  return `<div class="row wrap"><div class="tabs sm"><button class="${D.spAll ? '' : 'on'}" data-act="sp-all" data-v="0">This event</button><button class="${D.spAll ? 'on' : ''}" data-act="sp-all" data-v="1">All events</button></div><span class="fl"></span>${sample()}</div>
  <div class="sts">${stat(money(won), 'signed')}${stat(money(pipe), 'in the pipeline')}${stat(money(Math.round(wt)), 'likely, weighted')}</div>
  <div class="kb">${SSTAGES.map((n, i) => { const c = list.filter(s => s.st === i); return `<div class="kc"><div class="kh"><b>${n}</b><small>${c.length} · ${money(c.reduce((a, s) => a + s.val, 0))}</small></div>${c.map(s => `<div class="kcard"><b>${esc(s.brand)}</b><small>${esc(s.tier)}${D.spAll ? ' · ' + esc(ev(s.ev)?.name.split(':')[0] || '') : ''}</small><div class="line"><span>${esc(s.next)}</span><b>${money(s.val)}</b></div>${i < 4 ? `<button class="btn sm" data-act="sp-move" data-id="${s.id}">Move to ${SSTAGES[i + 1]} ${ic('right')}</button>` : chip('Signed', 'good')}</div>`).join('') || `<p class="empty sm">None</p>`}</div>`; }).join('')}</div>
  <div class="row wrap" style="margin-top:12px"><button class="btn sm" data-q="Draft a sponsorship deck for ${esc(e?.name || 'this event')}">${ic('file')}Draft a sponsor deck</button>${open('finance', 'Finance')}</div>`;
}
act('sp-all', el => { D.spAll = el.dataset.v === '1'; render(); });
act('sp-move', el => { const s = spons().find(x => x.id === el.dataset.id); if (!s || s.st >= 4) return; s.st++; s.next = s.st === 4 ? 'Contract signed' : ['', 'Deck sent today', 'Call booked', 'Proposal sent today'][s.st]; receipt('You', 'write', `${s.brand} moved to ${SSTAGES[s.st]}`, s.ev); save(); toast(s.st === 4 ? `${s.brand} signed: ${money(s.val)} added to ${ev(s.ev)?.name || 'the event'}.` : `${s.brand} is at ${SSTAGES[s.st]}.`); render(); });

/* ================================================================== Finance: profit and loss per event */
export function pnl(e) {
  const f = funnelOf(e), sp = mine(spons()).filter(s => s.ev === e.id && s.st === 4).reduce((a, s) => a + s.val, 0);
  const own = e.client === 'hq' || e.model === 'RASA original';
  // costs are the event's budget lines (the same ones Budget shows); a client event's fee carries RASA's 22% margin on top
  const rev = own ? [['Tickets on Tabulah', f.steps[3][1] * f.price], ['Sponsorships signed', sp], ['Bar and merch', Math.round(f.steps[3][1] * (f.price ? 22 : 0))]] : [['Client fee, all in', Math.round(e.budget / .78 / 1000) * 1000], ['Sponsorships signed', sp]];
  const cost = budgetLines(e);
  const R = rev.reduce((a, x) => a + x[1], 0), Cp = cost.reduce((a, x) => a + x[1], 0);
  return { own, rev, cost, R, Cp, M: R - Cp };
}
function finance() {
  const e = cur(); if (!e) return empty('Pick an event.');
  const p = pnl(e), list = evs();
  return `<div class="row wrap"><b class="fl">${esc(e.name)}</b>${sample()}</div>
  <div class="sts">${stat(money(p.R), 'revenue, expected')}${stat(money(p.Cp), 'costs, planned')}${stat(p.R ? Math.round(p.M / p.R * 100) + '%' : '—', 'margin', `<small class="${p.M < 0 ? 'w' : ''}">${money(p.M)}</small>`)}</div>
  <h4>Revenue</h4>${p.rev.filter(x => x[1]).map(([l, v]) => `<div class="line"><span>${esc(l)}</span><b>${money(v)}</b></div>`).join('') || empty('No revenue booked yet.')}
  <h4>Costs, planned and spent</h4>${p.cost.map(([l, plan, sp]) => `<div class="line"><span>${esc(l)}</span><b>${money(sp)} <small class="muted">of ${money(plan)}</small></b></div>${bar(sp / (plan || 1), sp > plan * .9 ? 'warn' : '')}`).join('')}
  <h4>Every event</h4><div class="acc dt"><table><thead><tr><th>Event</th><th>Revenue</th><th>Costs</th><th>Margin</th></tr></thead><tbody>${list.map(x => { const q = pnl(x); return `<tr data-ev="${x.id}"><td><b>${esc(x.name)}</b><small>${q.own ? 'RASA original' : 'Client event'}</small></td><td>${money(q.R)}</td><td>${money(q.Cp)}</td><td><b class="${q.M < 0 ? 'w' : ''}">${q.R ? Math.round(q.M / q.R * 100) + '%' : '—'}</b></td></tr>`; }).join('')}</tbody></table></div>
  <div class="row wrap" style="margin-top:12px">${open('budget', 'Budget')}${open('sponsors', 'Sponsors')}${open('sales', 'On Tabulah')}</div>`;
}

/* ================================================================== Goals */
const GOALS0 = [['Deliver 4 events this quarter', 2, 4, ''], ['Sponsorship signed', 140000, 300000, '$'], ['Cost per guest under $700', 640, 700, '$', true], ['Guests who come back', 31, 35, '%'], ['Press pieces', 18, 30, '']];
const goals = () => (S.goals ||= GOALS0.map(([t, now, target, u, under], i) => ({ id: 'g' + i, t, now, target, u, under })));
const gv = (g, v) => g.u === '$' ? money(v) : g.u === '%' ? v + '%' : num(v);
function goalsW() {
  const list = evs().filter(e => e.outcome && e.stage !== 'done');
  return `<div class="row wrap"><b class="fl">This quarter</b>${sample()}</div>
  ${goals().map(g => { const p = g.under ? (g.now <= g.target ? 1 : g.target / g.now) : g.now / g.target, ok = g.under ? g.now <= g.target : p >= .6; return `<div class="gl-r"><div class="line"><span>${esc(g.t)}</span><b>${gv(g, g.now)} <small class="muted">${g.under ? 'limit' : 'of'} ${gv(g, g.target)}</small></b></div>${bar(p, ok ? '' : 'warn')}<div class="row">${chip(ok ? 'On track' : 'Behind', ok ? 'good' : 'warn')}<span class="fl"></span>${g.mine ? `<button class="btn sm" data-act="gl-del" data-id="${g.id}">${ic('trash')}Remove</button>` : ''}</div></div>`; }).join('')}
  <form class="gl-add" data-form="gl-add"><input data-d="goal" placeholder="Add a goal, e.g. 500 sign-ups by Jan 31" value="${esc(D.goal || '')}" aria-label="New goal"><button class="btn sm" type="submit">${ic('plus')}Add</button></form>
  <h4>Each event’s outcome</h4>${list.map(e => { const o = e.outcome, p = o.target ? o.now / o.target : 0; return `<button class="li" data-ev="${e.id}"><span class="tx"><b>${esc(e.name)}</b><small>${esc(o.label)}: ${num(o.now)} of ${num(o.target)}</small>${bar(p)}</span></button>`; }).join('') || empty('No events in motion.')}
  <div class="row wrap" style="margin-top:12px">${open('dashboard', 'Dashboard')}${open('funnel', 'Funnel')}</div>`;
}
act('gl-del', el => { S.goals = goals().filter(g => g.id !== el.dataset.id); save(); render(); });
act('gl-add', f => { const t = f.querySelector('input').value.trim(); if (!t) return;
  const m = t.match(/([\d][\d,.]*)\s*(k|m)?\b/i), n = m ? +m[1].replace(/,/g, '') * ({ k: 1e3, m: 1e6 }[(m[2] || '').toLowerCase()] || 1) : 0;
  goals().push({ id: 'g' + Date.now(), t, now: 0, target: n || 1, u: /\$/.test(t) ? '$' : /%/.test(t) ? '%' : '', mine: true }); D.goal = ''; receipt('You', 'write', 'Added a goal: ' + t); save(); toast('Goal added. It updates as the numbers come in.'); render(); });

/* ================================================================== Calendar: posts, deliveries and events, two weeks */
const TODAY = new Date('2026-12-16T12:00');
const dkey = d => d.toISOString().slice(0, 10);
D.calOff = D.calOff || 0;
function calendar() {
  const start = new Date(TODAY); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + D.calOff * 14);
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const items = {}; const add = (k, x) => (items[k] ||= []).push(x);
  const clip = (s, n = 64) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
  mine(S.posts).forEach(p => add(p.at.slice(0, 10), { t: clip(p.caption || 'Post'), k: p.state === 'posted' ? 'Posted' : p.state === 'scheduled' ? 'Scheduled post' : 'Draft post', c: p.state === 'posted' ? 'good' : '', o: 'social', time: p.at.slice(11, 16) }));
  evs().forEach(e => { add(e.date, { t: e.name, k: e.end ? 'Opening night' : 'Event day', c: 'ev', o: 'event', ev: e.id });
    // a run of nights shows on every day it's on
    if (e.end) for (let d = new Date(e.date + 'T12:00'); dkey(d) < e.end;) { d.setDate(d.getDate() + 1); const k = dkey(d); if (k >= dkey(days[0]) && k <= dkey(days[13])) add(k, { t: e.name, k: k === e.end ? 'Closing night' : 'On tonight', c: 'ev', o: 'event', ev: e.id }); }
    // deadlines on the event's road: its next milestone, when it has a date
    const nx = (e.next || '').match(/^(.*) · ([A-Z][a-z]{2}) (\d{1,2})$/); if (nx) { const y = new Date(`${nx[2]} ${nx[3]}, ${TODAY.getFullYear()} 12:00`); if (y < TODAY) y.setFullYear(y.getFullYear() + 1); add(dkey(y), { t: `${nx[1]}: ${e.name}`, k: 'Deadline', c: 'warn', o: 'event', ev: e.id }); } });
  mine(S.deliveries || []).filter(d => d.state === 'review').forEach((d, i) => add(dkey(new Date(TODAY.getTime() + (i % 4 + 1) * 864e5)), { t: d.title || 'Delivery', k: 'Review due', c: 'warn', o: 'deliveries' }));
  mine(S.campaigns || []).filter(c => c.state === 'live').forEach((c, i) => add(dkey(new Date(TODAY.getTime() + (i % 5 + 3) * 864e5)), { t: c.name, k: 'Ad check-in', c: '', o: 'ads' }));
  const label = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return `<div class="row wrap"><button class="btn sm" data-act="cal-go" data-v="-1" aria-label="Earlier"><span class="flip">${ic('right')}</span></button><b class="fl">${label(days[0])} to ${label(days[13])}</b><button class="btn sm" data-act="cal-go" data-v="0">Today</button><button class="btn sm" data-act="cal-go" data-v="1" aria-label="Later">${ic('right')}</button></div>
  <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<small>${d}</small>`).join('')}${days.map(d => { const k = dkey(d), it = items[k] || []; return `<button class="cd${k === dkey(TODAY) ? ' now' : ''}${it.length ? ' has' : ''}" data-act="cal-day" data-k="${k}"><span>${d.getDate()}</span><i>${it.slice(0, 4).map(x => `<em class="${x.c}"></em>`).join('')}</i></button>`; }).join('')}</div>
  ${days.filter(d => items[dkey(d)] && (D.calOff || dkey(d) >= dkey(TODAY) || dkey(d) === D.calDay)).map(d => `<h4 id="cal-${dkey(d)}">${label(d)}</h4>${items[dkey(d)].map(x => `<button class="li" ${x.ev ? `data-ev="${x.ev}"` : `data-open="${x.o}"`}><span class="tx"><b>${esc(x.t)}</b><small>${esc(x.k)}${x.time ? ' · ' + x.time : ''}</small></span>${ic('right')}</button>`).join('')}`).join('') || empty('Nothing planned in these two weeks.')}
  <div class="row wrap" style="margin-top:12px">${open('social', 'Plan a post')}${open('run', 'Run of show')}</div>`;
}
act('cal-go', el => { const v = +el.dataset.v; D.calOff = v ? D.calOff + v : 0; render(); });
act('cal-day', el => { if (!document.getElementById('cal-' + el.dataset.k)) { D.calDay = el.dataset.k; render(); } const h = document.getElementById('cal-' + el.dataset.k); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); else toast('Nothing planned that day.'); });

Object.assign(KINDS, {
  funnel: { t: 'Funnel', i: 'wave', w: 560, h: 640, body: funnel, sub: true },
  sponsors: { t: 'Sponsors', i: 'star', w: 860, h: 560, body: sponsors },
  finance: { t: 'Finance', i: 'cash', w: 480, h: 620, body: finance, sub: true },
  goals: { t: 'Goals', i: 'check', w: 440, h: 560, body: goalsW },
  calendar: { t: 'Calendar', i: 'cal', w: 480, h: 600, body: calendar },
});
