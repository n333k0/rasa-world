// The creator's toolkit: who Studio serves and why, the tools each kind of account gets
// (brain dump, budget builder, ROI, production map, sponsor portal, venue spaces, availability),
// keyboard jumps, and the spotlight tour that walks a new person round the real screen.
import { S, save, ev, nextId, log } from './store.js?v=16';
import { reg, ROUTES } from './routes.js?v=16';
import { ACCOUNTS, USERS, KINDS, NAV, DEMO, acct, acctId, kind, isHQ, trail, nameOf, viewer, scoped, previewing, canWrite } from './accounts.js?v=16';
import { VENUES, TALENT } from './data.js?v=16';
import { CALENDAR, WIDGETS } from './world.js?v=16';
import { SCENES } from './scenes.js?v=16';
import { parseBrief } from './agent.js?v=16';
import { A, act, refresh, hooks } from './bus.js?v=16';
import { card, stat } from './parts.js?v=16';
import { esc, ic, money, num, pct, day, head, chip, bar, toast, sents, $, $$ } from './ui.js?v=16';

const K = () => (S.kit = S.kit || { budget: { guests: 300, city: 'Los Angeles', type: 'launch', nights: 1, level: 'signature' }, roi: { spend: 40000, guests: 2000, optin: 0.45, conv: 0.04, value: 180, reach: 900000 }, dump: '', prod: {}, avail: {} });
const first = () => (viewer()?.name || '').split(' ')[0];
const field = (label, key, val, attrs = 'type="number"') => `<label class="fld"><span>${label}</span><input class="inp" data-kb="${key}" value="${esc(val)}" ${attrs}></label>`;
const pick = (label, key, val, opts) => `<label class="fld"><span>${label}</span><select class="inp" data-kb="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
// form fields write straight into the toolkit state; numbers stay numbers
document.addEventListener('change', e => {
  const el = e.target.closest('[data-kb]'); if (!el) return;
  const [grp, k] = el.dataset.kb.split('.'), o = K()[grp];
  o[k] = el.type === 'number' ? Math.max(0, +el.value || 0) : el.value; save(); refresh();
});

/* ================================================================== Who Studio serves (for RASA, and for presenting it) */
const WHY = {
  hq: ['RASA’s own team', 'Run every client, event, deal and dollar in one place, with an AI crew doing the legwork and a person approving anything that costs money or reaches a guest.', 'u1'],
  brand: ['Brands, enterprise and founders', 'Brief an event in a sentence, approve scope and creative in one tap, and get board-ready proof after the night. Founders use it to look established before they are.', 'u5'],
  agency: ['Agencies and in-house teams', 'Sell bigger productions under your own name. Your clients see your brand, RASA produces quietly behind it, and you keep the relationship.', 'u8'],
  organizer: ['Independent event creators', 'Produce your own nights: brain dump the idea, budget it, book venues and talent, map the production, and brief the site, ads and content to RASA. Tickets, guests and loyalty stay in Tabulah.', 'u9'],
  sponsor: ['Sponsors on RASA events', 'Activate buyers see what they bought, what they still owe, the opted-in leads they got and what to book next. Renewals happen here, not in email threads.', 'u16'],
  venue: ['Venue partners', 'Answer holds, see what’s programmed, track revenue share and keep permits in one place. Turns a venue into a recurring programme.', 'u10'],
  supplier: ['Talent and vendors', 'Offers, call sheets, riders, availability and payments. The supply side of every production, without the WhatsApp chaos.', 'u11'],
  guest: ['Guests', 'Tickets, membership and data. This is Tabulah’s job, so it is discarded from Studio and kept only to show the UI.', 'u13'],
};
const TOOLS_WHY = {
  dump: 'Talk or type the idea; it becomes a structured brief in seconds.',
  budget: 'A credible number before the first call, with every line explained.',
  roi: 'The CFO question, answered before and after the event.',
  production: 'Every step, owner and bottleneck on one line, people and AI crew side by side.',
  venues: 'Rare venues with live fit scores and dates.', talent: 'Talent matched to the brief, plus the tastemaker network.',
  placements: 'What you bought, where it ran and what you still owe.', leads: 'Opted-in guests who chose to hear from you, ready for your CRM.',
  inventory: 'Next year’s partner packages, with first refusal for returning sponsors.', proof: 'Photos, counts and screenshots for every placement, for the internal report.',
  spaces: 'Every room, its capacity by format and its floor plan.', availability: 'Block dates once; producers only offer what you can do.',
  platform: 'Every client type and why they use Studio, for pitching it.',
  promote: 'Brief the event site, the ads and the content in one tap. RASA’s creative team makes them; Studio publishes and tracks.',
  tabulah: 'One page for what came back from Tabulah, and profit per event.',
};
reg('hq', 'platform', {
  bg: 'img/bg-crew.webp', crumb: () => 'Who Studio serves',
  render() {
    const kinds = Object.keys(KINDS), toolsOf = k => (NAV[k] || []).flatMap(([, it]) => it).filter(([id]) => !['home', 'settings', 'team', 'messages', 'billing'].includes(id));
    const status = k => KINDS[k].discarded ? chip('Discarded', 'bad') : KINDS[k].added ? chip('New', 'good') : KINDS[k].reframed ? chip('Reframed', 'warn') : chip('Active', 'sky');
    const live = kinds.filter(k => !KINDS[k].discarded).length;
    return `${head('The platform', 'One sign-in,', 'every kind of client.', `Studio is for the people who make events happen. ${live} kinds of account use it today; each sees only its own world.`)}
    <div class="grid g4 keep2 rv" style="--i:1;margin-bottom:14px">${stat(live, 'Account types in use')}${stat(Object.values(ACCOUNTS).filter(a => !KINDS[a.kind].discarded).length, 'Sample accounts')}${stat(kinds.reduce((a, k) => a + (KINDS[k].discarded ? 0 : toolsOf(k).length), 0), 'Tools across portals')}${stat(Object.values(KINDS).filter(k => k.added || k.reframed).length + 1, 'New or reframed this round')}</div>
    <div class="grid g2">${kinds.map((k, i) => { const [who, why, u] = WHY[k] || [KINDS[k].who, KINDS[k].note, null]; const aid = u && USERS[u]?.acct;
      return `<section class="card rv ${KINDS[k].discarded ? 'discarded' : ''}" style="--i:${i + 2}"><div class="ch"><h3>${esc(KINDS[k].label)}</h3><span class="fl"></span>${status(k)}</div>
        <p class="mono muted" style="margin:0 0 6px">${esc(who)}</p><p style="margin:0 0 12px">${sents(why)}</p>
        ${KINDS[k].reframed || KINDS[k].discarded ? `<p class="muted" style="margin:0 0 12px;font-size:13px">${esc(KINDS[k].reframed || KINDS[k].discarded)}</p>` : ''}
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:14px">${toolsOf(k).map(([id, l]) => `<span class="chip" title="${esc(TOOLS_WHY[id] || '')}">${esc(l)}</span>`).join('')}</div>
        ${aid && aid !== 'hq' ? `<button class="btn sm" data-act="preview" data-id="${aid}">${ic('eye')}Preview ${esc(ACCOUNTS[aid].name)}</button>` : ''}</section>`; }).join('')}</div>
    <div style="margin-top:14px">${card('The new tools, and why they’re here', `<div class="stack">${Object.entries(TOOLS_WHY).map(([id, w]) => `<div class="li"><div class="tx"><b>${esc((NAV.hq.concat(NAV.brand, NAV.sponsor, NAV.venue, NAV.supplier).flatMap(([, it]) => it).find(x => x[0] === id) || [0, id])[1])}</b><small style="white-space:normal">${esc(w)}</small></div></div>`).join('')}</div>`, '', 9)}</div>`;
  },
});

/* ================================================================== Brain dump: say the idea, get a brief */
const TYPE_OF = { 'Product launch': 'launch', 'VIP event': 'vip', 'Festival': 'festival', 'Ticketed event': 'ticketed', 'Summit': 'summit', 'Conference': 'summit', 'Gala': 'gala', 'Landmark': 'landmark', 'Activation': 'activation', 'Pop-up': 'activation' };
reg(['hq', 'brand', 'agency', 'organizer'], 'dump', {
  bg: 'img/bg-briefs.webp', crumb: () => 'Brain dump',
  render() {
    const t = K().dump, b = t.trim().length > 12 ? parseBrief(t) : null;
    return `${head('Brain dump', 'Say it messy,', 'get a brief.', 'Talk or type the idea the way you would to a friend. Studio pulls out the guests, city, date, format and budget, then hands it to the event creator.')}
    <div class="grid g3">
      <section class="comp rv span2" id="dumpBox" data-onvoice="kb-dump" style="--i:1;min-height:260px"><span class="beam"></span>
        <textarea id="dumpIn" rows="8" placeholder="e.g. Launch our first headphones to 300 tastemakers in LA in April. Press, creators, a listening room, and pre-orders on the night…" style="min-height:180px;font-size:19px">${esc(t)}</textarea>
        <div class="vbar"><button class="rb" type="button" data-vx aria-label="Cancel voice">${ic('x')}</button><canvas class="vwave" aria-hidden="true"></canvas><button class="rb send" type="button" data-vok aria-label="Keep what you said">${ic('check')}</button></div>
        <div class="crow"><span class="lk"><i class="rl"></i>Brain dump</span><span class="fl"></span><button class="rb" type="button" data-mic aria-label="Talk">${ic('mic')}</button><button class="btn pri" type="button" data-act="kb-dump">${ic('wand')}Make it a brief</button></div>
      </section>
      ${card('What Studio heard', b ? `<div class="stack">${[['Guests', num(b.guests)], ['City', b.city], ['When', day(b.date, true)], ['Format', b.format], ['Budget guide', money(b.budget)], ['Outcome', b.outcome || 'Set with your team']].map(([k, v]) => `<div class="row"><span class="muted fl">${k}</span><b>${esc(v)}</b></div>`).join('')}</div><button class="btn pri" style="width:100%;justify-content:center;margin-top:16px" data-act="kb-brief">${ic('arrow')}Open in the event creator</button>` : `<p class="muted" style="margin:0">${sents('Talk or type, then tap Make it a brief. The fields appear here.')}</p>`, '', 2)}
    </div>`;
  },
  // the mic here is the same as the agent's (dock.js): tap once, see the wave, tap ✓ and the brief appears
  mount(view) { const ta = $('#dumpIn', view); if (!ta || ta._on) return; ta._on = 1; ta.addEventListener('input', () => { K().dump = ta.value; save(); }); ta.addEventListener('blur', () => refresh()); },
});
act('kb-dump', () => { const ta = $('#dumpIn'); if (ta) K().dump = ta.value; save(); if (K().dump.trim().length < 12) { toast('Say or type a sentence or two first.'); return; } refresh(); });
act('kb-brief', () => {
  const b = parseBrief(K().dump), k = kind(), type = Object.entries(TYPE_OF).find(([f]) => b.format.toLowerCase().includes(f.toLowerCase()))?.[1] || (k === 'organizer' ? 'ticketed' : 'launch');
  const t = S.cfg.types.find(x => x.id === type) || S.cfg.types[0];
  S.draftEv = { type: t.id, name: b.brand ? `${b.brand} ${t.name}` : '', date: b.date, city: b.city, budget: k === 'organizer' ? '' : b.budget, client: '', guests: b.guests, mods: [...t.mods], outcome: b.outcome || t.outcome };
  trail('Turned a brain dump into a brief'); save(); location.hash = '#/create';
});

/* ================================================================== Budget builder */
const CITY_X = [['Los Angeles', 1], ['New York', 1.18], ['San Francisco', 1.08], ['Miami', 1.02], ['Paris', 1.25], ['Ibiza', 1.3], ['Dubai', 1.22], ['London', 1.2]];
const TYPES_B = [['vip', 'VIP dinner or salon', 420], ['launch', 'Product launch', 520], ['activation', 'Brand activation or pop-up', 55], ['festival', 'Festival or flagship', 140], ['ticketed', 'Ticketed night', 70], ['summit', 'Summit or conference', 380], ['gala', 'Gala or milestone', 460], ['landmark', 'Landmark takeover', 300]];
const LEVELS = [['essential', 'Essential', .78], ['signature', 'Signature', 1], ['legendary', 'Legendary', 1.45]];
const SPLIT = [['Venue and permits', .2], ['Production: stage, sound, light, LED', .24], ['Talent and hosts', .14], ['Food and drink', .16], ['Creative, content and press', .1], ['Staffing, security and safety', .08], ['Guest tech: tickets, check-in, CRM (Tabulah)', .03], ['Contingency', .05]];
export function estimate(o = K().budget) {
  const t = TYPES_B.find(x => x[0] === o.type) || TYPES_B[1], cx = (CITY_X.find(c => c[0] === o.city) || CITY_X[0])[1], lx = (LEVELS.find(l => l[0] === o.level) || LEVELS[1])[2];
  const g = Math.max(10, +o.guests || 0), n = Math.max(1, +o.nights || 1);
  const base = Math.round((g * t[2] * cx * lx * (1 + (n - 1) * .55) + 18000 * lx) / 1000) * 1000;
  return { total: base, low: Math.round(base * .88 / 1000) * 1000, high: Math.round(base * 1.15 / 1000) * 1000, perGuest: base / g / n, lines: SPLIT.map(([l, s]) => [l, Math.round(base * s / 500) * 500]), type: t };
}
reg(['hq', 'brand', 'agency', 'organizer'], 'budget', {
  bg: 'img/bg-insights.webp', crumb: () => 'Budget builder',
  render() {
    const o = K().budget, e = estimate(o), mx = Math.max(...e.lines.map(l => l[1]));
    return `${head('Budget builder', 'A real number,', 'before the first call.', 'Built from RASA’s own production costs across 200+ events. A range, not a quote: your team confirms it with a plan.')}
    <div class="grid g3">
      ${card('Your event', pick('Format', 'budget.type', o.type, TYPES_B.map(t => [t[0], t[1]])) + field('Guests', 'budget.guests', o.guests) + pick('City', 'budget.city', o.city, CITY_X.map(c => [c[0], c[0]])) + field('Nights', 'budget.nights', o.nights) + pick('Ambition', 'budget.level', o.level, LEVELS.map(l => [l[0], l[1]])), '', 1)}
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Estimate</h3><span class="fl"></span>${chip(`${money(e.low)} to ${money(e.high)}`, 'acc2')}</div>
        <div class="grid g3 keep2" style="margin-bottom:16px">${stat(money(e.total), 'Most likely')}${stat(money(e.perGuest), 'Per guest, per night')}${stat(money(e.lines.at(-1)[1]), 'Held for surprises')}</div>
        <div class="stack">${e.lines.map(([l, v]) => `<div><div class="row" style="margin-bottom:6px"><span class="fl">${esc(l)}</span><b>${money(v)}</b></div>${bar(v / mx, 'holo')}</div>`).join('')}</div>
        <div class="row" style="margin-top:18px;flex-wrap:wrap;gap:8px"><span class="muted fl" style="font-size:13px">${sents(kind() === 'organizer' ? 'Ticket revenue and fees come from Tabulah once it’s on sale.' : 'Nothing is booked until you approve a plan.')}</span><button class="btn pri" data-act="kb-budget-go">${ic('arrow')}Use this in a new event</button></div>
      </section>
    </div>`;
  },
});
act('kb-budget-go', () => { const o = K().budget, e = estimate(o), t = S.cfg.types.find(x => x.id === o.type) || S.cfg.types[0]; S.draftEv = { type: t.id, name: '', date: '2027-05-15', city: o.city, budget: kind() === 'organizer' ? '' : e.total, client: '', guests: o.guests, mods: [...t.mods], outcome: t.outcome }; save(); location.hash = '#/create'; });

/* ================================================================== ROI calculator */
reg(['hq', 'brand', 'agency', 'sponsor'], 'roi', {
  bg: 'img/bg-insights.webp', crumb: () => 'ROI calculator',
  render() {
    const o = K().roi, leads = o.guests * o.optin, cust = leads * o.conv, rev = cust * o.value, emv = o.reach / 1000 * 22, ret = rev + emv, x = o.spend ? ret / o.spend : 0;
    return `${head('ROI calculator', 'Will it be', 'worth it?', 'Change the numbers and watch the return. After the event, Tabulah fills these in with what really happened.')}
    <div class="grid g3">
      ${card('Inputs', field('Spend ($)', 'roi.spend', o.spend) + field('Guests reached', 'roi.guests', o.guests) + field('Opt in to hear from you (0–1)', 'roi.optin', o.optin, 'type="number" step="0.05" min="0" max="1"') + field('Leads that buy (0–1)', 'roi.conv', o.conv, 'type="number" step="0.01" min="0" max="1"') + field('Value of a customer ($)', 'roi.value', o.value) + field('Content and press reach', 'roi.reach', o.reach), '', 1)}
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Return</h3><span class="fl"></span>${chip(x >= 1 ? `${x.toFixed(1)}× return` : 'Below break-even', x >= 1 ? 'good' : 'warn')}</div>
        <div class="grid g3 keep2">${stat(money(o.spend / Math.max(1, o.guests)), 'Cost per guest')}${stat(num(leads), 'Opted-in leads')}${stat(money(o.spend / Math.max(1, leads)), 'Cost per lead')}${stat(num(cust), 'New customers')}${stat(money(rev), 'Sourced revenue')}${stat(money(emv), 'Earned media value')}</div>
        <p class="muted" style="margin:16px 0 0;font-size:13px">${sents('Earned media is valued at a $22 CPM. Leads are guests who opted in through Tabulah, so they are yours to contact.')}</p></section>
    </div>`;
  },
});

/* ================================================================== Production map (from Founder OS's workflow map): every step, its owner, its cost */
const STEPS = [['Strategy and KPIs', 'Producer', 6, null], ['Concept and creative', 'Creative agent', 10, null], ['Venue and permits', 'Venue scout', 8, 'Permit not filed: $6K rush fee risk'], ['Talent and hosts', 'Talent agent', 5, null], ['Vendors and build', 'Producer', 14, 'Vendor quote 2 days late'], ['Invites and tickets (Tabulah)', 'Campaign agent', 3, null], ['Run of show', 'Producer', 6, 'Headliner rider unsigned: $8K late fee'], ['Event day', 'Producer', 18, null], ['Recap and proof', 'Analyst agent', 2, null]];
const isAgent = o => /agent|scout/i.test(o);
reg(['hq', 'organizer'], 'production', {
  bg: 'img/bg-live.webp', crumb: () => 'Production map',
  render(p) {
    const evs = scoped().filter(e => e.stage !== 'done'), e = ev(p[0]) && evs.includes(ev(p[0])) ? ev(p[0]) : evs[0];
    if (!e) return head('Production map', 'Nothing in', 'production yet.', 'Create an event and its production map appears here.');
    const st = K().prod[e.id] = K().prod[e.id] || {}, done = { brief: 0, plan: 2, approve: 2, produce: 5, invite: 6, live: 8 }[e.stage] ?? 1;
    const rows = STEPS.map(([l, o, h, risk], i) => ({ l, o: st[i] || o, h, risk: i >= done ? risk : null, state: i < done ? 'done' : i === done ? 'now' : 'next', i }));
    const manual = rows.filter(r => !isAgent(r.o)).reduce((a, r) => a + r.h, 0), auto = rows.filter(r => isAgent(r.o)).reduce((a, r) => a + r.h, 0), risks = rows.filter(r => r.risk);
    const spent = e.budget ? e.spent / e.budget : 0;
    return `${head('Production map', e.name + ',', 'step by step.', 'Every step has one owner: a person or a crew agent. Tap an owner to hand the step over. Bottlenecks show what they cost.')}
    <div class="tabs rv" style="--i:1;margin-bottom:14px">${evs.slice(0, 6).map(x => `<a href="#/production/${x.id}" class="${x.id === e.id ? 'on' : ''}">${esc(x.name)}</a>`).join('')}</div>
    <div class="grid g4 keep2 rv" style="--i:2;margin-bottom:14px">${stat(`${done}/${rows.length}`, 'Steps done')}${stat(risks.length, 'Risks on the radar')}${stat(manual + ' h', 'Hours by people')}${stat(auto + ' h', 'Hours by the crew')}</div>
    <section class="card rv" style="--i:3"><div class="pmap">${rows.map(r => `<div class="pstep ${r.state} ${r.risk ? 'risk' : ''}"><i>${r.state === 'done' ? ic('check') : r.i + 1}</i><b>${esc(r.l)}</b><button type="button" class="chip ${isAgent(r.o) ? 'sky' : ''}" data-act="kb-own" data-ev="${e.id}" data-i="${r.i}">${ic(isAgent(r.o) ? 'crew' : 'users')}${esc(r.o)}</button><small>${r.h} h${r.risk ? ` · <em>${esc(r.risk)}</em>` : ''}</small></div>`).join('')}</div></section>
    <div class="grid g3" style="margin-top:14px">
      ${card('Risk radar', risks.length ? risks.map(r => `<div class="li"><span class="rb" style="width:30px;height:30px">${ic('alert')}</span><div class="tx"><b>${esc(r.l)}</b><small style="white-space:normal">${esc(r.risk)}</small></div></div>`).join('') : `<p class="muted" style="margin:0">Nothing at risk right now.</p>`, '', 4)}
      ${card('Budget envelope', e.budget ? `<div class="row" style="margin-bottom:8px"><span class="fl muted">Spent ${money(e.spent)} of ${money(e.budget)}</span><b>${pct(spent)}</b></div>${bar(spent, spent > .9 ? 'bad' : 'holo')}<p class="muted" style="margin:12px 0 0;font-size:13px">${sents(spent > .9 ? 'Over 90% used: new spend needs an approval.' : 'Within the envelope. Spend over the limit waits for approval.')}</p>` : `<p class="muted" style="margin:0">${sents(kind() === 'organizer' ? 'Set a budget in the Budget builder; ticket money arrives from Tabulah.' : 'No budget set yet.')}</p>`, '', 5)}
      ${card('Next', `<p style="margin:0 0 12px">${esc(e.next || 'Keep going')}</p><a class="btn sm" href="#/event/${e.id}${kind() === 'organizer' ? '' : '/overview'}">Open the event${ic('arrow')}</a>`, '', 6)}
    </div>`;
  },
});
act('kb-own', el => { const st = K().prod[el.dataset.ev] = K().prod[el.dataset.ev] || {}, i = +el.dataset.i, cur = st[i] || STEPS[i][1]; st[i] = isAgent(cur) ? 'Producer' : STEPS[i][1].match(/agent|scout/i) ? STEPS[i][1] : 'Producer agent'; trail(`Gave “${STEPS[i][0]}” to ${st[i]}`); save(); toast(`${STEPS[i][0]}: now owned by ${st[i]}.`); refresh(); });

/* ================================================================== Venues and talent for every creator, not only RASA */
['brand', 'agency', 'organizer'].forEach(k => { ROUTES[k].venues = SCENES.venues; ROUTES[k].talent = SCENES.talent; });

/* ================================================================== Event creators: production first, Tabulah for selling */
{ const sc = ROUTES.organizer.home, r = sc.render.bind(sc);
  ROUTES.organizer.home = { ...sc, render: p => r(p).replace('<div class="grid g4 keep2 rv" data-w="stats"', `<section class="card rv" data-w="produce" style="--i:3;margin-top:22px"><div class="ch"><h3>Produce your next event</h3><span class="fl"></span>${chip('In Studio', 'acc2')}</div><div class="grid g4 keep2" style="gap:10px">${[['dump', 'mic', 'Brain dump', 'Say the idea'], ['budget', 'cash', 'Budget builder', 'Get a number'], ['venues', 'pin', 'Venues', 'Find the room'], ['production', 'grid', 'Production map', 'Who does what']].map(([h, i, t, s]) => `<a class="tool" href="#/${h}"><span class="rb">${ic(i)}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('')}</div></section><p class="mono muted" style="margin:18px 4px 0">From Tabulah</p><div class="grid g4 keep2 rv" data-w="stats"`) }; }
WIDGETS.organizer = [['produce', 'Produce your next event'], ...(WIDGETS.organizer || [])];

/* ================================================================== Guests: discarded, kept visible */
const discNote = () => `<div class="pvbar rv disc">${ic('alert')}<span><b>Discarded account type.</b> ${esc(KINDS.guest.discarded)}</span></div>`;
Object.keys(ROUTES.guest).forEach(id => { const sc = ROUTES.guest[id], r = sc.render.bind(sc); ROUTES.guest[id] = { ...sc, render: p => discNote() + r(p) }; });

/* ================================================================== Sponsors */
const SP = {
  placements: [
    { ev: 'e2', what: 'Brand village, 400 sq ft by the Ferris wheel', state: 'booked', due: 'Jun 12', owe: ['Bar menu and pour list (Mar 1)', 'Staff brief (May 20)'] },
    { ev: 'e2', what: 'Ticket tier: “Solace Golden Hour”, 600 passes', state: 'live', due: 'On sale', owe: [] },
    { ev: 'e2', what: 'Post-purchase offer: free glass at the village', state: 'live', due: 'On sale', owe: [] },
    { ev: 'e6', what: 'LED wall loop and two bars', state: 'delivered', due: 'Oct 24', owe: ['Final logo files for the recap reel (Jan 10)'] },
  ],
  leads: [['Pier Play 2026', 1842, '61% aged 21–34 · 38% LA'], ['Thrill City 2026', 1120, '54% aged 21–34 · 72% LA'], ['Nights of Wonder', 0, 'Not a Solace event']],
  proof: [['img/hx-pierplay.webp', 'Brand village, Saturday 9 pm', '3,210 visits'], ['img/hx-thrillcity.webp', 'LED wall loop', '142 plays'], ['img/m-veuve.webp', 'Bar two at Thrill City', '2,480 pours'], ['img/ev-pierplay.webp', 'Golden Hour tier page', '18,400 views']],
};
const S_ = 'sponsor';
reg(S_, 'home', {
  bg: 'img/bg-home.webp', crumb: () => 'Home',
  render() {
    const owe = SP.placements.flatMap(p => p.owe), leads = SP.leads.reduce((a, l) => a + l[1], 0), evs = scoped();
    return `${head(new Date(2026, 11, 16).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), 'Hi,', first() + '.', `${owe.length} deliverables to send. ${num(leads)} opted-in leads so far.`)}
    <div class="grid g4 keep2 rv" data-w="stats" style="--i:2">${stat(SP.placements.length, 'Placements')}${stat(num(leads), 'Opted-in leads')}${stat(owe.length, 'You still owe')}${stat('2.9×', 'Return, last season', '+0.4', true)}</div>
    <div class="grid g3" style="margin-top:14px">
      ${card('You still owe', owe.map(o => `<div class="li"><span class="rb" style="width:30px;height:30px">${ic('file')}</span><div class="tx"><b>${esc(o)}</b></div><button class="btn sm" data-act="kb-sent">${ic('up')}Upload</button></div>`).join(''), 'span2" data-w="owe', 3, `<a class="chip" href="#/placements">All placements</a>`)}
      ${card('Your events', evs.map(e => `<div class="li"><img class="th" src="${e.img}" alt="" loading="lazy"><div class="tx"><b>${esc(e.name)}</b><small>${day(e.date, true)} · ${esc(e.city)}</small></div></div>`).join(''), '" data-w="events', 4)}
    </div>
    <div style="margin-top:14px">${card('Book 2027 before it’s gone', `<p class="muted" style="margin:0 0 12px">${sents('Returning sponsors get first refusal until Feb 1. Pier Play has 2 brand villages left.')}</p><a class="btn pri" href="#/inventory">${ic('ticket')}See 2027 inventory</a>`, '" data-w="renew', 5)}</div>`;
  },
});
reg(S_, 'placements', {
  bg: 'img/bg-events.webp', crumb: () => 'Placements',
  render() { return `${head('Placements', 'What you bought,', 'where it runs.', 'Every placement, its status and what RASA still needs from you.')}
    <div class="grid g2">${SP.placements.map((p, i) => `<section class="card rv" style="--i:${i + 1}"><div class="ch"><h3>${esc(ev(p.ev)?.name || '')}</h3><span class="fl"></span>${chip(p.state === 'delivered' ? 'Delivered' : p.state === 'live' ? 'Live' : 'Booked', p.state === 'delivered' ? 'good' : p.state === 'live' ? 'bad' : 'sky')}</div><p style="margin:0 0 6px">${esc(p.what)}</p><p class="muted" style="margin:0 0 12px">${esc(p.due)}</p>${p.owe.length ? `<p class="mono muted" style="margin:0 0 6px">You owe</p>${p.owe.map(o => `<div class="row" style="margin-bottom:6px"><span class="fl">${esc(o)}</span><button class="btn sm" data-act="kb-sent">Upload</button></div>`).join('')}` : `<p class="muted" style="margin:0">${ic('check')} Nothing owed</p>`}</section>`).join('')}</div>`; },
});
reg(S_, 'leads', {
  bg: 'img/bg-audience.webp', crumb: () => 'Leads',
  render() { const tot = SP.leads.reduce((a, l) => a + l[1], 0);
    return `${head('Leads', 'Guests who said', 'yes to you.', 'Only guests who opted in at checkout or at your village. Yours to contact, ready for your CRM.')}
    <div class="grid g3 keep2 rv" style="--i:1;margin-bottom:14px">${stat(num(tot), 'Opted-in leads')}${stat('46%', 'Opt-in rate at checkout')}${stat('$21.70', 'Cost per lead')}</div>
    ${card('By event', SP.leads.map(([n, c, s]) => `<div class="li"><div class="tx"><b>${esc(n)}</b><small>${esc(s)}</small></div><b>${num(c)}</b>${c ? `<button class="btn sm" data-act="kb-export">${ic('file')}Export</button>` : ''}</div>`).join(''), '', 2)}`; },
});
reg(S_, 'inventory', {
  bg: 'img/bg-venues.webp', crumb: () => '2027 inventory',
  render() { return `${head('2027 inventory', 'Book the year', 'before it’s gone.', 'RASA’s own events and what partners can still book. Returning sponsors have first refusal until Feb 1.')}
    <div class="grid g2">${CALENDAR.map((c, i) => `<section class="card pad0 rv" style="--i:${i + 1}"><img src="${c.img}" alt="" loading="lazy" style="width:100%;aspect-ratio:16/8;object-fit:cover"><div style="padding:16px"><div class="ch"><h3>${esc(c.name)}</h3><span class="fl"></span>${chip(c.date)}</div><p class="muted" style="margin:0 0 10px">${esc(c.guests)} · ${esc(c.aud)}</p>${(c.packs || []).map(([n, price, total, sold]) => `<div class="row" style="margin-bottom:6px"><span class="fl">${esc(n)}</span><span class="muted">${money(price)} · ${total - sold} left</span><button class="btn sm" data-act="kb-req" data-n="${esc(c.name + ': ' + n)}" ${total - sold ? '' : 'disabled'}>Request</button></div>`).join('') || '<p class="muted" style="margin:0">Packages open soon.</p>'}</div></section>`).join('')}</div>`; },
});
reg(S_, 'proof', {
  bg: 'img/bg-insights.webp', crumb: () => 'Proof of placement',
  render() { return `${head('Proof of placement', 'Every placement,', 'on the record.', 'Photos, counts and screenshots, ready for your internal report.')}
    <div class="grid g4 keep2">${SP.proof.map(([img, t, n], i) => `<section class="card pad0 rv" style="--i:${i + 1}"><img src="${img}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover"><div style="padding:12px 14px"><b>${esc(t)}</b><p class="muted" style="margin:4px 0 0">${esc(n)}</p></div></section>`).join('')}</div>
    <div style="margin-top:14px">${card('Report', `<p class="muted" style="margin:0 0 12px">${sents('One PDF with every placement, its proof, the leads and the return.')}</p><button class="btn pri" data-act="kb-export">${ic('file')}Download the sponsor report</button>`, '', 6)}</div>`; },
});
['messages', 'billing', 'team', 'settings'].forEach(id => { if (ROUTES.brand[id]) ROUTES.sponsor[id] = ROUTES.brand[id]; });
WIDGETS.sponsor = [['stats', 'Numbers at a glance'], ['owe', 'You still owe'], ['events', 'Your events'], ['renew', 'Book 2027']];
act('kb-sent', () => { trail('Uploaded a sponsor deliverable'); toast('Uploaded. Your RASA producer is notified.'); });
act('kb-export', () => toast('Exported. In the live product this lands in your CRM or as a CSV.'));
act('kb-req', el => { trail('Requested ' + el.dataset.n); log('partnerships', `${nameOf(acctId())} requested ${el.dataset.n}`); toast('Requested. Partnerships replies within a day, and the package is held for 72 hours.'); });

/* ================================================================== Venues: spaces. Talent and vendors: availability */
const SPACES = [['Main deck', 3500, 5000, 1800, 'Concerts, festivals'], ['West lawn', 1200, 1500, 600, 'Brand villages, pop-ups'], ['Pier ballroom', 450, 600, 320, 'Dinners, galas'], ['Rooftop terrace', 180, 250, 120, 'VIP salons, press']];
reg('venue', 'spaces', {
  bg: 'img/bg-venues.webp', crumb: () => 'Spaces and capacity',
  render() { return `${head('Spaces and capacity', 'Every room,', 'every format.', 'What producers see when they match a brief to your venue. Keep it right and the right events find you.')}
    ${card('Spaces', `<div class="tbl"><div class="tr th"><span>Space</span><span>Standing</span><span>Festival</span><span>Seated</span><span>Best for</span></div>${SPACES.map(([n, a, b, c, f]) => `<div class="tr"><b>${esc(n)}</b><span>${num(a)}</span><span>${num(b)}</span><span>${num(c)}</span><span class="muted">${esc(f)}</span></div>`).join('')}</div>`, '', 1)}
    <div class="grid g3" style="margin-top:14px">${card('Floor plans', `<p class="muted" style="margin:0 0 12px">${sents('Upload CAD or PDF plans once. Producers lay out stages and bars on top of them.')}</p><button class="btn sm" data-act="kb-sent">${ic('up')}Upload a plan</button>`, '', 2)}${card('House rules', `<p class="muted" style="margin:0">${sents('Curfew 11 pm on the deck, 1 am in the ballroom. No glass on the lawn. Load-in via the south deck ramp.')}</p>`, '', 3)}${card('Calendar sync', `<p class="muted" style="margin:0 0 12px">${sents('Connect your booking calendar so holds never clash.')}</p><button class="btn sm" data-act="kb-sync">${ic('plug')}Connect calendar</button>`, '', 4)}</div>`; },
});
const DAYS = Array.from({ length: 28 }, (_, i) => { const d = new Date(2027, 0, 4 + i); return [d.toISOString().slice(0, 10), d.getDate(), 'SMTWTFS'[d.getDay()]]; });
reg('supplier', 'availability', {
  bg: 'img/bg-crew.webp', crumb: () => 'Availability',
  render() { const a = K().avail, mine = a[acctId()] = a[acctId()] || ['2027-01-15', '2027-01-16', '2027-01-23'];
    const booked = acctId() === 'sora' ? ['2027-01-29'] : ['2027-01-28', '2027-01-29'];
    return `${head('Availability', 'Block a date once,', 'never double-book.', 'Producers only send offers for days you’re free. Tap a day to block or free it.')}
    ${card('January 2027', `<div class="mcal">${DAYS.map(([iso, n, w]) => { const b = booked.includes(iso), x = mine.includes(iso); return `<button type="button" class="cd ${b ? 'bk' : x ? 'bl' : ''}" data-act="kb-day" data-d="${iso}" ${b ? 'disabled' : ''}><small>${w}</small><b>${n}</b><em>${b ? 'Booked' : x ? 'Blocked' : 'Free'}</em></button>`; }).join('')}</div>`, '', 1, `${chip('Booked', 'acc2')}${chip('Blocked', 'warn')}`)}`; },
});
act('kb-day', el => { const a = K().avail[acctId()], d = el.dataset.d, i = a.indexOf(d); i < 0 ? a.push(d) : a.splice(i, 1); save(); refresh(); });
act('kb-sync', () => toast('In the live product this connects Google or Outlook calendars.'));

/* ================================================================== Jump with 1–9, like Founder OS */
addEventListener('keydown', e => {
  if (!S.session || e.metaKey || e.ctrlKey || e.altKey || !/^[1-9]$/.test(e.key) || e.target.closest('input,textarea,select,[contenteditable]') || $('#sheet.on') || $('#spot .spot-bg')) return;
  const off = (S.cfg.off || {})[kind()] || [], items = (NAV[kind()] || []).flatMap(([, it]) => it).filter(x => !off.includes(x[0]));
  const it = items[+e.key - 1]; if (it) location.hash = '#/' + it[0];
});

/* ================================================================== Spotlight tour: highlights the real screen, one thing at a time, and stops when you say */
const navSel = id => `#nav a[href="#/${id}"], #tabbar a[href="#/${id}"]`;
const ASK = ['.top .askbtn, #tabbar .tc', 'Ask Studio, your agent', 'It opens beside the page and keeps your chats. Type, talk or add files: it drafts and creates events for you, and stops before anything costs money or reaches a guest.'];
const ME = ['.top .mebtn, .mtop .mebtn', 'You', 'Your profile, notifications, shortcuts and this tour again whenever you want it. The workspace button in the sidebar is the account: its people, plan and settings.'];
const TOUR = {
  hq: [['#ws', 'This is RASA HQ', 'Every client, event, deal and dollar, in one workspace.'], ['.view .comp', 'Your crew, on the home page', 'Brief the AI crew in one sentence. It shows a plan before anything runs.'], ['[data-w=decisions], [data-w=stats]', 'What needs RASA', 'Decisions and numbers at a glance. Switch cards off in Settings.'],
    [navSel('events'), 'Events', 'Every event, its stage, its health and what’s next. Open one for the whole journey: brief, plan, produce, promote, run, prove.'], [navSel('dump'), 'Brain dump', 'Say a messy idea and get a structured brief.'], [navSel('production'), 'Production map', 'Every step, its owner and what a bottleneck costs.'],
    [navSel('promote'), 'Promote', 'Brief the event site, the ads and the content in one tap. RASA’s creative team makes them; Studio publishes and tracks.'], [navSel('tabulah'), 'On Tabulah', 'Tickets, guests and loyalty live in Tabulah. This page shows what came back, and profit per event.'], [navSel('live'), 'Live', 'Show night: the run of show, the door and the crew, minute by minute.'],
    [navSel('insights'), 'Insights', 'What each event proved, for the client report and the next pitch.'], [navSel('crew'), 'The AI crew', 'Each agent, its job and how far it may go on its own.'], [navSel('connections'), 'Connections', 'Socials, ads, payments and tools. Only an admin connects them, here, never through the chat.'],
    ['.top .pvbtn, .mtop .pvbtn', 'Preview as', 'See any client’s portal exactly as they do, read-only.'], [navSel('platform'), 'Who Studio serves', 'Every client type and why they use it.'],
    ['[data-look]', 'Look and feel', 'Three themes, Glass, Flat and Light, and a background of your own: the photo of each page, changing photos, a glow or plain.', 'settings'], ASK, ME],
  brand: [['[data-w=needs]', 'Decisions, one tap each', 'Approve scope, creative and spend right here, or ask for changes.'], ['[data-w=next]', 'Your next event', 'Days to go and the next milestone.'], [navSel('dump'), 'Brain dump', 'Talk through an idea; it becomes a brief your RASA team can price.'], [navSel('budget'), 'Budget builder', 'A credible range before the first call.'], [navSel('venues'), 'Venues and talent', 'The RASA network, with fit scores and open dates.'], [navSel('roi'), 'ROI calculator', 'Answer the CFO before and after.'], ASK, ME],
  organizer: [['[data-w=produce]', 'Produce here', 'Studio is where you make the event: idea, budget, venue, crew.'], [navSel('create'), 'Create an event', 'Pick a type, switch on what it needs, done.'], [navSel('production'), 'Production map', 'Who does what, and what’s at risk.'], [navSel('promote'), 'Promote', 'Brief the event site, the ads and the content. RASA’s creative team makes them.'], [navSel('tabulah'), 'Sell on Tabulah', 'Tickets, guests and loyalty stay in Tabulah. One page shows what came back.'], ASK, ME],
  sponsor: [['[data-w=owe]', 'What you still owe', 'Logos, menus and briefs, uploaded in one tap.'], [navSel('leads'), 'Your leads', 'Guests who opted in to hear from you.'], [navSel('inventory'), 'Book 2027', 'Next year’s packages, with first refusal.'], [navSel('proof'), 'Proof of placement', 'Everything you need for the internal report.'], ASK, ME],
  venue: [['[data-w=holds]', 'Holds to answer', 'Producers ask for dates; you say yes or no.'], [navSel('programmes'), 'What’s programmed', 'Everything coming to your venue.'], [navSel('spaces'), 'Spaces and capacity', 'Keep it right and the right events find you.'], [navSel('revenue'), 'Revenue share', 'What each programme earned you.'], ASK, ME],
  supplier: [['[data-w=offers]', 'Offers', 'Accept or decline bookings with the fee and terms in view.'], [navSel('schedule'), 'Call sheets', 'Where to be, when, and who to ask.'], [navSel('availability'), 'Availability', 'Block dates once and never get double-booked.'], [navSel('payments'), 'Payments', 'Deposits and balances, with dates.'], ASK, ME],
  guest: [['.view .disc', 'A discarded account type', 'Guests belong in Tabulah. This portal is kept only so the UI can still be seen.'], ME],
};
TOUR.agency = [[navSel('clients'), 'Your clients', 'Every client’s events, under your own brand.'], ...TOUR.brand.slice(0, 1), [navSel('whitelabel'), 'White-label', 'Your name, colour and domain on everything clients see.'], ...TOUR.brand.slice(2)];
let spot = null;
const visible = sel => $$(sel).find(n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; });
const routeOf = st => st[3] || ((st[0] || '').match(/href="#\/([a-z-]+)"/) || [])[1];
function steps() { const k = kind(); return [[null, `Here’s your Studio, ${first()}`, `A guided walk round the real screens: ${(TOUR[k] || []).length} stops. Press Play to watch it, or Next to go at your pace.`], ...(TOUR[k] || [])].filter(st => !st[0] || routeOf(st) || visible(st[0])); }
const here = () => location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
function startSpot(play) { if (!S.session) return; if (here() !== 'home') { location.hash = '#/home'; setTimeout(() => startSpot(play), 650); return; } spot = { i: 0, list: steps(), play: !!play }; drawSpot(); }
function endSpot(done) {
  if (!spot) return; clearTimeout(spot.timer); spot = null; const box = $('#spot'); if (box) box.innerHTML = ''; $('#spotcur')?.classList.remove('on'); document.documentElement.classList.remove('spotting');
  S.spotDone = S.spotDone || {}; S.spotDone[S.session.user] = true; save();
  toast(done ? 'That’s the tour. Ask the crew anything, any time.' : 'Tour stopped. Restart it from your account menu or Settings.');
}
const pause = ms => new Promise(r => setTimeout(r, ms));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// the cursor glides to what the step is about, and taps what it opens
async function glide(el, tap) {
  let c = $('#spotcur'); if (!c) { c = document.createElement('div'); c.id = 'spotcur'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.6L9.6 19.5z"/></svg><i></i>'; document.body.appendChild(c); }
  const r = el?.getBoundingClientRect(); if (!r || !r.width) { c.classList.remove('on'); return; }
  c.classList.add('on'); c.style.left = Math.round(r.left + Math.min(r.width / 2, 70)) + 'px'; c.style.top = Math.round(r.top + Math.min(r.height / 2, 40)) + 'px';
  await pause(still ? 0 : 620);
  if (tap) { c.classList.remove('tap'); void c.offsetWidth; c.classList.add('tap'); await pause(240); }
}
async function drawSpot() {
  const me = spot; if (!me) return; clearTimeout(me.timer); const tok = me.tok = (me.tok || 0) + 1;
  let box = $('#spot'); if (!box) { box = document.createElement('div'); box.id = 'spot'; document.body.appendChild(box); }
  const st = me.list[me.i], [sel0, t, d, go] = st, route = routeOf(st), n = me.list.length, last = me.i === n - 1;
  document.documentElement.classList.add('spotting');
  if (route && here() !== route) { box.classList.add('moving'); const link = visible(sel0) || visible(navSel(route)); await glide(link, true); if (spot !== me || me.tok !== tok) return; location.hash = '#/' + route; await pause(800); if (spot !== me || me.tok !== tok) return; window.scrollTo({ top: 0 }); }
  const sel = route && !go ? '.view .sh' : sel0, tgt = sel && visible(sel);
  if (tgt) { const r = tgt.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) { tgt.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); await pause(450); } }
  box.classList.remove('moving');
  box.innerHTML = `<div class="spot-bg" data-act="spot-noop"></div><div class="spot-hole ${tgt ? '' : 'none'}"></div>
    <div class="spot-card" role="dialog" aria-modal="true" aria-label="Tour, step ${me.i + 1} of ${n}"><div class="row" style="margin-bottom:10px"><span class="mono muted">${me.i + 1} of ${n}</span><span class="fl"></span><button class="ib" type="button" data-act="spot-end" aria-label="End tour">${ic('x')}</button></div>
      <div class="spot-prog"><i style="--w:${((me.i + 1) / n * 100).toFixed(1)}%"></i></div>
      <h3>${esc(t)}</h3><p>${sents(d)}</p>
      <div class="row" style="margin-top:16px"><button class="btn sm" type="button" data-act="spot-end">${me.i ? 'End' : 'Not now'}</button><span class="fl"></span>${me.i ? `<button class="btn sm" type="button" data-act="spot-back">Back</button>` : ''}<button class="btn sm spot-pp" type="button" data-act="spot-pause">${me.play ? '❚❚ Pause' : '▶ Play'}</button><button class="btn pri sm" type="button" data-act="spot-next">${last ? 'Done' : 'Next'}${last ? '' : ic('arrow')}</button></div></div>`;
  const place = () => {
    if (!spot) return; const hole = $('.spot-hole', box), cardEl = $('.spot-card', box), el = sel && visible(sel);
    const cw = Math.min(340, innerWidth - 24); cardEl.style.width = cw + 'px';
    if (!el) { cardEl.style.left = Math.round((innerWidth - cw) / 2) + 'px'; cardEl.style.top = Math.round(innerHeight / 2 - cardEl.offsetHeight / 2) + 'px'; return; }
    const r = el.getBoundingClientRect(), pad = 6, ch = cardEl.offsetHeight, rr = { top: Math.max(4, r.top), bottom: Math.min(innerHeight - 4, r.bottom) };
    Object.assign(hole.style, { left: r.left - pad + 'px', top: rr.top - pad + 'px', width: r.width + pad * 2 + 'px', height: rr.bottom - rr.top + pad * 2 + 'px', borderRadius: Math.min(28, parseFloat(getComputedStyle(el).borderRadius) + pad || 14) + 'px' });
    let top = rr.bottom + 14, left = r.left;
    if (top + ch > innerHeight - 12) top = rr.top - ch - 14;
    if (top < 12) { top = Math.max(12, Math.min(innerHeight - ch - 12, rr.top)); left = r.right + 14 + cw < innerWidth ? r.right + 14 : r.left - cw - 14; }
    if (left < 12 || left + cw > innerWidth - 12) { left = (innerWidth - cw) / 2; top = innerHeight - ch - 16; }
    cardEl.style.left = Math.round(Math.max(12, Math.min(innerWidth - cw - 12, left))) + 'px'; cardEl.style.top = Math.round(Math.max(12, top)) + 'px';
  };
  place(); setTimeout(place, 380); me.place = place;
  if (!route || go) glide(tgt, false); else glide(visible(navSel(route)), false);
  $('.spot-card .btn.pri', box)?.focus({ preventScroll: true });
  if (me.play) me.timer = setTimeout(() => { if (spot === me) (last ? endSpot(true) : A['spot-next']()); }, 6500);
}
addEventListener('resize', () => spot?.place?.()); addEventListener('scroll', () => spot?.place?.(), { passive: true });
addEventListener('keydown', e => { if (!spot) return; if (e.key === 'Escape') { e.stopPropagation(); endSpot(false); } else if (e.key === 'ArrowRight') A['spot-next'](); else if (e.key === 'ArrowLeft') A['spot-back'](); }, true);
act('spot', () => { spot = null; startSpot(); });
act('spot-play', () => { if (spot) { spot.play = true; drawSpot(); return; } startSpot(true); });
act('spot-pause', () => { if (!spot) return; spot.play = !spot.play; drawSpot(); });
act('spot-next', () => { if (!spot) return; if (spot.i >= spot.list.length - 1) return endSpot(true); spot.i++; drawSpot(); });
act('spot-back', () => { if (!spot || !spot.i) return; spot.i--; spot.play = false; drawSpot(); });
act('spot-end', () => endSpot(false));
act('spot-noop', () => {});
// the welcome (choices) runs first; when it closes, the spotlight walks round the real screen once
{ const orig = A['tour-skip']; act('tour-skip', (el, e) => { const fresh = !(S.spotDone || {})[S.session.user]; orig(el, e); if (fresh && el.tagName !== 'A') setTimeout(startSpot, 500); }); }

/* ================================================================== Search: a palette that jumps anywhere (like Remoto AIOS). Ask is the crew; search is places. */
import { myApprovals, mine } from './accounts.js?v=16';
const box = (id, cls) => { let n = $('#' + id); if (!n) { n = document.createElement('div'); n.id = id; n.className = cls; document.body.appendChild(n); } return n; };
function commands() {
  const k = kind(), off = (S.cfg.off || {})[k] || [], out = [];
  (NAV[k] || []).forEach(([g, it]) => it.filter(x => !off.includes(x[0])).forEach(([id, l, i]) => out.push({ l, hint: g || 'Go to', href: '#/' + id, i })));
  if (ROUTES[k]?.create) out.push({ l: 'Create an event', hint: 'Action', href: '#/create', i: 'plus' });
  scoped().forEach(e => out.push({ l: e.name, hint: 'Event · ' + day(e.date), href: '#/event/' + e.id + (k === 'organizer' ? '' : '/overview'), i: 'cal' }));
  if (ROUTES[k]?.venues) VENUES.forEach(v => out.push({ l: v.name, hint: 'Venue · ' + v.city, href: '#/venues/' + encodeURIComponent(v.city), i: 'pin' }));
  if (ROUTES[k]?.talent) TALENT.forEach(t => out.push({ l: t.name, hint: 'Talent · ' + t.role, href: '#/talent', i: 'star' }));
  if (isHQ()) Object.entries(ACCOUNTS).filter(([id]) => id !== 'hq').forEach(([id, a]) => out.push({ l: a.name, hint: 'Preview · ' + KINDS[a.kind].label, act: 'preview', id, i: 'eye' }));
  out.push({ l: 'Settings', hint: 'Account', href: '#/settings', i: 'gear' }, { l: 'Take the tour', hint: 'Help', act: 'spot', i: 'eye' });
  return out;
}
let pal = null;
function drawPal() {
  const q = pal.q.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
  const hits = commands().filter(c => words.every(w => (c.l + ' ' + c.hint).toLowerCase().includes(w))).slice(0, 9);
  if (q) hits.push({ l: `Ask the crew: “${pal.q.trim()}”`, hint: '⌘J', ask: true, i: 'spark' });
  pal.hits = hits; pal.i = Math.min(pal.i, Math.max(0, hits.length - 1));
  $('#palList').innerHTML = hits.length ? hits.map((c, i) => `<button type="button" class="ph ${i === pal.i ? 'on' : ''}" data-act="pal-go" data-i="${i}">${ic(c.i)}<span>${esc(c.l)}</span><small>${esc(c.hint)}</small>${i < 9 && !c.ask ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('') : '<p class="muted" style="margin:18px;text-align:center">No matches</p>';
}
function openPal() {
  if (!S.session) return; const n = box('pal', 'pal');
  pal = { q: '', i: 0, hits: [] };
  n.innerHTML = `<div class="pal-bg" data-act="pal-close"></div><div class="pal-card" role="dialog" aria-label="Search"><label class="pal-in">${ic('search')}<input id="palIn" placeholder="Jump anywhere: pages, events, venues, talent…" autocomplete="off" spellcheck="false"><kbd>esc</kbd></label><div id="palList" class="pal-list"></div></div>`;
  n.classList.add('on'); drawPal();
  const inp = $('#palIn'); inp.focus();
  inp.addEventListener('input', () => { pal.q = inp.value; pal.i = 0; drawPal(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); pal.i = Math.min(pal.i + 1, pal.hits.length - 1); drawPal(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pal.i = Math.max(pal.i - 1, 0); drawPal(); }
    else if (e.key === 'Enter') { e.preventDefault(); goPal(pal.i); }
    else if (e.key === 'Escape') closePal();
    else if (/^[1-9]$/.test(e.key) && (e.metaKey || e.ctrlKey || !inp.value)) { e.preventDefault(); goPal(+e.key - 1); }
  });
}
function closePal() { const n = $('#pal'); if (n) { n.classList.remove('on'); n.innerHTML = ''; } pal = null; }
function goPal(i) {
  const c = pal?.hits[i]; if (!c) return; const q = pal.q.trim(); closePal();
  if (c.ask) A.cmd({ dataset: { q } });
  else if (c.act) A[c.act]({ dataset: { id: c.id }, closest: () => null, tagName: 'BUTTON' });
  else location.hash = c.href;
}
act('search', () => pal ? closePal() : openPal());
act('pal-go', el => goPal(+el.dataset.i));
act('pal-close', closePal);
document.addEventListener('mousemove', e => { const b = e.target.closest?.('.ph'); if (!b || !pal || +b.dataset.i === pal.i) return; pal.i = +b.dataset.i; $$('.ph').forEach((x, i) => x.classList.toggle('on', i === pal.i)); });

/* ================================================================== Notifications: what changed for you, with unread state */
function notes() {
  const k = kind(), out = [];
  myApprovals().filter(a => a.state === 'waiting' && (isHQ() ? a.for === 'hq' : true)).forEach(a => out.push({ id: 'ap-' + a.id, i: 'check', t: 'Needs your approval', s: a.title + (ev(a.ev) ? ' · ' + ev(a.ev).name : ''), href: isHQ() ? '#/inbox' : '#/approvals' }));
  mine(S.threads || []).filter(t => t.unread).forEach(t => out.push({ id: 'th-' + t.id + '-' + t.msgs.length, i: 'msg', t: t.who + ' wrote', s: t.last, href: '#/messages' }));
  if (k === 'supplier') S.offers.filter(o => o.acct === acctId() && o.state === 'sent').forEach(o => out.push({ id: 'of-' + o.id, i: 'inbox', t: 'New offer', s: o.what + ' · ' + money(o.fee), href: '#/offers' }));
  if (k === 'venue') S.holds.filter(h => h.venue === acct().venue && h.state === 'requested').forEach(h => out.push({ id: 'ho-' + h.id, i: 'cal', t: 'Hold requested', s: h.what + ' · ' + h.date, href: '#/dates' }));
  if (k === 'sponsor') SP.placements.flatMap(p => p.owe).forEach((o, i) => out.push({ id: 'ow-' + i, i: 'file', t: 'Deliverable due', s: o, href: '#/placements' }));
  if (k === 'organizer') out.push({ id: 'tb-solstice', i: 'ticket', t: 'From Tabulah', s: '46 tickets sold today for Solstice', href: '#/tabulah' });
  const evIds = new Set(scoped().map(e => e.id));
  (S.feed || []).filter(f => evIds.has(f.ev) && f.who !== viewer()?.name).slice(0, 5).forEach((f, i) => out.push({ id: 'fd-' + f.ev + '-' + f.text.slice(0, 24), i: 'live', t: f.who + ' · ' + f.org, s: f.text, href: '#/event/' + f.ev + (k === 'organizer' ? '' : '/overview'), when: f.t }));
  return out;
}
const seen = () => { S.seen = S.seen || {}; return S.seen[S.session.user] = S.seen[S.session.user] || []; };
function bell() { if (!S.session) return; const n = notes().filter(x => !seen().includes(x.id)).length; $$('[data-act=notes] .dot').forEach(d => d.style.display = n ? '' : 'none'); $$('[data-act=notes]').forEach(b => b.setAttribute('aria-label', n ? `Notifications, ${n} unread` : 'Notifications')); }
function openNotes(anchor) {
  const n = box('npanel', 'npanel'), list = notes(), s = seen();
  const r = anchor.getBoundingClientRect(), w = Math.min(380, innerWidth - 24);
  n.style.width = w + 'px'; n.style.top = Math.round(r.bottom + 8) + 'px'; n.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.right - w))) + 'px';
  n.innerHTML = `<div class="row" style="padding:6px 8px 10px"><b style="font:500 16px/1 var(--display)">Notifications</b><span class="fl"></span>${list.some(x => !s.includes(x.id)) ? `<button class="chip" type="button" data-act="notes-read">Mark all read</button>` : ''}</div>
    <div class="nlist">${list.length ? list.map(x => `<a class="ni2 ${s.includes(x.id) ? '' : 'new'}" href="${x.href}" data-act="note-go" data-id="${esc(x.id)}"><span class="rb">${ic(x.i)}</span><span class="tx"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.when ? `<time>${esc(x.when)}</time>` : ''}</a>`).join('') : '<p class="muted" style="margin:16px 8px">You’re all caught up.</p>'}</div>`;
  n.classList.add('on');
}
const closeNotes = () => $('#npanel')?.classList.remove('on');
act('notes', el => $('#npanel.on') ? closeNotes() : openNotes(el));
act('notes-read', () => { const s = seen(); notes().forEach(x => s.includes(x.id) || s.push(x.id)); save(); bell(); openNotes(visible('[data-act=notes]')); });
act('note-go', el => { const s = seen(); if (!s.includes(el.dataset.id)) s.push(el.dataset.id); save(); closeNotes(); bell(); location.hash = el.getAttribute('href'); });
document.addEventListener('click', e => { if (!e.target.closest('#npanel,[data-act=notes]')) closeNotes(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeNotes(); closePal(); } });
{ const t = hooks.tour; hooks.tour = () => { t && t(); bell(); }; }

/* ================================================================== Text that doesn't fit ends in “…”; hovering shows all of it */
document.addEventListener('mouseover', e => {
  const el = e.target.closest?.('b, small, span, em, h3, p, a, button'); if (!el || el.title) return;
  if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === 'ellipsis') el.title = el.textContent.trim();
});
