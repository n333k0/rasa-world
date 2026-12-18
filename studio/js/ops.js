// RASA HQ, three views on the work itself: the crew at work (every agent run, live), the Monday brief (cash, margin,
// pipeline, the week's shows, what slipped, what needs Ahmad) and the close-out pack an event ends with.
import { S, save, log, ev, nextId } from './store.js?v=27';
import { reg } from './routes.js?v=27';
import { ACCOUNTS, scoped, trail } from './accounts.js?v=27';
import { AGENTS, pnl, PLAN_MARGIN, rsvpOf } from './data.js?v=27';
import { act, refresh } from './bus.js?v=27';
import { esc, ic, money, num, pct, head, toast, day, daysTo } from './ui.js?v=27';
import { sheet, closeSheet, demoTag, evPick, pickedEv } from './docs.js?v=27';
import { crewFeed, crewWeek } from './crewlog.js?v=27';
import { briefView, briefText, briefSpoken, closeView } from './packs.js?v=27';
import { viewHero, piecesFor, postsFor, css as cutCss } from './adapt.js?v=27';
import { modelFor } from './models.js?v=27';
import { say } from './speak.js?v=27';
import { ask } from './dock.js?v=27';

const H = 'hq';
const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
// the feed's roles, told as Studio's crew: each with the agent that does it and the job whose model it runs on
const ROLE = { ads: ['promoter', 'promoter'], social: ['creative', 'creative'], scout: ['strategist', 'strategist'], vision: ['producer', 'vision'], finance: ['analyst', 'analyst'], brain: ['conductor', 'conductor'], producer: ['producer', 'producer'], promoter: ['promoter', 'promoter'], conductor: ['conductor', 'conductor'] };
const WHERE = { ads: '#/promote/e1', social: '#/promote', producer: '#/event/e5/run' };
const feedCtx = () => ({
  who: r => { const a = AG[(ROLE[r] || [r])[0]] || AG.conductor; return { name: a.name, icon: a.icon }; },
  model: r => modelFor((ROLE[r] || [r, r])[1]),
  ev: id => ev(id)?.name, ic,
  open: r => `<a class="btn sm pri" href="${WHERE[r.role] || '#/inbox'}">${ic('check')}Review it</a>`,
});

/* ------------------------------------------------------------------ Crew at work */
reg(H, 'runs', {
  bg: 'img/bg-crew.webp', crumb: () => 'Crew at work',
  render() {
    return `${head('Crew at work', 'Watch the crew', 'work.', 'Every agent run as it happens: which agent, which model, what it read, what it did, how long it took and what it cost. Anything that spends, signs or sends waits for you.', `<a class="btn" href="#/crew">${ic('crew')}The agents and models</a>`)}
    <section class="card rv" data-w="runs" style="--i:1"><div class="ch"><h3>Today’s runs</h3><span class="fl"></span>${demoTag('Sample runs')}</div>${crewFeed(feedCtx())}</section>`;
  },
});

/* ------------------------------------------------------------------ the Monday brief */
const sum = (L, f) => L.filter(f).reduce((a, x) => a + x.amt, 0);
export function mondayBrief() {
  const I = S.invoices, evs = scoped(), open = S.deals.filter(d => d.stage !== 'won');
  const ran = evs.filter(e => pnl(e).margin != null), m = ran.length ? ran.reduce((a, e) => a + pnl(e).profit, 0) / ran.reduce((a, e) => a + pnl(e).rev, 0) : null;
  const week = crewWeek(), mine = S.approvals.filter(a => a.state === 'waiting' && a.for === 'hq'), theirs = S.approvals.filter(a => a.state === 'waiting' && a.for !== 'hq');
  const shows = evs.filter(e => e.stage === 'live' || (daysTo(e.date) >= 0 && daysTo(e.date) <= 10)), next = evs.filter(e => !shows.includes(e) && daysTo(e.date) > 10 && e.stage !== 'done').sort((a, b) => a.date.localeCompare(b.date))[0];
  const tiles = [
    { v: money(sum(I, x => x.state === 'paid')), l: 'Cash collected', d: `${money(sum(I, x => ['open', 'scheduled'].includes(x.state)))} coming in` },
    { v: money(sum(I, x => x.state === 'overdue')), l: 'Overdue', d: `${I.filter(x => x.state === 'overdue').length} invoice, reminder drafted`, tone: 'warn' },
    { v: m == null ? '—' : pct(m), l: 'Margin on shows that ran', d: ran.map(e => `${e.name.split(':')[0]} ${pct(pnl(e).margin)}`).join(' · '), tone: 'good' },
    { v: money(open.reduce((a, d) => a + d.value * d.prob, 0)), l: 'Pipeline, weighted', d: `${open.length} open deals` },
    { v: String(mine.length), l: 'Need you', d: `${theirs.length} waiting on clients`, tone: mine.length ? 'warn' : '' },
  ];
  const blocks = [
    { h: 'Needs you', say: true, rows: mine.slice(0, 5).map(a => ({ t: a.title, d: a.detail, tag: 'Decide', tone: 'warn', attrs: 'href="#/inbox"' })) },
    { h: 'Shows this week', say: true, rows: [...shows.map(e => ({ t: e.name, d: e.stage === 'live' ? `Live through ${day(e.end || e.date)} · ${num(S.checkins[e.id] || 0)} checked in tonight` : `${day(e.date)} · ${e.city}`, tag: e.stage === 'live' ? 'Live' : `In ${daysTo(e.date)} days`, tone: e.stage === 'live' ? 'bad' : 'sky', attrs: `href="${e.stage === 'live' ? '#/live' : `#/event/${e.id}/overview`}"` })),
      ...(next ? [{ t: `Next up: ${next.name}`, d: `${day(next.date)} · ${next.city}`, tag: `In ${Math.round(daysTo(next.date) / 7)} weeks`, attrs: `href="#/event/${next.id}/overview"` }] : [])] },
    { h: 'What slipped', say: true, rows: [...I.filter(x => x.state === 'overdue').map(x => ({ t: `${x.id} is overdue`, d: `${ACCOUNTS[x.acct].name} · ${x.what} · ${money(x.amt)}, due ${x.due}`, tag: 'Overdue', tone: 'bad', attrs: 'href="#/finance"' })),
      ...theirs.slice(0, 3).map(a => ({ t: a.title, d: `Waiting on ${ACCOUNTS[a.for]?.name || a.who} · ${a.detail}`, tag: 'Waiting', tone: 'warn', attrs: `href="#/event/${a.ev}/approvals"` }))] },
    { h: 'Pipeline', rows: open.sort((a, b) => b.value * b.prob - a.value * a.prob).slice(0, 4).map(d => ({ t: d.name, d: `${money(d.value)} · ${pct(d.prob)} likely · next: ${d.next}`, tag: d.due, attrs: 'href="#/pipeline"' })) },
    { h: 'The crew’s week', rows: [{ t: `${num(week.runs)} runs, ${week.hours} hours of work saved`, d: `Model cost ${money(week.cost)} for the week`, attrs: 'href="#/runs"' }, ...week.top.map(([r, n]) => ({ t: `${feedCtx().who(r).name}: ${n} runs`, d: `On ${feedCtx().model(r)}`, attrs: 'href="#/runs"' })), { t: `${week.waiting} things waited for a person`, d: 'Spend, sends and signatures, every time', tag: 'Guardrails', tone: 'good', attrs: 'href="#/crew"' }] },
  ];
  return { tiles, blocks };
}
reg(H, 'brief', {
  bg: 'img/bg-home.webp', crumb: () => 'Monday brief',
  render() {
    const b = mondayBrief();
    return `${head('Monday brief · week of Dec 14', 'Your week,', 'on one page.', 'Cash, margin, pipeline, the shows this week, what slipped and what needs you. The crew writes it at 7:00 every Monday from the live numbers.')}
    <section class="card rv" data-w="mbrief" style="--i:1"><div class="ch"><h3>Good morning, Ahmad.</h3><span class="fl"></span>${demoTag('Sample numbers')}</div>
    ${briefView({ ...b, acts: `<button class="btn pri" data-act="mb-read">${ic('play')}Read it to me</button><button class="btn" data-act="mb-mail">${ic('msg')}Email it to me</button><button class="btn" data-act="mb-ask">${ic('spark')}Ask about it</button>` })}</section>`;
  },
});
act('mb-read', () => { toast('Reading your brief…'); say(briefSpoken(mondayBrief()), null, { max: 900 }); });
act('mb-mail', () => {
  const t = briefText(mondayBrief());
  sheet({ eyebrow: 'Email draft · to you', title: 'Your Monday brief', body: `${demoTag('Draft · nothing is sent from the preview')}<pre class="mbmail" style="white-space:pre-wrap;font:400 13px/1.6 var(--mono);margin:14px 0 0">${esc(t)}</pre>`,
    foot: `<button class="btn" data-act="mb-copy">${ic('file')}Copy the text</button><a class="btn pri" href="mailto:?subject=${encodeURIComponent('Monday brief · week of Dec 14')}&body=${encodeURIComponent(t)}">${ic('msg')}Open in your mail</a>` });
});
act('mb-copy', () => { navigator.clipboard?.writeText(briefText(mondayBrief())).catch(() => {}); toast('Copied. Paste it anywhere.'); });
act('mb-ask', () => ask('What needs me this week?'));

/* ------------------------------------------------------------------ the close-out pack */
const PRESS = ['Los Angeles Times', 'Billboard', 'Time Out', 'Hypebeast', 'Forbes'];
const clientOf = e => e.client !== 'hq' ? ACCOUNTS[e.client]?.name : (e.sponsors || []).map(s => ACCOUNTS[s]?.name).filter(Boolean).join(' and ') || 'the partners';
export function closePack(e) {
  const o = e.outcome || { label: 'Outcome', target: 1, now: 1 }, f = v => o.unit === '%' ? pct(v) : o.unit === '$' ? money(v) : num(v), p = pnl(e), st = (S.close || {})[e.id] || 'draft';
  const inPaid = S.invoices.filter(x => x.ev === e.id && x.state === 'paid').reduce((a, x) => a + x.amt, 0), bal = e.client === 'hq' ? 0 : Math.max(0, (e.budget || 0) - inPaid);
  const posts = postsFor(e).filter(x => x.state === 'posted'), pieces = piecesFor(e);
  const fin = S.approvals.find(a => a.ev === e.id && /final invoice/i.test(a.title));
  return {
    status: [{ draft: 'Draft · only RASA sees it', sent: `With ${clientOf(e)} to approve`, approved: `Approved by ${clientOf(e)}` }[st], { draft: '', sent: 'warn', approved: 'good' }[st]], st,
    goal: { label: o.label, now: f(o.now), target: f(o.target), ratio: o.target ? o.now / o.target : 1, beat: o.now >= o.target ? `Beaten: ${f(o.now)} against ${f(o.target)}, measured in Tabulah and confirmed by ${clientOf(e)}.` : `${f(o.now)} against ${f(o.target)}. The report says why, plainly.` },
    stats: [{ v: num(Math.round(Math.min(e.guests, rsvpOf(e)) * .93)), l: 'Guests checked in' }, { v: String(e.nps || 68), l: 'Guest NPS' }, { v: num(Math.max(8, Math.round(e.guests / 25))), l: 'Press and creator posts' }, { v: money(e.guests * 1400).replace('$', ''), l: 'Impressions' }, { v: money(Math.round((e.spent || 0) / Math.max(1, Math.round(Math.min(e.guests, rsvpOf(e)) * .93)))), l: 'Cost per guest' }],
    hero: viewHero(e.hero || e.img, { kind: 'Aftermovie film' }, { title: `${e.name}: the aftermovie`, sub: 'Aftermovie · 0:45 · every size', handle: e.brand === 'rasa' ? 'rasa.world' : e.brand, caption: `${e.name}. Thank you.`, actions: '' }),
    posts: [...posts.map((x, i) => ({ img: pieces[x.piece]?.img || e.img, t: x.caption.split('.')[0], d: `${num(x.reach || 12000 + i * 3000)} reached` })), { img: pieces[2]?.img || e.hero, t: 'Recap carousel', d: `${num(e.guests * 4)} saves` }, { img: e.hero || e.img, t: 'Key art', d: 'Used on every channel' }].slice(0, 3),
    press: PRESS.slice(0, 3).map((n, i) => ({ t: n, d: [`“The night ${e.city} talked about”`, 'Line-up and recap', `Best of the season in ${e.city}`][i], tag: 'Link', attrs: 'data-act="co-press"' })),
    sponsors: (e.sponsors || (e.client !== 'hq' ? [e.client] : [])).map((s, i) => ({ n: ACCOUNTS[s]?.name || s, what: ({ rivian: `${num(Math.round(e.guests * .12))} test drives booked, ${num(Math.round(e.guests * .09))} confirmed`, aston: `${num(Math.round(e.guests * .007))} private viewings booked from the lounge` })[s] || 'Brand lift +14 pts, 2,300 opt-ins by name', roi: ({ rivian: '3.1x return', aston: '4.2x return' })[s] || '2.6x return' })),
    invoice: fin && fin.state === 'waiting' ? { t: `${fin.title.split(':')[0]} · ${fin.detail}`, d: st === 'approved' ? 'Approved by the client: it waits for your OK in the Inbox' : 'Goes out with the approved report, once you OK it', tag: 'Needs you', tone: 'warn', attrs: 'href="#/inbox"' }
      : fin ? { t: `${fin.title.split(':')[0]} · ${fin.detail}`, d: 'Sent', tag: 'Sent', tone: 'sky', attrs: 'href="#/finance"' }
      : bal ? { t: `Final balance · ${money(bal)}`, d: st === 'approved' ? 'Sent with the approved report' : 'Goes out when the client approves the report', tag: st === 'approved' ? 'Sent' : 'Draft', tone: st === 'approved' ? 'sky' : '', attrs: 'href="#/finance"' }
      : { t: `Sponsor invoices · ${money(p.sponsors || S.invoices.filter(x => x.ev === e.id).reduce((a, x) => a + x.amt, 0))}`, d: 'All paid. Nothing left to bill.', tag: 'Paid', tone: 'good', attrs: 'href="#/finance"' },
  };
}
reg(H, 'closeout', {
  bg: 'img/bg-insights.webp', crumb: () => 'Close-out',
  render(p) {
    const done = scoped().filter(e => e.stage === 'done'), e = pickedEv(done, p[0] || 'e6'); if (!e) return head('Close-out', 'Nothing has', 'wrapped yet.', 'When an event ends, the crew builds its close-out pack here.');
    cutCss(); const c = closePack(e);
    const acts = c.st === 'draft' ? `<button class="btn pri" data-act="co-send" data-id="${e.id}">${ic('arrow')}Send to ${esc(clientOf(e))} for approval</button>`
      : c.st === 'sent' ? `<button class="btn" data-act="share-link">${ic('globe')}Copy the client’s link</button><button class="btn pri" data-act="co-play" data-id="${e.id}">${ic('play')}Play ${esc(clientOf(e))}’s approval</button>`
      : `<button class="btn" data-act="share-link">${ic('globe')}Copy the client’s link</button><button class="btn" data-act="doc-open" data-d="results" data-id="${e.id}">${ic('file')}Open the full report</button>`;
    return `${head('Close-out pack', 'How it went,', 'in one pack.', 'Results against the goal, the best posts, press, what sponsors got, the final invoice and the aftermovie. The crew builds it when an event wraps; the client approves it here.')}
    ${evPick(done, e, 'closeout')}
    <section class="card rv" data-w="closeout" style="--i:1"><div class="ch"><h3>${esc(e.name)}</h3><span class="fl"></span>${demoTag('Sample results')}</div>${closeView({ ...c, acts })}</section>`;
  },
});
act('co-send', el => { const e = ev(el.dataset.id); S.close = S.close || {}; S.close[e.id] = 'sent';
  S.approvals.unshift({ id: nextId('a'), for: e.client !== 'hq' ? e.client : (e.sponsors || ['rivian'])[0], ev: e.id, title: `Close-out pack: ${e.name}`, detail: 'Results, press, the final invoice and the aftermovie', who: 'RASA', state: 'waiting', kind: 'report' });
  trail(`Sent the close-out pack for ${e.name}`); log('analyst', `Close-out pack sent to ${clientOf(e)}`, e.id); save(); toast(`Sent. ${clientOf(e)} approves it from a link, no account needed.`); refresh(); });
act('co-play', el => { const e = ev(el.dataset.id); S.close[e.id] = 'approved'; const a = S.approvals.find(x => x.ev === e.id && x.kind === 'report' && x.state === 'waiting'); if (a) a.state = 'approved';
  log('analyst', `${clientOf(e)} approved the close-out pack. The final invoice went out.`, e.id); save(); toast(`${clientOf(e)} approved it. The final invoice went out with the report.`); refresh(); });
act('co-press', () => toast('Opens the article. Every press link is kept with the report.'));
