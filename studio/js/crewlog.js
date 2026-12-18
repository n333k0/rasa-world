// Crew at work, shared by Studio and Studio OS: every agent run, live. Which agent, which model, what it read, what it
// did, how long it took and what it cost, and anything waiting for a person. Tap a run to see its steps; Replay plays
// them back one by one. New runs keep arriving while the feed is open (sample runs, labelled as such by each app).
// Each app gives: who(role) → { name, icon }, model(role) → model name, ev(id) → event name, ic(name) → icon svg,
// and, for a run that waits on a person, open → the button that opens where it waits.

const PRICE = { fast: 1, vision: 3, reasoning: 6 }; // $ per million tokens, blended, for the sample
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// [role, tier, job, trigger, reads, did [[kind, text]], result, seconds, tokens, state]
const SEED = [
  ['ads', 'fast', 'Paced the test-drive campaign · {e1}', 'Every 6 h · pacing check', ['Meta and TikTok results, last 6 h', 'The goal: cost per sign-up under $14'], [['read', 'Cost per sign-up is $11.40, under the goal'], ['spend', 'Proposed +$3K for the LA lookalikes']], 'The +$3K raise waits for your OK.', 9, 38000, 'waiting'],
  ['conductor', 'fast', 'Routed “how are the ads doing?”', 'Ahmad asked in Chat', ['Your question', 'Ads: 3 live campaigns'], [['read', 'Easy question: smart routing picked the fast model'], ['write', 'Answered in Chat']], 'Answered in 2.1 s.', 2, 4100, 'done'],
  ['social', 'fast', 'Drafted 3 replies in the social inbox', 'Every 2 h · comments and DMs', ['12 new comments and DMs', 'Brand voice: Rivian'], [['write', 'Drafted replies to Motor Trend and 2 guests'], ['send', 'Handed 1 ticket question to Ophelia in Tabulah']], '3 replies wait for your OK.', 14, 21000, 'waiting'],
  ['scout', 'fast', 'Read the news for your cities and venues', 'Every 30 min · news watch', ['212 stories: weather, venues, platforms', '18 events, their cities and dates'], [['read', 'Matched every story to the events it could touch'], ['write', 'Flagged 1: heavy rain in the Bay Area, Dec 19 to 21']], 'One story could change an event: rain for {e5}. A rain plan is drafted.', 41, 182000, 'done'],
  ['producer', 'reasoning', 'Checked the run of show · {e1}', 'Fridays 10:00 · run-of-show check', ['Run of show v3, 14 cues', 'Santa Monica Pier contract: sound ends 11 pm', 'Talent riders'], [['read', 'Compared every cue with the venue’s limits'], ['write', 'Moved the last test drives to 10:30']], 'Every cue fits inside the pier’s 11 pm sound limit.', 27, 96000, 'done'],
  ['vision', 'vision', 'Read the venue floor plan · {e3}', 'A file was added to the Brain', ['Floor plan, 6 pages (PDF)'], [['read', 'Counted 2 bars, 4 exits and 380 standing'], ['write', 'Filed it under the event, with the numbers']], 'It fits 300 guests with room for a dance floor.', 18, 64000, 'done'],
  ['promoter', 'reasoning', 'Briefed RASA’s team for a 9:16 teaser cut · {e1}', 'Ahmad asked in Chat', ['The approved key art', 'Channel specs: Stories, Reels, Shorts'], [['write', 'Wrote the brief: length, hook, the date card'], ['send', 'Sent it to RASA’s creative team']], 'The draft lands in Deliveries on Thursday.', 22, 51000, 'done'],
  ['finance', 'reasoning', 'Matched 4 vendor bills to the budget · {e5}', 'Mondays 08:00 · spend digest', ['4 invoices (PDF)', 'The budget lines'], [['read', 'All 4 sit inside their lines'], ['write', 'Logged crew overtime, +$4.2K']], 'Spend is at 93% of plan.', 33, 88000, 'done'],
  ['brain', 'reasoning', 'Answered “what time is the curfew at the pier?”', 'Ahmad asked in Chat', ['Santa Monica Pier contract, page 7'], [['write', 'Answered with the source']], 'Amplified sound ends 11:00 pm.', 4, 12000, 'done'],
  ['finance', 'reasoning', 'Built the close-out numbers · {e6}', 'The event wrapped', ['Tabulah: tickets and check-ins', 'Ad results', 'Guest survey, 1,204 answers'], [['read', 'Results against every goal in the brief'], ['write', 'The close-out pack, 9 charts']], 'The close-out pack is ready to send to the client.', 58, 240000, 'done'],
];
// what keeps arriving while the feed is open
const LIVE = [
  ['social', 'fast', 'Drafted a reply to a new comment', 'A new comment on Instagram', ['The comment', 'Brand voice'], [['write', 'Drafted a reply in the brand’s voice']], 'The reply waits for your OK.', 3, 5200, 'waiting'],
  ['ads', 'fast', 'Checked pacing on 3 campaigns', 'Every 6 h · pacing check', ['Meta, TikTok and Google, last hour'], [['read', 'All 3 on pace, nothing to change']], 'On track. Nothing needs you.', 6, 14000, 'done'],
  ['scout', 'fast', 'Read 18 new stories', 'Every 30 min · news watch', ['18 stories'], [['read', 'None touch your events']], 'Nothing for your events.', 7, 22000, 'done'],
  ['conductor', 'fast', 'Routed “what’s ready for Pier Play?”', 'Someone asked in Chat', ['The question', 'Assets for Pier Play'], [['write', 'Answered with the approved pieces']], 'Answered in 1.8 s.', 2, 3900, 'done'],
  ['producer', 'reasoning', 'Re-checked the call sheet · {e5}', 'The run of show changed', ['Call sheet v4', 'Crew roster, 38 people'], [['read', 'Everyone has a call time'], ['write', 'Updated the call sheet']], 'The call sheet is current. Sending it waits for you.', 11, 30000, 'waiting'],
];
const AGO = ['just now', '2 min ago', '9 min ago', '14 min ago', '26 min ago', '41 min ago', '1 h ago', '2 h ago', '3 h ago', 'Today 08:00'];
const mem = { live: [], filter: 'all', n: 0, open: null };
const fill = (s, ev) => String(s).replace(/\{(e\d+)\}/g, (_, k) => ev(k) || 'the event');
function make(t, c, i, when) {
  const [role, tier, job, trig, reads, did, out, sec, tok, state] = t;
  return { id: (when === 'live' ? 'l' : 's') + i, role, tier, job: fill(job, c.ev), trig, reads: reads.map(x => fill(x, c.ev)), did: did.map(([k, x]) => [k, fill(x, c.ev)]), out: fill(out, c.ev),
    sec, tok, cost: tok / 1e6 * PRICE[tier], state, when: when === 'live' ? 'just now' : AGO[Math.min(i + 1, AGO.length - 1)] };
}
const runs = c => [...mem.live, ...SEED.map((t, i) => make(t, c, i))];
const money = v => v < 1 ? '$' + v.toFixed(2) : '$' + v.toFixed(2);
const secs = s => s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s';
const KIND = { read: 'Read', write: 'Wrote', send: 'Sent', spend: 'Spend' };
let ctx = {};
function row(r, c) {
  const a = c.who(r.role), st = r.state === 'waiting' ? '<span class="cwst wait">Waits for you</span>' : r.state === 'running' ? '<span class="cwst run"><i></i>Running</span>' : '<span class="cwst ok">Done</span>';
  const open = mem.open === r.id;
  return `<div class="cwr${open ? ' open' : ''}${r.state === 'running' ? ' running' : ''}" data-ag="${r.role}" data-id="${r.id}">
  <button type="button" class="cwh" data-cwr="${r.id}" aria-expanded="${open}"><span class="cwi">${c.ic(a.icon || 'crew')}</span><span class="cwt"><b>${esc(a.name)}</b><span>${esc(r.job)}</span><small>${esc(c.model(r.role))} · ${secs(r.sec)} · ${r.tok >= 1000 ? Math.round(r.tok / 1000) + 'K' : r.tok} tokens · ${money(r.cost)} · ${esc(r.when)}</small></span>${st}</button>
  <div class="cwb">${trace(r, c)}</div></div>`;
}
function trace(r, c) {
  const a = c.who(r.role), steps = [['go', 'Started', r.trig], ...r.reads.map(x => ['read', 'Read', x]), ['think', 'Thought', `${c.model(r.role)}, ${r.tok.toLocaleString('en-US')} tokens`], ...r.did.map(([k, x]) => [k, KIND[k] || 'Did', x]), ['out', r.state === 'waiting' ? 'Waiting for you' : 'Result', r.out]];
  return `<ol class="cwsteps">${steps.map(([k, l, x], i) => `<li class="k-${k}" style="--d:${i}"><em>${esc(l)}</em><span>${esc(x)}</span></li>`).join('')}</ol>
  <div class="cwacts"><button type="button" class="btn sm" data-cwrep="${r.id}">${c.ic('play')}Replay the steps</button>${r.state === 'waiting' && c.open ? c.open(r) : ''}<small>${esc(a.name)} worked on its own, inside the limits you set.</small></div>`;
}
// the feed: totals for today, a chip per agent, then every run, newest first
export function crewFeed(c) {
  css(); ctx = c; const list = runs(c), names = [...new Set(list.map(r => c.who(r.role).name))], shown = list.filter(r => mem.filter === 'all' || c.who(r.role).name === mem.filter);
  const cost = list.reduce((s, r) => s + r.cost, 0), wait = list.filter(r => r.state === 'waiting').length, saved = Math.round(list.reduce((s, r) => s + r.tok, 0) / 9000) / 10;
  return `<div class="cwf" data-cwf>
  <div class="cwstats"><div><b>${list.length}</b><small>runs today</small></div><div><b>${saved} h</b><small>of work saved</small></div><div><b>${money(cost)}</b><small>model cost today</small></div><div><b>${wait}</b><small>wait for you</small></div></div>
  <div class="cwchips"><button type="button" class="${mem.filter === 'all' ? 'on' : ''}" data-cwa="all">Every agent</button>${names.map(k => `<button type="button" class="${mem.filter === k ? 'on' : ''}" data-cwa="${esc(k)}">${esc(k)}</button>`).join('')}<span class="cwlive"><i></i>Live</span></div>
  <div class="cwlist">${shown.map(r => row(r, c)).join('')}</div></div>`;
}
const redraw = () => document.querySelectorAll('[data-cwf]').forEach(el => { const w = document.createElement('div'); w.innerHTML = crewFeed(ctx); el.replaceWith(w.firstElementChild); });
function replay(id) {
  const el = document.querySelector(`.cwr[data-id="${id}"]`); if (!el) return; el.classList.add('open'); mem.open = id;
  el.classList.remove('replay'); void el.offsetWidth; el.classList.add('replay');
}
// a new run arrives every few seconds while a feed is on screen: it runs, then lands
let k = 0;
function tick() {
  const el = document.querySelector('[data-cwf]'); if (!el || document.hidden || !ctx.who) return; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const t = LIVE[k++ % LIVE.length], run = make(t, ctx, ++mem.n, 'live'); run.state = 'running'; mem.live.unshift(run); mem.live = mem.live.slice(0, 6); redraw();
  setTimeout(() => { run.state = t[9]; run.when = 'just now'; mem.live.forEach((x, i) => { if (x !== run) x.when = i < 2 ? '1 min ago' : 'a few min ago'; }); redraw(); }, 3200);
}
if (typeof document !== 'undefined') {
  setInterval(tick, 9000);
  document.addEventListener('click', e => {
    const t = e.target; if (!(t instanceof Element)) return;
    const h = t.closest('[data-cwr]'); if (h) { const id = h.dataset.cwr; mem.open = mem.open === id ? null : id; const row = h.closest('.cwr'); document.querySelectorAll('.cwr.open').forEach(x => x !== row && x.classList.remove('open')); row.classList.toggle('open', mem.open === id); h.setAttribute('aria-expanded', mem.open === id); return; }
    const rp = t.closest('[data-cwrep]'); if (rp) { replay(rp.dataset.cwrep); return; }
    const a = t.closest('[data-cwa]'); if (a) { mem.filter = a.dataset.cwa; redraw(); }
  });
}
// the week so far, for the Monday brief: runs, hours saved, model cost, what waited for a person, the busiest agents
export function crewWeek() {
  const tok = SEED.reduce((a, t) => a + t[8], 0), cost = SEED.reduce((a, t) => a + t[8] / 1e6 * PRICE[t[1]], 0);
  return { runs: SEED.length * 21 + 4, hours: Math.round(tok / 9000 * 21 / 10), cost: Math.round(cost * 21 * 100) / 100, waiting: SEED.filter(t => t[9] === 'waiting').length * 9 + 1,
    top: [['ads', 61], ['social', 48], ['scout', 44]] };
}

const CSS = `
.cwf{display:grid;gap:12px}
.cwstats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.cwstats>div{padding:10px 12px;border-radius:12px;background:rgba(var(--w),.05);box-shadow:inset 0 0 0 1px rgba(var(--w),.08);display:grid}
.cwstats b{font-size:20px;font-weight:500;line-height:1.15}.cwstats small{opacity:.62;font-size:11.5px}
.cwchips{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.cwchips button{padding:5px 11px;border-radius:999px;border:0;background:rgba(var(--w),.06);color:inherit;font:inherit;font-size:12px;cursor:pointer}
.cwchips button.on{background:rgba(var(--accr),.22);box-shadow:inset 0 0 0 1px rgba(var(--accr),.55)}
.cwlive{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;opacity:.75}
.cwlive i,.cwst.run i{width:7px;height:7px;border-radius:50%;background:#5ee39a;box-shadow:0 0 0 0 rgba(94,227,154,.6);animation:cwp 1.6s infinite}
@keyframes cwp{70%{box-shadow:0 0 0 7px rgba(94,227,154,0)}100%{box-shadow:0 0 0 0 rgba(94,227,154,0)}}
.cwlist{display:grid;gap:6px}
.cwr{border-radius:14px;background:rgba(var(--w),.04);box-shadow:inset 0 0 0 1px rgba(var(--w),.07);overflow:hidden;transition:background .2s}
.cwr.running{background:rgba(var(--accr),.08);box-shadow:inset 0 0 0 1px rgba(var(--accr),.3);animation:cwin .5s ease-out}
@keyframes cwin{from{opacity:0;transform:translateY(-6px)}}
.cwh{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.cwi{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:rgba(var(--accr),.16);color:var(--acc)}
.cwi svg{width:16px;height:16px}
.cwt{flex:1;min-width:0;display:grid;gap:1px}.cwt b{font-size:12px;font-weight:600;opacity:.8}.cwt span{font-size:13.5px;line-height:1.3}
.cwt small{font-size:11.5px;opacity:.58;line-height:1.35}
.cwst{flex:none;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;white-space:nowrap}
.cwst.ok{background:rgba(94,227,154,.12);color:#8ff0b8}.cwst.wait{background:rgba(255,196,120,.14);color:#ffd39a}.cwst.run{background:rgba(var(--accr),.18)}
[data-theme=light] .cwst.ok{color:#11804a}[data-theme=light] .cwst.wait{color:#9a5a00}
.cwb{display:none;padding:0 12px 12px 54px}
.cwr.open .cwb{display:block}
.cwsteps{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:6px;border-left:1.5px solid rgba(var(--w),.14);padding-left:12px}
.cwsteps li{position:relative;display:grid;grid-template-columns:86px 1fr;gap:8px;font-size:12.5px;line-height:1.35}
.cwsteps li:before{content:"";position:absolute;left:-17px;top:5px;width:8px;height:8px;border-radius:50%;background:rgba(var(--w),.3)}
.cwsteps li.k-out:before{background:var(--acc)}.cwsteps li.k-spend:before,.cwsteps li.k-send:before{background:#ffc478}
.cwsteps em{font-style:normal;opacity:.6}
.cwr.replay .cwsteps li{opacity:0;animation:cws .35s ease-out forwards;animation-delay:calc(var(--d) * .55s)}
.cwr.running .cwsteps li{opacity:0;animation:cws .35s ease-out forwards;animation-delay:calc(var(--d) * .4s)}
@keyframes cws{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:none}}
.cwacts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.cwacts small{opacity:.55;font-size:11.5px}
@media (max-width:759px){.cwstats{grid-template-columns:repeat(2,1fr)}.cwb{padding-left:12px}.cwsteps li{grid-template-columns:70px 1fr}}
`;
export function css() { if (document.getElementById('cw-css')) return; const s = document.createElement('style'); s.id = 'cw-css'; s.textContent = CSS; document.head.appendChild(s); }
