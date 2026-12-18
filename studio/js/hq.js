// RASA HQ: the admin side. Everything here is only ever seen by RASA's own team.
import { S, save, log, ev, nextId } from './store.js?v=27';
import { reg, ROUTES } from './routes.js?v=27';
import { ACCOUNTS, USERS, KINDS, ROLES, trail, isHQ } from './accounts.js?v=27';
import { DEAL_STAGES, CALENDAR } from './world.js?v=27';
import { VENDORS, AGENTS, pnl, PLAN_MARGIN } from './data.js?v=27';
import { evCard, apRow, logRow, stateChip, composer, today, greet, stageName } from './scenes.js?v=27';
import { act, refresh } from './bus.js?v=27';
import { esc, ic, money, num, pct, head, chip, bar, ring, toast, sents, avatar } from './ui.js?v=27';
import { card, stat, invChip, thread, flowCard } from './parts.js?v=27';

const H = 'hq';
const acctRow = id => { const a = ACCOUNTS[id]; return `<a class="li" href="#/clients/${id}"><img class="th" src="${a.img}" alt="" loading="lazy"><div class="tx"><b>${esc(a.name)}</b><small>${esc(a.sub)}</small></div>${ic('right')}</a>`; };
const ownerName = u => USERS[u]?.name || '—';

/* ------------------------------------------------------------------ Today: a short daily brief that ends */
reg(H, 'home', {
  bg: 'img/bg-home.webp', crumb: () => 'Today',
  render() {
    const mine = S.approvals.filter(a => a.state === 'waiting' && a.for === 'hq');
    const onClients = S.approvals.filter(a => a.state === 'waiting' && a.for !== 'hq');
    const weighted = S.deals.filter(d => d.stage !== 'won').reduce((a, d) => a + d.value * d.prob, 0);
    const booked = S.deals.filter(d => d.stage === 'won').reduce((a, d) => a + d.value, 0);
    const inv = CALENDAR.flatMap(c => c.packs), sold = inv.reduce((a, p) => a + p[3], 0), total = inv.reduce((a, p) => a + p[2], 0);
    const overdue = S.invoices.filter(i => i.state === 'overdue');
    const brief = [
      ['live', 'Nights of Wonder is live tonight', `${num(S.checkins.e5)} of 1,200 checked in. Doors for VIP at 6:00 pm.`, '#/live', 'Open Live'],
      ['clock', 'The Santa Monica Pier hold expires Dec 22', 'Rivian R2 Launch Night, first option. The venue has not confirmed yet.', '#/clients/pier', 'See the venue'],
      ['hand', 'Pier Play: 2 of 3 brand villages still open', 'Nomad Tequila’s proposal is with Halo & Co. Aston Martin renewed nothing yet.', '#/calendar', 'Open the calendar'],
      ['eye', 'Delta hasn’t opened the three directions', 'Sent Dec 15. The concept decision is due Dec 19.', '#/clients/delta', 'Nudge Delta'],
      ['cash', overdue.length ? `${overdue.length} invoice overdue` : 'No overdue invoices', overdue.length ? `${overdue[0].id}, ${ACCOUNTS[overdue[0].acct].name}, ${money(overdue[0].amt)}. A reminder is drafted.` : 'Everything is on time.', '#/finance', 'Open Finance'],
    ];
    return `${head(today(), greet() + ',', 'Ahmad.', `${mine.length === 1 ? 'One decision needs' : mine.length + ' decisions need'} RASA. ${onClients.length === 1 ? 'One is' : onClients.length + ' are'} waiting on clients. Nights of Wonder is live tonight.`)}
    ${composer(innerWidth < 760 ? 'Ask the crew anything…' : 'Ask the crew to plan, sell, invite or report…', ['Plan a launch for 300 VIPs in LA this April', 'Which Pier Play packages are still open?', "What's waiting on clients?"])}
    <div class="grid g4 keep2 rv" data-w="stats" style="--i:3;margin-top:22px">${stat(money(weighted), 'Weighted pipeline', `${S.deals.filter(d => d.stage !== 'won').length} open deals`)}${stat(money(booked), 'Booked for 2027', '+18% vs this time last year', true)}${stat(pct(sold / total), 'Sponsorship sold', `${sold} of ${total} packages`)}${stat('38%', 'Guests who come back', '+4 pts year on year', true)}</div>
    <div class="grid g3" style="margin-top:14px">
      ${card('Today’s brief', `<div class="stack">${brief.map(([icn, t, d, h, l]) => `<a class="li" href="${h}"><span class="rb" style="width:36px;height:36px">${ic(icn)}</span><div class="tx"><b style="white-space:normal">${esc(t)}</b><small style="white-space:normal">${esc(d)}</small></div><span class="chip">${esc(l)}</span></a>`).join('')}</div><p class="muted" style="margin:14px 2px 0;font-size:13px">That’s everything for today. The crew watches the rest.</p>`, 'span2" data-w="brief', 4)}
      ${card('Decisions for RASA', mine.length ? mine.slice(0, 4).map(apRow).join('') : '<p class="muted">Nothing waits on RASA.</p>', '" data-w="decisions', 5, `<a class="chip" href="#/inbox">Inbox</a>`)}
    </div>
    <div class="grid g3" style="margin-top:14px">
      <section class="span2 rv" data-w="events" style="--i:6"><div class="ch" style="padding:0 4px"><h3>Events in motion</h3><span class="fl"></span><a class="chip" href="#/events">All events</a></div><div class="grid g2">${S.events.filter(e => !e.org && e.stage !== 'done').slice(0, 4).map(evCard).join('')}</div></section>
      ${card('Waiting on clients', onClients.slice(0, 5).map(a => `<div class="li"><img class="th" src="${ACCOUNTS[a.for]?.img || 'img/m-purple.webp'}" alt="" loading="lazy"><div class="tx"><b>${esc(a.title)}</b><small>${esc(ACCOUNTS[a.for]?.name || '')} · ${esc(a.detail)}</small></div><button class="btn sm" data-act="nudge" data-id="${a.id}">Nudge</button></div>`).join('') || '<p class="muted">No one owes RASA an answer.</p>', '" data-w="clients', 7)}
    </div>`;
  },
});
act('nudge', el => { const a = S.approvals.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: a.ev, title: `Reminder to ${ACCOUNTS[a.for].name}`, detail: `About: ${a.title} · email draft ready`, who: 'You', state: 'waiting', kind: 'message' }); trail(`Drafted a reminder to ${ACCOUNTS[a.for].name}`); save(); toast('Reminder drafted. It sends when you approve it in the inbox.'); refresh(); });

/* ------------------------------------------------------------------ Inbox: decisions and client conversations in one place */
reg(H, 'inbox', {
  bg: 'img/bg-briefs.webp', crumb: () => 'Inbox',
  render(p) {
    const mine = S.approvals.filter(a => a.for === 'hq'), threads = S.threads;
    const cur = threads.find(t => t.id === p[0]);
    return `${head('Inbox', 'One place for', 'every answer.', 'Decisions the crew prepared for RASA, and every client conversation. Nothing leaves without a person saying yes.')}
    <div class="grid g3">
      ${card('Decisions', mine.filter(a => a.state === 'waiting').map(apRow).join('') + (mine.some(a => a.state !== 'waiting') ? `<p class="mono muted" style="margin:16px 2px 8px">Answered</p>${mine.filter(a => a.state !== 'waiting').slice(0, 4).map(apRow).join('')}` : '') || '<p class="muted">All clear.</p>', '', 1)}
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Conversations</h3><span class="fl"></span>${chip('Clients see only their own thread', 'sky')}</div>
        ${cur ? thread(cur, '#/inbox') : threads.map(t => `<a class="li" href="#/inbox/${t.id}"><img class="th" src="${ACCOUNTS[t.acct].img}" alt="" loading="lazy"><div class="tx"><b>${esc(ACCOUNTS[t.acct].name)} · ${esc(t.title)}</b><small>${esc(t.who)}: ${esc(t.last)}</small></div>${t.unread ? chip('New', 'warn') : `<span class="muted" style="font-size:12px">${esc(t.when)}</span>`}</a>`).join('')}
      </section>
    </div>`;
  },
});

/* ------------------------------------------------------------------ Pipeline: deals by service model */
const MODEL_CLS = { Activate: 'acc2', Elevate: 'sky', Manifest: 'good', 'White-label': 'warn', Tabulah: '', 'Venue programme': '' };
reg(H, 'pipeline', {
  bg: 'img/bg-briefs.webp', crumb: () => 'Pipeline',
  render() {
    const by = m => S.deals.filter(d => d.model === m && d.stage !== 'won').reduce((a, d) => a + d.value * d.prob, 0);
    const models = ['Activate', 'Elevate', 'Manifest', 'White-label', 'Venue programme', 'Tabulah'];
    return `${head('Sales · all service models', 'Every deal,', 'one pipeline.', 'Activate, Elevate and Manifest, plus white-label work and Tabulah. New briefs from the voice onboarding land here first.', `<a class="btn" href="#/briefs">${ic('inbox')}Briefs · ${S.briefs.length}</a><button class="btn pri" data-act="cmd" data-q="Find three brands that fit the Pier Play brand village">${ic('spark')}Find prospects</button>`)}
    <div class="grid g3 keep2 rv" style="--i:1;margin-bottom:14px">${models.map(m => `<div class="card stat"><div class="v" style="font-size:26px">${money(by(m))}</div><div class="l">${m}, weighted</div></div>`).join('')}</div>
    <div class="board rv" style="--i:2">${DEAL_STAGES.map(([id, nm]) => { const list = S.deals.filter(d => d.stage === id); return `<div class="col"><h4>${nm} <em>${list.length}</em></h4>${list.map(d => `<div class="kc"><div class="row" style="justify-content:space-between">${chip(d.model, MODEL_CLS[d.model] || '')}<b style="font-size:13px">${money(d.value)}</b></div><b style="margin-top:8px">${esc(d.name)}</b><small>${esc(ownerName(d.owner))} · ${pct(d.prob)} likely</small><small style="margin-top:6px">${esc(d.next)}${d.due ? ' · ' + esc(d.due) : ''}</small>${id !== 'won' ? `<button class="btn sm" style="margin-top:10px" data-act="deal-next" data-id="${d.id}">Move to ${DEAL_STAGES[DEAL_STAGES.findIndex(s => s[0] === id) + 1][1]}${ic('arrow')}</button>` : ''}</div>`).join('') || '<p class="muted" style="font-size:12.5px;margin:4px">Nothing here</p>'}</div>`; }).join('')}</div>`;
  },
});
act('deal-next', el => { const d = S.deals.find(x => x.id === el.dataset.id), i = DEAL_STAGES.findIndex(s => s[0] === d.stage); d.stage = DEAL_STAGES[i + 1][0]; if (d.stage === 'won') d.prob = 1; trail(`Moved ${d.name} to ${DEAL_STAGES[i + 1][1]}`); save(); toast(d.stage === 'won' ? 'Won. The producer agent drafts the kickoff.' : 'Moved.'); refresh(); });

/* ------------------------------------------------------------------ Clients: every account, and a page per account */
const kindsShown = ['brand', 'agency', 'organizer', 'venue', 'supplier'];
reg(H, 'clients', {
  bg: 'img/bg-crew.webp', crumb: p => p[0] && ACCOUNTS[p[0]] ? ACCOUNTS[p[0]].name : 'Clients',
  render(p) {
    if (p[0] && ACCOUNTS[p[0]] && p[0] !== 'hq') return clientPage(p[0]);
    const f = p[0] && KINDS[p[0]] ? p[0] : 'all';
    const list = Object.entries(ACCOUNTS).filter(([id, a]) => id !== 'hq' && a.kind !== 'guest' && (f === 'all' || a.kind === f));
    return `${head('Accounts · sample data', 'Everyone RASA', 'works with.', 'Brands, agencies, organizers on Tabulah, venues, talent and vendors. Each one sees only its own portal.')}
    <div class="tabs rv" style="--i:1;margin-bottom:14px"><a href="#/clients" class="${f === 'all' ? 'on' : ''}">All</a>${kindsShown.map(k => `<a href="#/clients/${k}" class="${f === k ? 'on' : ''}">${esc(KINDS[k].label)}</a>`).join('')}</div>
    <div class="grid g3">${list.map(([id, a], i) => { const evs = S.events.filter(e => e.client === id || (e.sponsors || []).includes(id) || e.agency === id || e.org === id).length; const ar = S.invoices.filter(x => x.acct === id && x.state !== 'paid').reduce((s, x) => s + x.amt, 0);
      return `<a class="card rv" style="--i:${i + 2};text-decoration:none;display:block" href="#/clients/${id}"><div class="row"><img src="${a.img}" alt="" loading="lazy" style="width:48px;height:48px;border-radius:14px;object-fit:cover"><div class="fl" style="min-width:0"><b style="font:500 17px/1.15 var(--display)">${esc(a.name)}</b><p class="muted" style="margin:3px 0 0;font-size:12.5px">${esc(a.sub)}</p></div>${a.health ? ring(a.health / 100, a.health, 'health', 'sm') : ''}</div>
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:14px">${chip(KINDS[a.kind].label)}${evs ? chip(evs + (evs === 1 ? ' event' : ' events'), 'sky') : ''}${ar ? chip(money(ar) + ' open', 'warn') : ''}${a.lead ? chip('Lead: ' + ownerName(a.lead)) : ''}</div></a>`; }).join('')}</div>`;
  },
});
function clientPage(id) {
  const a = ACCOUNTS[id], evs = S.events.filter(e => e.client === id || (e.sponsors || []).includes(id) || e.agency === id || e.org === id || (a.venue && e.venue === a.venue) || (a.talent && (e.talent || []).includes(a.talent)) || (e.vendors || []).includes(id));
  const people = Object.entries(USERS).filter(([, u]) => u.acct === id || (a.kind === 'agency' && a.clients.includes(u.acct)));
  const invs = S.invoices.filter(x => x.acct === id), waits = S.approvals.filter(x => x.for === id && x.state === 'waiting');
  const feats = { brand: ['Creative review', 'Guest lists', 'Sponsorships', 'Billing', 'Live view on the night'], agency: ['White-label', 'Sub-accounts per client', 'Branded reports', 'Billing'], organizer: ['Ticketing', 'Campaigns', 'Loyalty', 'Door app'], venue: ['Holds calendar', 'Revenue share', 'Permits'], supplier: ['Offers', 'Call sheets', 'Payouts'] }[a.kind] || [];
  return `<header class="sh rv"><div class="t"><span class="mono">${esc(KINDS[a.kind].label)} · ${esc(a.sub)}</span><h1>${esc(a.name)}</h1><p>${a.since ? 'Working with RASA since ' + esc(a.since) + '. ' : ''}${a.via ? 'Through ' + esc(ACCOUNTS[a.via].name) + ', white-label.' : ''}</p></div><div class="acts"><button class="btn" data-act="preview" data-id="${id}">${ic('eye')}Preview their portal</button><a class="btn" href="#/clients">${ic('undo')}All accounts</a></div></header>
  <div class="grid g4 keep2 rv" style="--i:1;margin-bottom:14px">${stat(evs.length, 'Events')}${stat(waits.length, 'Waiting on them')}${stat(money(invs.filter(x => x.state === 'paid').reduce((s, x) => s + x.amt, 0)), 'Paid')}${stat(money(invs.filter(x => x.state !== 'paid').reduce((s, x) => s + x.amt, 0)), 'Open invoices')}</div>
  <div class="grid g3">
    <section class="span2 rv" style="--i:2">${evs.length ? `<div class="grid g2">${evs.slice(0, 4).map(evCard).join('')}</div>` : `<div class="card"><p class="muted">No events yet.</p></div>`}</section>
    ${card('People', people.map(([, u]) => `<div class="li">${avatar(u.name)}<div class="tx"><b>${esc(u.name)}</b><small>${esc(u.title)} · ${esc(ROLES.client.find(r => r[0] === u.role)?.[1] || u.role)}</small></div></div>`).join('') || '<p class="muted">No one invited yet.</p>', '', 3, `<button class="chip" data-act="invite" data-id="${id}">${ic('plus')}Invite</button>`)}
  </div>
  <div class="grid g3" style="margin-top:14px">
    ${card('Waiting on them', waits.map(apRow).join('') || '<p class="muted">Nothing.</p>', '', 4)}
    ${card('Invoices', invs.map(x => `<div class="li"><div class="tx"><b>${esc(x.id)} · ${esc(x.what)}</b><small>Due ${esc(x.due)}</small></div><span class="muted" style="font-size:13px">${money(x.amt)}</span>${invChip(x.state)}</div>`).join('') || '<p class="muted">None.</p>', '', 5)}
    ${card('Portal features', feats.map(f => `<label class="row" style="justify-content:space-between;margin:8px 0"><span>${esc(f)}</span><span class="sw on"></span></label>`).join('') + '<p class="muted" style="font-size:12.5px;margin:10px 0 0">Turn a feature off and it disappears from their portal. Their data stays theirs either way.</p>', '', 6)}
  </div>`;
}
act('invite', el => { toast(`Invitation drafted for ${ACCOUNTS[el.dataset.id].name}. They join with their own email, no extra seat cost.`); trail(`Drafted an invitation for ${ACCOUNTS[el.dataset.id].name}`); });

/* ------------------------------------------------------------------ 2027 calendar: RASA's own events and the inventory to sell */
reg(H, 'calendar', {
  bg: 'img/bg-events.webp', crumb: () => '2027 calendar',
  render() {
    const all = CALENDAR.flatMap(c => c.packs), value = all.reduce((a, p) => a + p[1] * p[2], 0), soldV = all.reduce((a, p) => a + p[1] * p[3], 0);
    return `${head('RASA originals · 2027', 'The calendar brands', 'activate on.', 'Every RASA event with its audience and its packages. Brands see the same calendar in their portal and can ask for a package.', `<button class="btn pri" data-act="cmd" data-q="Match Pier Play packages to brands in our pipeline">${ic('spark')}Match brands</button>`)}
    <div class="grid g3 keep2 rv" style="--i:1;margin-bottom:14px">${stat(money(value), 'Inventory on the calendar')}${stat(money(soldV), 'Sold')}${stat(pct(soldV / value), 'Sold so far', 'Category exclusivity on every presenting slot')}</div>
    ${S.requests.map(r => flowCard(r, 'req', `${ACCOUNTS[r.acct].name}: ${r.name}`)).join('')}
    <div class="stack">${CALENDAR.map((c, i) => `<article class="card pad0 rv" style="--i:${i + 2};overflow:hidden"><div class="cal"><img src="${c.img}" alt="" loading="lazy"><div style="padding:18px"><span class="mono muted">${esc(c.date)} · ${esc(c.city)}</span><h3 style="font:300 28px/1.08 var(--display);letter-spacing:-.03em;margin:8px 0 6px">${esc(c.name)}</h3><p class="muted" style="margin:0 0 14px;font-size:13.5px">${esc(c.guests)} · ${esc(c.aud)}</p>
      ${c.packs.map(([n, price, qty, sold]) => `<div class="pk"><div class="fl"><b>${esc(n)}</b><small>${money(price)} · ${sold} of ${qty} sold</small></div><div style="width:120px">${bar(sold / qty, sold === qty ? 'warn' : 'holo')}</div>${sold < qty ? `<button class="btn sm" data-act="offer-pack" data-id="${c.id}" data-n="${esc(n)}">Offer</button>` : chip('Sold out', 'warn')}</div>`).join('')}</div></div></article>`).join('')}</div>`;
  },
});
act('offer-pack', el => { const c = CALENDAR.find(x => x.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: c.ev || 'e2', title: `Offer: ${el.dataset.n}, ${c.name}`, detail: 'Proposal drafted with audience data and last year’s results', who: 'You', state: 'waiting', kind: 'partner' }); trail(`Drafted an offer for ${el.dataset.n} at ${c.name}`); save(); toast('Proposal drafted. Pick the brand and send it from the inbox.'); refresh(); });

/* ------------------------------------------------------------------ Network: venues, talent and vendors */
reg(H, 'network', {
  bg: 'img/bg-venues.webp', crumb: () => 'Network',
  render() {
    const pay = S.offers.filter(o => o.state === 'accepted' || o.state === 'sent').reduce((a, o) => a + o.fee * o.deposit, 0);
    return `${head('The RASA network · sample', '600 venues,', 'and the people behind them.', 'Venues, talent and vendors with their documents, holds and payouts. Each partner has its own portal.')}
    <div class="grid g3">
      <a class="card rv" style="--i:1;text-decoration:none;display:block" href="#/venues"><img src="img/v-pier.webp" alt="" loading="lazy" style="border-radius:16px;aspect-ratio:16/9;object-fit:cover;width:100%"><h3 style="margin:14px 0 4px">Venues</h3><p class="muted" style="margin:0">${S.holds.filter(h => h.state === 'requested').length} holds waiting on venues</p></a>
      <a class="card rv" style="--i:2;text-decoration:none;display:block" href="#/talent"><img src="img/t-dj1.webp" alt="" loading="lazy" style="border-radius:16px;aspect-ratio:16/9;object-fit:cover;width:100%"><h3 style="margin:14px 0 4px">Talent</h3><p class="muted" style="margin:0">${S.offers.filter(o => o.state === 'sent').length} offers out · ${S.offers.filter(o => o.state === 'hold').length} soft hold</p></a>
      ${card('Vendors', VENDORS.map(v => `<div class="li"><div class="tx"><b>${esc(v.name)}</b><small>${esc(v.role)}</small></div><span class="muted" style="font-size:13px">${money(v.amt)}</span>${stateChip(v.state.toLowerCase() === 'booked' ? 'booked' : v.state.toLowerCase() === 'held' ? 'held' : 'draft')}</div>`).join('') + `<p class="muted" style="font-size:12.5px;margin:12px 0 0">${money(pay)} in deposits due to talent and vendors this quarter.</p>`, '', 3)}
    </div>
    ${card('Compliance', [['Certificates of insurance', '14 of 16 on file', '2 expire in January'], ['Tax forms (W-9)', '11 of 12 collected', 'Velvet Veil missing'], ['Riders checked against venue specs', '5 of 6 clear', 'Nova Sound needs 3-phase power at W rooftop']].map(([t, a, b]) => `<div class="li"><div class="tx"><b>${t}</b><small>${a}</small></div>${chip(b, 'warn')}</div>`).join(''), '', 4)}`;
  },
});

/* ------------------------------------------------------------------ Finance */
reg(H, 'finance', {
  bg: 'img/bg-insights.webp', crumb: () => 'Finance',
  render() {
    const I = S.invoices, sum = f => I.filter(f).reduce((a, x) => a + x.amt, 0);
    const margins = ['e1', 'e2', 'e3', 'e5', 'e6'].map(id => ev(id)).filter(Boolean).map(e => { const p = pnl(e); return p.margin != null ? [e.name, p.margin, 'actual'] : [e.name, PLAN_MARGIN[e.id] ?? .3, 'planned']; });
    return `${head('Money · sample data', 'Cash in, cash out,', 'margin per night.', 'Invoices to clients, payouts to talent and vendors, the venue’s share. Anything that sends money waits for a person.')}
    <div class="grid g4 keep2 rv" style="--i:1;margin-bottom:14px">${stat(money(sum(x => x.state === 'paid')), 'Collected')}${stat(money(sum(x => ['open', 'scheduled'].includes(x.state))), 'Coming in')}${stat(money(sum(x => x.state === 'overdue')), 'Overdue', '1 invoice, reminder drafted')}${stat(money(sum(x => x.state === 'draft')), 'Drafts to send')}</div>
    <div class="grid g3">
      ${card('Invoices', I.map(x => `<div class="li"><img class="th" src="${ACCOUNTS[x.acct].img}" alt="" loading="lazy"><div class="tx"><b>${esc(x.id)} · ${esc(ACCOUNTS[x.acct].name)}</b><small>${esc(x.what)} · due ${esc(x.due)}</small></div><span class="ac"><span class="muted" style="font-size:13px;align-self:center">${money(x.amt)}</span>${x.state === 'draft' ? `<button class="btn sm go" data-act="send-inv" data-id="${x.id}">Send</button>` : x.state === 'overdue' ? `<button class="btn sm" data-act="remind-inv" data-id="${x.id}">Remind</button>` : invChip(x.state)}</span></div>`).join(''), 'span2', 2)}
      ${card('Gross margin by event', margins.map(([n, m, k]) => `<div style="margin:12px 0"><div class="row" style="font-size:13.5px"><span class="fl">${esc(n)}</span><span class="muted">${pct(m)} ${k}</span></div><div style="margin-top:6px">${bar(m / .5, m < .25 ? 'warn' : 'holo')}</div></div>`).join('') + `<p class="muted" style="font-size:12.5px;margin:12px 0 0">Venue share owed: Santa Monica Pier ${money(73200)} after Pier Play.</p>`, '', 3)}
    </div>`;
  },
});
act('send-inv', el => { const x = S.invoices.find(i => i.id === el.dataset.id); x.state = 'open'; trail(`Sent ${x.id} to ${ACCOUNTS[x.acct].name}`); log('analyst', `Invoice ${x.id} sent to ${ACCOUNTS[x.acct].name}`, x.ev); save(); toast(`${x.id} sent. ${ACCOUNTS[x.acct].name} sees it in Billing.`); refresh(); });
act('remind-inv', el => { const x = S.invoices.find(i => i.id === el.dataset.id); S.approvals.unshift({ id: nextId('a'), for: 'hq', ev: x.ev || 'e3', title: `Payment reminder: ${x.id}`, detail: `${ACCOUNTS[x.acct].name} · ${money(x.amt)} · polite, second notice`, who: 'You', state: 'waiting', kind: 'message' }); trail(`Drafted a reminder for ${x.id}`); save(); toast('Reminder drafted. It sends when you approve it.'); refresh(); });

/* ------------------------------------------------------------------ Team and access: people, roles, safeguards, the audit trail */
reg(H, 'access', {
  bg: 'img/bg-crew.webp', crumb: () => 'Team and access',
  render() {
    const team = Object.entries(USERS).filter(([, u]) => u.acct === 'hq');
    const counts = Object.keys(KINDS).map(k => [k, Object.values(ACCOUNTS).filter(a => a.kind === k).length]);
    const caps = [['Approve spend over $5K', 1, 0, 0, 1], ['Send to clients and guests', 1, 1, 1, 0], ['See margins and payouts', 1, 0, 0, 1], ['Preview a client portal', 1, 1, 1, 0], ['Change access and roles', 1, 0, 0, 0]];
    return `${head('Security · RASA only', 'Who can see', 'what.', 'Every account sees only its own events. RASA can preview any portal read-only, and every preview is on the record.')}
    <div class="grid g3">
      ${card('RASA team', team.map(([, u]) => `<div class="li">${avatar(u.name, u.img)}<div class="tx"><b>${esc(u.name)}</b><small>${esc(u.title)}</small></div>${chip(ROLES.hq.find(r => r[0] === u.role)[1])}</div>`).join(''), '', 1, `<button class="chip" data-act="invite" data-id="hq">${ic('plus')}Invite</button>`)}
      ${card('What each role can do', `<div class="mx"><span></span>${ROLES.hq.map(r => `<b>${r[1]}</b>`).join('')}${caps.map(([c, ...v]) => `<span>${c}</span>${v.map(x => `<i class="${x ? 'y' : ''}">${x ? ic('check') : ''}</i>`).join('')}`).join('')}</div>`, 'span2', 2)}
    </div>
    <div class="grid g3" style="margin-top:14px">
      ${card('Accounts by kind', counts.map(([k, n]) => `<div class="li"><div class="tx"><b>${esc(KINDS[k].label)}</b><small>${esc(KINDS[k].note)}</small></div><span class="n">${n}</span></div>`).join(''), '', 3)}
      ${card('Safeguards', [['Preview is read-only', 'Nothing can be approved, sent or changed on a client’s behalf'], ['Every preview is logged', 'Who, which portal, when'], ['Agents act as the person asking', 'They see only that account’s data'], ['Money needs a person', 'Agents never pay, refund or sign'], ['Guest data stays with its owner', 'Sponsors get only what a guest opted into']].map(([t, d]) => `<div class="li"><span class="rb" style="width:30px;height:30px">${ic('shield')}</span><div class="tx"><b style="white-space:normal">${t}</b><small style="white-space:normal">${d}</small></div></div>`).join(''), '', 4)}
      ${card('Audit trail', S.audit.slice(0, 8).map(([t, w, a, x]) => `<div class="li"><div class="tx"><b style="white-space:normal">${esc(x)}</b><small>${esc(w)} · ${esc(a)} · ${esc(t)}</small></div></div>`).join(''), '', 5)}
    </div>`;
  },
});

