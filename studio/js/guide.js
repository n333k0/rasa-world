// The demo guide: the whole story of an event in order, with where to click for each step.
// It reads the demo event's real state, so the steps tick themselves off as you go.
import { S } from './store.js?v=27';
import { reg } from './routes.js?v=27';
import { kind, isHQ, scoped, acct } from './accounts.js?v=27';
import { FLOWS, flowBtn } from './parts.js?v=27';
import { esc, ic, head, chip } from './ui.js?v=27';
import { evPick, pickedEv } from './docs.js?v=27';

// the event the guide follows: the one you picked (here or on any page), else the first one still in motion
const flowEvs = () => scoped().filter(e => e.flow != null);
const demoEv = () => { const fl = flowEvs(), want = S.ui?.ev; return fl.find(e => e.id === want) || fl.find(e => e.flow < 9) || fl[0]; };
// [title, what to do, done when the journey is past this flow index, where]
const CLIENT = [
  ['Create an event by talking', 'Open Ask Studio or press the mic, and describe it. Studio drafts the name, venue and budget; you check it and send it to RASA.', 0, e => e ? `<a class="btn sm" href="#/event/${e.id}/overview">${ic('cal')}Open ${esc(e.name)}</a>` : `<button class="btn sm go" data-act="ask" data-q="Create a launch for 300 guests in LA in April">${ic('spark')}Try: “Create a launch for 300 guests in LA in April”</button>`],
  ['Get the plan and budget', 'RASA turns the brief into a plan and one all-in price. In the demo, play RASA’s side from the event page.', 1],
  ['Approve the plan', 'Read it on the event page and approve. Nothing is booked before this.', 2],
  ['Sign the contract', 'One click on the event page. It locks the date and the venue hold.', 3],
  ['Pay the deposit', '50% starts production. The invoice lands in Billing.', 4],
  ['Review the first creative', 'RASA’s creative team makes the key art and the site. Comment, ask for changes or approve, on the event page or in Creative review.', 6, () => `<a class="btn sm" href="#/review">${ic('eye')}Creative review</a>`],
  ['Brief the site, ads and content', 'Promote sends the brief to RASA’s creative team. Drafts come back for you to approve; then the site publishes and the ads launch.', -1, () => `<a class="btn sm" href="#/promote">${ic('wand')}Promote</a>`],
  ['Approve the guest list', 'Once approved, RASA lists the event on Tabulah and Ophelia sends the invitations. RSVPs count in Guests.', 7],
  ['Event day', 'Doors open; arrivals and the outcome count live on the event page.', 8],
  ['Results', 'The outcome you agreed, measured in Tabulah. The full report is in Reports.', 9, e => e && e.flow >= 9 ? `<a class="btn sm" href="#/event/${e.id}/report">${ic('chart')}See the results</a>` : ''],
];
const HQ = [
  ['A brief arrives', 'From a client’s chat, the website or Brain dump. It lands in Inbox, and the client’s event shows “With RASA now”.', 0, () => `<a class="btn sm" href="#/inbox">${ic('inbox')}Inbox</a>`],
  ['Send the plan and budget', 'From the event page. Use Budget builder and Venues to shape it first.', 1],
  ['The client approves, signs and pays', 'Their steps. In the demo, play the client’s side from the event page, or Preview as the client to see their screen.', 4],
  ['Share the first creative', 'Key art and the event site, for the client to review.', 5, () => `<a class="btn sm" href="#/creative">${ic('spark')}Creative</a>`],
  ['Promote', 'Site, ads and content: your creative team delivers, the client approves, Studio publishes.', -1, () => `<a class="btn sm" href="#/promote">${ic('wand')}Promote</a>`],
  ['Guest list and Tabulah', 'The client approves the list; the event is listed on Tabulah and Ophelia sends the invitations.', 7, () => `<a class="btn sm" href="#/tabulah">${ic('ticket')}On Tabulah</a>`],
  ['Open the doors', 'Live mode on the night: arrivals, capacity, run of show.', 8, () => `<a class="btn sm" href="#/live">${ic('live')}Live</a>`],
  ['Send the results', 'The outcome against the target, then the full report.', 9],
];

function render() {
  const e = demoEv(), hq = isHQ(), L = hq ? HQ : CLIENT, f = e ? e.flow : -1;
  const now = L.findIndex(([, , d]) => d >= 0 && f < d);
  const rows = L.map(([t, d, done, go], i) => {
    const st = done < 0 ? 'any' : f >= done ? 'done' : i === now ? 'now' : 'next';
    const btn = st === 'now' && e && i > 0 && e.flow < 9 ? flowBtn(e) + `<a class="btn sm" href="#/event/${e.id}/overview">Open the event</a>` : '';
    return `<div class="gd ${st}"><i>${st === 'done' ? ic('check') : st === 'any' ? ic('spark') : i + 1}</i><div class="tx"><b>${esc(t)}</b><p>${esc(d)}</p>${st === 'any' ? '<small>Any time after the deposit</small>' : ''}<div class="row">${btn}${go ? go(e) : ''}</div></div></div>`;
  }).join('');
  const also = (hq ? [['Ask Studio, or talk', (innerWidth < 760 ? 'Ask opens the agent.' : '⌘J opens the agent.') + ' Try “What’s next on Rivian?”', 'spark'], ['Preview as a client', 'See exactly what they see, read-only.', 'eye'], ['Brain dump', 'Talk through an idea; it becomes a brief.', 'mic']]
    : [['Ask Studio, or talk', (innerWidth < 760 ? 'Ask opens the agent.' : '⌘J opens the agent.') + ' Try “What’s next?” or “Approve the plan”.', 'spark'], ['Venues and Talent', 'Search and score against your event.', 'pin'], ['Approvals', 'Every decision in one place, on the record.', 'check']])
    .map(([t, d, i]) => `<div class="li"><span class="rb">${ic(i)}</span><div class="tx"><b>${t}</b><small style="white-space:normal">${d}</small></div></div>`).join('');
  return `${head('Guide', 'From brief to results,', 'step by step.', hq ? 'The whole story from RASA’s side. Each step ticks itself off as you do it.' : `The whole story of an event on ${acct().name}. Each step ticks itself off as you do it; RASA’s steps can be played from the event page.`)}
  <div class="grid g3"><section class="card span2 rv" style="--i:1"><div class="ch"><h3>${e ? esc(e.name) : 'Your first event'}</h3><span class="fl"></span>${e ? chip(e.flow >= 9 ? 'Done' : `Step ${FLOWS.ev.cur[e.flow] + 1} of 8`, e.flow >= 9 ? 'good' : 'sky') : chip('Not started')}</div>${e ? `<div class="row wrap gdpick">${evPick(flowEvs(), e, '-')}<a class="chip" href="#/event/${e.id}/setup">${ic('pen')}Rename or edit</a><button class="chip" data-act="ev-del-ask" data-id="${e.id}">${ic('trash')}Delete</button></div>` : ''}<div class="gds">${rows}</div></section>
  <section class="card rv" style="--i:2"><div class="ch"><h3>Also worth showing</h3></div>${also}<p class="muted" style="font-size:12.5px;margin:12px 0 0">Hover any button to see what it does. Reset the sample data from your avatar menu to start the demo again.</p></section></div>`;
}
reg(['brand', 'agency', 'hq'], 'guide', { bg: 'img/bg-home.webp', crumb: () => 'Guide', render });
