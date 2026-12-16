// The Conductor: turns one sentence into a visible plan, hands each step to a specialist,
// and stops at a gate before anything spends money, signs or reaches a guest.
import { isHQ } from './accounts.js?v=10';
import { assist } from './assist.js?v=10';
import { S, save, log, ev, nextId, emit } from './store.js?v=10';
import { VENUES, TALENT, SEGMENTS, AGENTS } from './data.js?v=10';
import { adapters } from './connectors.js?v=10';
import { money, num, pct, day, esc } from './ui.js?v=10';

const wait = ms => new Promise(r => setTimeout(r, ms));
const has = (t, ...w) => w.some(x => t.includes(x));
const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));

const CITIES = [['los angeles', 'Los Angeles'], [' la ', 'Los Angeles'], ['santa monica', 'Los Angeles'], ['hollywood', 'Los Angeles'], ['miami', 'Miami'], ['new york', 'New York'], ['nyc', 'New York'], ['san francisco', 'San Francisco'], [' sf ', 'San Francisco'], ['paris', 'Paris'], ['dubai', 'Dubai'], ['ibiza', 'Ibiza'], ['london', 'London'], ['beverly hills', 'Los Angeles']];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const FORMATS = [['launch', 'Launch', 700], ['festival', 'Festival', 120], ['summit', 'Customer summit', 450], ['conference', 'Conference', 380], ['vip', 'VIP event', 900], ['dinner', 'VIP event', 900], ['party', 'Party', 260], ['activation', 'Activation', 180], ['pop-up', 'Activation', 180], ['popup', 'Activation', 180], ['ticketed', 'Ticketed event', 140]];
const OUTCOMES = { 'Launch': 'Pre-orders and press mentions', 'Festival': 'Tickets sold', 'Customer summit': 'Meetings booked', 'Conference': 'Qualified leads', 'VIP event': 'Private follow-ups booked', 'Party': 'Returning guests', 'Activation': 'Opted-in leads', 'Ticketed event': 'Tickets sold' };

function findEvent(t) {
  const keys = [['rivian', 'e1'], ['pier play', 'e2'], ['delta', 'e3'], ['aston', 'e4'], ['nights of wonder', 'e5'], ['transamerica', 'e5'], ['wonder', 'e5'], ['thrill city', 'e6'], ['monuments', 'e7'], ['eiffel', 'e7']];
  for (const [k, id] of keys) if (t.includes(k)) return ev(id);
  return S.events.find(e => e.id.length > 2 && t.includes(e.name.toLowerCase().split(':')[0].split(' ')[0]));
}

export function parseBrief(text) {
  const t = ' ' + text.toLowerCase().replace(/[.,!?]/g, ' ') + ' ';
  const g = t.match(/(\d[\d,]*)\s*(k\s)?\s*(guests|vips|people|attendees|tastemakers|clients|pax)/);
  let guests = g ? parseInt(g[1].replace(/,/g, ''), 10) * (g[2] ? 1000 : 1) : 300;
  const city = (CITIES.find(c => t.includes(c[0])) || [0, 'Los Angeles'])[1];
  const mi = MONTHS.findIndex(m => t.includes(' ' + m) || t.includes(' ' + m.slice(0, 3) + ' '));
  const f = FORMATS.find(x => t.includes(x[0])) || ['', 'VIP event', 600];
  const brandM = text.match(/\bfor\s+([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,2})/);
  const brand = brandM && !/^(The|A|An|Our|My)$/.test(brandM[1]) ? brandM[1] : '';
  const month = mi >= 0 ? mi + 1 : 4, year = month <= 12 && month >= 1 ? (month >= 12 ? 2026 : 2027) : 2027;
  const date = `${year}-${String(month).padStart(2, '0')}-${String(mi >= 0 ? 18 : 24).padStart(2, '0')}`;
  const budget = Math.round(guests * f[2] / 5000) * 5000 || 50000;
  return { guests, city, date, format: f[1], brand, budget, outcome: OUTCOMES[f[1]] };
}

const pickVenues = (city, guests) => VENUES.filter(v => v.city === city && v.cap >= guests * .8).sort((a, b) => b.fit - a.fit).slice(0, 3).concat(VENUES.filter(v => v.cap >= guests).sort((a, b) => b.fit - a.fit)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
const pickTalent = n => TALENT.slice().sort((a, b) => b.match - a.match).slice(0, n);

// Each intent returns { intro, steps:[{agent,label,detail,run,gate}], outro }
const INTENTS = [
  { id: 'plan', test: t => has(t, 'plan', 'create', 'build', 'launch', 'throw', 'host', 'organize', 'organise', 'new event') && !has(t, 'report', 'recap', 'partner', 'sponsor', 'tier', 'activation', 'invite', 'campaign', 'venue', 'next edition'), make: planEvent },
  { id: 'approvals', test: t => has(t, 'approv', "what's left", 'whats left', 'waiting', 'sign off', 'sign-off'), make: approvals },
  { id: 'campaign', test: t => has(t, 'invite', 'pre-sale', 'presale', 'campaign', 'segment', 'email', 'sms', 'remind'), make: campaign },
  { id: 'partner', test: t => has(t, 'sponsor', 'partner', 'activation', 'test drive', 'test-drive'), make: partner },
  { id: 'report', test: t => has(t, 'report', 'recap', 'roi', 'result', 'how did', 'returning'), make: report },
  { id: 'live', test: t => has(t, 'live', 'tonight', 'check-in', 'check in', 'door', 'capacity'), make: live },
  { id: 'venue', test: t => has(t, 'venue', 'location', 'space'), make: venues },
  { id: 'talent', test: t => has(t, 'talent', 'dj', 'performer', 'artist', 'band'), make: talent },
  { id: 'budget', test: t => has(t, 'budget', 'cost', 'spend', 'margin'), make: budget },
  { id: 'brief', test: t => has(t, 'brief', 'lead', 'inbound'), make: briefs },
];

export async function conduct(text, ui) {
  // the AI works with data. It never changes the app itself: that is configuration, done by people in Settings.
  if (/\b(change|edit|add|remove|rename|customi[sz]e|redesign|hide|move|delete|turn off|turn on)\b.*\b(menu|page|screen|platform|app|dashboard|layout|colou?rs?|theme|button|tab|feature|settings|logo|sidebar|navigation|role|permission)s?\b/i.test(text)) {
    return ui.say(`I work with your data: I can find things, add and update events, guests, briefs and campaigns, and draft plans and reports.<br>I can’t change the app itself. ${isHQ() ? 'You do that in Settings, and platform configuration is admin only.' : 'You choose your own home and shortcuts in Settings; the rest is set by your RASA team.'}`, [['Open Settings', '#/settings']]);
  }
  if (!isHQ()) return assist(text, ui);
  const t = ' ' + text.toLowerCase() + ' ';
  const intent = INTENTS.find(i => i.test(t));
  // a configured cloud model gets the first word; the local crew still does the work it can verify
  if (adapters.model.configured()) {
    try { const r = await adapters.model.plan(text, { role: 'hq', events: S.events.map(e => ({ id: e.id, name: e.name, stage: e.stage })) }); if (r && r.reply) ui.say(esc(r.reply)); }
    catch (e) { ui.say(`The cloud model didn't answer (${esc(e.message)}), so the local crew is handling this.`); }
  }
  if (!intent) return fallback(text, ui);
  const job = intent.make(text, t);
  if (job.intro) ui.say(job.intro);
  if (job.html) ui.say(job.html);
  if (!job.steps.length) { if (job.outro) ui.say(job.outro, job.actions); emit('data'); return; }
  const card = ui.plan(job.steps);
  for (let i = 0; i < job.steps.length; i++) {
    const s = job.steps[i];
    card.set(i, 'run');
    await wait(520 + Math.random() * 520);
    let res = '';
    try { res = s.run ? await s.run() : ''; } catch (e) { res = 'Could not finish: ' + e.message; }
    card.set(i, s.gate ? 'wait' : 'ok', res);
    if (s.agent && !s.gate) log(s.agent, s.log || s.label, job.ev);
  }
  card.done();
  if (job.outro) ui.say(job.outro, job.actions);
  emit('data');
}

function fallback(text, ui) {
  ui.say(`I can plan an event, chase approvals, build a guest campaign, set up a partner activation, pull a report or open Live mode. Try one of these:`,
    [['Plan a launch for 300 VIPs in LA this April', 'ask'], ["What's waiting for approval?", 'ask'], ['How did Thrill City do?', 'ask'], ['Invite Pier Play alumni to the summer pre-sale', 'ask']]);
}

function planEvent(text) {
  const b = parseBrief(text), id = nextId('e'), vs = pickVenues(b.city, b.guests), ts = pickTalent(3);
  const seg = SEGMENTS.filter(s => s.city === b.city || s.city === 'All cities').sort((a, c) => c.ret - a.ret)[0] || SEGMENTS[1];
  const name = (b.brand ? b.brand + ' ' : '') + (b.format === 'Launch' ? 'Launch Night' : b.format);
  const e = { id, name, brand: 'rasa', stage: 'plan', date: b.date, city: b.city, venue: vs[0]?.id || null, format: b.format, guests: b.guests, budget: b.budget, spent: 0, img: vs[0]?.img || 'img/m-purple.webp', outcome: { label: b.outcome, target: Math.round(b.guests * .6), now: 0, unit: '' }, health: 'good', next: 'Review the plan with the client' };
  return {
    ev: id,
    intro: `On it. Here's the plan before anything runs: a ${esc(b.format.toLowerCase())} for ${num(b.guests)} guests in ${esc(b.city)}, ${day(b.date, true)}.`,
    steps: [
      { agent: 'strategist', label: 'Set the outcome', detail: AG.strategist.name, run: () => { S.events.unshift(e); save(); return `${b.outcome}, target ${num(e.outcome.target)}. Measured in Tabulah from day one.`; } },
      { agent: 'creative', label: 'Draft three directions', detail: AG.creative.name, run: () => 'Midnight Runway · Golden Hour Club · After Dark Garden' },
      { agent: 'producer', label: `Shortlist venues in ${b.city}`, detail: AG.producer.name, run: () => vs.map(v => v.name).join(' · ') },
      { agent: 'producer', label: 'Draft run of show and budget', detail: AG.producer.name, run: () => { S.run[id] = [['5:00 pm', 'Crew call', 'Production'], ['6:30 pm', 'Doors and arrival', 'Guest flow'], ['7:30 pm', 'Welcome and reveal', 'Show'], ['8:15 pm', ts[0].role + ': ' + ts[0].name, 'Talent'], ['10:30 pm', 'Close', 'Production']]; return `5 moments · budget range ${money(b.budget * .85)} to ${money(b.budget * 1.15)}`; } },
      { agent: 'talent', label: 'Match talent', detail: AG.talent.name, run: () => ts.map(x => x.name).join(' · ') },
      { agent: 'audience', label: 'Find the guests in Tabulah', detail: AG.audience.name, run: () => `${seg.name}: ${num(seg.size)} people, ${pct(seg.ret)} come back` },
      { agent: 'producer', label: `Hold ${vs[0]?.name || 'the venue'}`, detail: 'Needs your OK: holds can cost a fee', gate: true, run: () => { S.approvals.unshift({ id: nextId('a'), ev: id, title: 'Venue hold: ' + (vs[0]?.name || 'venue'), detail: day(b.date) + ' · not held yet', who: 'You', state: 'waiting', kind: 'venue' }); return 'Waiting for your approval'; } },
    ],
    outro: `${esc(name)} is drafted in Plan. Nothing was booked: the venue hold waits for you.`,
    actions: [['Open the event room', '#/event/' + id + '/overview'], ['Review approvals', '#/home']],
  };
}

function approvals() {
  const list = S.approvals.filter(a => a.state === 'waiting');
  return {
    intro: list.length ? `${list.length} things are waiting. I checked each one against its event.` : 'Nothing is waiting for approval right now.',
    steps: [],
    html: list.length ? `<div class="stack">${list.slice(0, 5).map(a => `<div class="li ap"><img class="th" src="${ev(a.ev)?.img || 'img/m-purple.webp'}" alt="" loading="lazy"><div class="tx"><b>${esc(a.title)}</b><small>${esc(ev(a.ev)?.name || '')} · ${esc(a.detail)}</small></div><span class="ac"><button class="btn sm" data-act="decline" data-id="${a.id}">Not now</button><button class="btn sm go" data-act="approve" data-id="${a.id}">Approve</button></span></div>`).join('')}</div>` : '',
    outro: list.length ? 'Approve them here or from Home.<br>I never approve on anyone’s behalf.' : '',
    actions: [['Open Home', '#/home']],
  };
}

function campaign(text, t) {
  const e = findEvent(t) || ev('e2');
  const seg = SEGMENTS.find(s => t.includes(s.name.toLowerCase().split(',')[0].split(' ')[0])) || (e.city === 'San Francisco' ? SEGMENTS[4] : SEGMENTS[0]);
  const c = { id: nextId('c'), ev: e.id, seg: seg.id, name: `${e.name}: ${seg.name}`, size: seg.size, channel: 'Email + SMS', state: 'draft' };
  return {
    ev: e.id,
    intro: `I'll build the campaign in Tabulah for ${esc(e.name)} and stop before it sends.`,
    steps: [
      { agent: 'audience', label: 'Pick the audience', detail: AG.audience.name, run: async () => { await adapters.tabulah.segments(); return `${seg.name}: ${num(seg.size)} people, only those who opted in`; } },
      { agent: 'creative', label: 'Write the message', detail: AG.creative.name, run: () => `“You were there last time. Your early access to ${e.name} opens Friday.”` },
      { agent: 'audience', label: 'Set timing and the offer', detail: AG.audience.name, run: () => 'Friday 10 am local · 48-hour early access · referral perk' },
      { agent: 'audience', label: `Send to ${num(seg.size)} guests`, detail: 'Needs your OK: messages reach real people', gate: true, run: async () => { await adapters.tabulah.createCampaign(c); S.approvals.unshift({ id: nextId('a'), ev: e.id, title: 'Send campaign: ' + seg.name, detail: `${num(seg.size)} people · Email + SMS`, who: 'You', state: 'waiting', kind: 'campaign' }); return 'Drafted, waiting for your approval'; } },
    ],
    outro: `The draft is in Audience. It sends only when you approve it.`,
    actions: [['Open Audience', '#/audience'], ['Open approvals', '#/home']],
  };
}

function partner(text, t) {
  const e = findEvent(t) || ev('e2');
  return {
    ev: e.id,
    intro: `I'll sketch a partner activation for ${esc(e.name)} that's sold on an outcome, not on exposure.`,
    steps: [
      { agent: 'partners', label: 'Choose the outcome', detail: AG.partners.name, run: () => has(t, 'test drive', 'car', 'rivian', 'aston') ? 'Test drives booked, confirmed by the partner' : 'Opted-in leads, confirmed by the partner' },
      { agent: 'partners', label: 'Place the partner in the guest flow', detail: AG.partners.name, run: () => 'Branded tier · post-purchase offer · one qualifying question · branded pass' },
      { agent: 'analyst', label: 'Forecast the funnel', detail: AG.analyst.name, run: () => `${num((e.sold || e.guests) * 5)} see it · ${num((e.sold || e.guests) * .5)} click · ${num((e.sold || e.guests) * .08)} act` },
    ],
    outro: 'Open the builder to tune it and send it to the partner.',
    actions: [['Open the activation builder', '#/partners']],
  };
}

function report(text, t) {
  const e = findEvent(t) || ev('e6');
  const o = e.outcome, hit = o.unit === '%' ? `${pct(o.now)} vs ${pct(o.target)} goal` : `${num(o.now)} of ${num(o.target)}`;
  return {
    ev: e.id,
    intro: `Pulling the numbers for ${esc(e.name)} from Tabulah.`,
    steps: [
      { agent: 'analyst', label: 'Outcome against the brief', detail: AG.analyst.name, run: () => `${o.label}: ${hit}` },
      { agent: 'analyst', label: 'Returning guests', detail: AG.analyst.name, run: () => e.returning ? `${pct(e.returning)} came from an earlier edition` : 'First edition: baseline set' },
      { agent: 'analyst', label: 'Spend', detail: AG.analyst.name, run: () => `${money(e.spent)} of ${money(e.budget || e.spent)}` },
    ],
    outro: 'The full report is in Insights.',
    actions: [['Open Insights', '#/insights/' + e.id]],
  };
}

function live() {
  const e = ev('e5'), n = S.checkins.e5;
  return {
    ev: e.id, intro: `${esc(e.name)} is live tonight.`,
    steps: [{ agent: 'analyst', label: 'Check-ins', detail: 'Tabulah door app', run: () => `${num(n)} of ${num(e.guests)} in (${pct(n / e.guests)})` }, { agent: 'producer', label: 'Run of show', detail: AG.producer.name, run: () => 'On time. Next: aerial set at 8:30 pm' }],
    outro: '', actions: [['Open Live mode', '#/live']],
  };
}

function venues(text, t) {
  const b = parseBrief(text), vs = pickVenues(b.city, b.guests);
  return { intro: `Venues in ${esc(b.city)} for about ${num(b.guests)} guests:`, steps: vs.map(v => ({ agent: 'producer', label: v.name, detail: `${v.type} · up to ${num(v.cap)}`, run: () => `Fit ${v.fit} · free ${v.free.join(', ')}` })), outro: '', actions: [['Open Venues', '#/venues']] };
}
function talent() {
  return { intro: 'Best matches from the roster:', steps: pickTalent(3).map(x => ({ agent: 'talent', label: x.name, detail: x.role, run: () => `Match ${x.match} · ${money(x.fee)}` })), outro: '', actions: [['Open Talent', '#/talent']] };
}
function budget(text, t) {
  const e = findEvent(t) || ev('e1');
  return { ev: e.id, intro: `${esc(e.name)} budget:`, steps: [{ agent: 'producer', label: 'Committed', detail: 'Booked and signed', run: () => `${money(e.spent)} of ${money(e.budget)} (${pct(e.spent / (e.budget || 1))})` }, { agent: 'producer', label: 'Biggest open item', detail: 'Quotes not yet signed', run: () => 'Catering quote $54K, due Jan 5' }], outro: '', actions: [['Open the budget', '#/event/' + e.id + '/budget']] };
}
function briefs() {
  const b = S.briefs[0];
  return { intro: `${S.briefs.length} briefs came in. The strongest fit:`, steps: [{ agent: 'strategist', label: `${b.company}: ${b.build.join(', ')}`, detail: b.name, run: () => `Fit ${b.fit}. ${b.needs}` }], outro: '', actions: [['Open Briefs', '#/briefs']] };
}
