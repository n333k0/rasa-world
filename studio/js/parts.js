// Pieces shared by RASA HQ and every portal.
import { S, save } from './store.js?v=25';
import { USERS, me, trail } from './accounts.js?v=25';
import { form, refresh } from './bus.js?v=25';
import { esc, ic, chip, money, num, day } from './ui.js?v=25';

export const card = (t, body, cls = '', i = 2, extra = '') => `<section class="card rv ${cls}" style="--i:${i}"><div class="ch"><h3>${t}</h3><span class="fl"></span>${extra}</div>${body}</section>`;
export const stat = (v, l, d = '', up = false) => `<div class="card stat"><div class="v">${v}</div><div class="l">${l}</div>${d ? `<div class="d ${up ? 'up' : ''}">${d}</div>` : ''}</div>`;
export const invChip = s => ({ paid: chip('Paid', 'good'), open: chip('Open', 'sky'), scheduled: chip('Scheduled'), draft: chip('Draft'), overdue: chip('Overdue', 'bad'), sent: chip('Sent', 'sky') })[s] || chip(s);
const BY_NAME = Object.fromEntries(Object.values(USERS).map(u => [u.name, u]));

// a conversation: your own messages sit on the right, the other side on the left
export const thread = (t, backHref) => { const mine = w => w === me()?.name || BY_NAME[w]?.acct === me()?.acct;
  return `${backHref ? `<a class="chip" href="${backHref}" style="margin-bottom:12px">${ic('undo')}All conversations</a>` : ''}<div class="msgs">${t.msgs.map(([w, m, when]) => `<div class="msg ${mine(w) ? 'mine' : ''}"><div class="bub"><small class="muted">${esc(w)} · ${esc(when)}</small><br>${esc(m)}</div></div>`).join('')}</div>
  <form class="row" data-form="reply" data-id="${t.id}" style="margin-top:12px"><input class="inp fl" name="m" placeholder="Write a reply" required autocomplete="off"><button class="btn pri" type="submit">${ic('up')}Send</button></form>`; };
form('reply', (d, f) => { const t = S.threads.find(x => x.id === f.dataset.id), n = me()?.name || 'You'; t.msgs.push([n, d.m, 'Just now']); t.last = d.m; t.who = n; t.when = 'Just now'; t.unread = 0; trail(`Wrote in ${t.title}`); save(); refresh(); });

/* ---------- shared across portals: the activity feed, the brief-to-deposit flow, and event setup */
import { ev, clock, nextId } from './store.js?v=25';
import { isHQ, acctId, nameOf, canWrite } from './accounts.js?v=25';
import { MODULES, COVERS } from './world.js?v=25';
import { act } from './bus.js?v=25';
import { toast } from './ui.js?v=25';
import './docs.js?v=25';

export const feed = (evId, text) => { S.feed.unshift({ ev: evId, t: clock(), who: me()?.name || 'RASA', org: nameOf(acctId()), text }); S.feed = S.feed.slice(0, 150); save(); };
export const feedCard = (e, i = 6) => { const f = S.feed.filter(x => x.ev === e.id).slice(0, 6); return f.length ? `<div style="margin-top:14px">${card('Activity', f.map(x => `<div class="li"><div class="tx"><b style="white-space:normal">${esc(x.text)}</b><small>${esc(x.who)} · ${esc(x.org)} · ${esc(x.t)}</small></div></div>`).join(''), '', i, chip('Everyone on this event sees this', 'sky'))}</div>` : ''; };

export const FLOWS = {
  ev: { steps: ['Brief sent', 'Plan and budget', 'Contract', 'Deposit', 'Creative', 'Guest list', 'Event day', 'Results'], cur: [1, 1, 2, 3, 4, 4, 5, 6, 7, 8],
    acts: [['hq', 'Send plan and budget', 'Sent the plan and budget'], ['client', 'Approve the plan', 'Approved the plan'], ['client', 'Sign the contract', 'Signed the contract'], ['client', 'Pay the deposit', 'Paid the deposit'],
      ['hq', 'Share the first creative', 'Shared the first creative for review'], ['client', 'Approve the creative', 'Approved the creative'], ['client', 'Approve the guest list', 'Approved the guest list'],
      ['hq', 'Open the doors', 'Opened the doors: the event is live'], ['hq', 'Send the results', 'Sent the results']],
    // what is happening now, told to the side that waits (w) and the side that acts (a)
    now: [
      { w: 'RASA is turning the brief into a plan and an all-in budget. It lands here to approve, usually within 2 working days.', a: 'Write the plan and the all-in budget from the brief. The client approves it here.' },
      { w: 'The plan and budget are with the client: concept, venue shortlist, run of show and one all-in price.', a: 'Your plan and budget are ready: concept, venue shortlist, run of show and one all-in price. Approve it, or ask for changes in Messages.' },
      { w: 'The contract is with the client to sign.', a: 'The contract matches the plan you approved. Signing locks the date and the venue hold.' },
      { w: 'Waiting for the deposit. Production starts when it lands.', a: 'A 50% deposit starts production. The balance is invoiced 14 days before the event.' },
      { w: 'RASA’s creative team is making the key art and the event site. Every piece comes back here for review before anything goes out.', a: 'Production is on. Share the first creative: key art and the event site, for the client to review.' },
      { w: 'The first creative is with the client for review.', a: 'Your first creative is ready. Approve it here or in Creative, or ask for changes with a comment.' },
      { w: 'The guest list is with the client. Once approved, RASA lists the event on Tabulah and Ophelia sends the invitations.', a: 'Check who gets invited. Once you approve, RASA lists the event on Tabulah and Ophelia sends the invitations.' },
      { w: 'Invitations are out and RSVPs count in Tabulah. On the day, RASA opens the doors and arrivals show here live.', a: 'Invitations are out and RSVPs count in Tabulah. On the day, open the doors: arrivals show live for the client.' },
      { w: 'The night happened. RASA is closing the numbers; the results land here within 10 days.', a: 'The night happened. Close the numbers and send the results to the client.' },
    ] },
  req: { steps: ['Requested', 'Proposal', 'Contract', 'Deposit', 'Confirmed'], cur: [1, 1, 2, 3, 5], acts: [['hq', 'Send the proposal', 'Sent the proposal'], ['client', 'Accept the proposal', 'Accepted the proposal'], ['client', 'Sign the contract', 'Signed the contract'], ['client', 'Pay the deposit', 'Paid the deposit']],
    now: [{ w: 'RASA partnerships is preparing options with last year’s results, usually within a day.', a: 'Send the package options with last year’s results.' }, { w: 'The proposal is with the client.', a: 'Your proposal is ready. Accept it, or ask for changes in Messages.' }, { w: 'The contract is with the client to sign.', a: 'Sign the contract to hold your package.' }, { w: 'Waiting for the deposit.', a: 'A deposit confirms your package.' }] },
};
// steps that are documents: tap them to read what was sent, signed or paid
const DOC = { 'Brief sent': 'brief', 'Plan and budget': 'plan', 'Contract': 'contract', 'Deposit': 'deposit', 'Results': 'results' };
const OPENS = { 0: ['plan', 'Draft the plan and budget'], 1: ['plan', 'Review the plan and budget'], 2: ['contract', 'Read and sign the contract'], 3: ['deposit', 'Pay the deposit'] };
const mainBtn = (o, a, cls = 'btn sm go') => { const d = OPENS[o.flow]; return d ? `<button class="${cls}" data-act="doc-open" data-d="${d[0]}" data-id="${o.id}">${ic(d[0] === 'deposit' ? 'cash' : 'file')}${esc(d[1])}</button>` : `<button class="${cls}" data-act="flow-next" data-k="ev" data-id="${o.id}" data-at="${o.flow}">${ic('check')}${esc(a[1])}</button>`; };
const docRow = o => { const f = o.flow, L = [['brief', 'The brief', 0], ['plan', 'Plan and budget', isHQ() ? 0 : 1], ['contract', 'Contract', 2], ['deposit', 'Deposit invoice', 3], ['results', 'Results', 7]].filter(([, , at]) => f >= at);
  return `<div class="docrow"><span class="mono muted">Documents</span>${L.map(([d, l]) => `<button class="chip" data-act="doc-open" data-d="${d}" data-id="${o.id}">${ic('file')}${l}</button>`).join('')}</div>`; };
const TIPS = { 'Brief sent': 'What you want, for whom, when and where', 'Plan and budget': 'Concept, venues, run of show and one all-in price from RASA', 'Contract': 'Signed once the plan is approved', 'Deposit': '50% starts production', 'Creative': 'Key art and the event site, made by RASA’s creative team, approved by you', 'Guest list': 'Who gets invited. Tabulah sends the invitations', 'Event day': 'Doors open, arrivals count live', 'Results': 'The outcome you agreed, measured in Tabulah', 'Requested': 'You asked about a package', 'Proposal': 'Options and prices from RASA partnerships', 'Confirmed': 'Your package is locked in' };
const flowOf = (k, id) => k === 'ev' ? ev(id) : S.requests.find(r => r.id === id);
export const myTurn = (o, k = 'ev') => { const a = o && o.flow != null && FLOWS[k].acts[o.flow]; return !!a && (a[0] === 'hq') === isHQ(); };
// events where the next step is this account's: they show up with the other decisions
export const flowWaits = evs => evs.filter(e => myTurn(e) && canWrite());
export const flowRow = e => { const a = FLOWS.ev.acts[e.flow]; return `<div class="li ap"><img class="th" src="${e.img || 'img/m-purple.webp'}" alt="" loading="lazy"><div class="tx"><b>${esc(a[1])}</b><small>${esc(e.name)} · step ${FLOWS.ev.cur[e.flow] + 1} of 8</small></div><span class="ac"><a class="btn sm" href="#/event/${e.id}/overview" data-tip="Open the event to see the details">Details</a>${mainBtn(e, a)}</span></div>`; };
export const flowBtn = (o, k = 'ev') => { const a = FLOWS[k].acts[o.flow]; if (!a) return ''; const turn = (a[0] === 'hq') === isHQ();
  return turn ? `<button class="btn sm go" type="button" data-act="flow-next" data-k="${k}" data-id="${o.id}" data-at="${o.flow}">${ic('check')}${esc(a[1])}</button>` : `<button class="btn sm playb" type="button" data-act="flow-next" data-demo="1" data-k="${k}" data-id="${o.id}" data-at="${o.flow}" data-tip="Demo only: plays the other side's step">${ic('play')}Play ${a[0] === 'hq' ? 'RASA’s' : 'the client’s'} side</button>`; };
export const flowSay = (o, k = 'ev') => { const F = FLOWS[k], a = F.acts[o.flow]; if (!a) return `${esc(o.name)} is done. The results are in.`; const turn = (a[0] === 'hq') === isHQ(); return `<b>${esc(o.name)}</b>, step ${F.cur[o.flow] + 1} of ${F.steps.length}: ${esc(F.steps[F.cur[o.flow]])}.<br>${esc(F.now[o.flow][turn ? 'a' : 'w'])}`; };
// one card both sides see: where it stands, what happens now, and the button for whoever's turn it is.
// The demo can play the other side, so the whole story can be shown from one account.
export const flowCard = (o, k, title) => { if (o.flow == null) return ''; const F = FLOWS[k], a = F.acts[o.flow], turn = a && (a[0] === 'hq') === isHQ(), cur = F.cur[o.flow], last = !a;
  const other = a ? (a[0] === 'hq' ? 'RASA' : 'the client') : '', tx = a ? F.now[o.flow][turn ? 'a' : 'w'] : (k === 'ev' ? 'Done. The results are in the Results tab, and the full report is in Reports.' : 'Confirmed. Your package is locked in.');
  const btns = last ? (k === 'ev' ? `<a class="btn sm" href="#/event/${o.id}/report">${ic('chart')}See the results</a>` : '')
    : turn ? (canWrite() ? (k === 'ev' ? mainBtn(o, a) : `<button class="btn sm go" data-act="flow-next" data-k="${k}" data-id="${o.id}" data-at="${o.flow}">${ic('check')}${esc(a[1])}</button>`) : '')
    : `<button class="btn sm playb" data-act="flow-next" data-demo="1" data-k="${k}" data-id="${o.id}" data-at="${o.flow}" data-tip="Demo only. In the live product ${other} does this step. Play it to keep the story going.">${ic('play')}Play ${other === 'RASA' ? 'RASA’s' : 'the client’s'} side</button>` + (k === 'ev' && OPENS[o.flow] && o.flow > 0 ? `<button class="btn sm" data-act="doc-open" data-d="${OPENS[o.flow][0]}" data-id="${o.id}">${ic('file')}See it</button>` : '');
  return `<section class="card rv flowc ${turn ? 'working' : ''}" style="--i:1;margin-bottom:14px">${turn ? '<span class="beam"></span>' : ''}<div class="ch"><h3>${esc(title || (k === 'ev' ? 'From brief to results' : 'From request to confirmed'))}</h3><span class="fl"></span>${a ? (turn ? chip('Your turn', 'good') : chip(a[0] === 'hq' ? 'With RASA now' : 'Waiting on the client', 'warn')) : chip('Done', 'good')}</div>
    <div class="flow">${F.steps.map((s, i) => { const d = k === 'ev' && DOC[s] && i <= cur ? DOC[s] : ''; return `<${d ? 'button type="button"' : 'div'} class="fs ${i < cur ? 'done' : i === cur ? 'now' : ''}${d ? ' doc' : ''}" data-tip="${esc(d ? 'Open: ' + (TIPS[s] || s) : TIPS[s] || s)}"${d ? ` data-act="doc-open" data-d="${d}" data-id="${o.id}"` : ''}><i>${i < cur ? ic('check') : i + 1}</i><span>${s}</span></${d ? 'button' : 'div'}>`; }).join('')}</div>
    ${k === 'ev' && o.flow >= 1 && o.flow <= 3 ? `<button type="button" class="plansum" data-act="doc-open" data-d="plan" data-id="${o.id}" data-tip="Open the plan and budget">${[['All-in budget', money(o.budget || 0)], ['Guests', num(o.guests)], ['Date', day(o.date, true)], ['The plan', 'Concept, venues, run of show →']].map(([a, b]) => `<span><small>${a}</small><b>${esc(b)}</b></span>`).join('')}</button>` : ''}
    <div class="flown"><span class="rb">${ic(last ? 'check' : turn ? 'arrow' : 'clock')}</span><p>${!last ? `<b>${turn ? 'Next, you: ' : 'Now: '}</b>` : ''}${esc(tx)}</p><span class="ac">${btns}</span></div>${k === 'ev' ? docRow(o) : ''}</section>`; };
// move one step; side effects make the rest of Studio agree (stage, invoice, creative, Tabulah, results)
export function advance(o, k = 'ev') {
  const a = FLOWS[k].acts[o.flow]; if (!a) return;
  o.flow++;
  if (k === 'ev') {
    const f = o.flow;
    if (f === 1) { if (!o.budget) o.budget = Math.max(20000, Math.round(o.guests * 650 / 1000) * 1000); o.stage = 'plan'; o.next = 'Approve the plan'; S.files.unshift({ id: nextId('f'), ev: o.id, name: `${o.name} plan and budget.pdf`, kind: 'Plan', size: '4.2 MB', when: 'Just now', internal: false }); }
    if (f === 2) { o.stage = 'approve'; o.next = 'Sign the contract'; }
    if (f === 3) o.next = 'Pay the deposit';
    if (f === 4) { o.stage = 'produce'; o.next = 'First creative from RASA'; S.invoices.unshift({ id: 'INV-' + (2450 + (++S.seq)), acct: o.agency || o.client, ev: o.id, what: 'Deposit, 50%', amt: o.budget / 2, due: 'today', state: 'paid' }); }
    if (f === 5) { o.next = 'Approve the creative'; if (!S.assets.some(x => x.ev === o.id && x.state === 'waiting')) S.assets.unshift({ id: nextId('r'), ev: o.id, name: 'Key art and event site', img: o.hero || o.img, v: 1, state: 'waiting', due: 'This week', comments: [['Jordan Reyes', 'First direction for the key art and the site hero. Tell us what to push.', 'v1']] }); }
    if (f === 6) { o.next = 'Approve the guest list'; S.assets.forEach(x => { if (x.ev === o.id && x.state !== 'approved') x.state = 'approved'; }); }
    if (f === 7) { o.stage = 'invite'; o.tab = true; o.next = 'Event day'; }
    if (f === 8) { o.stage = 'live'; o.next = 'Results'; o.outcome.now = Math.round(o.outcome.target * .45); }
    if (f === 9) { o.stage = 'done'; o.next = 'Read the report'; o.outcome.now = Math.round(o.outcome.target * 1.12); }
    feed(o.id, a[2]);
  }
  trail(`${a[2]}: ${o.name}`); save();
  const T = k === 'ev' ? ['', 'Sent. The plan and budget are on the event now.', 'Approved. The contract is ready to sign.', 'Signed. One step left: the deposit.', 'Deposit received. Production starts.', 'The first creative is ready for review, here and in Creative.', 'Creative approved. Next: the guest list.', 'Guest list approved. RASA listed it on Tabulah and Ophelia sent the invitations.', 'Doors open. Arrivals count live.', 'Results are in. Open the Results tab.']
    : ['', 'Sent. The client sees the proposal now.', 'Accepted. The contract is ready to sign.', 'Signed. One step left: the deposit.', 'Confirmed. Your package is locked in.'];
  toast(T[o.flow]);
}
act('flow-next', el => { const k = el.dataset.k, o = flowOf(k, el.dataset.id), a = o && FLOWS[k].acts[o.flow];
  if (!a || (el.dataset.at != null && +el.dataset.at !== o.flow)) return toast('Already done. The event has moved on.');
  if (!el.dataset.demo && (a[0] === 'hq') !== isHQ()) return;
  advance(o, k); refresh(); });

const owns = e => isHQ() || e.client === acctId() || e.agency === acctId() || e.org === acctId();
export const canSetup = owns;
export const setupPanel = e => { const mods = e.mods || MODULES.map(m => m[0]);
  if (!owns(e)) return card('Customize', '<p class="muted" style="margin:0">Only the event’s owner and RASA can change its setup.</p>');
  return `<div class="grid g3">${card('What this event uses', MODULES.map(([id, l, d]) => `<label class="row tg"><span><b>${l}</b><small>${d}</small></span><button type="button" class="sw ${mods.includes(id) ? 'on' : ''}" data-act="evm" data-id="${e.id}" data-m="${id}" aria-label="${l}"></button></label>`).join('') + '<p class="muted" style="font-size:12.5px;margin:12px 0 0">Switch something off and its tab disappears for everyone on this event. Nothing is deleted.</p>', 'span2', 2)}
    ${card('Name and details', `<form data-form="ev-name" data-id="${e.id}" class="stack evform"><label><small class="muted">Name</small><input class="inp" name="n" value="${esc(e.name)}" required></label><div class="row"><label class="fl"><small class="muted">Date</small><input class="inp" type="date" name="d" value="${esc(e.date || '')}"></label><label class="fl"><small class="muted">Guests</small><input class="inp" type="number" min="1" name="g" value="${e.guests || ''}"></label></div><label><small class="muted">City</small><input class="inp" name="c" value="${esc(e.city || '')}"></label><button class="btn sm pri" type="submit">${ic('check')}Save</button></form><p class="mono muted" style="margin:16px 0 8px">Cover</p><div class="covers">${COVERS.map(c => `<button type="button" class="${(e.hero || e.img) === c ? 'on' : ''}" data-act="ev-cover" data-id="${e.id}" data-v="${c}"><img src="${c}" alt="" loading="lazy"></button>`).join('')}</div>`, '', 3)}</div>
    ${isHQ() || /^e\d{3,}$/.test(e.id) ? `<div style="margin-top:14px">${card('Delete this event', `<div class="row wrap" style="gap:12px"><p class="muted fl" style="margin:0;min-width:220px">${esc('Removes it, with its files, creative, approvals and activity, for everyone on it.')}</p><button class="btn danger" data-act="ev-del-ask" data-id="${e.id}">${ic('trash')}Delete the event</button></div>`, '', 4)}</div>` : ''}`; };
act('evm', el => { const e = ev(el.dataset.id); if (!owns(e)) return; e.mods = e.mods || MODULES.map(m => m[0]); const m = el.dataset.m; e.mods = e.mods.includes(m) ? e.mods.filter(x => x !== m) : [...e.mods, m]; trail(`Changed the setup of ${e.name}`); save(); refresh(); });
act('ev-cover', el => { const e = ev(el.dataset.id); if (!owns(e)) return; e.hero = e.img = el.dataset.v; save(); refresh(); });
form('ev-name', (d, f) => { const e = ev(f.dataset.id); if (!owns(e) || !d.n.trim()) return; e.name = d.n.trim(); if (d.d) e.date = d.d; if (d.c) e.city = d.c.trim(); if (+d.g > 0) e.guests = +d.g; trail(`Edited ${e.name}`); save(); toast('Saved. Every page shows the new details.'); refresh(); });
