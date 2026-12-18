// Ask, outside RASA HQ: the same Ask bar, but it only reads what this account can see,
// answers from confirmed data, and never approves, pays or sends on anyone's behalf.
import { rsvpOf, invitedOf, BRANDS } from './data.js?v=27';
import { S, save, ev, nextId, log } from './store.js?v=27';
import { ACCOUNTS, acct, acctId, kind, scoped, myApprovals, mine, me, trail, nameOf, canWrite } from './accounts.js?v=27';
import { parseBrief } from './agent.js?v=27';
import { esc, money, num, pct, day, daysTo } from './ui.js?v=27';
import { wait } from './bus.js?v=27';
import { FLOWS, flowBtn, flowSay } from './parts.js?v=27';

const has = (t, ...w) => w.some(x => t.includes(x));
const list = items => `<div class="stack" style="margin-top:8px">${items.join('')}</div>`;
const row = (b, s) => `<div class="li"><div class="tx"><b style="white-space:normal">${b}</b><small style="white-space:normal">${s}</small></div></div>`;
const NOPE = 'I don’t have that confirmed yet, so I won’t guess. Your RASA team can answer it in Messages.';

export async function assist(text, ui) {
  const t = ' ' + text.toLowerCase() + ' ', k = kind();
  await wait(350);
  if (k === 'guest') return guest(t, ui);
  // what this account can't see, said plainly: other clients' events, and RASA's own costs and margins
  const mineEv = scoped(), other = Object.entries(BRANDS).find(([id, b]) => id !== 'rasa' && b.name.length > 3 && t.includes(' ' + b.name.toLowerCase()) && id !== acctId() && !(acct().clients || []).includes(id) && !mineEv.some(e => e.brand === id || e.client === id || (e.sponsors || []).includes(id)));
  if (other) return ui.say(`I can only see ${esc(acct().name)}’s events and what RASA shares with you, so I can’t see anything about ${esc(other[1].name)}. Ask about your own events, approvals, invoices or guests.`);
  if (/\b(margin|markup|mark-up|rasa'?s (cost|profit|fee split)|other (clients|brands)|who else)\b/.test(t)) return ui.say(`That’s RASA’s side, so I can’t see it. I see ${esc(acct().name)}’s events, approvals, invoices and guests. Your RASA team can talk about pricing in Messages.`);
  if (k === 'venue') return venue(t, ui);
  if (k === 'supplier') return supplier(t, ui);
  if (k === 'organizer') return organizer(text, t, ui);
  if (k === 'sponsor') return sponsor(t, ui);
  return client(text, t, ui);
}

// the journey of an event, from the chat: where it stands, what's next, and the button for it (never pressed for you)
const STEPW = [['plan and budget', 0], ['send the plan', 0], ['approve the plan', 1], ['the plan', 1], ['sign', 2], ['contract', 2], ['deposit', 3], ['pay', 3], ['share the', 4], ['first creative', 4], ['approve the creative', 5], ['creative', 5], ['guest list', 6], ['open the doors', 7], ['doors', 7], ['results', 8]];
const journeyEv = (t, evs) => { const named = evs.find(e => e.name.toLowerCase().split(/[\s:]+/).some(w => w.length > 3 && t.includes(' ' + w))); if (named && named.flow == null) return null; const fl = evs.filter(e => e.flow != null); return fl.find(e => e.name.toLowerCase().split(/[\s:]+/).some(w => w.length > 3 && t.includes(' ' + w))) || fl.find(e => e.flow < 9) || fl[0]; };
export const JOURNEY = /(what'?s next|whats next|next step|where are we|move (it|this) (forward|on)|go ahead|advance|keep going|how do i (move|go|continue)|what now|approve the plan|sign the contract|pay the deposit|approve the creative|approve the guest list|send the plan|share the (first )?creative|open the doors|send the results)/;
export function journey(t, evs, ui) {
  const e = journeyEv(t, evs); if (!e) return false;
  const asked = /(approve|sign|pay|send|share|open|move|next step|go ahead|advance|continue)/.test(t) ? STEPW.find(([w]) => t.includes(w)) : null;
  const open = [['Open the event', `#/event/${e.id}/overview`]];
  if (asked && asked[1] !== e.flow) { const a = FLOWS.ev.acts[asked[1]]; ui.say(`${asked[1] < e.flow ? `“${esc(a[1])}” is already done on ${esc(e.name)}.` : `Not yet: ${esc(e.name)} has to get there first.`}<br>${flowSay(e)}<div class="row" style="margin-top:10px">${flowBtn(e)}</div>`, open); return true; }
  ui.say(`${flowSay(e)}${e.flow < 9 ? `<div class="row" style="margin-top:10px">${flowBtn(e)}</div>` : ''}${e.flow < 9 && FLOWS.ev.acts[e.flow][0] === 'client' ? '<br><small class="muted">I never approve, sign or pay for you: the button is yours.</small>' : ''}`, e.flow >= 9 ? [['See the results', `#/event/${e.id}/report`]] : open);
  return true;
}

async function client(text, t, ui) {
  const evs = scoped();
  if ((JOURNEY.test(t) || /(status|guest list|continue)/.test(t)) && journey(t, evs, ui)) return;
  if (has(t, 'approv', 'decision', 'sign off', 'waiting')) {
    const w = myApprovals().filter(a => a.state === 'waiting');
    if (!w.length) return ui.say('Nothing is waiting on you. I’ll flag the next decision on Home.');
    return ui.say(`${w.length} ${w.length === 1 ? 'decision is' : 'decisions are'} waiting on ${esc(acct().name)}:` + `<div class="stack" style="margin-top:8px">${w.map(a => `<div class="li ap"><div class="tx"><b>${esc(a.title)}</b><small>${esc(ev(a.ev)?.name || '')} · ${esc(a.detail)}</small></div><span class="ac"><button class="btn sm" data-act="changes" data-id="${a.id}">Ask for changes</button><button class="btn sm go" data-act="approve" data-id="${a.id}">Approve</button></span></div>`).join('')}</div>`, [['Open approvals', '#/approvals']]);
  }
  if (has(t, 'brief', 'new event', 'launch', 'plan a', 'organize', 'we want', 'start')) {
    if (!/\d/.test(t) && has(t, 'start a new brief', 'new brief', 'start')) return ui.say('Tell me the outcome in a sentence or two: what, for whom, roughly when and where, and what success looks like. For example: “A launch for 300 tastemakers in LA in April, we want press and pre-orders.”');
    const b = parseBrief(text + (acct().name ? ' for ' + acct().name : ''));
    const card = ui.plan([{ icon: 'file', label: 'Read your brief', detail: `${b.format} · ${num(b.guests)} guests · ${b.city} · ${day(b.date, true)}` }, { icon: 'shield', label: 'Set the outcome', detail: b.outcome }, { icon: 'msg', label: 'Send to your RASA team', detail: 'They reply with a preliminary plan', gate: true }]);
    for (let i = 0; i < 3; i++) { card.set(i, 'run'); await wait(500); card.set(i, i === 2 ? 'wait' : 'ok'); }
    card.done();
    if (!canWrite()) return ui.say('This is a preview, so the brief stays here.');
    const id = 'b' + nextId('');
    S.briefs.unshift({ id, name: me().name, email: '', company: acct().name, web: '', received: 'Just now', fit: 88, services: ['Production'], build: [b.format], needs: text });
    S.deals.unshift({ id: nextId('d'), name: `${acct().name}: ${b.format}`, acct: acctId(), brief: id, model: 'Elevate', stage: 'lead', value: b.budget || 0, prob: .3, owner: 'u2', next: 'Preliminary plan', due: 'Tomorrow' });
    trail('Sent a new brief to RASA'); save();
    return ui.say('Sent. Your RASA team has it now and usually replies with a preliminary plan within a day. You’ll see it on Home and in Messages.');
  }
  if (has(t, 'rsvp', 'guest', 'invite', 'list')) {
    const e = evs.find(x => x.stage !== 'done') || evs[0]; if (!e) return ui.say(NOPE);
    const yes = Math.min(e.guests, rsvpOf(e));
    return ui.say(`${esc(e.name)}: ${num(invitedOf(e))} invited, ${num(yes)} said yes, ${num(Math.round(e.guests * .18))} on the waitlist.`, [['Open guests', `#/event/${e.id}/guests`]]);
  }
  if (has(t, 'invoice', 'bill', 'pay', 'owe', 'cost', 'budget')) {
    const I = mine(S.invoices).filter(x => x.state !== 'draft'), open = I.filter(x => ['open', 'overdue'].includes(x.state));
    return ui.say(open.length ? `${open.length} open: ${open.map(x => `${esc(x.id)}, ${money(x.amt)}, due ${esc(x.due)}`).join('; ')}.` : 'Nothing is due right now.', [['Open billing', '#/billing']]);
  }
  if (has(t, 'report', 'result', 'roi', 'how did', 'proof')) {
    const d = evs.filter(e => e.stage === 'done' || e.stage === 'live'); if (!d.length) return ui.say('Your first results arrive on the night of your event, and the full report within 10 days.');
    return ui.say(list(d.map(e => row(esc(e.name), `${esc(e.outcome.label)}: ${e.outcome.unit === '%' ? pct(e.outcome.now) : num(e.outcome.now)} of ${e.outcome.unit === '%' ? pct(e.outcome.target) : num(e.outcome.target)}`))), [['Open reports', '#/reports']]);
  }
  if (has(t, 'update', 'northwind', 'prepare')) {
    const e = evs[0]; if (!e) return ui.say(NOPE);
    return ui.say(`Draft update for ${esc(nameOf(e.client))}:<br><br>“${esc(e.name)} is in ${esc(e.stage === 'approve' ? 'concept approval' : e.stage)}. Next: ${esc(e.next)}. Nothing has been booked without your sign-off.”<br><br>It’s in your own name. Copy it, or send it from Messages.`);
  }
  if (has(t, 'when', 'next', 'status', 'where', 'what')) return ui.say(list(evs.filter(e => e.stage !== 'done').map(e => row(esc(e.name), `${day(e.date, true)} · ${Math.max(0, daysTo(e.date))} days · next: ${esc(e.next)}`))) || NOPE);
  return ui.say('I can show what needs your approval, how RSVPs are going, your invoices and results, or take a new brief.', [['What needs my approval?', 'ask'], ['How are RSVPs going?', 'ask'], ['Start a new brief', 'ask']]);
}

function organizer(text, t, ui) {
  const e = scoped()[0];
  if (has(t, 'sale', 'sold', 'ticket')) return ui.say(`${esc(e.name)}: ${num(e.sold)} of ${num(e.guests)} sold, ${pct(e.returning)} returning guests, 212 on the waitlist. The final release on Dec 18 should sell out in under a day at this pace.`, [['On Tabulah', '#/tabulah']]);
  if (has(t, 'drop', 'release', 'invite', 'campaign')) return ui.say('Drops and guest messages are sent from Tabulah, so that one is Ophelia’s. Here I can brief what it needs to RASA’s creative team: the copy, the key art and the event site.', [['Brief the content for Solstice', 'ask'], ['On Tabulah', '#/tabulah']]);
  if (has(t, 'rasa', 'production', 'venue', 'sponsor')) return ui.say('RASA can produce the night, open a landmark venue, or bring sponsors paid per outcome. Your guest data stays yours either way.', [['See RASA services', '#/upgrade']]);
  if (has(t, 'create', 'new event')) return ui.say('Name it, pick a date and a capacity, and set your ticket tiers. I’ll draft the page, the all-in prices and the first drop for you to check.');
  return ui.say('Ask about sales, your next drop, your audience or what RASA could add.');
}

function venue(t, ui) {
  const hs = S.holds.filter(h => h.venue === acct().venue);
  if (has(t, 'hold', 'answer', 'request')) { const r = hs.filter(h => h.state === 'requested'); return ui.say(r.length ? list(r.map(h => row(`${esc(h.date)} · ${esc(h.opt)}`, `${esc(h.what)} · answer by ${esc(h.expires)}`))) : 'No holds are waiting on you.', [['Open the calendar', '#/dates']]); }
  if (has(t, 'june', 'programm', 'what is on')) return ui.say('June: Pier Play: Summer Edition, Jun 12 and 13, 5,000 guests a night. Both dates are confirmed.', [['Open programmes', '#/programmes']]);
  if (has(t, 'earn', 'revenue', 'money', 'share')) return ui.say(`${money(186400)} earned in 2026 at a ${pct(acct().share)} share. ${money(91200)} has been paid out and nothing is owed right now.`, [['Open revenue share', '#/revenue']]);
  return ui.say('Ask about holds, what is programmed, documents or revenue share.');
}

function supplier(t, ui) {
  const os = S.offers.filter(o => o.acct === acctId());
  if (has(t, 'offer', 'open')) { const o = os.filter(x => x.state === 'sent'); return ui.say(o.length ? list(o.map(x => row(esc(x.what), `${esc(x.date)} · ${money(x.fee)} · ${esc(x.terms)}`))) : 'No open offers.', [['Open offers', '#/offers']]); }
  if (has(t, 'load', 'call', 'when', 'time', 'arrive')) return ui.say(acctId() === 'sora' ? 'Feb 26 at Santa Monica Pier: arrive at 5:00 pm by the artist entrance on Ocean Ave, line check at 6:45, the reveal at 8:00, your set at 9:30 for 60 minutes.' : 'Feb 26 at Santa Monica Pier: load-in from 10 am at the south deck gate, closes at 4 pm. Strike by 2 am.', [['Open the call sheet', '#/schedule']]);
  if (has(t, 'paid', 'pay', 'money', 'deposit')) return ui.say('Deposits are paid within 2 business days of signing. The balance follows 2 business days after the show.', [['Open payments', '#/payments']]);
  return ui.say('Ask about offers, call times, documents or payments.');
}

function sponsor(t, ui) {
  if (has(t, 'lead')) return ui.say('Pier Play 2026 brought 1,842 opted-in leads to Solace: 61% aged 21–34, 38% in LA. Thrill City added 1,120. Both lists export to your CRM.', [['Open leads', '#/leads']]);
  if (has(t, 'owe', 'deliver', 'left', 'still')) return ui.say('For Thrill City you still owe the final logo files for the LED wall (due Jan 10) and the bar staff brief. Everything else is delivered.', [['Open placements', '#/placements']]);
  if (has(t, '2027', 'book', 'inventory', 'renew')) return ui.say('For 2027: Pier Play has 2 brand villages and 4 activation zones left, MONUMENTS Paris is opening presenting-partner talks, and Thrill City renewals open in February with first refusal for you.', [['See 2027 inventory', '#/inventory']]);
  if (has(t, 'roi', 'worth', 'return')) return ui.say('Pier Play cost you $40K and returned an estimated $118K: leads, on-site sales and earned media.', [['Open the ROI calculator', '#/roi']]);
  return ui.say('Ask about your placements, leads, deliverables, proof of placement or 2027 inventory.');
}

function guest(t, ui) {
  const g = S.guest;
  if (has(t, 'door', 'tonight', 'know', 'time', 'bring', 'bag')) return ui.say('Nights of Wonder tonight: doors at 7:00 pm, your entry is B on Montgomery St. Your ticket includes the Sky lounge. Small bags only, no bigger than 12 × 6 × 12 inches. Your ticket is in Tickets and works offline.');
  if (has(t, 'point', 'perk', 'member', 'status')) return ui.say(`You have ${num(g.points)} points, ${num(g.next - g.points)} short of Platinum. You can bid on Moments, like a soundcheck with the Pier Play headliner.`, [['Open membership', '#/membership']]);
  if (has(t, 'friend', 'who else', 'going')) return ui.say('Maya, Leo and Iris have tickets to Pier Play. You can send a ticket to a friend at face value from Tickets.');
  if (has(t, 'refund', 'cancel')) return ui.say(NOPE.replace('Your RASA team can answer it in Messages.', 'The organizer’s refund policy is on your ticket; for anything else, reply to your ticket email.'));
  return ui.say('I can help with tonight’s details, your tickets, friends going and your membership. For anything else I’ll point you to a person rather than guess.');
}
