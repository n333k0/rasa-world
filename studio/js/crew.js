// The agentic layer: before the crew answers a question, it checks whether you asked it to DO something it can do
// itself: create an event from a sentence (and change it as you talk), open a page, line up an approval, price an
// event, find venues, read the page you are on, or file what you attached. Everything that spends money, signs or
// reaches a guest still waits for a person's tap. Returns true when it handled the message.
import { S, save, nextId, log } from './store.js?v=27';
import { NAV, ACCOUNTS, kind, acct, acctId, isHQ, canWrite, scoped, myApprovals, trail } from './accounts.js?v=27';
import { VENUES, AGENTS } from './data.js?v=27';
import { parseBrief, status, QUESTION } from './agent.js?v=27';
import { JOURNEY, journey } from './assist.js?v=27';
import { $, $$, esc, ic, money, num, day } from './ui.js?v=27';
import { A, wait } from './bus.js?v=27';
import { closeTalk } from './talk.js?v=27';

const has = (t, ...w) => w.some(x => t.includes(x));
const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
const CREATORS = ['hq', 'brand', 'agency', 'organizer'];
const CONFIG = /\b(change|edit|add|remove|rename|customi[sz]e|redesign|hide|move|delete|turn off|turn on)\b.*\b(menu|page|screen|platform|app|dashboard|layout|colou?rs?|theme|button|tab|feature|settings|logo|sidebar|navigation|role|permission)s?\b/i;

// format words a person uses → the event type in the creator, and the budget builder's type
const TYPE = [['launch', 'launch'], ['reveal', 'launch'], ['festival', 'festival'], ['summit', 'summit'], ['conference', 'summit'], ['offsite', 'summit'], ['gala', 'gala'], ['awards', 'gala'], ['anniversary', 'gala'], ['dinner', 'vip'], ['salon', 'vip'], ['vip', 'vip'], ['activation', 'activation'], ['pop-up', 'activation'], ['popup', 'activation'], ['takeover', 'landmark'], ['landmark', 'landmark'], ['club night', 'ticketed'], ['concert', 'ticketed'], ['ticketed', 'ticketed'], ['party', 'ticketed'], ['rooftop', 'ticketed'], ['series', 'ticketed']];
const typeOf = (t, k) => (TYPE.find(([w]) => t.includes(w)) || [0, k === 'organizer' ? 'ticketed' : 'vip'])[1];
const typeName = id => (S.cfg.types.find(x => x.id === id) || {}).name || 'Event';
const EVENT_WORDS = ['event', 'launch', 'party', 'dinner', 'night', 'festival', 'summit', 'gala', 'activation', 'pop-up', 'popup', 'conference', 'show', 'experience', 'takeover', 'offsite', 'salon', 'concert', 'series', 'reveal', 'brief'];
const DO_WORDS = ['create', 'plan ', 'planning', 'throw', 'host', 'organi', 'set up', 'make ', 'put on', 'produce', 'start', 'new ', 'we want', 'i want', 'i need', "let's", 'lets ', 'help me', 'build'];
const CITIES = ['Los Angeles', 'Miami', 'New York', 'San Francisco', 'Paris', 'Ibiza', 'Dubai', 'London'];

const by = id => ({ id, name: AG[id]?.name || id, icon: AG[id]?.icon || 'crew' });
// what people say about size: “300 guests”, but also “for 200” or “a 150 person dinner” (never a year, a budget or a date)
const brief = text => {
  const b = parseBrief(text);
  if (!/\d[\d,]*\s*(k\s)?\s*(guests|vips|people|attendees|tastemakers|clients|pax)/i.test(text)) {
    const m = [...text.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}\b/gi, ' ').matchAll(/(?<![$\d])(\d[\d,]*)(?!\s*(k\b|%|\d|st|nd|rd|th|am|pm))/gi)].map(x => +x[1].replace(/,/g, '')).find(n => n >= 10 && n <= 100000 && !(n >= 2025 && n <= 2035));
    if (m) b.guests = m;
  }
  return b;
};

/* ------------------------------------------------------------------ the draft an agent is building with you */
function venuesFor(city, guests) {
  const inCity = VENUES.filter(v => v.city === city || (city === 'Los Angeles' && v.city === 'Santa Monica'));
  const fit = inCity.filter(v => v.cap >= guests * .8).sort((a, b) => b.fit - a.fit);
  return (fit.length ? fit : inCity.length ? inCity : VENUES.filter(v => v.cap >= guests)).slice(0, 3);
}
async function priced(d) {
  const { estimate } = await import('./kit.js?v=27');
  return estimate({ type: d.type, guests: d.guests, city: CITIES.includes(d.city) ? d.city : 'Los Angeles', nights: 1, level: 'signature' });
}
function draftCard(d) {
  const v = VENUES.find(x => x.id === d.venue), img = v?.img || (S.cfg.types.find(x => x.id === d.type) || {}).img || 'img/m-purple.webp';
  const k = kind(), cta = k === 'brand' || k === 'agency' ? 'Send to my RASA team' : 'Create it';
  return `<div class="dcard"><div class="dimg"><img src="${img}" alt=""><span class="st"><i></i>Draft · ${esc(typeName(d.type))}</span></div>
  <div class="dbody"><b class="dname">${esc(d.name)}</b>
  <div class="dmeta">${[day(d.date, true), d.city, num(d.guests) + ' guests'].map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
  <div class="drow"><span>Outcome</span><b>${esc(d.outcome)}</b></div>
  ${k !== 'organizer' ? `<div class="drow"><span>Budget guide</span><b>${money(d.low)} to ${money(d.high)}</b></div>` : `<div class="drow"><span>Sells on</span><b>Tabulah, all-in prices</b></div>`}
  ${d.picks.length ? `<p class="mono muted" style="margin:12px 0 6px">Venues that fit</p>${d.picks.map(id => { const x = VENUES.find(y => y.id === id); return `<button type="button" class="dven ${id === d.venue ? 'on' : ''}" data-act="ag-venue" data-id="${id}"><img src="${x.img}" alt="" loading="lazy"><span><b>${esc(x.name)}</b><small>${esc(x.type)} · up to ${num(x.cap)}</small></span>${id === d.venue ? ic('check') : ''}</button>`; }).join('')}` : ''}
  <div class="dacts"><button class="btn pri" type="button" data-act="ag-create">${ic('check')}${cta}</button><button class="btn" type="button" data-act="ag-edit">${ic('wand')}Open in the creator</button></div>
  </div></div>`;
}
const followUps = d => [[`Make it ${d.guests >= 300 ? 150 : 400} guests`, 'ask'], [`Move it to ${d.city === 'Miami' ? 'New York' : 'Miami'}`, 'ask'], ['Call it Golden Hour', 'ask']];

async function startDraft(text, t, ui, chat) {
  const k = kind(), b = brief(text), type = typeOf(t, k);
  const forWho = k === 'brand' ? acct().name : k === 'agency' ? (ACCOUNTS[acct().clients?.[0]]?.name || acct().name) : k === 'organizer' ? acct().name.split(' ')[0] : (b.brand || 'RASA');
  const d = { type, guests: b.guests, city: b.city, date: b.date, outcome: b.outcome || (S.cfg.types.find(x => x.id === type) || {}).outcome || 'You decide', name: !b.brand && forWho === 'RASA' ? `${typeName(type).split(' or ')[0]} in ${b.city || 'LA'}` : `${b.brand || forWho} ${typeName(type).split(' or ')[0]}` };
  const n = text.match(/\b(?:called|named|call it|name it)\s+["“']?([^"”'.,!?]{2,40})/i); if (n) d.name = n[1].trim();
  d.picks = venuesFor(d.city, d.guests).map(v => v.id); d.venue = d.picks[0] || null;
  const e = await priced(d); d.low = e.low; d.high = e.high; d.total = e.total;
  chat.draft = d;
  ui.say(`On it. I'll draft it with the crew, and nothing is booked or sent until you say so.`, null, 'crew', false, by('conductor'));
  const card = ui.plan([
    { agent: 'strategist', label: 'Read what you asked for', detail: `${typeName(type)} · ${num(d.guests)} guests · ${d.city} · ${day(d.date, true)}` },
    { agent: 'producer', label: `Shortlist venues in ${d.city}`, detail: AG.producer?.name },
    { agent: 'producer', label: 'Price it from 200+ RASA events', detail: 'Budget builder' },
    { agent: 'creative', label: 'Name it and set the outcome', detail: AG.creative?.name },
  ]);
  const res = [`${typeName(type)}, ${num(d.guests)} guests`, d.picks.map(id => VENUES.find(v => v.id === id).name).join(' · ') || 'No fit yet: the scout keeps looking', `${money(d.low)} to ${money(d.high)}`, `“${d.name}” · ${d.outcome}`];
  for (let i = 0; i < 4; i++) { card.set(i, 'run'); await wait(380 + Math.random() * 300); card.set(i, 'ok', res[i]); }
  card.done();
  ui.say(draftCard(d), followUps(d), 'crew', true, by('producer'));
  ui.say(`Change anything by just saying it, like “150 guests”, “in June”, “in Miami” or “call it Golden Hour”. Say “create it” when it’s right.`, null, 'crew', true, by('conductor'));
}

// a follow-up while a draft is open: “150 guests”, “in Miami”, “in June”, “call it…”, “the second venue”, “yes”
async function editDraft(text, t, ui, chat) {
  const d = chat.draft;
  if (/^\s*(yes|yep|yeah|sure|ok|okay|go|go ahead|do it|create( it)?|make it|send( it)?|looks (good|great)|perfect|great|ship it|confirm)\b/i.test(text) && !/\d/.test(text)) { await createDraft(ui, chat); return true; }
  if (/\b(cancel|never ?mind|scrap (it|that)|forget it|discard)\b/i.test(text)) { chat.draft = null; ui.say('Discarded. Nothing was created.', null, 'crew', false, by('conductor')); return true; }
  const ch = [];
  const g = t.match(/(\d[\d,]*)\s*(k\s)?\s*(guests|people|pax|vips|attendees)?/);
  if (g && (g[3] || /\b(guests|people|capacity|make it|for)\b/.test(t))) { const n = parseInt(g[1].replace(/,/g, ''), 10) * (g[2] ? 1000 : 1); if (n >= 10 && n < 100000 && n !== d.guests) { d.guests = n; ch.push(`${num(n)} guests`); } }
  const c = CITIES.find(x => t.includes(' ' + x.toLowerCase()) || (x === 'Los Angeles' && / la /.test(t)) || (x === 'New York' && t.includes('nyc')));
  if (c && c !== d.city) { d.city = c; ch.push(c); }
  const b = parseBrief(text); if (/(january|february|march|april|may|june|july|august|september|october|november|december|\bjan\b|\bfeb\b|\bmar\b|\bapr\b|\bjun\b|\bjul\b|\baug\b|\bsep\b|\boct\b|\bnov\b|\bdec\b)/.test(t) && b.date !== d.date) { d.date = b.date; ch.push(day(d.date, true)); }
  const n = text.match(/\b(?:call it|name it|called|named|rename it(?: to)?)\s+["“']?([^"”'.!?]{2,40})/i); if (n) { d.name = n[1].trim(); ch.push(`“${d.name}”`); }
  const ty = TYPE.find(([w]) => t.includes(w)); if (ty && ty[1] !== d.type && has(t, 'make it', 'instead', 'turn it', 'change it', 'actually')) { d.type = ty[1]; ch.push(typeName(d.type)); }
  const ord = ['first', 'second', 'third'].findIndex(o => t.includes(o + ' venue') || t.includes('the ' + o)); const named = VENUES.find(v => t.includes(v.name.toLowerCase().split(' ').slice(0, 2).join(' ')));
  if (ch.some(x => x === d.city || /guests/.test(x))) { d.picks = venuesFor(d.city, d.guests).map(v => v.id); d.venue = d.picks[0] || null; }
  if (ord >= 0 && d.picks[ord]) { d.venue = d.picks[ord]; ch.push(VENUES.find(v => v.id === d.venue).name); } else if (named) { d.venue = named.id; if (!d.picks.includes(named.id)) d.picks.unshift(named.id); d.picks = d.picks.slice(0, 3); ch.push(named.name); }
  if (!ch.length) return false;
  const e = await priced(d); d.low = e.low; d.high = e.high; d.total = e.total;
  ui.say(`Updated: ${ch.map(esc).join(', ')}.`, null, 'crew', false, by('producer'));
  ui.say(draftCard(d), followUps(d), 'crew', true, by('producer'));
  return true;
}

async function createDraft(ui, chat) {
  const d = chat.draft, k = kind();
  if (!d) return;
  if (!canWrite()) { ui.say('This is a read-only preview, so the draft stays here. Nothing was created.', null, 'crew', false, by('conductor')); return; }
  const t = S.cfg.types.find(x => x.id === d.type) || S.cfg.types[0];
  S.draftEv = { type: t.id, name: d.name, date: d.date, city: d.city, guests: d.guests, budget: k === 'organizer' ? '' : d.total, client: '', mods: [...t.mods], outcome: d.outcome };
  const before = S.events[0]?.id;
  A['ev-create']();
  const e = S.events[0]; if (!e || e.id === before) return;
  if (d.venue && k !== 'brand' && k !== 'agency') { e.venue = d.venue; const v = VENUES.find(x => x.id === d.venue); if (v) { e.img = e.hero = v.img; S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: e.id, title: 'Venue hold: ' + v.name, detail: day(e.date) + ' · requested, not held yet', who: 'Producer agent', state: 'waiting', kind: 'venue' }); } }
  chat.draft = null; chat.made = e.id; save();
  const msg = k === 'brand' || k === 'agency' ? `Sent. ${esc(e.name)} is with your RASA team, who reply with a plan and a budget, usually within a day. I opened it for you.`
    : k === 'organizer' ? `Created ${esc(e.name)} in Plan. Next: ticket tiers and the first drop. I opened it for you.`
      : `Created ${esc(e.name)} in Plan.${d.venue ? ` The venue hold waits for your approval in the inbox.` : ''} I opened it for you.`;
  ui.say(msg, [['Open the budget builder', '#/budget'], ['What needs my approval?', 'ask']], 'crew', false, by('producer'));
}

/* ------------------------------------------------------------------ other things the agent does itself */
function navTo(t) {
  const items = (NAV[kind()] || []).flatMap(([, it]) => it).concat([['settings', 'Settings'], ['home', 'Home'], ['create', 'Create']]);
  const off = (S.cfg.off || {})[kind()] || [];
  const words = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim();
  let best = null;
  for (const [id, label] of items) { if (off.includes(id)) continue; for (const w of [words(label), id]) if (w.length > 2 && t.includes(' ' + w) && (!best || w.length > best[2])) best = [id, label, w.length]; }
  return best;
}

function pageSummary() {
  const v = $('#view'); if (!v) return 'I can’t see a page right now.';
  const h = ($('h1', v)?.textContent.trim() || '').replace(/[.!]$/, ''), crumb = $('#crumb b')?.textContent.trim() || '';
  const stats = $$('.stat', v).slice(0, 4).map(s => { const b = $('.v', s)?.textContent.trim(), l = $('.l', s)?.textContent.trim(); return b && l ? `${esc(l)}: <b>${esc(b)}</b>` : ''; }).filter(Boolean);
  const waiting = $$('[data-act="approve"]', v).length, cards = $$('.card h3', v).slice(0, 5).map(x => esc(x.textContent.trim()));
  return `You’re on <b>${esc(crumb)}</b>.${h ? ` ${esc(h)}.` : ''}` + (stats.length ? `<br>${stats.join(' · ')}.` : '') + (cards.length ? `<br>Sections: ${cards.join(', ')}.` : '') + (waiting ? `<br>${waiting} ${waiting === 1 ? 'item' : 'items'} here can be approved.` : '');
}

function approveByName(t, ui) {
  const w = myApprovals().filter(a => a.state === 'waiting'); if (!w.length) { ui.say('Nothing is waiting on you right now.', null, 'crew', false, by('conductor')); return; }
  const score = a => (a.title + ' ' + a.detail).toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 3 && t.includes(x)).length;
  const hit = w.map(a => [a, score(a)]).sort((x, y) => y[1] - x[1]);
  const pick = hit[0][1] ? hit.filter(x => x[1] === hit[0][1]).map(x => x[0]) : w;
  const row = a => `<div class="li ap"><div class="tx"><b>${esc(a.title)}</b><small>${esc(S.events.find(e => e.id === a.ev)?.name || '')} · ${esc(a.detail)}</small></div><span class="ac"><button class="btn sm" data-act="changes" data-id="${a.id}">Ask for changes</button><button class="btn sm go" data-act="approve" data-id="${a.id}">Approve</button></span></div>`;
  ui.say((pick.length === 1 ? 'Found it. Tap Approve to confirm: I line it up, you make the call.' : `I found ${pick.length}. Which one?`) + `<div class="stack" style="margin-top:8px">${pick.slice(0, 4).map(row).join('')}</div>`, null, 'crew', false, by('conductor'));
}

async function budgetQ(text, t, ui) {
  const b = brief(text), type = typeOf(t, kind());
  const e = await priced({ type, guests: b.guests, city: b.city });
  const top = e.lines.slice().sort((x, y) => y[1] - x[1]).slice(0, 3);
  ui.say(`A ${esc(typeName(type).toLowerCase())} for ${num(b.guests)} guests in ${esc(b.city)} at Signature level comes to about <b>${money(e.total)}</b> (${money(e.low)} to ${money(e.high)}), ${money(e.perGuest)} a guest.<br>Biggest lines: ${top.map(([l, v]) => `${esc(l.split(':')[0])} ${money(v)}`).join(' · ')}.`,
    [['Open the budget builder', '#/budget'], [`Plan a ${typeName(type).split(' or ')[0].toLowerCase()} for ${b.guests} guests in ${b.city}`, 'ask']], 'crew', false, by('producer'));
}

function venueQ(text, ui) {
  const b = brief(text), vs = venuesFor(b.city, b.guests);
  if (!vs.length) return ui.say(`Nothing in the network fits ${num(b.guests)} guests in ${esc(b.city)} yet. The scout can source one: tell me the date.`, null, 'crew', false, by('producer'));
  ui.say(`Venues in ${esc(b.city)} for about ${num(b.guests)} guests:<div class="stack" style="margin-top:8px">${vs.map(v => `<div class="li"><img class="th" src="${v.img}" alt="" loading="lazy"><div class="tx"><b>${esc(v.name)}</b><small>${esc(v.type)} · up to ${num(v.cap)} · fit ${v.fit}</small></div></div>`).join('')}</div>`,
    [['Open venues', '#/venues'], [`Plan an event for ${b.guests} guests in ${b.city}`, 'ask']], 'crew', false, by('producer'));
}

function fileThem(files, t, ui) {
  const evs = scoped(), words = x => x.name.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 4), e = evs.find(x => words(x).some(w => t.includes(' ' + w))) || evs.find(x => x.stage !== 'done') || evs[0];
  if (canWrite() && e) files.forEach(f => S.files.unshift({ id: nextId('f'), ev: e.id, name: f.name, kind: f.voice ? 'Voice note' : 'Added by you', size: f.size, when: 'Just now', acct: acctId(), internal: false }));
  if (canWrite()) { trail(`Added ${files.length} ${files.length === 1 ? 'file' : 'files'} from the agent`); save(); }
  const voice = files.filter(f => f.voice);
  ui.say(voice.length && voice.length === files.length ? `I saved your voice note${voice.length > 1 ? 's' : ''} (${voice.map(f => f.dur).join(', ')}) to ${e ? esc(e.name) + '’s files' : 'your files'}. I couldn’t turn it into text on this device this time, so I can’t act on what you said yet. Try once more, or type it.`
    : `Got ${files.length === 1 ? esc(files[0].name) : files.length + ' files'}.${e && canWrite() ? ` Filed under ${esc(e.name)}, where your RASA team sees ${files.length === 1 ? 'it' : 'them'} too.` : ' This is a preview, so nothing was saved.'}`, e ? [['Open files', '#/files']] : null, 'crew', false, by('producer'));
}

function help(ui) {
  const k = kind();
  const can = {
    hq: ['Create an event from one sentence, then change it by talking', 'Brief the event site, ads and content, and line up approvals', 'Price an event and find venues', 'Open any page, or read the one you are on'],
    brand: ['Turn a sentence into an event brief for your RASA team', 'Line up approvals and creative reviews', 'Price an event and find venues', 'Open any page, or read the one you are on'],
    agency: ['Draft an event for any of your clients from a sentence', 'Show what needs approval across clients', 'Price it and find venues', 'Open any page, or read the one you are on'],
    organizer: ['Create a ticketed event from a sentence', 'Brief the event site, the ads and the content to RASA’s creative team', 'Price production and find venues', 'Open any page, or read the one you are on'],
  }[k] || ['Answer from what your account can see', 'Open any page, or read the one you are on', 'File what you attach'];
  const try_ = { hq: ['Plan a launch for 300 VIPs in LA this April', 'What needs my approval?', 'How much is a 200 guest gala in Miami?'], brand: ['Create a launch for 300 guests in LA in April', 'What needs my approval?', 'Find a venue in Miami for 200'], agency: ['Plan a summit for 600 guests in New York in May', 'What needs approval across my clients?', 'Open the budget builder'], organizer: ['Create a rooftop party for 400 in LA in June', 'How are Solstice sales?', 'Open drops'] }[k] || ['What can you see?', 'Open settings'];
  ui.say(`Here’s what I can do for ${esc(acct().name)}:<ul class="cando">${can.map(x => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul>I never approve, pay, sign or send on your behalf, and I can’t change the app itself.`, try_.map(x => [x, 'ask']), 'crew', false, by('conductor'));
}

/* ------------------------------------------------------------------ promote, and what belongs to Tabulah */
const PROMO_WORDS = ['website', 'web site', 'landing page', 'event site', 'event page', ' site ', ' ads ', ' ad ', 'ad set', 'adverts', 'advertis', 'content plan', 'content calendar', 'content for', 'social posts', 'press kit', 'key art', 'promote ', 'promotion', 'marketing plan', 'marketing for', 'market it'];
const TAB_WORDS = ['campaign', 'text blast', 'blast', 'my guest list', 'the guest list', 'newsletter', 'rsvp', 'pre-sale', 'presale', 'segment', ' sms', 'text my', 'text the', 'email my', 'email the', 'invite my', 'invite the', 'invite pier', 'the drop', 'a drop', 'next drop', 'loyalty', 'waitlist', 'check in a', 'scan a', 'ticket tier', 'refund'];
const eventIn = t => { const evs = scoped(), words = x => x.name.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !['night', 'event', 'launch', 'series'].includes(w)); return evs.find(x => words(x).some(w => t.includes(' ' + w))) || evs.find(x => x.stage !== 'done') || evs[0]; };
async function promoteJob(t, ui) {
  const e = eventIn(t); if (!e) { ui.say('Create an event first, then I can brief its site, ads and content.', [['Create an event', '#/create']], 'crew', false, by('promoter')); return; }
  const want = [['site', ['site', 'website', 'landing', 'page']], ['ads', [' ad ', ' ads ', 'ad set', 'advert']], ['content', ['content', 'social', 'press', 'key art', 'posts']]].filter(([, w]) => has(t, ...w)).map(x => x[0]);
  const ks = want.length ? want : ['site', 'ads', 'content'], L = { site: 'Write the site brief', ads: 'Write the ad brief', content: 'Plan the content' };
  const D = { site: 'Story, line-up, venue, partners, gallery, FAQ', ads: 'Story 9:16, feed 1:1 and search, with a suggested spend', content: 'Six moments, from the announce to the day before' };
  const team = isHQ() ? 'your creative team' : 'RASA’s creative team';
  ui.say(`On it. I’ll brief ${ks.length === 3 ? 'the site, the ads and the content' : ks.map(k => ({ site: 'the site', ads: 'the ads', content: 'the content' })[k]).join(' and ')} for ${esc(e.name)} to ${team}. They make it; nothing is published or spent until you approve.`, null, 'crew', false, by('promoter'));
  const card = ui.plan([...ks.map(k => ({ agent: 'promoter', label: L[k], detail: D[k] })), { agent: 'creative', label: `Send to ${team}`, detail: 'Design, film and edit are made by people' }]);
  const { briefPromo, promoState } = await import('./tabulah.js?v=27');
  for (let i = 0; i < ks.length; i++) { card.set(i, 'run'); await wait(520); card.set(i, 'ok', 'Written from the event'); }
  const sent = canWrite() ? briefPromo(e, ks) : [];
  card.set(ks.length, 'ok', canWrite() ? (sent.length ? 'Sent · draft in 2 working days' : 'Already in progress') : 'Preview: nothing sent'); card.done();
  ui.say(`${promoState(e).map(([l, s]) => `${esc(l)}: ${({ brief: 'with the team', review: 'draft to approve', approved: 'approved', live: 'live' })[s] || 'not briefed'}`).join(' · ')}.<br>Tabulah keeps selling the tickets and messaging the guests.`, [['Open Promote', '#/promote/' + e.id], ['What needs my approval?', 'ask']], 'crew', false, by('promoter'));
}
function handOff(ui) {
  ui.say(`That one lives in Tabulah: guest messages, segments, presales, loyalty and the door are Ophelia’s, and nothing like that is sent from Studio.<br>What I can do here is brief what it needs to RASA’s creative team: the copy, the key art and the page it lands on.`, [['Brief the content', 'ask'], ...(ROUTES_HAS('tabulah') ? [['On Tabulah', '#/tabulah']] : [])], 'crew', false, by('audience'));
}
const ROUTES_HAS = id => (NAV[kind()] || []).some(([, it]) => it.some(x => x[0] === id));

/* ------------------------------------------------------------------ entry */
export async function crew(text, ui, ctx = {}) {
  const t = ' ' + text.toLowerCase().replace(/[?!.,;:]/g, ' ').replace(/\s+/g, ' ') + ' ', k = kind(), chat = ctx.chat || {};
  const filed = !!ctx.files?.length;
  if (filed) { await wait(250); fileThem(ctx.files, t, ui); if (!text.trim()) return true; }
  if (!text.trim()) return true;
  // “start the tour”, “start the complete tour”, “the launch week tour”: the chat starts it
  const tq = !filed && window.__tour?.match?.(text);
  if (tq) { ui.say(tq.k ? `Starting the ${esc(tq.name)} tour. Play reads it out; Next steps through it.` : 'Here are the tours: pick one, or a “How do I…”.', null, 'crew', true, by('conductor'));
    setTimeout(() => { closeTalk(); document.querySelector('#dock [data-act=dk-close]')?.click(); tq.k ? window.__tour.begin(tq.k) : window.__tour.launcher(); }, 700); return true; }
  if (CONFIG.test(text)) return false; // the conductor explains what the AI may not change
  await wait(260);
  if (/\b(what can you do|what do you do|how do you work|help me use|what are you)\b/.test(t) || t.trim() === 'help') { help(ui); return true; }
  if (chat.draft && CREATORS.includes(k) && await editDraft(text, t, ui, chat)) return true;
  if (status(t, ui, scoped())) return true;
  if (JOURNEY.test(t) && journey(t, scoped(), ui)) return true;
  if (CREATORS.includes(k) && has(t, ...PROMO_WORDS) && !has(t, 'how much', 'cost')) { await promoteJob(t, ui); return true; }
  if (CREATORS.includes(k) && has(t, ...TAB_WORDS) && !has(t, 'how are', 'how is', 'how did', 'how many')) { handOff(ui); return true; }
  const creating = CREATORS.includes(k) && has(t, ...EVENT_WORDS) && has(t, ...DO_WORDS) && !has(t, 'report', 'recap', 'how did', 'how are', 'how is', 'sales', 'campaign', 'invite my', 'drop', 'sponsor', 'partner', 'cost', 'how much', 'approv', 'start a new brief');
  if (creating && !(QUESTION.test(t.trim()) && !/\b(plan|create|build|throw|host|organi[sz]e)\b/.test(t))) { await startDraft(text, t, ui, chat); return true; }
  if (k !== 'guest' && has(t, 'how much', 'what would it cost', 'what does it cost', 'price', 'estimate') && (/\d/.test(t) || TYPE.some(([w]) => t.includes(w)))) { await budgetQ(text, t, ui); return true; }
  if (k !== 'guest' && k !== 'venue' && has(t, 'venue', 'space for', 'location for', 'where could', 'where can we') && (/\d/.test(t) || CITIES.some(c => t.includes(c.toLowerCase())))) { venueQ(text, ui); return true; }
  if (has(t, 'this page', 'this screen', 'summari', 'what am i looking at', "what's here", 'whats here', 'explain this', 'what is this')) { ui.say(pageSummary(), null, 'crew', false, by('analyst')); return true; }
  if (/\b(approve|sign off on|okay the|ok the)\b/.test(t) && !has(t, 'what', 'which', 'needs', 'waiting', 'anything', 'needs my')) { approveByName(t, ui); return true; }
  if (/\b(open|go to|take me to|show me|bring up|jump to|navigate to)\b/.test(t)) { const hit = navTo(t); if (hit) { location.hash = '#/' + hit[0]; ui.say(`Opened ${esc(hit[1])}.`, null, 'crew', true, by('conductor')); return true; } }
  // a note that came with files was about the files: don't answer it twice unless it asked something
  return filed && !text.includes('?');
}
export { createDraft, draftCard };
