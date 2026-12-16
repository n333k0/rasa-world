// Pieces shared by RASA HQ and every portal.
import { S, save } from './store.js?v=11';
import { USERS, me, trail } from './accounts.js?v=11';
import { form, refresh } from './bus.js?v=11';
import { esc, ic, chip } from './ui.js?v=11';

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
import { ev, clock, nextId } from './store.js?v=11';
import { isHQ, acctId, nameOf, canWrite } from './accounts.js?v=11';
import { MODULES, COVERS } from './world.js?v=11';
import { act } from './bus.js?v=11';
import { toast } from './ui.js?v=11';

export const feed = (evId, text) => { S.feed.unshift({ ev: evId, t: clock(), who: me()?.name || 'RASA', org: nameOf(acctId()), text }); S.feed = S.feed.slice(0, 150); save(); };
export const feedCard = (e, i = 6) => { const f = S.feed.filter(x => x.ev === e.id).slice(0, 6); return f.length ? `<div style="margin-top:14px">${card('Activity', f.map(x => `<div class="li"><div class="tx"><b style="white-space:normal">${esc(x.text)}</b><small>${esc(x.who)} · ${esc(x.org)} · ${esc(x.t)}</small></div></div>`).join(''), '', i, chip('Everyone on this event sees this', 'sky'))}</div>` : ''; };

export const FLOWS = {
  ev: { steps: ['Brief sent', 'Plan and budget', 'Contract', 'Deposit', 'In production'], acts: [['hq', 'Send plan and budget', 'Sent the plan and budget'], ['client', 'Approve the plan', 'Approved the plan'], ['client', 'Sign the contract', 'Signed the contract'], ['client', 'Pay the deposit', 'Paid the deposit']] },
  req: { steps: ['Requested', 'Proposal', 'Contract', 'Deposit', 'Confirmed'], acts: [['hq', 'Send the proposal', 'Sent the proposal'], ['client', 'Accept the proposal', 'Accepted the proposal'], ['client', 'Sign the contract', 'Signed the contract'], ['client', 'Pay the deposit', 'Paid the deposit']] },
};
// one card both sides see; only the side whose turn it is gets the button
export const flowCard = (o, k, title) => { if (o.flow == null) return ''; const F = FLOWS[k], a = F.acts[o.flow], turn = a && (a[0] === 'hq') === isHQ();
  return `<section class="card rv ${turn ? 'working' : ''}" style="--i:1;margin-bottom:14px">${turn ? '<span class="beam"></span>' : ''}<div class="ch"><h3>${esc(title || 'From brief to deposit')}</h3><span class="fl"></span>${a ? (turn ? `<button class="btn sm go" data-act="flow-next" data-k="${k}" data-id="${o.id}">${ic('check')}${a[1]}</button>` : chip(a[0] === 'hq' ? 'With RASA now' : 'Waiting on the client', 'warn')) : chip('Done', 'good')}</div><div class="flow">${F.steps.map((s, i) => { const cur = [1, 1, 2, 3, 5][o.flow]; return `<div class="fs ${i < cur ? 'done' : i === cur ? 'now' : ''}"><i>${i < cur ? ic('check') : i + 1}</i><span>${s}</span></div>`; }).join('')}</div></section>`; };
act('flow-next', el => { const k = el.dataset.k, o = k === 'ev' ? ev(el.dataset.id) : S.requests.find(r => r.id === el.dataset.id), a = o && FLOWS[k].acts[o.flow];
  if (!a || (a[0] === 'hq') !== isHQ()) return;
  o.flow++;
  if (k === 'ev') {
    if (o.flow === 1) { if (!o.budget) o.budget = Math.max(20000, Math.round(o.guests * 650 / 1000) * 1000); o.stage = 'plan'; o.next = 'Approve the plan'; }
    if (o.flow === 2) { o.stage = 'approve'; o.next = 'Sign the contract'; }
    if (o.flow === 3) o.next = 'Pay the deposit';
    if (o.flow === 4) { o.stage = 'produce'; o.next = 'Production kickoff'; S.invoices.unshift({ id: 'INV-' + (2450 + (++S.seq)), acct: o.agency || o.client, ev: o.id, what: 'Deposit, 50%', amt: o.budget / 2, due: 'today', state: 'paid' }); }
    feed(o.id, a[2]);
  }
  trail(`${a[2]}: ${o.name}`); save();
  toast(['', 'Sent. The client sees the plan and budget now.', 'Approved. The contract is ready to sign.', 'Signed. One step left: the deposit.', k === 'ev' ? 'Deposit received. Production starts.' : 'Confirmed. Your package is locked in.'][o.flow]); refresh(); });

const owns = e => isHQ() || e.client === acctId() || e.agency === acctId() || e.org === acctId();
export const canSetup = owns;
export const setupPanel = e => { const mods = e.mods || MODULES.map(m => m[0]);
  if (!owns(e)) return card('Customize', '<p class="muted" style="margin:0">Only the event’s owner and RASA can change its setup.</p>');
  return `<div class="grid g3">${card('What this event uses', MODULES.map(([id, l, d]) => `<label class="row tg"><span><b>${l}</b><small>${d}</small></span><button type="button" class="sw ${mods.includes(id) ? 'on' : ''}" data-act="evm" data-id="${e.id}" data-m="${id}" aria-label="${l}"></button></label>`).join('') + '<p class="muted" style="font-size:12.5px;margin:12px 0 0">Switch something off and its tab disappears for everyone on this event. Nothing is deleted.</p>', 'span2', 2)}
    ${card('Name and cover', `<form data-form="ev-name" data-id="${e.id}" class="row"><input class="inp fl" name="n" value="${esc(e.name)}" required><button class="btn sm" type="submit">Save</button></form><div class="covers">${COVERS.map(c => `<button type="button" class="${(e.hero || e.img) === c ? 'on' : ''}" data-act="ev-cover" data-id="${e.id}" data-v="${c}"><img src="${c}" alt="" loading="lazy"></button>`).join('')}</div>`, '', 3)}</div>`; };
act('evm', el => { const e = ev(el.dataset.id); if (!owns(e)) return; e.mods = e.mods || MODULES.map(m => m[0]); const m = el.dataset.m; e.mods = e.mods.includes(m) ? e.mods.filter(x => x !== m) : [...e.mods, m]; trail(`Changed the setup of ${e.name}`); save(); refresh(); });
act('ev-cover', el => { const e = ev(el.dataset.id); if (!owns(e)) return; e.hero = e.img = el.dataset.v; save(); refresh(); });
form('ev-name', (d, f) => { const e = ev(f.dataset.id); if (!owns(e) || !d.n.trim()) return; e.name = d.n.trim(); save(); toast('Renamed.'); refresh(); });
