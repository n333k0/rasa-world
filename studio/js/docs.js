// Documents you can open and read, not just a button that says they exist: the brief, the plan and budget,
// the contract, invoices, files, the guest list, the invitation, the RSVP page and the results.
// They are drawn from the event's own data, so what you read matches the numbers on the page. Sample content says so.
import { S, save, ev, nextId, clock } from './store.js?v=27';
import { me, nameOf, isHQ, acctId, kind, trail, canWrite } from './accounts.js?v=27';
import { VENUES, rsvpOf, invitedOf } from './data.js?v=27';
import { MODULES } from './world.js?v=27';
import { A, act, form, refresh } from './bus.js?v=27';
import { $, esc, ic, money, num, day, daysTo, chip, toast, sents } from './ui.js?v=27';

/* ------------------------------------------------------------------ the sheet: one overlay for every document */
export const demoTag = (t = 'Demo content') => `<span class="dtag">${ic('spark')}${esc(t)}</span>`;
let last = null;
export function sheet({ eyebrow = '', title = '', body = '', foot = '', wide = false, tag = '' }) {
  closeSheet(true);
  last = document.activeElement;
  const el = document.createElement('div'); el.id = 'docx'; el.className = 'docx' + (wide ? ' wide' : '');
  el.innerHTML = `<div class="docx-bg" data-act="doc-close"></div><article class="docx-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="docx-h"><div class="fl"><span class="mono muted">${esc(eyebrow)}</span><h2>${title}</h2>${tag}</div><button class="rb docx-x" type="button" data-act="doc-close" aria-label="Close">${ic('x')}</button></header>
    <div class="docx-b">${body}</div>${foot ? `<footer class="docx-f">${foot}</footer>` : ''}</article>`;
  document.body.appendChild(el); document.documentElement.classList.add('docx-open');
  requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => el.querySelector('[autofocus]')?.focus(), 260);
  return el;
}
export function closeSheet(now) {
  const el = $('#docx'); if (!el) return; el.id = ''; document.documentElement.classList.remove('docx-open');
  if (now) el.remove(); else { el.classList.remove('on'); setTimeout(() => el.remove(), 240); }
  try { last?.focus?.({ preventScroll: true }); } catch {}
}
act('doc-close', () => closeSheet());
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#docx')) { e.stopPropagation(); closeSheet(); } }, true);

/* ------------------------------------------------------------------ shared bits */
// a stand-in for a clicked button, so a document can run the same action the page's buttons run
export const fake = data => { const b = document.createElement('button'); Object.entries(data).forEach(([k, v]) => { b.dataset[k] = v; }); return b; };
const client = e => nameOf(e.client || e.org || e.brand) || 'Client';
const typeOf = e => S.cfg.types.find(t => t.id === e.type) || S.cfg.types.find(t => (e.format || '').toLowerCase().includes(t.name.split(' ')[0].toLowerCase())) || S.cfg.types[1];
const kv = rows => `<div class="dkv">${rows.map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>`;
const sec = (t, inner) => `<section class="dsec"><h4>${esc(t)}</h4>${inner}</section>`;
const shift = (iso, d) => { const t = new Date(Date.parse(iso || '2027-05-15') + d * 864e5); return t.toISOString().slice(0, 10); };
const flowOf = e => e.flow ?? ({ brief: 0, plan: 1, approve: 2, produce: 4, invite: 6, live: 7, done: 9 }[e.stage] ?? 4);
const turn = side => (side === 'hq') === isHQ();
// a button that moves the event on: the real one for whoever's turn it is, "Play their side" for the demo otherwise
const step = (e, at, label, side) => { if (flowOf(e) !== at || e.flow == null) return '';
  return turn(side) ? (canWrite() ? `<button class="btn pri" data-act="doc-step" data-id="${e.id}" data-at="${at}">${ic('check')}${esc(label)}</button>` : '')
    : `<button class="btn playb" data-act="doc-step" data-demo="1" data-id="${e.id}" data-at="${at}" data-tip="Demo only. In the live product ${side === 'hq' ? 'RASA' : 'the client'} does this.">${ic('play')}Play ${side === 'hq' ? 'RASA’s' : 'the client’s'} side</button>`; };
act('doc-step', el => { const e = ev(el.dataset.id); if (!e || e.flow !== +el.dataset.at) return toast('Already done. The event has moved on.');
  closeSheet(); A['flow-next']?.(fake({ k: 'ev', id: e.id, at: el.dataset.at, ...(el.dataset.demo ? { demo: '1' } : {}) })); });

/* ------------------------------------------------------------------ the brief: what the client sent */
export function briefDoc(e) {
  const t = typeOf(e), mods = (e.mods || t.mods || []).map(m => MODULES.find(x => x[0] === m)?.[1]).filter(Boolean);
  const body = `${kv([['From', esc(client(e))], ['Type', esc(t.name)], ['Date', esc(day(e.date, true))], ['City', esc(e.city)], ['Guests', num(e.guests)], ['Budget guide', e.budget ? money(e.budget) : 'Open, RASA proposes']])}
    ${sec('The goal', `<p>${esc(e.outcome?.label || t.outcome)}${e.outcome?.target ? `, target ${num(e.outcome.target)}` : ''}.</p>`)}
    ${sec('What it needs', `<div class="row wrap">${mods.map(m => chip(m)).join('') || '<span class="muted">Set with RASA</span>'}</div>`)}
    ${sec('Notes from the client', `<p>${esc(e.notes || `${t.note}. ${num(e.guests)} guests in ${e.city}. We want people talking about it the next morning, and a clear read on ${(e.outcome?.label || t.outcome).toLowerCase()}.`)}</p>`)}
    ${sec('What happens next', `<p class="muted">${sents('RASA turns this into a plan and one all-in budget, usually within 2 working days. It lands on the event page for you to approve. Nothing is booked before that.')}</p>`)}`;
  sheet({ eyebrow: 'The brief · sent to RASA', title: esc(e.name), body, foot: step(e, 0, 'Send the plan and budget', 'hq') + `<button class="btn" data-act="doc-open" data-d="plan" data-id="${e.id}">${ic('file')}Preview the plan</button>` });
}

/* ------------------------------------------------------------------ the plan and budget */
const SPLIT = [['Venue and permits', .2], ['Production: stage, sound, light, LED', .24], ['Talent and hosts', .14], ['Food and drink', .16], ['Creative, content and press', .1], ['Staffing, security and safety', .08], ['Guest tech: tickets, check-in, CRM (Tabulah)', .03], ['Contingency', .05]];
export const planBudget = e => { const total = e.budget || Math.max(20000, Math.round(e.guests * 650 / 1000) * 1000); return { total, lines: SPLIT.map(([l, s]) => [l, Math.round(total * s / 500) * 500]) }; };
const CONCEPT = { vip: 'An intimate room where every guest feels hand-picked: a chef’s table, low light and one surprise moment the press can’t photograph.', launch: 'A reveal built like a show: the room goes dark, the product arrives on cue, and every guest leaves with a story and a pre-order link.', activation: 'A space people queue for: one hero interaction, a photo moment worth posting, and a sample in every hand.', festival: 'A flagship weekend with one headline moment per night and partners woven into the experience, not bolted on.', ticketed: 'A night that sells itself: a line-up people screenshot, a door that moves fast, and a reason to come back.', summit: 'Sessions by day that people actually attend, and one night to remember that seals the meetings.', gala: 'A milestone night with a story arc: arrival, the moment, the toast, the after-party.', landmark: 'A landmark seen as never before: a takeover that becomes the city’s photo of the week.', custom: 'A format built around your goal, with RASA’s production behind it.' };
const ROS = { vip: [['7:00 pm', 'Arrivals and welcome drink'], ['7:45 pm', 'Seated dinner, chef’s introduction'], ['9:00 pm', 'The moment: a short talk or performance'], ['9:30 pm', 'Dessert and conversations'], ['11:00 pm', 'Close']], launch: [['6:00 pm', 'Doors, press and creators first'], ['7:00 pm', 'Guests arrive, hosted bar'], ['8:00 pm', 'The reveal'], ['8:20 pm', 'Hands-on with the product, pre-orders open'], ['9:00 pm', 'Headline set'], ['11:00 pm', 'Close']], activation: [['11:00 am', 'Open'], ['1:00 pm', 'Peak: creators on site'], ['5:00 pm', 'Golden hour moment'], ['8:00 pm', 'Close and teardown']] };
export function planDoc(e) {
  const t = typeOf(e), b = planBudget(e), city = VENUES.filter(v => v.city === e.city), vs = (city.length ? city : VENUES).slice().sort((x, y) => (y.cap >= e.guests) - (x.cap >= e.guests) || y.fit - x.fit).slice(0, 3);
  const f = flowOf(e), st = f < 1 ? chip('Draft, not sent yet', 'warn') : f < 2 ? chip('Waiting for approval', 'sky') : chip('Approved', 'good');
  const ros = ROS[t.id] || ROS.launch, d = e.date || '2027-05-15';
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${st}${f < 1 ? demoTag('Sample plan drafted from the brief') : demoTag('Sample plan for the demo')}</div>
    ${kv([['All-in budget', `<span class="acc">${money(b.total)}</span>`], ['Guests', num(e.guests)], ['Date', esc(day(e.date, true))], ['Per guest', money(b.total / Math.max(1, e.guests))]])}
    ${sec('Concept', `<p>${esc(CONCEPT[t.id] || CONCEPT.custom)}</p>`)}
    ${sec('Venue shortlist', vs.map((v, i) => `<div class="li"><img class="th" src="${v.img}" alt="" loading="lazy"><div class="tx"><b>${esc(v.name)}</b><small>${esc(v.type)} · up to ${num(v.cap)} · free ${esc(v.free.slice(0, 2).join(', '))}</small></div>${i === 0 ? chip('Recommended', 'good') : chip(v.fit + '% fit')}</div>`).join(''))}
    ${sec('Run of show', `<div class="ros">${ros.map(([h, w]) => `<div class="ri"><span class="t mono">${h}</span><div><b>${esc(w)}</b></div></div>`).join('')}</div>`)}
    ${sec('Budget, all in', `<table class="dtab"><tbody>${b.lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${money(v)}</td></tr>`).join('')}<tr class="tot"><td>Total, one price</td><td>${money(b.total)}</td></tr></tbody></table><p class="muted small">${sents('One all-in price. Anything that changes it arrives as a change order for you to approve.')}</p>`)}
    ${sec('Timeline', `<div class="ros">${[[-70, 'Plan approved, contract signed, deposit'], [-56, 'Venue booked, first creative'], [-42, 'Event site live, invitations out'], [-14, 'Guest list closes, balance invoiced'], [0, 'Event day'], [10, 'Results report']].map(([o, w]) => `<div class="ri"><span class="t mono">${esc(day(shift(d, o)))}</span><div><b>${esc(w)}</b></div></div>`).join('')}</div>`)}
    ${sec('Your RASA team', `<p>Jordan Reyes, executive producer · Sam Okafor, partnerships lead · the RASA creative team.</p>`)}`;
  const foot = f < 1 ? step(e, 0, 'Send the plan and budget', 'hq') : f === 1 ? step(e, 1, 'Approve the plan', 'client') + (isHQ() ? '' : `<a class="btn" href="#/messages" data-act="doc-close">${ic('msg')}Ask for changes</a>`) : `<button class="btn" data-act="doc-open" data-d="contract" data-id="${e.id}">${ic('file')}Read the contract</button>`;
  sheet({ eyebrow: 'Plan and budget · ' + client(e), title: esc(e.name), body, foot, wide: true });
}

/* ------------------------------------------------------------------ the contract */
export function contractDoc(e) {
  const b = planBudget(e), f = flowOf(e), signed = f >= 3, who = e.signed?.by || me()?.name || client(e);
  const clauses = [
    ['Services', `RASA World produces ${esc(e.name)} as set out in the approved plan and budget: concept, venue, production, talent, creative and the guest experience.`],
    ['Date and place', `${esc(day(e.date, true))}, ${esc(e.city)}. Signing confirms the venue hold.`],
    ['Fee', `${money(b.total)}, all in. Anything that changes the price is a written change order that ${esc(client(e))} approves first.`],
    ['Payment', `50% deposit (${money(b.total / 2)}) on signing; it starts production. The balance (${money(b.total / 2)}) is invoiced 14 days before the event. Card or bank transfer, PO numbers welcome.`],
    ['Cancellation', 'More than 60 days before: the deposit less costs already committed is refunded. Within 60 days: committed costs are due. Weather and force majeure follow the venue’s terms, with a new date offered first.'],
    ['Insurance and safety', 'RASA carries general liability of $5M and event cancellation cover, and files every permit. A safety lead is named in the run of show.'],
    ['Creative and content', `${esc(client(e))} owns the final creative and all photos and film made for the event. RASA may show it in its portfolio after the event, unless asked not to.`],
    ['Guests and data', `Guests who opt in to ${esc(client(e))} by name belong to ${esc(client(e))}. Nothing is shared without that opt-in. Ticketing and RSVPs run on Tabulah.`],
    ['Results', 'The agreed outcome is measured and reported within 10 days of the event, every number with its source.'],
  ];
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${signed ? chip('Signed', 'good') : f === 2 ? chip('Ready to sign', 'warn') : chip('Draft until the plan is approved')}${demoTag('Sample contract. Real terms come from RASA legal')}</div>
    ${kv([['Between', `RASA World and ${esc(client(e))}`], ['Event', esc(e.name)], ['Fee, all in', money(b.total)], ['Deposit', money(b.total / 2)]])}
    <ol class="dcl">${clauses.map(([h, p]) => `<li><b>${h}.</b> ${p}</li>`).join('')}</ol>
    <div class="dsig"><div><small>For RASA World</small><b class="sig">Jordan Reyes</b><span class="muted small">Executive producer</span></div><div><small>For ${esc(client(e))}</small>${signed ? `<b class="sig">${esc(who)}</b><span class="muted small">Signed ${esc(e.signed?.at || 'on the event page')}</span>` : `<b class="sig muted">Not signed yet</b><span class="muted small">Signing locks the date and the venue hold</span>`}</div></div>`;
  let foot = '';
  if (f === 2 && e.flow != null) foot = turn('client') && canWrite()
    ? `<form class="row wrap dsign" data-form="doc-sign" data-id="${e.id}"><label class="fl"><small class="muted">Type your full name to sign</small><input class="inp" name="n" value="${esc(me()?.name || '')}" required autocomplete="name"></label><label class="row chk"><input type="checkbox" name="ok" required> I agree to these terms</label><button class="btn pri" type="submit">${ic('check')}Sign the contract</button></form>`
    : step(e, 2, 'Sign the contract', 'client');
  else if (f === 3) foot = `<button class="btn pri" data-act="doc-open" data-d="deposit" data-id="${e.id}">${ic('cash')}Open the deposit invoice</button>`;
  else if (f < 2) foot = `<button class="btn" data-act="doc-open" data-d="plan" data-id="${e.id}">${ic('file')}Read the plan first</button>`;
  sheet({ eyebrow: 'Services agreement', title: esc(e.name), body, foot, wide: true });
}
form('doc-sign', (d, f) => { const e = ev(f.dataset.id); if (!e || e.flow !== 2) return; e.signed = { by: d.n.trim(), at: day(new Date().toISOString().slice(0, 10), true) };
  if (!S.files.some(x => x.ev === e.id && x.kind === 'Contract')) S.files.unshift({ id: nextId('f'), ev: e.id, name: `${e.name} contract, signed.pdf`, kind: 'Contract', size: '310 KB', when: 'Just now', internal: false });
  save(); closeSheet(); A['flow-next']?.(fake({ k: 'ev', id: e.id, at: '2' })); });

/* ------------------------------------------------------------------ invoices */
export function invoiceDoc(x, e = ev(x?.ev)) {
  const lines = x ? [[x.what, x.amt]] : [];
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${chip(x.state === 'paid' ? 'Paid' : x.state === 'overdue' ? 'Overdue' : 'Open', x.state === 'paid' ? 'good' : x.state === 'overdue' ? 'bad' : 'sky')}${demoTag('Sample invoice')}</div>
    ${kv([['Invoice', esc(x.id)], ['Bill to', esc(nameOf(x.acct) || client(e || {}))], ['Event', esc(e?.name || 'Account')], ['Due', esc(x.due)]])}
    <table class="dtab"><tbody>${lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${money(v)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${money(x.amt)}</td></tr></tbody></table>
    <p class="muted small">Bank transfer (ACH) or card through Stripe. RASA never stores card numbers.</p>`;
  sheet({ eyebrow: 'Invoice · RASA World', title: esc(x.what), body, foot: ['open', 'overdue'].includes(x.state) ? `<button class="btn pri" data-act="inv-pay" data-id="${x.id}">${ic('cash')}Pay ${money(x.amt)}</button>` : '' });
}
act('inv-pay', el => { const x = S.invoices.find(i => i.id === el.dataset.id); if (!x) return; x.state = 'paid'; trail(`Paid ${x.id}`); save(); closeSheet(); toast('Demo payment: marked as paid. The live product opens a secure Stripe checkout.'); refresh(); });
export function depositDoc(e) {
  const b = planBudget(e), f = flowOf(e);
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${chip(f > 3 ? 'Paid' : 'Due now', f > 3 ? 'good' : 'warn')}${demoTag('Sample invoice')}</div>
    ${kv([['Bill to', esc(client(e))], ['Event', esc(e.name)], ['Contract total', money(b.total)], ['Due', f > 3 ? 'Paid' : 'On signing']])}
    <table class="dtab"><tbody><tr><td>Deposit, 50% of the all-in fee</td><td>${money(b.total / 2)}</td></tr><tr class="muted"><td>Balance, invoiced 14 days before the event</td><td>${money(b.total / 2)}</td></tr><tr class="tot"><td>Due now</td><td>${money(f > 3 ? 0 : b.total / 2)}</td></tr></tbody></table>
    <p class="muted small">${sents('The deposit starts production: the venue is booked and RASA’s creative team begins the key art and the event site.')}</p>`;
  sheet({ eyebrow: 'Deposit invoice', title: esc(e.name), body, foot: step(e, 3, `Pay the deposit, ${money(b.total / 2)}`, 'client') });
}

/* ------------------------------------------------------------------ results */
export function resultsDoc(e) {
  const o = e.outcome || { label: 'Outcome', target: 100, now: 0 }, done = e.stage === 'done', sample = !done && e.stage !== 'live';
  const now = sample ? Math.round(o.target * 1.08) : o.now, f = v => o.unit === '%' ? Math.round(v * 100) + '%' : num(v);
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${sample ? demoTag('Sample: what your report will look like') : chip(done ? 'Final' : 'Live, updating', done ? 'good' : 'bad')}</div>
    ${kv([[o.label, f(now)], ['Target', f(o.target)], ['Guests', num(sample ? Math.round(rsvpOf(e) * .93) : e.sold || rsvpOf(e))], ['Guest NPS', e.nps || 71]])}
    ${sec('The outcome', `<p>${esc(o.label)}: <b>${f(now)}</b> against a target of ${f(o.target)}${now >= o.target ? ', beaten.' : '.'} Source: Tabulah check-ins and ${esc(client(e))}’s own records, matched by ticket ID.</p>`)}
    ${sec('Guests', `<p>${num(invitedOf(e))} invited, ${num(rsvpOf(e))} said yes, ${num(Math.round(rsvpOf(e) * .93))} checked in. ${num(Math.round(rsvpOf(e) * .41))} opted in to ${esc(client(e))} by name.</p>`)}
    ${sec('Press and social', `<p>${num(Math.max(8, Math.round(e.guests / 25)))} press and creator posts, ${num(e.guests * 1400)} impressions, every link attached.</p>`)}
    ${sec('Money', `<p>${money(planBudget(e).total)} all in, on budget. Cost per guest ${money(planBudget(e).total / Math.max(1, e.guests))}.</p>`)}`;
  sheet({ eyebrow: 'Results report', title: esc(e.name), body, wide: true, foot: `<button class="btn" data-act="share-link">${ic('globe')}Copy a private link</button>` });
}

/* ------------------------------------------------------------------ files: open shows the file */
export function fileDoc(id) {
  const f = S.files.find(x => x.id === id); if (!f) return; const e = ev(f.ev);
  if (e && /plan/i.test(f.kind + f.name)) return planDoc(e);
  if (e && /contract|msa|agreement/i.test(f.kind + f.name)) return contractDoc(e);
  if (e && /report|results/i.test(f.kind + f.name) && e.stage === 'done') return resultsDoc(e);
  const img = /render|floor|key art|photo|deck|moodboard|site/i.test(f.name + f.kind) && e ? `<img class="dimg" src="${e.hero || e.img}" alt="">` : '';
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${chip(f.kind)}${demoTag('Preview with sample content')}</div>${kv([['Event', esc(e?.name || 'Account')], ['Size', esc(f.size)], ['Added', esc(f.when)], ['Seen by', 'You and RASA']])}
    ${img}<div class="dpage">${[90, 76, 84, 60, 88, 70, 40].map(w => `<i style="width:${w}%"></i>`).join('')}</div>
    <p class="muted small">${sents('This is a preview. In the live product the real file opens here, and every download is logged.')}</p>`;
  sheet({ eyebrow: 'File', title: esc(f.name), body, foot: `<button class="btn" data-act="doc-dl" data-id="${f.id}">${ic('file')}Download</button>` });
}
act('doc-dl', el => { const f = S.files.find(x => x.id === el.dataset.id); toast(`Demo: “${f?.name || 'the file'}” would download now, and the download is logged.`); });

/* ------------------------------------------------------------------ guests: the list, adding to it, the invitation */
const FIRST = ['Ava', 'Noah', 'Mia', 'Leo', 'Zara', 'Kai', 'Lena', 'Omar', 'Ivy', 'Jude', 'Nia', 'Theo', 'Sana', 'Ezra', 'Maya', 'Luca', 'Rhea', 'Milo', 'Aria', 'Dev'];
const LAST = ['Chen', 'Park', 'Reyes', 'Okafor', 'Silva', 'Nakamura', 'Haddad', 'Moreau', 'Kim', 'Novak', 'Ali', 'Brooks', 'Santos', 'Ito', 'Fischer', 'Shah'];
const ORG = ['Vogue', 'Hypebeast', 'Founder', 'Creator', 'Wired', 'Press', 'Partner', 'Collector', 'Tastemaker', 'Investor'];
const ST = [['yes', 'Said yes', 'good'], ['invited', 'Invited', 'sky'], ['opened', 'Opened', ''], ['wait', 'Waitlist', 'warn'], ['no', 'Declined', 'bad']];
export const guestsOf = e => { S.glist = S.glist || {}; if (!S.glist[e.id]) { const n = Math.min(40, Math.max(12, Math.round(e.guests / 15))), out = [];
    for (let i = 0; i < n; i++) { const fn = FIRST[(i * 7 + e.id.length) % FIRST.length], ln = LAST[(i * 5 + 3) % LAST.length]; out.push({ n: `${fn} ${ln}`, m: `${fn}.${ln}@example.com`.toLowerCase(), org: ORG[i % ORG.length], vip: i % 6 === 0, st: ST[[0, 0, 1, 2, 0, 3, 1, 0, 4][i % 9]][0], src: i % 4 === 0 ? 'Your list' : 'RASA tastemakers' }); }
    S.glist[e.id] = out; } return S.glist[e.id]; };
let gf = 'all';
export function guestDoc(e, filter = gf) {
  gf = filter; const all = guestsOf(e), L = all.filter(g => filter === 'all' || (filter === 'vip' ? g.vip : g.st === filter));
  const tabs = [['all', 'All'], ['yes', 'Said yes'], ['invited', 'Invited'], ['wait', 'Waitlist'], ['vip', 'VIP']].map(([k, l]) => `<button class="chip ${k === filter ? 'on' : ''}" data-act="g-filter" data-id="${e.id}" data-f="${k}">${l} <em>${k === 'all' ? all.length : all.filter(g => k === 'vip' ? g.vip : g.st === k).length}</em></button>`).join('');
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:12px">${demoTag('Sample guests · the real list lives in Tabulah')}</div>
    <div class="gtools"><form class="row wrap" data-form="g-add" data-id="${e.id}"><input class="inp fl" name="n" placeholder="Full name" required autocomplete="off"><input class="inp fl" name="m" type="email" placeholder="Email" autocomplete="off"><label class="row chk"><input type="checkbox" name="vip"> VIP</label><button class="btn sm pri" type="submit">${ic('plus')}Add</button></form>
    <div class="row wrap"><label class="btn sm">${ic('file')}Upload a CSV<input type="file" accept=".csv,.txt" hidden data-gcsv="${e.id}"></label><button class="btn sm" data-act="g-paste" data-id="${e.id}">${ic('plus')}Paste emails</button><button class="btn sm" data-act="g-export" data-id="${e.id}">${ic('file')}Export</button><button class="btn sm" data-act="doc-open" data-d="invite" data-id="${e.id}">${ic('msg')}Draft the invitation</button></div></div>
    <div class="row wrap gtabs">${tabs}</div>
    <div class="glist">${L.map((g, i) => `<div class="li"><span class="avi avh">${esc(g.n.split(' ').map(w => w[0]).join(''))}</span><div class="tx"><b>${esc(g.n)}${g.vip ? ' <span class="chip acc2" style="margin-left:4px">VIP</span>' : ''}</b><small>${esc(g.org)} · ${esc(g.m)} · ${esc(g.src)}</small></div>${chip(ST.find(s => s[0] === g.st)[1], ST.find(s => s[0] === g.st)[2])}<button class="rb gx" data-act="g-del" data-id="${e.id}" data-i="${all.indexOf(g)}" aria-label="Remove ${esc(g.n)}">${ic('x')}</button></div>`).join('') || '<p class="muted">Nobody here yet.</p>'}</div>`;
  const s = sheet({ eyebrow: 'Guest list · ' + num(all.length) + ' shown of ' + num(Math.max(all.length, Math.min(e.guests, rsvpOf(e)))) + ' who said yes', title: esc(e.name), body, wide: true });
  s.querySelector('[data-gcsv]')?.addEventListener('change', ev2 => { const file = ev2.target.files?.[0]; if (!file) return; file.text().then(t => addMany(e, t)); });
}
const addMany = (e, text) => { const L = guestsOf(e); let n = 0;
  text.split(/[\n;]+/).map(x => x.trim()).filter(Boolean).forEach(line => { const m = line.match(/[\w.+-]+@[\w-]+\.[\w.]+/); if (!m) return; const nm = line.replace(m[0], '').replace(/[,"]/g, ' ').trim() || m[0].split('@')[0].replace(/[._]/g, ' '); if (L.some(g => g.m === m[0].toLowerCase())) return; L.unshift({ n: nm.replace(/\b\w/g, c => c.toUpperCase()), m: m[0].toLowerCase(), org: 'Added by you', vip: false, st: 'invited', src: 'Your list' }); n++; });
  save(); toast(n ? `Added ${n} ${n === 1 ? 'guest' : 'guests'}. They get your invitation once it’s approved.` : 'No emails found. Use one per line: name, email.'); guestDoc(e); };
act('g-filter', el => guestDoc(ev(el.dataset.id), el.dataset.f));
act('g-del', el => { const e = ev(el.dataset.id); guestsOf(e).splice(+el.dataset.i, 1); save(); guestDoc(e); });
act('g-paste', el => { const e = ev(el.dataset.id);
  sheet({ eyebrow: 'Add guests', title: 'Paste a list', body: `<p class="muted">${sents('One guest per line: a name and an email. Anything without an email is skipped.')}</p><textarea class="inp" id="gPaste" rows="8" placeholder="Ava Chen, ava@studio.com&#10;Leo Park, leo@brand.com" autofocus></textarea>`, foot: `<button class="btn" data-act="doc-open" data-d="guests" data-id="${e.id}">Back to the list</button><button class="btn pri" data-act="g-paste-ok" data-id="${e.id}">${ic('plus')}Add them</button>` }); });
act('g-paste-ok', el => addMany(ev(el.dataset.id), $('#gPaste')?.value || ''));
form('g-add', (d, f) => { const e = ev(f.dataset.id); guestsOf(e).unshift({ n: d.n.trim(), m: (d.m || '').trim().toLowerCase() || '—', org: 'Added by you', vip: !!d.vip, st: 'invited', src: 'Your list' }); trail(`Added ${d.n} to ${e.name}`); save(); toast(`${d.n} is on the list.`); guestDoc(e); });
act('g-export', el => { const e = ev(el.dataset.id), rows = [['Name', 'Email', 'Company', 'Status', 'VIP'], ...guestsOf(e).map(g => [g.n, g.m, g.org, g.st, g.vip ? 'yes' : ''])];
  const url = URL.createObjectURL(new Blob([rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${e.name} guests (sample).csv` }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('Exported the sample list as a CSV.'); });

export function inviteDoc(e) {
  const iv = e.invite || { subj: `You’re invited: ${e.name}`, body: `We’d love you to join us on ${day(e.date, true)} in ${e.city}.\n\n${CONCEPT[typeOf(e).id] || ''}\n\nPlaces are limited. Reply below to save yours.`, state: 'draft' };
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:14px">${chip(iv.state === 'review' ? 'With RASA to approve' : iv.state === 'sent' ? 'Sent' : 'Draft', iv.state === 'draft' ? '' : 'sky')}${demoTag('Draft for the demo. Tabulah sends it')}</div>
    <div class="grid g2 inv"><form data-form="inv-save" data-id="${e.id}" class="stack"><label><small class="muted">Subject</small><input class="inp" name="s" value="${esc(iv.subj)}"></label><label><small class="muted">Message</small><textarea class="inp" name="b" rows="9">${esc(iv.body)}</textarea></label><input type="hidden" name="go" value=""><div class="row wrap"><button class="btn" type="submit">Save the draft</button><button class="btn pri" type="submit" data-go="1">${ic('up')}Send to RASA to approve</button></div></form>
    <div class="ipv"><img src="${e.hero || e.img}" alt=""><div class="ipb"><small class="mono muted">From ${esc(client(e))} via RASA</small><b>${esc(iv.subj)}</b><p>${esc(iv.body).replace(/\n/g, '<br>')}</p><span class="btn pri sm" data-act="rsvp" data-id="${e.id}">RSVP</span></div></div></div>`;
  sheet({ eyebrow: 'Invitation · ' + num(guestsOf(e).length) + ' guests on the list', title: esc(e.name), body, wide: true });
  $('#docx [data-go]')?.addEventListener('click', ev2 => { ev2.target.form.go.value = '1'; });
}
form('inv-save', (d, f) => { const e = ev(f.dataset.id); e.invite = { subj: d.s, body: d.b, state: d.go ? 'review' : 'draft' }; if (d.go) { trail(`Sent the invitation for ${e.name} to RASA`); S.feed.unshift({ ev: e.id, t: clock(), who: me()?.name || 'You', org: nameOf(acctId()), text: 'Sent the invitation draft to RASA to approve' }); }
  save(); toast(d.go ? 'Sent to RASA. Once approved, Tabulah sends it to the list.' : 'Draft saved.'); inviteDoc(e); });

/* ------------------------------------------------------------------ the RSVP page a guest sees (the site's "Request an invite") */
export function rsvpDoc(e, tickets) {
  const body = `<div class="row wrap" style="gap:8px;margin-bottom:12px">${demoTag('Preview of the guest’s page. In the live product this is Tabulah')}</div>
    <div class="ipv"><img src="${e.hero || e.img}" alt=""><div class="ipb"><small class="mono muted">${esc(day(e.date, true))} · ${esc(e.city)}</small><b>${esc(e.name)}</b>
    <form class="stack" data-form="rsvp" data-id="${e.id}" style="margin-top:10px"><input class="inp" name="n" placeholder="Full name" required autocomplete="off"><input class="inp" name="m" type="email" placeholder="Email" required autocomplete="off"><input class="inp" name="o" placeholder="Company or handle" autocomplete="off"><label class="row chk"><input type="checkbox" name="opt" checked> Keep me posted about ${esc(client(e))}</label><button class="btn pri" type="submit">${tickets ? 'Get tickets' : 'Request an invite'}</button></form></div></div>`;
  sheet({ eyebrow: tickets ? 'Checkout' : 'Request an invite', title: esc(e.name), body });
}
act('rsvp', el => rsvpDoc(ev(el.dataset.id), el.dataset.t === '1'));
form('rsvp', (d, f) => { const e = ev(f.dataset.id); guestsOf(e).unshift({ n: d.n, m: d.m.toLowerCase(), org: d.o || 'Website', vip: false, st: 'wait', src: 'Event site' }); save(); closeSheet();
  toast(`Demo: ${d.n} is on the waitlist for ${e.name}${d.opt ? ', opted in by name' : ''}. Open the guest list to see them.`); });

/* ------------------------------------------------------------------ delete an event */
export function deleteDoc(e) {
  sheet({ eyebrow: 'Delete event', title: `Delete ${esc(e.name)}?`, body: `<p>${sents(`This removes the event, its files, creative, approvals, invoices and activity from this demo. Everyone on it loses access.`)}</p><p class="muted small">${sents('In the live product a signed or paid event can’t be deleted, only cancelled under the contract.')}</p>`,
    foot: `<button class="btn" data-act="doc-close">Keep it</button><button class="btn danger" data-act="ev-del" data-id="${e.id}">${ic('trash')}Delete the event</button>` });
}
act('ev-del-ask', el => { const e = ev(el.dataset.id); if (e) deleteDoc(e); });
act('ev-del', el => { const id = el.dataset.id, e = ev(id); if (!e) return; const n = e.name;
  S.events = S.events.filter(x => x.id !== id); ['files', 'assets', 'approvals', 'invoices', 'feed', 'deals', 'holds', 'offers'].forEach(k => { if (Array.isArray(S[k])) S[k] = S[k].filter(x => x.ev !== id); });
  if (S.promo) delete S.promo[id]; if (S.glist) delete S.glist[id]; if (S.ui?.ev === id) S.ui.ev = null;
  trail(`Deleted ${n}`); save(); closeSheet(); toast(`Deleted ${n}.`); location.hash = kind() === 'organizer' ? '#/events' : '#/events'; refresh(); });

/* ------------------------------------------------------------------ one opener for all of them */
const OPEN = { brief: briefDoc, plan: planDoc, contract: contractDoc, deposit: depositDoc, results: resultsDoc, guests: e => guestDoc(e, 'all'), invite: inviteDoc };
act('doc-open', el => { const e = ev(el.dataset.id), fn = OPEN[el.dataset.d]; if (e && fn) fn(e); });
act('inv-open', el => { const x = S.invoices.find(i => i.id === el.dataset.id); if (x) invoiceDoc(x); });
act('file', el => { if (el.dataset.id) fileDoc(el.dataset.id); else toast('Demo: in the live product this downloads the file, and the download is logged.'); });

/* ------------------------------------------------------------------ which event a page is about: chosen once, kept across pages */
export const pickedEv = (list, want) => { S.ui = S.ui || {}; const id = want && list.some(e => e.id === want) ? want : S.ui.ev; return list.find(e => e.id === id) || list.find(e => e.id === 'e1') || list.find(e => e.stage !== 'done') || list[0]; }; // with nothing picked, the flagship launch (it has the most to show)
export const evPick = (list, cur, route) => list.length < 2 ? '' : `<label class="evpick rv"><span class="mono muted">Event</span><select data-pick="${route}" aria-label="Choose the event">${list.map(e => `<option value="${e.id}" ${e.id === cur?.id ? 'selected' : ''}>${esc(e.name)} · ${esc(day(e.date))}</option>`).join('')}</select>${ic('down')}</label>`;
document.addEventListener('change', e2 => { const s = e2.target.closest?.('select[data-pick]'); if (!s) return; S.ui = S.ui || {}; S.ui.ev = s.value; save(); const r = s.dataset.pick; if (r === '-') refresh(); else location.hash = '#/' + r + '/' + s.value; });
