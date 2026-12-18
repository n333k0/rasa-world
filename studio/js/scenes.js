// Every scene of Studio. Each returns its HTML; mount() wires anything live and returns a cleanup.
import { S, save, log, ev, emit, nextId, clock } from './store.js?v=27';
import { flowCard, feedCard, setupPanel } from './parts.js?v=27';
import { hooks } from './bus.js?v=27';
import { voiceForm, hasKey } from './voice.js?v=27';
import { scoped, isHQ } from './accounts.js?v=27';
import { TODAY, STAGES, BRANDS, VENUES, TALENT, SEGMENTS, VENDORS, AGENTS, FIRST, LAST, rsvpOf, invitedOf, vendorsOf } from './data.js?v=27';
import { REGISTRY, MCP_TOOLS, adapters } from './connectors.js?v=27';
import { modelsCard } from './models.js?v=27';
import { esc, ic, money, num, pct, day, daysTo, sents, head, chip, bar, ring, spark, bars, toast, title, compBody } from './ui.js?v=27';

const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
const stageName = id => (STAGES.find(s => s[0] === id) || [0, id])[1];
const visibleEvents = () => scoped();
const stCls = e => e.stage === 'live' ? 'live' : e.stage === 'done' ? 'done' : '';
const evCard = (e, i = 0) => `<a class="ev rv" style="--i:${i}" href="#/event/${e.id}/overview"><img src="${e.img}" alt="" loading="lazy"><span class="st ${stCls(e)}"><i></i>${stageName(e.stage)}</span><span class="lb"><span class="mono">${esc(BRANDS[e.brand]?.name || '')} · ${esc(e.city)}</span><b>${esc(e.name)}</b><small>${day(e.date, true)}${e.end ? ' to ' + day(e.end) : ''} · ${num(e.guests)} guests</small></span></a>`;
const stateChip = s => ({ waiting: chip('Waiting', 'warn'), held: chip('Held, not booked', 'sky'), approved: chip('Approved', 'good'), declined: chip('Declined', 'bad'), booked: chip('Booked', 'good'), draft: chip('Draft', '') })[s] || chip(s);
const apRow = a => { const e = ev(a.ev); return `<div class="li ap"><img class="th" src="${e?.img || 'img/m-purple.webp'}" alt="" loading="lazy"><div class="tx"><b>${esc(a.title)}</b><small>${esc(e?.name || '')} · ${esc(a.detail)}</small></div><span class="ac">${a.state === 'waiting' ? `<button class="btn sm" data-act="decline" data-id="${a.id}">Not now</button><button class="btn sm go" data-act="approve" data-id="${a.id}">${ic('check')}Approve</button>` : stateChip(a.state)}</span></div>`; };
const logRow = l => `<div class="li"><span class="rb" style="width:34px;height:34px">${ic(AG[l.who]?.icon || 'crew')}</span><div class="tx"><b style="white-space:normal">${esc(l.text)}</b><small>${esc(AG[l.who]?.name || 'Crew')} · ${esc(l.t)}</small></div></div>`;
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const WHO = { producer: 'Ahmad', brand: 'Aston Martin team', partner: 'Rivian team' };
const DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// the demo's own day (the data is set on Dec 16), so "72 days to go" and the header agree
const today = () => { const d = new Date(TODAY + 'T12:00'); return `${DN[d.getDay()]} · ${MN[d.getMonth()]} ${d.getDate()}`; };
// the composer on a page is a real input: type, talk or drop a file right here; the conversation opens in the agent panel beside the page
const composer = (ph, sugs) => `<form class="comp rv inline" style="--i:1" autocomplete="off">${compBody(ph)}</form><div class="sugs rv" style="--i:2">${sugs.map(s => `<button class="chip" type="button" data-act="cmd" data-q="${esc(s)}">${ic('spark')}${esc(s)}</button>`).join('')}</div>`;

/* ------------------------------------------------------------------ Home */
const home = {
  bg: 'img/bg-home.webp', crumb: () => 'Home',
  render() {
    const evs = visibleEvents(), wait = S.approvals.filter(a => a.state === 'waiting' && evs.some(e => e.id === a.ev));
    const live = ev('e5'), n = S.checkins.e5;
    const pipe = evs.filter(e => !['done'].includes(e.stage)).reduce((a, e) => a + (e.budget || 0), 0);
    const sugs = false ? ["What's left to approve for the Vantage Preview?", 'Show me the run of show', 'How are guest RSVPs going?'] : false ? ['How is the test-drive tier doing?', 'Show the leads that opted in', 'What does Pier Play look like?'] : ['Plan a launch for 300 VIPs in LA this April', "What's waiting for approval?", 'Invite Pier Play alumni to the summer pre-sale', 'How did Thrill City do?'];
    return `${head(today(), greet() + ',', 'Ahmad.', true ? `${wait.length} approvals need you. Nights of Wonder is live tonight. The crew drafted ${S.log.length} things since yesterday.` : 'Everything about your event lives here. Ask anything, approve what is ready, see results as they happen.')}
    ${composer('Ask the crew to plan, invite, approve or report…', sugs)}
    <div class="grid g4 keep2 rv" style="--i:3;margin-top:22px">
      <div class="card stat"><div class="v">${true ? money(pipe) : evs.length}</div><div class="l">${true ? 'Pipeline in production' : 'Your events'}</div></div>
      <div class="card stat"><div class="v">${wait.length}</div><div class="l">Waiting for approval</div></div>
      <div class="card stat"><div class="v">38%</div><div class="l">Returning guests</div><div class="d up">+4 pts vs last edition</div></div>
      <div class="card stat"><div class="v">4 of 5</div><div class="l">Events hit their brief</div></div>
    </div>
    <div class="grid g3" style="margin-top:14px">
      <section class="card span2 rv" style="--i:4"><div class="ch"><h3>Needs you</h3><span class="n">${wait.length}</span><span class="fl"></span><a class="chip" href="#/events">All events</a></div>${wait.length ? wait.slice(0, 4).map(apRow).join('') : '<p class="muted">Nothing is waiting. The crew will flag the next decision here.</p>'}</section>
      ${true ? `<a class="card rv" style="--i:5;text-decoration:none;display:block" href="#/live"><div class="ch"><span class="st live"><i></i>Live now</span><span class="fl"></span>${ic('right')}</div><h3>${esc(live.name)}</h3><p class="muted" style="margin:6px 0 14px">Transamerica Pyramid · tonight</p><div class="row">${ring(n / live.guests, num(n), 'in')}<div class="fl"><div class="stat"><div class="v" style="font-size:28px">${pct(n / live.guests)}</div><div class="l">of ${num(live.guests)} capacity</div></div></div></div></a>` : `<a class="card rv" style="--i:5;text-decoration:none;display:block" href="#/partners"><div class="ch"><h3>Test-drive tier</h3><span class="fl"></span>${ic('right')}</div><div class="stat"><div class="v">248</div><div class="l">Confirmed test drives at Pier Play</div></div></a>`}
    </div>
    <div class="grid g3" style="margin-top:14px">
      <section class="span2 rv" style="--i:6"><div class="ch" style="padding:0 4px"><h3>Your events</h3><span class="fl"></span><a class="chip" href="#/events">Pipeline</a></div><div class="grid g2">${evs.filter(e => e.stage !== 'done').slice(0, 4).map(evCard).join('')}</div></section>
      <section class="card rv" style="--i:7"><div class="ch"><h3>Crew activity</h3><span class="fl"></span><a class="chip" href="#/crew">Crew</a></div>${S.log.slice(0, 5).map(logRow).join('')}</section>
    </div>`;
  },
};

/* ------------------------------------------------------------------ Briefs */
const planFor = b => {
  const big = /2,000|2000|600/.test(b.needs), city = /New York/.test(b.needs) ? 'New York' : /LA|Los Angeles/.test(b.needs) ? 'Los Angeles' : 'Los Angeles';
  const vs = VENUES.filter(v => v.city === city).slice(0, 2);
  return { format: b.build[0], concept: b.company === 'Lumen Audio' ? 'Silent Room: a listening launch where the room goes quiet and the sound arrives' : b.company === 'Nomad Tequila' ? 'Desert Bloom: a brand village with an agave garden and a VIP mezcaleria bar' : 'After Hours Summit: daytime sessions, then the city opens up at night',
    venues: vs.length ? vs.map(v => v.name) : ['Partner venue shortlist in New York'], budget: big ? '$380K to $520K' : '$160K to $240K', timeline: ['Week 1: concept and venue holds', 'Week 3: scope approved', 'Week 6: talent and guest list', 'Event week: Live mode'], refs: b.company === 'Lumen Audio' ? ['img/m-club.webp', 'img/m-lafw.webp', 'img/m-purple.webp'] : b.company === 'Nomad Tequila' ? ['img/v-finca.webp', 'img/m-veuve.webp', 'img/m-carousel.webp'] : ['img/m-portal.webp', 'img/m-lasers.webp', 'img/m-thrill.webp'] };
};
const briefs = {
  bg: 'img/bg-briefs.webp', crumb: () => 'Briefs',
  render(p) {
    const cur = S.briefs.find(b => b.id === p[0]) || S.briefs[0];
    const plan = cur.plan;
    return `${head('New business · from the voice onboarding', 'Briefs that', 'answer back.', 'Every brief arrives with a fit score and a preliminary plan the client can see before the first call.', `<a class="btn" href="../onboarding/" target="_blank" rel="noopener">${ic('play')}Open the onboarding</a>`)}
    <div class="grid g3">
      <div class="stack rv" style="--i:1">${S.briefs.map(b => `<a class="li" href="#/briefs/${b.id}" style="${b.id === cur.id ? 'background:var(--on);box-shadow:var(--ron)' : ''}">${ring(b.fit / 100, b.fit, 'fit', 'sm')}<div class="tx"><b>${esc(b.company)}</b><small>${esc(b.name)} · ${esc(b.received)}</small></div>${b.plan ? chip('Plan sent', 'good') : ''}</a>`).join('')}</div>
      <section class="card span2 rv" style="--i:2">
        <div class="ch"><span class="mono muted">${esc(cur.company)} · ${esc(cur.web)}</span><span class="fl"></span>${chip(cur.build.join(' · '), 'acc2')}</div>
        <h3 style="font:300 28px/1.15 var(--display);letter-spacing:-.03em;margin:4px 0 10px">${sents(cur.needs)}</h3>
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:16px">${cur.services.map(s => chip(s)).join('')}</div>
        <div id="sumBox" class="muted" style="font-size:13px;margin-bottom:14px"></div>
        <div class="plan ${plan ? '' : 'working'}" id="bplan"><span class="beam"></span>
          ${plan ? `<div class="ch"><h3>Preliminary plan</h3><span class="fl"></span>${chip('Drafted by the crew', 'sky')}</div>
            <p style="margin:0 0 12px;font:400 18px/1.35 var(--display)">${esc(plan.concept)}</p>
            <div class="grid g3" style="gap:8px;margin-bottom:12px">${plan.refs.map(r => `<img src="${r}" alt="" loading="lazy" style="border-radius:14px;aspect-ratio:4/3;object-fit:cover">`).join('')}</div>
            <div class="grid g2" style="gap:10px">
              <div class="li"><div class="tx"><small>Format</small><b>${esc(plan.format)}</b></div></div>
              <div class="li"><div class="tx"><small>Budget range</small><b>${esc(plan.budget)}</b></div></div>
              <div class="li"><div class="tx"><small>Venues to hold</small><b>${esc(plan.venues.join(' · '))}</b></div></div>
              <div class="li"><div class="tx"><small>Outcome to measure</small><b>${cur.company === 'Lumen Audio' ? 'Pre-orders and creator posts' : cur.company === 'Nomad Tequila' ? 'Samples and opted-in leads' : 'Client meetings booked'}</b></div></div>
            </div>
            <div style="margin-top:12px">${plan.timeline.map(t => `<div class="step"><span class="ic">${ic('clock')}</span><div><b>${esc(t)}</b></div><span></span></div>`).join('')}</div>
            <div class="acts" style="margin-top:14px"><button class="btn go" data-act="send-plan" data-id="${cur.id}">${ic('msg')}Send to ${esc(cur.name.split(' ')[0])}</button><button class="btn" data-act="brief-event" data-id="${cur.id}">${ic('plus')}Create the event</button></div>`
          : `<div class="ch"><h3>Preliminary plan</h3><span class="fl"></span></div><p class="muted" style="margin:0 0 14px">The crew drafts format, concept, references, budget range and next steps from the brief. You review before the client sees it.</p><button class="btn pri" data-act="gen-plan" data-id="${cur.id}">${ic('wand')}Draft the plan</button>`}
        </div>
      </section>
    </div>`;
  },
  async mount(root, p) {
    const cur = S.briefs.find(b => b.id === p[0]) || S.briefs[0];
    const box = root.querySelector('#sumBox');
    const st = await adapters.local.status();
    if (st === 'available' && box) { box.textContent = 'On-device summary…'; try { box.textContent = await adapters.local.summarize(cur.needs); } catch (e) { box.textContent = ''; } }
  },
};

/* ------------------------------------------------------------------ Events */
const events = {
  bg: 'img/bg-events.webp', crumb: () => 'Events',
  render(p) {
    const evs = visibleEvents(), view = p[0] === 'list' ? 'list' : 'board';
    return `${head(`${evs.length} events · sample data`, 'Every event,', 'one pipeline.', 'From brief to the next edition. Health, budget and the next decision on every card.', `<div class="tabs"><a href="#/events" class="${view === 'board' ? 'on' : ''}">Board</a><a href="#/events/list" class="${view === 'list' ? 'on' : ''}">List</a></div><a class="btn pri" href="#/create">${ic('plus')}New event</a>`)}
    ${view === 'board' ? `<div class="board rv" style="--i:1">${STAGES.map(([id, nm]) => { const list = evs.filter(e => e.stage === id); return `<div class="col"><h4>${nm} <em>${list.length}</em></h4>${list.map(e => `<div class="evw"><a class="kc" href="#/event/${e.id}/overview"><img src="${e.img}" alt="" loading="lazy"><b>${esc(e.name)}</b><small>${day(e.date)} · ${esc(e.city)} · ${num(e.guests)} guests</small>${e.budget ? bar(e.spent / e.budget, e.spent / e.budget > .9 ? 'warn' : '') : ''}<small style="margin-top:8px">${esc(e.next)}</small></a><button class="evx" type="button" data-act="ev-menu" data-id="${e.id}" aria-label="Manage ${esc(e.name)}" data-tip="Rename, edit or delete">${ic('more')}</button></div>`).join('') || '<p class="muted" style="font-size:12.5px;margin:4px">Nothing here</p>'}</div>`; }).join('')}</div>`
    : `<div class="card rv" style="--i:1">${evs.map(e => `<div class="evw row"><a class="li er fl" href="#/event/${e.id}/overview"><img class="th" src="${e.img}" alt="" loading="lazy"><div class="tx"><b>${esc(e.name)}</b><small>${esc(BRANDS[e.brand]?.name)} · ${day(e.date, true)} · ${esc(e.city)}</small></div><span class="ac">${chip(stageName(e.stage), e.stage === 'live' ? 'bad' : e.stage === 'done' ? 'good' : 'acc2')}<span class="muted" style="font-size:12.5px;min-width:64px;text-align:right;align-self:center">${e.budget ? money(e.budget) : 'TBD'}</span></span></a><button class="evx inl" type="button" data-act="ev-menu" data-id="${e.id}" aria-label="Manage ${esc(e.name)}" data-tip="Rename, edit or delete">${ic('more')}</button></div>`).join('')}</div>`}`;
  },
};

/* ------------------------------------------------------------------ Event room */
const TABS = [['overview', 'Overview'], ['run', 'Run of show'], ['budget', 'Budget'], ['team', 'Team'], ['guests', 'Guests'], ['approvals', 'Approvals'], ['files', 'Files'], ['report', 'Results'], ['setup', 'Customize']];
const room = {
  bg: null, crumb: p => ev(p[0])?.name || 'Event',
  render(p) {
    const e = ev(p[0]); if (!e) return `<p>Event not found.</p>`;
    const tab = TABS.some(t => t[0] === p[1]) ? p[1] : 'overview', v = VENUES.find(x => x.id === e.venue);
    const d = daysTo(e.date), o = e.outcome;
    const top = `<section class="hero rv"><img src="${e.hero || e.img}" alt="" decoding="async"><div class="in"><span class="st ${stCls(e)}"><i></i>${stageName(e.stage)}</span><h2>${esc(e.name)}</h2><div class="meta">${chip(day(e.date, true) + (e.end ? ' to ' + day(e.end) : ''))}${chip(v ? v.name : 'Venue to choose')}${chip(num(e.guests) + ' guests')}${chip(esc(BRANDS[e.brand]?.name), 'acc2')}</div></div></section>
      <div class="row rv evbar" style="--i:1;margin:14px 0"><div class="tabs">${TABS.map(([id, nm]) => `<a href="#/event/${e.id}/${id}" class="${tab === id ? 'on' : ''}">${nm}</a>`).join('')}</div><span class="fl"></span><span class="row evman"><a class="chip" href="#/event/${e.id}/setup">${ic('pen')}Edit</a><button class="chip" data-act="ev-del-ask" data-id="${e.id}">${ic('trash')}Delete</button></span></div>`;
    let body = '';
    if (tab === 'overview') {
      const prog = o.unit === '%' ? o.now / o.target : o.target ? o.now / o.target : 0;
      body = `<div class="grid g3">
        <section class="card span2 rv" style="--i:2"><div class="ch"><span class="mono muted">The outcome this event must prove</span></div><div class="row" style="gap:18px;flex-wrap:wrap">${ring(Math.min(1, prog), o.unit === '%' ? pct(o.now) : num(o.now), o.unit === '%' ? 'now' : 'so far')}<div class="fl" style="min-width:200px"><h3 style="font:300 30px/1.1 var(--display);letter-spacing:-.03em">${esc(o.label)}</h3><p class="muted" style="margin:8px 0 0">Target ${o.unit === '%' ? pct(o.target) : o.unit === '$' ? money(o.target) : num(o.target)}. Measured in Tabulah, confirmed where a partner is involved.</p></div></div></section>
        <section class="card rv" style="--i:3"><div class="grid g2 keep2" style="gap:16px"><div class="stat"><div class="v">${d > 0 ? d : e.stage === 'live' ? 'Now' : 'Done'}</div><div class="l">${d > 0 ? 'days to go' : 'event status'}</div></div><div class="stat"><div class="v">${e.budget ? pct(e.spent / e.budget) : '—'}</div><div class="l">of budget committed</div></div><div class="stat"><div class="v">${money(e.budget || 0)}</div><div class="l">budget</div></div><div class="stat"><div class="v">${num(e.sold || e.guests)}</div><div class="l">${e.sold ? 'tickets sold' : 'guests planned'}</div></div></div></section>
        <section class="card rv" style="--i:4"><div class="ch"><h3>Next milestones</h3></div>${['Concept locked', 'Scope approved', 'Venue booked', 'Talent signed', 'Listed on Tabulah', 'Event day'].map((m, i) => { const held = i === 2 && S.approvals.some(a => a.ev === e.id && a.kind === 'venue' && a.state === 'waiting'), done = !held && i < ({ brief: 0, plan: 1, approve: 1, produce: 3, invite: 5, live: 6, done: 6 }[e.stage] || 0); return `<div class="step ${done ? 'ok' : ''}"><span class="ic">${ic(done ? 'check' : 'clock')}</span><div><b>${held ? 'Venue: first option held, waiting for the venue' : m}</b></div><span></span></div>`; }).join('')}</section>
        <section class="card span2 rv working" style="--i:5"><span class="beam"></span><div class="ch"><h3>The crew suggests</h3><span class="fl"></span>${chip('Needs your OK', 'warn')}</div>
          <div class="li"><span class="rb">${ic('wand')}</span><div class="tx"><b>Brief the event site, the ads and the content</b><small>Promoter agent · your creative team makes them</small></div><a class="btn sm" href="#/promote/${e.id}">Open</a></div>
          <div class="li"><span class="rb">${ic('hand')}</span><div class="tx"><b>Add a partner tier sold on an outcome</b><small>Partnerships agent · forecast ${num(e.guests * .4)} actions</small></div><a class="btn sm" href="#/partners">Build</a></div>
          <div class="li"><span class="rb">${ic('box')}</span><div class="tx"><b>Tighten the run of show around the reveal</b><small>Producer agent · 15 minutes of dead time found</small></div><a class="btn sm" href="#/event/${e.id}/run">Review</a></div></section>
        ${hooks.tabCard ? hooks.tabCard(e, 6) : ''}${hooks.promoCard ? hooks.promoCard(e, 7) : ''}
      </div>`;
    } else if (tab === 'run') {
      const run = S.run[e.id] || [['TBD', 'The producer agent drafts this once the venue is held', 'Production']];
      const nowI = e.stage === 'live' ? nowIdx(run) : -1;
      body = `<div class="grid g3"><section class="card span2 rv" style="--i:2"><div class="ch"><h3>Run of show</h3><span class="fl"></span>${chip(run.length + ' moments')}</div><div class="ros">${run.map((r, i) => `<div class="ri ${i === nowI ? 'now' : i < nowI ? 'past' : ''}"><time>${esc(r[0])}</time><div><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div>${i === nowI ? chip('Now', 'bad') : ''}</div>`).join('')}</div>
        <form class="row" data-form="run" data-id="${e.id}" style="margin-top:14px;flex-wrap:wrap"><input class="inp" name="t" placeholder="9:00 pm" style="max-width:110px" required><input class="inp fl" name="w" placeholder="Add a moment" required style="min-width:160px"><button class="btn" type="submit">${ic('plus')}Add</button></form></section>
        <section class="card rv working" style="--i:3"><span class="beam"></span><div class="ch"><h3>Producer agent</h3></div><p class="muted" style="margin:0 0 12px">${sents('Checks timing against the venue curfew, crew calls and talent riders. Flags gaps longer than 10 minutes.')}</p><div class="li"><span class="rb">${ic('alert')}</span><div class="tx"><b>15-minute gap after doors</b><small>Suggest a welcome moment at 7:00 pm</small></div></div><div class="li"><span class="rb">${ic('check')}</span><div class="tx"><b>Curfew 11:59 pm respected</b><small>Venue rules, checked</small></div></div></section></div>`;
    } else if (tab === 'budget') {
      const cats = [['Venue and permits', .22], ['Production and AV', .28], ['Talent', .14], ['Hospitality', .17], ['Staffing', .08], ['Content', .06], ['Contingency', .05]];
      body = `<div class="grid g3"><section class="card span2 rv" style="--i:2"><div class="ch"><h3>Budget</h3><span class="fl"></span><span class="n">${money(e.spent || 0)} committed of ${money(e.budget || 0)}</span></div><div class="row wrap" style="margin:-4px 0 14px;gap:8px"><button class="chip" data-act="doc-open" data-d="plan" data-id="${e.id}">${ic('file')}Plan and budget</button><button class="chip" data-act="doc-open" data-d="contract" data-id="${e.id}">${ic('file')}Contract</button><button class="chip" data-act="doc-open" data-d="brief" data-id="${e.id}">${ic('file')}The brief</button></div>${bar(e.budget ? e.spent / e.budget : 0, 'holo')}<div style="margin-top:16px">${(() => { const raw = cats.map(([, f], i) => e.budget * f * Math.min(1, (e.spent / (e.budget || 1)) * (1.4 - i * .12))), k = (e.spent || 0) / (raw.reduce((a, x) => a + x, 0) || 1); return cats.map(([n, f], i) => { const amt = e.budget * f, used = Math.min(1, raw[i] * k / (amt || 1)); return `<div style="margin:12px 0"><div class="row" style="font-size:13.5px"><span class="fl">${n}</span><span class="muted">${money(amt * used)} of ${money(amt)}</span></div><div style="margin-top:6px">${bar(used, used > .95 ? 'warn' : '')}</div></div>`; }).join(''); })()}</div></section>
        <section class="card rv" style="--i:3"><div class="ch"><h3>Vendors</h3><span class="fl"></span><span class="n">${money(vendorsOf(e).filter(v => v.state === 'Booked').reduce((a, v) => a + v.amt, 0))} booked</span></div>${vendorsOf(e).map(v => `<div class="li"><div class="tx"><b>${esc(v.name)}</b><small>${esc(v.role)}</small></div><div style="text-align:right"><b style="font-size:13px">${money(v.amt)}</b>${stateChip(v.state === 'Booked' ? 'booked' : v.state === 'Held' ? 'held' : 'draft')}</div></div>`).join('')}</section></div>`;
    } else if (tab === 'team') {
      body = `<div class="grid g3"><section class="card rv" style="--i:2"><div class="ch"><h3>RASA team</h3></div>${[['Executive producer', 'Owns the outcome'], ['Creative director', 'Concept and look'], ['Production lead', 'Vendors, site, safety'], ['Guest experience lead', 'Tabulah, door, VIPs']].map(r => `<div class="li"><span class="avh">${r[0][0]}</span><div class="tx"><b>${r[0]}</b><small>${r[1]}</small></div></div>`).join('')}</section>
        <section class="card rv" style="--i:3"><div class="ch"><h3>Talent</h3><span class="fl"></span><a class="chip" href="#/talent">Roster</a></div>${TALENT.slice(0, 3).map(t => `<div class="li"><img class="th" src="${t.img}" alt="" loading="lazy"><div class="tx"><b>${esc(t.name)}</b><small>${esc(t.role)} · ${money(t.fee)}</small></div>${chip(t.match + ' match', 'acc2')}</div>`).join('')}</section>
        <section class="card rv" style="--i:4"><div class="ch"><h3>Agents on this event</h3></div>${['producer', 'audience', 'partners', 'analyst'].map(a => `<div class="li"><span class="rb">${ic(AG[a].icon)}</span><div class="tx"><b>${AG[a].name}</b><small>${esc(AG[a].role)}</small></div>${chip(({ suggest: 'Suggests', draft: 'Drafts', act: 'Acts within limits' })[S.agents[a]], 'sky')}</div>`).join('')}</section></div>`;
    } else if (tab === 'guests') {
      const g = e.guests, sold = rsvpOf(e);
      const f = [['Invited', invitedOf(e)], ['Opened', Math.round(invitedOf(e) * .65)], ['RSVP or ticket', Math.min(g, sold)], ['Checked in', e.stage === 'live' ? S.checkins.e5 : e.stage === 'done' ? Math.round(g * .93) : 0]];
      body = `<div class="grid g3"><section class="card span2 rv" style="--i:2"><div class="ch"><h3>Guest funnel</h3><span class="fl"></span>${chip('Tabulah', 'sky')}</div><div class="fn">${f.map(r => `<div class="fr"><span>${r[0]}</span><div class="bx" style="--w:${Math.max(1, r[1] / f[0][1] * 100)}%"></div><em>${num(r[1])}</em></div>`).join('')}</div></section>
        <section class="card rv" style="--i:3"><div class="ch"><h3>Segments invited</h3></div>${SEGMENTS.slice(0, 3).map(s => `<div class="li"><div class="tx"><b>${esc(s.name)}</b><small>${num(s.size)} people · ${pct(s.ret)} return</small></div></div>`).join('')}<div class="stack" style="margin-top:12px"><button class="btn" data-act="doc-open" data-d="guests" data-id="${e.id}">${ic('users')}Open the guest list</button><button class="btn" data-act="doc-open" data-d="invite" data-id="${e.id}">${ic('msg')}Draft the invitation</button><a class="btn" href="#/tabulah">${ic('plug')}On Tabulah</a></div></section></div>`;
    } else {
      const list = S.approvals.filter(a => a.ev === e.id);
      body = `<section class="card rv" style="--i:2"><div class="ch"><h3>Approvals</h3><span class="fl"></span><span class="n">Proposed, held, approved and booked always look different</span></div>${list.length ? list.map(apRow).join('') : '<p class="muted">No approvals on this event yet.</p>'}</section>`;
    }
    if (tab === 'files') body = hooks.filesPanel ? hooks.filesPanel(S.files.filter(f => f.ev === e.id), e.id) : '';
    if (tab === 'report') body = hooks.reportPanel ? hooks.reportPanel(e) : '';
    if (tab === 'setup') body = setupPanel(e);
    if (tab === 'overview') body = flowCard(e, 'ev') + body + feedCard(e);
    return top + body;
  },
};

/* ------------------------------------------------------------------ Creative */
const DIRS = [
  { id: 'd1', name: 'Midnight Runway', line: 'A runway that becomes a lounge: the cabin, reimagined at night.', imgs: ['img/m-lafw.webp', 'img/m-club.webp', 'img/m-purple.webp'], pal: ['#0b0912', '#b49cff', '#8fd3ff', '#f3f2f7'] },
  { id: 'd2', name: 'Golden Hour Club', line: 'Sunset light, brass, a members-only bar that opens as the sky turns.', imgs: ['img/m-veuve.webp', 'img/m-carousel.webp', 'img/m-google.webp'], pal: ['#2b1a12', '#ffd6a8', '#ff9fd8', '#f3f2f7'] },
  { id: 'd3', name: 'Lounge in the Clouds', line: 'White fog, soft light and a slow reveal, like boarding the best seat.', imgs: ['img/m-portal.webp', 'img/m-lasers.webp', 'img/m-thrill.webp'], pal: ['#10131f', '#c9f7e4', '#8fd3ff', '#ffffff'] },
];
const creative = {
  bg: 'img/bg-crew.webp', crumb: () => 'Creative',
  render() {
    const pick = S.directions.e3;
    return `${head('Delta One Lounge Night · creative', 'Three directions,', 'one decision.', 'The creative agent drafts from RASA’s archive and the brand kit. The client picks, comments or asks for another.', `<button class="btn" data-act="gen-dir">${ic('wand')}Another direction</button>`)}
    <div class="grid g3" id="dirs">${DIRS.concat(S.extraDir ? [S.extraDir] : []).map((d, i) => `<article class="card pad0 rv ${pick === d.id ? '' : ''}" style="--i:${i + 1};${pick === d.id ? 'box-shadow:var(--ron),0 0 0 1.5px rgba(195,178,255,.7)' : ''}"><div style="display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:4px;height:220px"><img src="${d.imgs[0]}" alt="" loading="lazy" style="grid-row:span 2;width:100%;height:100%;object-fit:cover"><img src="${d.imgs[1]}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover"><img src="${d.imgs[2]}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover"></div><div style="padding:16px"><div class="row" style="margin-bottom:10px">${d.pal.map(c => `<i style="width:22px;height:22px;border-radius:7px;background:${c};box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)"></i>`).join('')}</div><h3 style="font:300 26px/1.1 var(--display);letter-spacing:-.03em">${esc(d.name)}</h3><p class="muted" style="margin:8px 0 14px">${sents(d.line)}</p>${pick === d.id ? chip('Chosen by Delta', 'good') : `<button class="btn sm" data-act="pick-dir" data-id="${d.id}">${ic('check')}Choose this</button>`}</div></article>`).join('')}</div>
    <section class="card rv" style="--i:5;margin-top:14px"><div class="ch"><h3>Brand kit</h3><span class="fl"></span>${chip('Remembered for every event', 'sky')}</div><div class="grid g4 keep2"><div><span class="mono muted">Colours</span><div class="row" style="margin-top:10px">${['#0b2a5b', '#c8102e', '#f3f2f7', '#8fd3ff'].map(c => `<i style="width:34px;height:34px;border-radius:10px;background:${c};box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)"></i>`).join('')}</div></div><div><span class="mono muted">Type</span><p style="margin:10px 0 0;font:300 26px/1 var(--display)">Aa Hanken</p></div><div><span class="mono muted">Tone</span><p style="margin:10px 0 0">Warm, assured, never loud</p></div><div><span class="mono muted">Do not</span><p style="margin:10px 0 0">No stock imagery of planes</p></div></div></section>`;
  },
};

/* ------------------------------------------------------------------ Venues */
const venues = {
  bg: 'img/bg-venues.webp', crumb: () => 'Venues',
  render(p) {
    const city = decodeURIComponent(p[0] || 'All');
    const cities = ['All', ...new Set(VENUES.map(v => v.city))];
    const list = VENUES.filter(v => city === 'All' || v.city === city).sort((a, b) => b.fit - a.fit);
    const held = new Set(S.approvals.filter(a => a.kind === 'venue').map(a => a.title.replace('Venue hold: ', '')));
    return `${head('The RASA network · sample availability', 'Landmarks that', 'say yes to RASA.', 'Fit scores weigh capacity, format, past results and the brief. A hold waits for your approval before it is placed.')}
    <div class="tabs rv" style="--i:1;margin-bottom:14px">${cities.map(c => `<a href="#/venues/${encodeURIComponent(c)}" class="${c === city ? 'on' : ''}">${esc(c)}</a>`).join('')}</div>
    <div class="grid g3">${list.map((v, i) => `<article class="card pad0 rv" style="--i:${i + 2}"><div style="position:relative"><img src="${v.img}" alt="" loading="lazy" style="width:100%;aspect-ratio:16/10;object-fit:cover"><span class="st" style="position:absolute;left:12px;top:12px"><i></i>${esc(v.type)}</span></div><div style="padding:16px"><div class="row"><div class="fl"><h3 style="font:500 19px/1.15 var(--display)">${esc(v.name)}</h3><p class="muted" style="margin:4px 0 0;font-size:13px">${esc(v.city)} · up to ${num(v.cap)}</p></div>${ring(v.fit / 100, v.fit, 'fit', 'sm')}</div><div class="row" style="flex-wrap:wrap;gap:6px;margin:12px 0">${v.free.map(f => chip(f, 'good')).join('')}</div>${held.has(v.name) ? stateChip('held') : `<button class="btn sm" data-act="hold" data-id="${v.id}">${ic('lock')}Request a hold</button>`}</div></article>`).join('')}</div>`;
  },
};

/* ------------------------------------------------------------------ Talent */
const talent = {
  bg: 'img/bg-live.webp', crumb: () => 'Talent',
  render() {
    return `${head('Talent and the tastemaker network', 'Who makes it,', 'who comes.', 'Talent matched to the brief, and a 130K tastemaker network turned into invite lists. Sample roster.')}
    <div class="grid g3">${TALENT.map((t, i) => `<article class="card pad0 rv" style="--i:${i + 1}"><img src="${t.img}" alt="" loading="lazy" style="width:100%;aspect-ratio:4/3;object-fit:cover"><div style="padding:16px"><div class="row"><div class="fl"><h3 style="font:500 19px/1.15 var(--display)">${esc(t.name)}</h3><p class="muted" style="margin:4px 0 0;font-size:13px">${esc(t.role)} · from ${money(t.fee)}</p></div>${ring(t.match / 100, t.match, 'match', 'sm')}</div><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:12px">${t.tags.map(x => chip(x)).join('')}</div></div></article>`).join('')}</div>
    <section class="card rv" style="--i:8;margin-top:14px"><div class="ch"><h3>Tastemaker network</h3><span class="fl"></span>${chip('130K+ people', 'acc2')}</div><div class="grid g3">${[['Creators and editors', 18400], ['Nightlife hosts', 6200], ['Collectors and patrons', 3900], ['Founders and investors', 11800], ['Fashion insiders', 7600], ['Music industry', 9300]].map(r => `<div class="li"><div class="tx"><b>${r[0]}</b><small>${num(r[1])} people</small></div><button class="btn sm" data-act="cmd" data-q="Invite ${r[0].toLowerCase()} to Rivian R2 Launch Night">Invite</button></div>`).join('')}</div></section>`;
  },
};

/* ------------------------------------------------------------------ Audience (Tabulah) */
const audience = {
  bg: 'img/bg-audience.webp', crumb: () => 'Audience',
  render() {
    const camps = S.campaigns;
    return `${head('Tabulah by RASA · sample data', 'Guests become', 'an audience you own.', 'Every ticket, check-in and answer builds one profile per guest.')}
    <div class="grid g4 keep2 rv" style="--i:1"><div class="card stat"><div class="v">214K</div><div class="l">Guest profiles</div></div><div class="card stat"><div class="v">38%</div><div class="l">Come back to another edition</div><div class="d up">+4 pts year on year</div></div><div class="card stat"><div class="v">61%</div><div class="l">Opted in to hear from RASA</div></div><div class="card stat"><div class="v">$94</div><div class="l">Average order, ticketed events</div></div></div>
    <div class="grid g3" style="margin-top:14px">
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Returning guests by edition</h3><span class="fl"></span>${chip('North-star metric', 'acc2')}</div>${spark([.22, .27, .29, .31, .34, .36, .38], { w: 600, h: 140, labels: ['Pier 24', 'Thrill 24', 'Pier 25', 'Portal 25', 'Thrill 25', 'Pier 26', 'Thrill 26'] })}</section>
      <section class="card rv" style="--i:3"><div class="ch"><h3>Campaigns</h3></div>${camps.length ? camps.map(c => `<div class="li"><div class="tx"><b>${esc(c.name)}</b><small>${num(c.size)} people · ${esc(c.channel)}</small></div>${stateChip(S.approvals.some(a => a.title.endsWith(c.name.split(': ')[1]) && a.state === 'approved') ? 'approved' : 'draft')}</div>`).join('') : '<p class="muted" style="margin:0">No drafts yet. Ask the crew to build one, or start from a segment.</p>'}</section>
    </div>
    <section class="card rv" style="--i:4;margin-top:14px"><div class="ch"><h3>Segments</h3><span class="fl"></span><span class="n">Only people who opted in</span></div><div class="grid g2">${SEGMENTS.map(s => `<div class="li"><div class="tx"><b>${esc(s.name)}</b><small>${num(s.size)} people · ${pct(s.ret)} return · ${esc(s.note)}</small></div><button class="btn sm" data-act="cmd" data-q="Build a campaign for ${esc(s.name)}">Campaign</button></div>`).join('')}</div></section>`;
  },
};

/* ------------------------------------------------------------------ Partners */
const PLACES = [['tier', 'Branded ticket tier'], ['offer', 'Post-purchase offer'], ['question', 'Qualifying question'], ['pass', 'Branded pass']];
const OUTS = ['Test drive booked', 'Sample redeemed', 'Card sign-up', 'Purchase'];
const partners = {
  bg: 'img/bg-briefs.webp', crumb: () => 'Partners',
  render() {
    const d = S.draftAct || (S.draftAct = { partner: 'Rivian', ev: 'e2', outcome: OUTS[0], places: ['tier', 'offer', 'question', 'pass'], price: 45, target: 400 });
    const e = ev(d.ev), base = (e.sold || e.guests) * 5.4;
    const lift = 1 + d.places.length * .18, f = [['See the partner', base * lift * .62], ['Click the offer', base * lift * .07], ['Take the action', base * lift * .011], ['Confirmed by partner', base * lift * .0086]];
    const rev = f[3][1] * d.price;
    const x = S.activations[0];
    return `${head('Sponsorship by outcome', 'Partners pay for', 'what actually happens.', 'Place a partner where guests pay attention, agree the outcome up front, and prove it with confirmed actions, not impressions.')}
    <div class="grid g3">
      <section class="card span2 rv" style="--i:1"><div class="ch"><h3>Activation builder</h3><span class="fl"></span>${chip('Draft', 'warn')}</div>
        <div class="grid g3" style="gap:10px">
          <div class="fld"><label>Partner</label><select class="inp" data-set="partner">${['Rivian', 'Veuve Clicquot', 'Aston Martin', 'Delta'].map(p => `<option ${p === d.partner ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          <div class="fld"><label>Event</label><select class="inp" data-set="ev">${S.events.filter(e => e.stage !== 'done').map(e => `<option value="${e.id}" ${e.id === d.ev ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
          <div class="fld"><label>Outcome</label><select class="inp" data-set="outcome">${OUTS.map(o => `<option ${o === d.outcome ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
        </div>
        <div class="grid g2" style="gap:8px;margin-top:14px">${PLACES.map(([id, nm]) => `<button class="li" type="button" data-act="place" data-id="${id}"><div class="tx"><b>${nm}</b><small>${({ tier: 'A tier brought to you by the partner at checkout', offer: 'A call to action on the confirmation screen', question: 'One question that qualifies interest', pass: 'Partner presence on the pass and upgrades' })[id]}</small></div><span class="sw ${d.places.includes(id) ? 'on' : ''}"></span></button>`).join('')}</div>
        <div class="grid g2" style="gap:10px;margin-top:14px"><div class="fld"><label>Price per confirmed outcome</label><input class="inp" type="number" min="5" step="5" value="${d.price}" data-set="price"></div><div class="fld"><label>Target</label><input class="inp" type="number" min="10" step="10" value="${d.target}" data-set="target"></div></div>
        <div class="card flat" style="margin-top:14px"><div class="ch"><h3>Forecast</h3><span class="fl"></span><span class="n">From ${esc(e.name)}'s audience</span></div><div class="fn">${f.map(r => `<div class="fr"><span>${r[0]}</span><div class="bx" style="--w:${Math.max(1, r[1] / f[0][1] * 100)}%"></div><em>${num(r[1])}</em></div>`).join('')}</div><div class="row" style="margin-top:14px;flex-wrap:wrap"><div class="fl"><div class="stat"><div class="v" style="font-size:30px">${money(rev)}</div><div class="l">${num(f[3][1])} confirmed × ${money(d.price)} · ${f[3][1] >= d.target ? 'meets' : 'below'} the target of ${num(d.target)}</div></div></div><button class="btn go" data-act="send-act">${ic('msg')}Send to ${esc(d.partner)}</button></div></div>
      </section>
      <section class="card rv" style="--i:2"><div class="ch"><h3>What guests see</h3></div><div class="phone"><div class="scr"><img src="${e.img}" alt=""><div class="pb"><span class="mono muted" style="font-size:8.5px">${esc(e.name)}</span><div style="font:500 15px/1.2 var(--display);margin:6px 0 8px">Choose your ticket</div><div class="tier"><b>General</b><span>$65</span></div>${d.places.includes('tier') ? `<div class="tier sp"><b>${esc(d.partner)} ${d.outcome === 'Test drive booked' ? 'Test-drive pass' : 'Pass'}</b><span>$85</span></div>` : ''}<div class="tier"><b>VIP</b><span>$180</span></div>${d.places.includes('question') ? `<div style="font-size:10.5px;color:var(--c2);margin-top:10px">Interested in a ${esc(d.partner)} ${d.outcome === 'Test drive booked' ? 'test drive' : 'offer'}? <b style="color:#fff">Yes · Not now</b></div>` : ''}</div></div></div></section>
    </div>
    <section class="card rv" style="--i:3;margin-top:14px"><div class="ch"><h3>Live activation: ${esc(x.partner)} at ${esc(ev(x.ev).name)}</h3><span class="fl"></span>${stateChip(x.state)}</div><div class="fn">${x.funnel.map(r => `<div class="fr"><span>${esc(r[0])}</span><div class="bx" style="--w:${Math.max(1, r[1] / x.funnel[0][1] * 100)}%"></div><em>${num(r[1])}</em></div>`).join('')}</div><p class="muted" style="margin:12px 0 0;font-size:13px">${sents('Exposure, clicks and confirmed actions are reported separately. Only partner-confirmed actions are billed.')}</p></section>`;
  },
};

/* ------------------------------------------------------------------ Live */
// the Live page runs on show time: the clock starts at 8:35 pm (the night of the show) and ticks in real time, and Now and Next follow it
const T0 = Date.now(), SHOW0 = 20 * 60 + 35;
const showMin = () => SHOW0 + Math.floor((Date.now() - T0) / 6e4);
const hm = m => { m = ((m % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return `${h}:${String(m % 60).padStart(2, '0')} ${ap}`; };
const toMin = x => { const m = /(\d+):(\d+)\s*(am|pm)/i.exec(x || ''); if (!m) return -1; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; };
export const nowIdx = run => { const t = showMin(); let k = -1; (run || []).forEach((r, i) => { const m = toMin(r[0]); if (m >= 0 && m <= t) k = i; }); return k; };
const rosRows = run => { const ni = nowIdx(run); return run.map((r, i) => `<div class="ri ${i === ni ? 'now' : i < ni ? 'past' : ''}"><time>${esc(r[0])}</time><div><b>${esc(r[1])}</b><small>${esc(r[2])}</small></div>${i === ni ? chip('Now', 'bad') : i === ni + 1 ? chip('Next') : ''}</div>`).join(''); };
const live = {
  bg: 'img/bg-live.webp', crumb: () => 'Live · Nights of Wonder',
  render() {
    const e = ev('e5'), n = S.checkins.e5, run = S.run.e5;
    return `${head('Live · Transamerica Pyramid · tonight', 'Nights of', 'Wonder.', 'The run of show, the floor and anything that needs a person. Check-ins stream in from Tabulah’s door app.', `<a class="btn" href="#/tabulah">${ic('plug')}Door runs on Tabulah</a>`)}
    <div class="grid g3">
      <section class="card rv" style="--i:1"><div class="ch"><span class="st live"><i></i>Doors open</span><span class="fl"></span><span class="n" title="Show time. The demo clock starts at 8:35 pm on show night."><small style="opacity:.6;font-weight:400;margin-right:6px">Show time</small><b id="lvClock">${hm(showMin())}</b></span></div><div class="row" style="gap:18px">${ring(n / e.guests, num(n), 'checked in').replace('class="ring ', 'id="lvRing" class="ring ')}<div class="fl"><div class="stat"><div class="v" id="lvPct">${pct(n / e.guests)}</div><div class="l">of ${num(e.guests)} capacity</div></div><div class="stat" style="margin-top:12px"><div class="v" style="font-size:24px" id="lvVip">${Math.round(n * .06)}</div><div class="l">VIP arrivals</div></div></div></div></section>
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Arrivals per 15 minutes</h3><span class="fl"></span>${chip('Tabulah door app', 'sky')}</div><div id="lvChart">${bars([['6:00', 40], ['6:15', 62], ['6:30', 88], ['6:45', 120], ['7:00', 166], ['7:15', 142], ['7:30', 124]], { w: 600, h: 120 })}</div></section>
      <section class="card span2 rv" style="--i:3"><div class="ch"><h3>Run of show</h3><span class="fl"></span>${chip('On time', 'good')}</div><div class="ros" id="lvRos">${rosRows(run)}</div></section>
      <section class="card rv" style="--i:4"><div class="ch"><h3>Floor</h3><span class="fl"></span><button class="chip" data-act="incident">${ic('plus')}Report</button></div><div id="lvInc">${S.incidents.map(x => `<div class="li"><span class="rb">${ic(x.ok ? 'check' : 'alert')}</span><div class="tx"><b style="white-space:normal">${esc(x.text)}</b><small>${esc(x.t)}</small></div></div>`).join('')}</div><div class="li"><span class="rb">${ic('hand')}</span><div class="tx"><b>Partner lounge: 64 sign-ups</b><small>Confirmed by partner at close</small></div></div></section>
    </div>
    <section class="card rv" style="--i:5;margin-top:14px"><div class="ch"><h3>Just arrived</h3><span class="fl"></span>${chip('From Tabulah', 'sky')}</div><div id="lvFeed" class="grid g3" style="gap:8px"></div></section>`;
  },
  mount(root) {
    const e = ev('e5'), feed = root.querySelector('#lvFeed');
    const arrive = (k = 1, quiet) => {
      const n = Math.min(e.guests, S.checkins.e5 + k); S.checkins.e5 = n; save();
      const p = n / e.guests, r = root.querySelector('#lvRing');
      if (r) { r.style.setProperty('--p', Math.round(p * 100)); r.querySelector('b').firstChild.textContent = num(n); }
      const pc = root.querySelector('#lvPct'); if (pc) pc.textContent = pct(p);
      const vp = root.querySelector('#lvVip'); if (vp) vp.textContent = Math.round(n * .06);
      if (feed && !quiet) { const nm = FIRST.at(Math.floor(Math.random() * FIRST.length)) + ' ' + LAST.at(Math.floor(Math.random() * LAST.length)).slice(0, 1) + '.', vip = Math.random() < .12, back = Math.random() < .36;
        const el = document.createElement('div'); el.className = 'li rv'; el.innerHTML = `<span class="avh">${nm[0]}</span><div class="tx"><b>${esc(nm)}</b><small>${hm(showMin())} · ${vip ? 'VIP' : 'General'}${back ? ' · came back' : ''}</small></div>${back ? chip('Returning', 'good') : ''}`;
        feed.prepend(el); while (feed.children.length > 6) feed.lastChild.remove(); }
    };
    for (let i = 0; i < 6; i++) arrive(0);
    const t = setInterval(() => { if (document.hidden) return; arrive(1 + Math.floor(Math.random() * 3)); const c = root.querySelector('#lvClock'); if (c) c.textContent = hm(showMin()); const ro = root.querySelector('#lvRos'), ni = nowIdx(S.run.e5); if (ro && ro.dataset.ni !== String(ni)) { ro.dataset.ni = ni; ro.innerHTML = rosRows(S.run.e5); } }, 1800);
    live._arrive = arrive;
    return () => clearInterval(t);
  },
};

/* ------------------------------------------------------------------ Insights */
const insights = {
  bg: 'img/bg-insights.webp', crumb: () => 'Insights',
  render(p) {
    const e = ev(p[0]) || ev('e6'), done = S.events.filter(x => ['done', 'live', 'invite'].includes(x.stage));
    const o = e.outcome, hit = o.unit === '%' ? o.now >= o.target : o.now >= o.target;
    return `${head('Proof · ' + esc(e.name), 'Did it do', 'what the brief asked?', 'Every report starts from the outcome set in the brief, then shows the audience, the partners and the money.', `<div class="tabs">${done.map(x => `<a href="#/insights/${x.id}" class="${x.id === e.id ? 'on' : ''}">${esc(x.name.split(':')[0])}</a>`).join('')}</div>`)}
    <div class="grid g4 keep2 rv" style="--i:1"><div class="card stat"><div class="v">${o.unit === '%' ? pct(o.now) : num(o.now)}</div><div class="l">${esc(o.label)}</div><div class="d ${hit ? 'up' : ''}">${hit ? 'Beat the goal of ' : 'Goal '}${o.unit === '%' ? pct(o.target) : num(o.target)}</div></div>${/returning/i.test(o.label) ? `<div class="card stat"><div class="v">${num(e.guests)}</div><div class="l">Guests through the door</div></div>` : `<div class="card stat"><div class="v">${e.returning ? pct(e.returning) : '—'}</div><div class="l">Returning guests</div></div>`}<div class="card stat"><div class="v">${e.nps || 64}</div><div class="l">Guest NPS</div></div><div class="card stat"><div class="v">${money(e.spent)}</div><div class="l">Spent of ${money(e.budget)}</div></div></div>
    <div class="grid g3" style="margin-top:14px">
      <section class="card span2 rv" style="--i:2"><div class="ch"><h3>Attendance through the night</h3></div>${spark([620, 1480, 2900, 4300, 6100, 7400, 8650, 9100], { w: 600, h: 140, labels: ['6 pm', '7', '8', '9', '10', '11', '12', '1 am'] })}</section>
      <section class="card rv" style="--i:3"><div class="ch"><h3>Partner outcomes</h3></div>${[['Rivian test drives', 248, 400], ['Veuve tastings', 1820, 1500], ['Card sign-ups', 96, 150]].map(r => `<div style="margin:12px 0"><div class="row" style="font-size:13.5px"><span class="fl">${r[0]}</span><span class="${r[1] >= r[2] ? 'up' : 'muted'}">${num(r[1])} of ${num(r[2])}</span></div><div style="margin-top:6px">${bar(r[1] / r[2], 'holo')}</div></div>`).join('')}</section>
      <section class="card span3 rv working" style="--i:4"><span class="beam"></span><div class="ch"><h3>What the next edition should change</h3><span class="fl"></span>${chip('Analyst agent', 'sky')}</div><div class="grid g3"><div class="li"><div class="tx"><b style="white-space:normal">Open the pre-sale to returning guests 10 days earlier</b><small>They bought 2.4× faster last time</small></div></div><div class="li"><div class="tx"><b style="white-space:normal">Move the headline set 30 minutes later</b><small>Peak arrivals were at 10 pm</small></div></div><div class="li"><div class="tx"><b style="white-space:normal">Keep the test-drive tier, raise the target to 400</b><small>62% of tier buyers booked a drive</small></div></div></div><div class="acts" style="margin-top:14px"><button class="btn go" data-act="share-report" data-id="${e.id}">${ic('msg')}Share with the client</button><button class="btn" data-act="cmd" data-q="Plan the next edition of ${esc(e.name.split(':')[0])}">${ic('wand')}Plan the next edition</button></div></section>
    </div>`;
  },
};

/* ------------------------------------------------------------------ Crew */
const crew = {
  bg: 'img/bg-crew.webp', crumb: () => 'Crew',
  render() {
    return `${head('The agents', 'A crew that', 'shows its work.', 'Every agent plans before it acts, stops at a gate before money, signatures or messages to guests, and logs everything it does.')}
    <div class="grid g4" style="margin-bottom:14px">${AGENTS.map((a, i) => `<article class="card rv ${a.id === 'conductor' ? 'working' : ''}" style="--i:${i}"><span class="beam"></span><div class="row" style="margin-bottom:12px"><span class="rb">${ic(a.icon)}</span><div class="fl"><h3>${esc(a.name)}</h3></div></div><p class="muted" style="margin:0 0 14px;font-size:13px;min-height:2.8em">${esc(a.role)}</p><div class="seg">${[['suggest', 'Suggest'], ['draft', 'Draft'], ['act', 'Act']].map(([k, n]) => `<button class="${S.agents[a.id] === k ? 'on' : ''}" data-act="level" data-id="${a.id}" data-v="${k}">${n}</button>`).join('')}</div></article>`).join('')}</div>
    ${modelsCard()}
    <div class="grid g3"><section class="card span2 rv" style="--i:9"><div class="ch"><h3>Activity log</h3><span class="fl"></span><span class="n">Every action, attributed</span></div>${S.log.slice(0, 12).map(logRow).join('')}</section>
    <section class="card rv" style="--i:10"><div class="ch"><h3>Guardrails</h3></div>${['Spending money waits for a person', 'Signing a contract waits for a person', 'Messages to guests or partners wait for a person', 'Holds over $5K wait for a person', 'One brand’s data never informs another’s'].map(r => `<div class="step ok"><span class="ic">${ic('shield')}</span><div><b>${r}</b></div><span></span></div>`).join('')}<div class="li" style="margin-top:12px"><div class="tx"><b>On-device AI</b><small id="localSt">Checking this browser…</small></div></div></section></div>`;
  },
  async mount(root) { const st = await adapters.local.status(); const el = root.querySelector('#localSt'); if (el) el.textContent = st === 'available' ? 'Available: private drafts run in this browser' : st === 'unavailable' ? 'Not in this browser; the cloud model and local rules are used' : 'Downloadable in this browser (' + st + ')'; },
};

/* ------------------------------------------------------------------ Connections */
const connections = {
  bg: 'img/bg-events.webp', crumb: () => 'Connections',
  render() {
    const groups = [...new Set(REGISTRY.map(c => c.group))];
    const st = s => ({ on: chip('Connected', 'good'), demo: chip('Sample data', 'sky'), connecting: chip('Connecting…', 'warn'), auto: chip('Detected per browser', 'acc2'), spec: chip('Ready to publish', 'acc2') })[s] || chip('Not connected');
    return `${head('Integrations', 'Plugged into', 'everything RASA uses.', 'Every connector is an adapter with the same shape and a sample twin, so the product runs today and switches to the real service by configuration.')}
    ${groups.map((g, gi) => `<h3 class="rv" style="--i:${gi};font:600 13px/1 var(--display);margin:18px 4px 10px;color:var(--c2)">${g}</h3><div class="grid g3">${REGISTRY.filter(c => c.group === g).map(c => `<article class="card rv" style="--i:${gi + 1}"><div class="row"><span class="rb">${ic(c.id === 'tabulah' ? 'ticket' : c.id === 'model' || c.id === 'local' ? 'wand' : c.id === 'mcp' ? 'globe' : 'plug')}</span><div class="fl"><h3>${esc(c.name)}</h3><p class="muted" style="margin:3px 0 0;font-size:12.5px">${esc(c.what)}</p></div></div><div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">${c.tools.map(t => `<span class="chip" style="font-family:var(--mono);font-size:10.5px">${esc(t)}</span>`).join('')}</div><div class="row" style="margin-top:12px">${st(c.config === 'voice' ? (hasKey() ? 'on' : 'off') : S.conn[c.id])}<span class="fl"></span>${c.config === 'voice' ? '' : S.conn[c.id] === 'off' ? `<button class="btn sm" data-act="connect" data-id="${c.id}">Connect</button>` : S.conn[c.id] === 'on' ? `<button class="btn sm" data-act="disconnect" data-id="${c.id}">Disconnect</button>` : ''}</div>${c.config === 'voice' ? voiceForm() : c.config ? `<form class="row" data-form="model" style="margin-top:12px"><input class="inp fl" name="url" placeholder="https://your-proxy/plan" value="${esc(S.cfg.modelUrl)}"><button class="btn sm" type="submit">Save</button></form>` : ''}</article>`).join('')}</div>`).join('')}
    <section class="card rv" style="--i:6;margin-top:18px"><div class="ch"><h3>Studio's MCP tools</h3><span class="fl"></span>${chip('For a client’s own assistant', 'acc2')}</div><pre style="margin:0;white-space:pre-wrap;font:400 12px/1.6 var(--mono);color:var(--c2)">${esc(JSON.stringify(MCP_TOOLS, null, 2))}</pre></section>
    <div class="acts" style="margin-top:18px"><button class="btn" data-act="reset">${ic('undo')}Reset the demo</button></div>`;
  },
};

export const SCENES = { home, briefs, events, event: room, creative, venues, talent, audience, partners, live, insights, crew, connections };
export { DIRS, PLACES, planFor };
export { evCard, apRow, logRow, stateChip, composer, today, greet, stageName, AG, stCls };
