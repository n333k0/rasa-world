// The Conductor: turns one sentence into a visible plan, hands each step to a specialist,
// and stops at a gate before anything spends money, signs or reaches a guest.
import { isHQ, USERS, ACCOUNTS, canWrite } from './accounts.js?v=27';
const canAct = () => isHQ() && canWrite();
import { assist, JOURNEY, journey } from './assist.js?v=27';
import { S, save, log, ev, nextId, emit } from './store.js?v=27';
import { VENUES, TALENT, SEGMENTS, AGENTS, pnl, PLAN_MARGIN } from './data.js?v=27';
import { adapters } from './connectors.js?v=27';
import { trimEvent } from './livemodel.js?v=27';
import { smallTalk } from './talk.js?v=27';
import { money, num, pct, day, esc } from './ui.js?v=27';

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
  // "120 founders", "300 tastemakers", "2k fans": a number before a word for people (not money, not dates)
  const g = t.match(/(\d[\d,]*)\s*(k\s)?\s*(guests|vips|people|attendees|tastemakers|clients|pax|founders|creators|fans|friends|members|investors|press|journalists|influencers|customers|executives|leaders|owners|partners|students|employees|staff|buyers|collectors|artists|dealers|ceos|cmos|designers|developers)/) || t.match(/(?:for|with|of)\s+(\d[\d,]*)\s*(k\s)?\s*(?!k\b|usd|dollars|\$)([a-z]+s)\b/);
  let guests = g ? parseInt(g[1].replace(/,/g, ''), 10) * (g[2] ? 1000 : 1) : 300;
  const city = (CITIES.find(c => t.includes(c[0])) || [0, 'Los Angeles'])[1];
  const mi = MONTHS.findIndex(m => t.includes(' ' + m) || t.includes(' ' + m.slice(0, 3) + ' '));
  const f = FORMATS.find(x => t.includes(x[0])) || ['', 'VIP event', 600];
  const brandM = text.match(/\bfor\s+([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,2})/);
  const brand = brandM && !/^(The|A|An|Our|My)$/.test(brandM[1]) ? brandM[1] : '';
  const month = mi >= 0 ? mi + 1 : 4, year = month <= 12 && month >= 1 ? (month >= 12 ? 2026 : 2027) : 2027;
  const date = `${year}-${String(month).padStart(2, '0')}-${String(mi >= 0 ? 18 : 24).padStart(2, '0')}`;
  // a budget they said ("budget 90k", "$250,000", "1.2m") wins over the estimate
  const bm = text.toLowerCase().match(/(?:budget|spend|\$|usd)\s*(?:of|is|around|about|:)?\s*\$?\s*(\d+(?:[.,]\d+)?)\s*(k|m|million|thousand)?/) || text.toLowerCase().match(/\$\s*(\d+(?:[.,]\d+)?)\s*(k|m|million|thousand)?/);
  const said = bm ? parseFloat(bm[1].replace(/,(?=\d{3})/g, '')) * ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }[bm[2]] || 1) : 0;
  const budget = said >= 1000 ? Math.round(said) : Math.round(guests * f[2] / 5000) * 5000 || 50000;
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
    return ui.say(`I work with your data: I can find things, add and update events and briefs, brief sites, ads and content, and draft plans and reports.<br>I can’t change the app itself. ${isHQ() ? 'You do that in Settings, and platform configuration is admin only.' : 'You choose your own home and shortcuts in Settings; the rest is set by your RASA team.'}`, [['Open Settings', '#/settings']]);
  }
  const st = smallTalk(text, { next: 'What’s next? You can ask what’s waiting for your OK, or start something new.', name: isHQ() ? 'the Conductor' : 'your Studio crew', can: isHQ() ? 'I plan events, chase approvals, brief the site, ads and content, set up partner activations and pull reports.' : 'I tell you where your events stand, what needs your OK, and brief anything new to your RASA team.' }); if (st) return ui.say(esc(st));
  if (!isHQ()) return assist(text, ui);
  const t = ' ' + text.toLowerCase() + ' ';
  if (status(t, ui)) return;
  if (JOURNEY.test(t) && journey(t, S.events, ui)) return;
  const intent = INTENTS.find(i => i.test(t));
  if (!intent || (intent.id === 'plan' && QUESTION.test(t.trim()) && !/\b(plan|create|build|throw|host|organi[sz]e)\b/.test(t))) {
    // what the scripted crew can't answer goes to the live model, when RASA has connected one (AI crew, Live model)
    if (adapters.model.configured()) {
      try { const r = await adapters.model.plan(text, { role: 'hq', events: S.events.filter(e => !e.org).map(trimEvent), waiting: S.approvals.filter(a => a.state === 'waiting').map(a => `${a.title}: ${a.detail}`) }); if (r && r.reply) return ui.say(`${esc(r.reply)}<small class="lmtag" style="display:block;margin-top:6px;opacity:.6;font-size:11.5px">Answered by the live model</small>`); }
      catch (e) { ui.say(`The live model didn’t answer (${esc(e.message)}), so the scripted crew is answering.`); }
    }
    return fallback(text, ui);
  }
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

// questions about where things stand are answered from the events, never turned into a new plan
const STATUS = /\b(how('?s| is| are)\b.*\b(going|tracking|doing|looking|shaping up|performing|pacing)|status|where (are|do) we stand|catch me up|update me|update on|brief me on|state of)\b/;
const evName = e => e.name.split(':')[0];
// plain questions (when, who, what needs me, moving an event) are answered from the data; a question never creates an event
export const QUESTION = /^\s*(what|which|who|whom|when|where|why|how|is|are|do|does|did|can|could|should|any|anything)\b/;
function questions(t, ui, evs) {
  const f = findEvent(t), e = f && evs.includes(f) ? f : null, conductor = { name: AG.conductor?.name || 'Conductor', icon: AG.conductor?.icon || 'crew' }, producer = { name: AG.producer.name, icon: AG.producer.icon };
  const fmt = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), days = d => Math.round((Date.parse(d) - Date.parse('2026-12-16')) / 864e5);
  // moving an event: what moves with it; the venue and talent have to say yes, so those wait for approval
  if (e && /\b(move|push|reschedule|postpone|delay|bring forward|shift)\b/.test(t) && /\b(week|weeks|day|days|month|earlier|later|forward|back)\b/.test(t)) {
    const nm = { a: 1, one: 1, two: 2, three: 3, four: 4 }, mw = t.match(/\b(a|one|two|three|four|\d+)\s+(week|day|month)s?\b/), n = mw ? (nm[mw[1]] || +mw[1]) : 1, unit = mw ? mw[2] : 'week';
    const dd = n * (unit === 'week' ? 7 : unit === 'month' ? 30 : 1) * (/\b(earlier|forward|sooner)\b/.test(t) ? -1 : 1), nd = new Date(e.date + 'T12:00'); nd.setDate(nd.getDate() + dd); const to = nd.toISOString().slice(0, 10);
    const v = VENUES.find(x => x.id === e.venue), tl = (e.talent || []).map(id => TALENT.find(x => x.id === id)?.name).filter(Boolean);
    if (canAct()) { S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e.id, title: `Move the ${v?.name || 'venue'} hold to ${fmt(to)}`, detail: `${evName(e)} · from ${fmt(e.date)} · same terms`, who: 'RASA producer', state: 'waiting', kind: 'change' });
      if (tl.length) S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e.id, title: `New date for ${tl.join(' and ')}`, detail: `${evName(e)} · ${fmt(e.date)} → ${fmt(to)} · same set and fee`, who: 'RASA producer', state: 'waiting', kind: 'change' });
      log('producer', `Started moving ${evName(e)} to ${fmt(to)}: venue${tl.length ? ' and talent' : ''} asked`, e.id); save(); emit('data'); }
    ui.say(`Moving <b>${esc(e.name)}</b> from ${fmt(e.date)} to ${fmt(to)}. The venue${tl.length ? ' and the talent' : ''} have to say yes first, so ${tl.length ? 'those requests wait' : 'that request waits'} for your approval:<ul><li>${esc(v?.name || 'The venue')}: move the hold, same terms</li>${tl.length ? `<li>${esc(tl.join(' and '))}: new date, same set and fee</li>` : ''}<li>Then the posts, the ads and the deadlines move with it</li></ul>The event shows the new date once the venue confirms.`,
      [["What's waiting for approval?", 'ask'], ['Open the event', `#/event/${e.id}/overview`]], 'crew', false, producer);
    return true;
  }
  // when is it
  if (e && /\bwhen\b/.test(t) && !/\b(move|push|reschedule)\b/.test(t)) {
    const v = VENUES.find(x => x.id === e.venue), d = days(e.date);
    ui.say(`<b>${esc(e.name)}</b> is on ${fmt(e.date)}${e.end ? ` to ${fmt(e.end)}` : ''}${v ? ` at ${esc(v.name)}` : ''}, ${esc(e.city || '')}: ${e.stage === 'live' ? 'live now' : e.stage === 'done' ? 'wrapped' : `${d} days out`}.${e.next ? ` Next: ${esc(e.next)}.` : ''}`, [['Open the event', `#/event/${e.id}/overview`]], 'crew', false, producer);
    return true;
  }
  // people: a client's contact, or who someone is
  const who = Object.entries(USERS).find(([, u]) => t.includes(' ' + u.name.toLowerCase().split(' ')[0] + ' ') && u.name.split(' ').length > 1 && t.includes(u.name.toLowerCase().split(' ')[1]));
  const acct = Object.entries(ACCOUNTS).find(([, a]) => a.kind !== 'hq' && t.includes(a.name.toLowerCase().split(' ')[0]));
  if (/\bwho\b/.test(t) && (who || (acct && /\b(contact|point|person|lead|talk to|work with)\b/.test(t)))) {
    if (who) { const [, u] = who, a = ACCOUNTS[u.acct]; ui.say(`<b>${esc(u.name)}</b> is ${esc(u.title)}${a && a.kind !== 'hq' ? ` at ${esc(a.name)}` : ' at RASA'}.`, null, 'crew', false, conductor); return true; }
    const [aid, a] = acct, ppl = Object.values(USERS).filter(u => u.acct === aid), lead = USERS[a.lead];
    ui.say(`At <b>${esc(a.name)}</b>: ${ppl.length ? ppl.map(u => `<b>${esc(u.name)}</b>, ${esc(u.title)}`).join('; ') : 'no one has a seat yet'}.${lead ? ` On RASA’s side it’s ${esc(lead.name)}, ${esc(lead.title)}.` : ''}`, null, 'crew', false, conductor);
    return true;
  }
  // what needs me, and what's waiting on clients
  if (/\b(need|needs) me\b|\bwaiting on (me|us)\b|\bwhat('?s| is) on my plate\b|\bwaiting for (my )?(approval|ok)\b|\bneeds? (my )?approval\b/.test(t) || /\bwaiting on (the )?clients?\b|\bclients? (still )?need to\b/.test(t)) {
    const onClients = /clients?/.test(t), list = S.approvals.filter(a => a.state === 'waiting' && (onClients ? a.for !== 'hq' : a.for === 'hq'));
    ui.say(list.length ? `${list.length} ${onClients ? 'decision' + (list.length === 1 ? ' is' : 's are') + ' waiting on clients' : (list.length === 1 ? 'decision needs' : 'decisions need') + ' you'}:<ul>${list.slice(0, 6).map(a => `<li><b>${esc(a.title)}</b>${onClients ? ` · ${esc(ACCOUNTS[a.for]?.name || '')}` : ''} <small>${esc(a.detail || '')}</small></li>`).join('')}</ul>${list.length > 6 ? `And ${list.length - 6} more. ` : ''}${onClients ? 'I can nudge them from Home.' : 'Approve them on Home or in the Inbox. I never approve on anyone’s behalf.'}`
      : onClients ? 'Nothing is waiting on clients right now.' : 'Nothing needs you right now.', [[onClients ? 'Open Home' : 'Open the Inbox', onClients ? '#/home' : '#/inbox']], 'crew', false, conductor);
    return true;
  }
  // sales
  if (e && /\b(selling|sales|sold|tickets)\b/.test(t) && /\b(how|what|are|is)\b/.test(t)) {
    const o = e.outcome || {};
    ui.say(e.sold != null || /ticket/i.test(o.label || '') ? `<b>${esc(e.name)}</b>: ${num(e.sold ?? o.now ?? 0)} tickets sold${o.target ? ` of a ${num(o.target)} goal (${Math.round((e.sold ?? o.now ?? 0) / o.target * 100)}%)` : ''}, ${days(e.date)} days out. Tabulah runs the sales; Ophelia sends the next wave.` : `<b>${esc(e.name)}</b> isn’t ticketed: it’s by invitation, and RSVPs live in Tabulah.`, [['Open the event', `#/event/${e.id}/overview`]], 'crew', false, producer);
    return true;
  }
  // spend across the events in motion
  if (/\b(spend|spent|spending)\b/.test(t) && /\b(this month|so far|in total|overall|across|all events|we)\b/.test(t) && !e) {
    const live = evs.filter(x => x.stage !== 'done' && x.budget), sp = live.reduce((a, x) => a + (x.spent || 0), 0), bu = live.reduce((a, x) => a + x.budget, 0);
    ui.say(`Across the ${live.length} events in motion: ${money(sp)} committed of ${money(bu)}.<ul>${live.sort((a, b) => (b.spent || 0) - (a.spent || 0)).slice(0, 4).map(x => `<li>${esc(evName(x))}: ${money(x.spent || 0)} of ${money(x.budget)}</li>`).join('')}</ul>`, [['Open Finance', '#/finance']], 'crew', false, producer);
    return true;
  }
  // margin on an event
  if (e && /\b(margin|profit|make on|making on)\b/.test(t)) {
    const own = e.client === 'hq', p = pnl(e), m = PLAN_MARGIN[e.id] ?? .22;
    ui.say(p.margin != null ? `<b>${esc(e.name)}</b>: ${money(p.rev)} in, ${money(p.cost)} out (spend plus the venue’s share), so ${pct(p.margin)} margin, ${money(p.profit)} profit. The same numbers are in Finance and on Tabulah.`
      : own ? `<b>${esc(e.name)}</b> is a RASA original that isn’t selling yet: the plan carries a ${pct(m)} margin on a ${money(e.budget)} budget, ${money(e.spent || 0)} committed so far.`
      : `<b>${esc(e.name)}</b> is a client event: the fee carries a ${pct(m)} margin, about ${money(Math.round(e.budget / (1 - m) * m / 1000) * 1000)} on a ${money(e.budget)} production budget.`, [['Open Finance', '#/finance']], 'crew', false, producer);
    return true;
  }
  return false;
}
// which piece someone wants to see, from their words (null when it isn't a request to see one)
export function pieceWant(t) {
  if (!/\b(show|open|play|view|see|watch|pull up|preview)\b/.test(t) || /\b(make|create|brief|new|draft|how (is|are|did))\b/.test(t)) return null;
  const m = t.match(/\b(teaser|reel|video|film|aftermovie|key art|poster|carousel|story set|banner)\b/); if (!m) return null;
  const w = m[1], re = /teaser|reel|video|film|aftermovie/.test(w) ? /reel|teaser|video|film|aftermovie/i : /key art|poster/.test(w) ? /key art|poster/i : /carousel/.test(w) ? /carousel/i : /stor/.test(w) ? /story/i : /banner/.test(w) ? /banner|key art/i : /./;
  // the piece whose name has the very word wins, then an approved one
  return { test: x => re.test(x), score: (name, ok) => (name.toLowerCase().includes(w) ? 2 : 0) + (ok ? 1 : 0) };
}
export function status(t, ui, evs = S.events) {
  if (questions(t, ui, evs)) return true;
  // “show me the teaser”, “play the Rivian reel”: opens the piece, and its viewer, every size
  const pw = pieceWant(t);
  if (pw && evs.length) { const f = findEvent(t), e = (f && evs.includes(f) ? f : null) || evs.find(x => x.id === 'e1') || evs[0], list = (S.assets || []).filter(a => a.ev === e.id);
    const a = list.filter(a => pw.test(a.name + ' ' + (a.kind || '')))
      .sort((p, q) => pw.score(q.name, q.state === 'approved') - pw.score(p.name, p.state === 'approved'))[0], promoter = { name: AG.promoter.name, icon: AG.promoter.icon };
    if (a) { location.hash = `#/assets/${a.ev}/${a.id}`; setTimeout(() => document.querySelector('.view .avhero')?.click(), 650);
      ui.say(`Here’s <b>${esc(a.name)}</b> for ${esc(evName(e))}, in every size it comes in. Tap a size to see it in the frame of the place it runs.`, [['Open it again', `#/assets/${a.ev}/${a.id}`]], 'crew', false, promoter); return true; }
    if (list.length) { ui.say(`There’s no piece like that for ${esc(evName(e))} yet. What’s there: ${list.slice(0, 4).map(a => esc(a.name)).join(', ')}.`, [['Open Assets', `#/assets/${e.id}`], ['Brief a new piece', '#/creative']], 'crew', false, promoter); return true; } }
  const assetQ = /\b(assets?|pieces|cuts)\b/.test(t) && /\b(ready|approved|have|got|which|what)\b/.test(t) && !has(t, 'make', 'create', 'brief');
  if (!STATUS.test(t) && !assetQ) return false;
  if (!evs.length) return false;
  const f = findEvent(t), e = (f && evs.includes(f) ? f : null) || evs.find(x => x.id === 'e1') || evs.find(x => x.stage !== 'done') || evs[0];
  const ok = (S.assets || []).filter(a => a.ev === e.id && a.state === 'approved'), rv = (S.assets || []).filter(a => a.ev === e.id && a.state !== 'approved'),
    ps = (S.posts || []).filter(p => p.ev === e.id && p.state === 'scheduled'), ap = S.approvals.filter(a => a.ev === e.id && a.state === 'waiting');
  const producer = { name: AG.producer.name, icon: AG.producer.icon }, promoter = { name: AG.promoter.name, icon: AG.promoter.icon };
  if (assetQ) {
    ui.say(`${ok.length ? `${ok.length} piece${ok.length === 1 ? '' : 's'} ready for ${esc(evName(e))}:<ul>${ok.slice(0, 5).map(a => `<li>${esc(a.name)}</li>`).join('')}</ul>` : `Nothing approved yet for ${esc(evName(e))}.`}${rv.length ? `${rv.length} more ${rv.length === 1 ? 'is' : 'are'} with you or the team for review. ` : ''}Each piece comes cut for Stories, the feed and YouTube.`,
      [['Open Assets', `#/assets/${e.id}`], ...(rv.length ? [['Review creative', '#/review']] : [])], 'crew', false, promoter);
    return true;
  }
  if (has(t, ' ads', ' ad ', 'campaign')) {
    const live = evs.filter(x => x.stage !== 'done' && x.budget).slice(0, 4);
    ui.say(`Ads are briefed to RASA’s team and run once you approve them. Where each one stands:<ul>${live.map(x => { const p = (S.promo || { e1: { ads: 'live' }, e2: { ads: 'review' }, o1: { ads: 'approved' } })[x.id] || {}; return `<li><b>${esc(evName(x))}</b>: ${p.ads === 'live' ? 'live' : p.ads === 'approved' ? 'approved, going live' : p.ads === 'review' ? 'drafts waiting for your review' : p.ads === 'brief' ? 'with the team' : 'not briefed yet'}</li>`; }).join('')}</ul>Pacing and cost per result are in Insights once they run.`,
      [['Open Promote', '#/promote'], ['Open Insights', '#/insights']], 'crew', false, promoter);
    return true;
  }
  const d = Math.round((Date.parse(e.date) - Date.parse('2026-12-16')) / 864e5), o = e.outcome;
  const when = e.stage === 'done' ? 'wrapped' : e.stage === 'live' ? 'live tonight' : d > 0 ? `${d} day${d === 1 ? '' : 's'} out` : 'today';
  const next = ap.length ? `${ap.length} decision${ap.length === 1 ? '' : 's'} wait${ap.length === 1 ? 's' : ''} on you, starting with ${esc(ap[0].title)}` : e.next ? esc(e.next) : 'nothing is blocked';
  ui.say(`<b>${esc(e.name)}</b>, ${esc(e.city || '')}: ${when}, in the ${esc(e.stage)} stage.<ul>${o ? `<li>${esc(o.label)}: ${o.now ? `<b>${num(o.now)}</b> of ${num(o.target)}` : `goal ${num(o.target)}, counted from the first invites`}</li>` : ''}${e.budget ? `<li>Budget: ${e.spent ? `${money(e.spent)} of ${money(e.budget)} spent` : `${money(e.budget)}, nothing spent yet`}</li>` : ''}<li>${ok.length} asset${ok.length === 1 ? '' : 's'} ready${rv.length ? `, ${rv.length} in review` : ''}; ${ps.length} post${ps.length === 1 ? '' : 's'} scheduled</li></ul>Next: ${next}.`,
    [['Open the event', `#/event/${e.id}/overview`], ...(ap.length ? [["What's waiting for approval?", 'ask']] : [])], 'crew', false, producer);
  return true;
}

function fallback(text, ui) {
  ui.say(`I can plan an event, chase approvals, brief the site, ads and content, set up a partner activation, pull a report or open Live mode. Try one of these:`,
    [['Plan a launch for 300 VIPs in LA this April', 'ask'], ["What's waiting for approval?", 'ask'], ['How did Thrill City do?', 'ask'], ['Brief the site and ads for Pier Play', 'ask']]);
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
      { agent: 'audience', label: 'Ask Ophelia who to invite', detail: 'Tabulah', run: () => `She suggests ${seg.name}: ${num(seg.size)} people, ${pct(seg.ret)} come back` },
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
  return {
    ev: e.id,
    intro: `Messages to guests are sent from Tabulah, so this one is Ophelia’s: she picks the segment and the timing there, and nothing leaves Studio.<br>What I can do here is brief what the message needs to the creative team: the copy, the key art and the page it lands on.`,
    steps: [], outro: `Want the content for ${esc(e.name)} briefed?`,
    actions: [[`Brief the content for ${e.name}`, 'ask'], ['Open Tabulah', '#/tabulah']],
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
