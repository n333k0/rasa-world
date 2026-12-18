// Three windows on the work itself, twins of Studio's pages: Crew at work (every agent run, live), the Monday brief
// (cash, margin, sponsors, the week's shows, what slipped, what needs Ahmad) and the close-out pack an event ends with.
import { S, save, ev, evs, mine, receipt, esc, ic, money, num, day, daysTo, sample, toast, act, render } from './core.js?v=17';
import { AGENTS, MODELS, im } from './data.js?v=17';
import { KINDS, D } from './kinds.js?v=17';
import { pnl, spons, SSTAGES, ODDS } from './more.js?v=17';
import { crewFeed, crewWeek } from '../../studio/js/crewlog.js?v=27';
import { briefView, briefText, briefSpoken, closeView } from '../../studio/js/packs.js?v=27';
import { viewHero, piecesFor, postsFor, css as cutCss } from '../../studio/js/adapt.js?v=27';
import { say as speak } from '../../studio/js/speak.js?v=27';

const pct = v => Math.round(v * 100) + '%';
const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
const EXTRA = { conductor: { name: 'Conductor', icon: 'spark' }, brain: { name: 'Brain', icon: 'book' }, vision: { name: 'Vision', icon: 'eye' } };
const OPEN = { ads: 'needs', social: 'needs', producer: 'run' };
const feedCtx = () => ({
  who: r => AG[r] ? { name: AG[r].name, icon: AG[r].icon } : EXTRA[r] || { name: r, icon: 'spark' },
  model: r => { const id = S.route?.[r] || S.route?.conductor; return (S.models || MODELS).find(m => m.id === id)?.name || 'Claude'; },
  ev: id => ev(id)?.name, ic,
  open: r => `<button class="btn sm pri" data-open="${OPEN[r.role] || 'needs'}">${ic('check')}Review it</button>`,
});

/* ================================================================== Crew at work */
const runs = () => `<div class="row wrap"><p class="muted sm fl" style="margin:0">Every agent run as it happens: the agent, the model, what it read, what it did, the time and the cost. Spend, sends and signatures wait for you.</p>${sample()}</div>${crewFeed(feedCtx())}`;

/* ================================================================== the Monday brief */
export function mondayBrief() {
  const list = evs(), P = list.map(e => [e, pnl(e)]), R = P.reduce((a, [, p]) => a + p.R, 0), M = P.reduce((a, [, p]) => a + p.M, 0);
  const sp = mine(spons()), won = sp.filter(s => s.st === 4).reduce((a, s) => a + s.val, 0), open = sp.filter(s => s.st < 4), wt = open.reduce((a, s) => a + s.val * ODDS[s.st], 0);
  const needs = S.needs || [], shows = list.filter(e => e.stage === 'live' || (daysTo(e.date) >= 0 && daysTo(e.date) <= 10));
  const next = list.filter(e => !shows.includes(e) && daysTo(e.date) > 10 && e.stage !== 'done').sort((a, b) => a.date.localeCompare(b.date))[0];
  const late = mine(S.deliveries || []).filter(d => d.state !== 'approved' && /^Dec (\d+)/.test(d.due || '') && +d.due.slice(4) < 16).slice(0, 3), week = crewWeek(), g = S.gate || { month: 0, cap: 1 };
  const tiles = [
    { v: money(R), l: 'Revenue, expected', d: `${list.length} events this year` },
    { v: R ? pct(M / R) : '—', l: 'Margin, all events', d: `${money(M)} after costs`, tone: M < 0 ? 'warn' : 'good' },
    { v: money(won), l: 'Sponsors signed', d: `${money(Math.round(wt))} likely in the pipeline` },
    { v: money(g.month), l: 'Ad spend this month', d: `${pct(g.month / (g.cap || 1))} of the ${money(g.cap)} cap` },
    { v: String(needs.length), l: 'Need you', d: 'Approvals the crew prepared', tone: needs.length ? 'warn' : '' },
  ];
  const blocks = [
    { h: 'Needs you', say: true, rows: needs.slice(0, 5).map(n => ({ t: n.title, d: `${AG[n.agent]?.name || 'Crew'}${n.cost ? ' · ' + money(n.cost) : ''} · expires ${n.exp}`, tag: 'Decide', tone: 'warn', attrs: 'data-open="needs"' })) },
    { h: 'Shows this week', say: true, rows: [...shows.map(e => ({ t: e.name, d: e.stage === 'live' ? `Live through ${day(e.end || e.date)} · ${e.city}` : `${day(e.date)} · ${e.city}`, tag: e.stage === 'live' ? 'Live' : `In ${daysTo(e.date)} days`, tone: e.stage === 'live' ? 'bad' : 'sky', attrs: `data-act="mb-go" data-id="${e.id}" data-k="${e.stage === 'live' ? 'run' : 'event'}"` })),
      ...(next ? [{ t: `Next up: ${next.name}`, d: `${day(next.date)} · ${next.city}`, tag: `In ${Math.round(daysTo(next.date) / 7)} weeks`, attrs: `data-act="mb-go" data-id="${next.id}" data-k="event"` }] : [])] },
    { h: 'What slipped', say: true, rows: [...late.map(d => ({ t: `${d.title} is late`, d: `${ev(d.ev)?.name} · was due ${d.due} · ${d.by}`, tag: d.state === 'changes' ? 'Changes' : 'In review', tone: 'bad', attrs: `data-act="mb-go" data-id="${d.ev}" data-k="deliveries"` })),
      ...needs.filter(n => /hour|1 day/.test(n.exp)).slice(0, 2).map(n => ({ t: n.title, d: `Expires ${n.exp} if nobody decides`, tag: 'Closing', tone: 'warn', attrs: 'data-open="needs"' }))] },
    { h: 'Sponsors', rows: open.sort((a, b) => b.val * ODDS[b.st] - a.val * ODDS[a.st]).slice(0, 4).map(s => ({ t: `${s.brand} · ${s.tier}`, d: `${money(s.val)} · ${ev(s.ev)?.name || ''}`, tag: SSTAGES[s.st], attrs: 'data-open="sponsors"' })) },
    { h: 'The crew’s week', rows: [{ t: `${num(week.runs)} runs, ${week.hours} hours of work saved`, d: `Model cost ${money(week.cost)} for the week`, attrs: 'data-open="runs"' }, ...week.top.map(([r, n]) => ({ t: `${feedCtx().who(r).name}: ${n} runs`, d: `On ${feedCtx().model(r)}`, attrs: 'data-open="runs"' })), { t: `${week.waiting} things waited for a person`, d: 'Spend, sends and signatures, every time', tag: 'Guardrails', tone: 'good', attrs: 'data-open="agents"' }] },
  ];
  return { tiles, blocks };
}
function brief() {
  const b = mondayBrief(), t = briefText(b);
  return `<div class="row wrap"><b class="fl">Good morning, Ahmad. <small class="muted" style="font-weight:400">Week of Dec 14, written by the crew at 7:00 Monday</small></b>${sample()}</div>
  ${briefView({ ...b, acts: `<button class="btn pri" data-act="mb-read">${ic('play')}Read it to me</button><button class="btn" data-act="mb-mail">${ic('msg')}Email it to me</button><button class="btn" data-q="What needs me this week?">${ic('spark')}Ask about it</button>${D.mbMail ? `<div class="mbdraft" style="flex-basis:100%;text-align:left;padding:12px;border-radius:14px;background:rgba(var(--w),.05)"><div class="row"><b class="fl">Email draft · to you</b><button class="btn sm" data-act="mb-mail-x" aria-label="Close the draft">${ic('x')}</button></div><pre style="white-space:pre-wrap;font:400 12.5px/1.6 var(--mono);margin:10px 0">${esc(t)}</pre><div class="row wrap"><button class="btn sm" data-act="mb-copy">${ic('file')}Copy the text</button><a class="btn sm pri" href="mailto:?subject=${encodeURIComponent('Monday brief · week of Dec 14')}&body=${encodeURIComponent(t)}">${ic('msg')}Open in your mail</a><small class="muted">A draft: nothing is sent from the demo.</small></div></div>` : ''}` })}`;
}
act('mb-go', el => { S.ev = el.dataset.id; save(); window.__os?.openWin(el.dataset.k); render(); });
act('mb-read', () => { toast('Reading your brief…'); speak(briefSpoken(mondayBrief()), null, { max: 900 }); });
act('mb-mail', () => { D.mbMail = true; render(); });
act('mb-mail-x', () => { D.mbMail = false; render(); });
act('mb-copy', () => { navigator.clipboard?.writeText(briefText(mondayBrief())).catch(() => {}); toast('Copied. Paste it anywhere.'); });

/* ================================================================== the close-out pack */
const PRESS = ['Los Angeles Times', 'Billboard', 'Time Out'];
const clientOf = e => e.client !== 'hq' ? (e.brand || 'the client').replace(/^\w/, c => c.toUpperCase()) : (e.sponsors || []).map(s => s[0].toUpperCase() + s.slice(1)).join(' and ') || 'the partners';
const NAMES = { aston: 'Aston Martin', rivian: 'Rivian', delta: 'Delta', lumen: 'Lumen', nomad: 'Nomad Tequila' };
const who = e => e.client !== 'hq' ? NAMES[e.client] || clientOf(e) : (e.sponsors || []).map(s => NAMES[s] || s).join(' and ') || 'the partners';
function closePack(e) {
  const o = e.outcome || { label: 'Outcome', target: 1, now: 1 }, f = v => o.unit === '%' ? pct(v) : o.unit === '$' ? money(v) : num(v), p = pnl(e), st = (S.close || {})[e.id] || 'draft';
  const posts = postsFor(e).filter(x => x.state === 'posted'), pieces = piecesFor(e), signed = mine(spons()).filter(s => s.ev === e.id && s.st === 4);
  return { st,
    status: [{ draft: 'Draft · only RASA sees it', sent: `With ${who(e)} to approve`, approved: `Approved by ${who(e)}` }[st], { draft: '', sent: 'warn', approved: 'good' }[st]],
    goal: { label: o.label, now: f(o.now), target: f(o.target), ratio: o.target ? o.now / o.target : 1, beat: o.now >= o.target ? `Beaten: ${f(o.now)} against ${f(o.target)}, measured in Tabulah and confirmed by ${who(e)}.` : `${f(o.now)} against ${f(o.target)}. The report says why, plainly.` },
    stats: [{ v: num(Math.round(e.guests * .93)), l: 'Guests checked in' }, { v: String(e.nps || 68), l: 'Guest NPS' }, { v: num(Math.max(8, Math.round(e.guests / 25))), l: 'Press and creator posts' }, { v: money(e.guests * 1400).replace('$', ''), l: 'Impressions' }, { v: money(Math.round(p.Cp / Math.max(1, Math.round(e.guests * .93)))), l: 'Cost per guest' }],
    hero: viewHero(im(e.hero || e.img), { kind: 'Aftermovie film' }, { title: `${e.name}: the aftermovie`, sub: 'Aftermovie · 0:45 · every size', handle: e.brand === 'rasa' ? 'rasa.world' : e.brand, caption: `${e.name}. Thank you.`, actions: '' }),
    posts: [...posts.map((x, i) => ({ img: im(pieces[x.piece]?.img || e.img), t: x.caption.split('.')[0], d: `${num(x.reach || 12000 + i * 3000)} reached` })), { img: im(pieces[2]?.img || e.hero), t: 'Recap carousel', d: `${num(e.guests * 4)} saves` }, { img: im(e.hero || e.img), t: 'Key art', d: 'Used on every channel' }].slice(0, 3),
    press: PRESS.map((n, i) => ({ t: n, d: [`“The night ${e.city} talked about”`, 'Line-up and recap', `Best of the season in ${e.city}`][i], tag: 'Link', attrs: 'data-act="co-press"' })),
    sponsors: (e.sponsors || (e.client !== 'hq' ? [e.client] : [])).map(s => ({ n: NAMES[s] || s, what: ({ rivian: `${num(Math.round(e.guests * .12))} test drives booked, ${num(Math.round(e.guests * .09))} confirmed`, aston: `${num(Math.round(e.guests * .007))} private viewings booked from the lounge` })[s] || 'Brand lift +14 pts, 2,300 opt-ins by name', roi: ({ rivian: '3.1x return', aston: '4.2x return' })[s] || '2.6x return' })),
    invoice: e.client !== 'hq' ? { t: `Final balance · ${money(Math.round(p.R / 2))}`, d: st === 'approved' ? 'Sent with the approved report' : 'Goes out when the client approves the report', tag: st === 'approved' ? 'Sent' : 'Draft', tone: st === 'approved' ? 'sky' : '', attrs: 'data-open="finance"' }
      : { t: `Sponsor invoices · ${money(signed.reduce((a, s) => a + s.val, 0) || 982000)}`, d: st === 'approved' ? 'All paid. The report went with the last one.' : 'All paid. Nothing left to bill.', tag: 'Paid', tone: 'good', attrs: 'data-open="finance"' },
  };
}
function closeout() {
  const done = evs().filter(e => e.stage === 'done'); if (!done.length) return '<p class="empty">When an event wraps, the crew builds its close-out pack here.</p>';
  const e = done.find(x => x.id === D.coEv) || done.find(x => x.id === 'e6') || done[0], c = closePack(e); cutCss();
  const acts = c.st === 'draft' ? `<button class="btn pri" data-act="co-send" data-id="${e.id}">${ic('arrow')}Send to ${esc(who(e))} for approval</button>`
    : c.st === 'sent' ? `<button class="btn" data-act="co-link">${ic('globe')}Copy the client’s link</button><button class="btn pri" data-act="co-play" data-id="${e.id}">${ic('play')}Play ${esc(who(e))}’s approval</button>`
    : `<button class="btn" data-act="co-link">${ic('globe')}Copy the client’s link</button><button class="btn" data-open="reports">${ic('chart')}Open the report</button>`;
  return `<div class="row wrap"><select class="inp sm fl" data-d="coEv" aria-label="Choose the event" style="max-width:340px">${done.map(x => `<option value="${x.id}"${x.id === e.id ? ' selected' : ''}>${esc(x.name)} · ${esc(day(x.date))}</option>`).join('')}</select>${sample()}</div>
  <div style="margin-top:10px">${closeView({ ...c, acts })}</div>`;
}
act('co-send', el => { const e = ev(el.dataset.id); (S.close ||= {})[e.id] = 'sent'; receipt('finance', 'send', `Sent the close-out pack for ${e.name} to ${who(e)}`, e.id); save(); toast(`Sent. ${who(e)} approves it from a link, no account needed.`); render(); });
act('co-play', el => { const e = ev(el.dataset.id); S.close[e.id] = 'approved'; receipt('finance', 'write', `${who(e)} approved the close-out pack for ${e.name}`, e.id); save(); toast(`${who(e)} approved it. The final invoice went out with the report.`); render(); });
act('co-link', () => { navigator.clipboard?.writeText(location.origin + location.pathname + '#closeout').catch(() => {}); toast('Private link copied. Anyone with it can view this report, nothing else.'); });
act('co-press', () => toast('Opens the article. Every press link is kept with the report.'));

Object.assign(KINDS, {
  runs: { t: 'Crew at work', i: 'wave', w: 620, h: 680, body: runs },
  brief: { t: 'Monday brief', i: 'file', w: 860, h: 720, body: brief },
  closeout: { t: 'Close-out', i: 'check', w: 860, h: 760, body: closeout },
});
