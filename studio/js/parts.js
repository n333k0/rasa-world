// Pieces shared by RASA HQ and every portal.
import { S, save } from './store.js?v=3';
import { USERS, me, trail } from './accounts.js?v=3';
import { form, refresh } from './bus.js?v=3';
import { esc, ic, chip } from './ui.js?v=3';

export const card = (t, body, cls = '', i = 2, extra = '') => `<section class="card rv ${cls}" style="--i:${i}"><div class="ch"><h3>${t}</h3><span class="fl"></span>${extra}</div>${body}</section>`;
export const stat = (v, l, d = '', up = false) => `<div class="card stat"><div class="v">${v}</div><div class="l">${l}</div>${d ? `<div class="d ${up ? 'up' : ''}">${d}</div>` : ''}</div>`;
export const invChip = s => ({ paid: chip('Paid', 'good'), open: chip('Open', 'sky'), scheduled: chip('Scheduled'), draft: chip('Draft'), overdue: chip('Overdue', 'bad'), sent: chip('Sent', 'sky') })[s] || chip(s);
const BY_NAME = Object.fromEntries(Object.values(USERS).map(u => [u.name, u]));

// a conversation: your own messages sit on the right, the other side on the left
export const thread = (t, backHref) => { const mine = w => w === me()?.name || BY_NAME[w]?.acct === me()?.acct;
  return `${backHref ? `<a class="chip" href="${backHref}" style="margin-bottom:12px">${ic('undo')}All conversations</a>` : ''}<div class="msgs">${t.msgs.map(([w, m, when]) => `<div class="msg ${mine(w) ? 'mine' : ''}"><div class="bub"><small class="muted">${esc(w)} · ${esc(when)}</small><br>${esc(m)}</div></div>`).join('')}</div>
  <form class="row" data-form="reply" data-id="${t.id}" style="margin-top:12px"><input class="inp fl" name="m" placeholder="Write a reply" required autocomplete="off"><button class="btn pri" type="submit">${ic('up')}Send</button></form>`; };
form('reply', (d, f) => { const t = S.threads.find(x => x.id === f.dataset.id), n = me()?.name || 'You'; t.msgs.push([n, d.m, 'Just now']); t.last = d.m; t.who = n; t.when = 'Just now'; t.unread = 0; trail(`Wrote in ${t.title}`); save(); refresh(); });
