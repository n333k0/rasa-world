// The Conductor: one bar for everything. Ask answers from your data with sources, Build arranges windows,
// Do writes a plan with an action class on every step; read and write steps run, send and spend steps wait in Needs you.
import { S, save, nid, ev, cur, mine, forEv, receipt, esc, ic, money, num, cls, toast, act, A, render, msgs, session, newChat, can, me } from './core.js?v=12';
import { CH, AGENTS } from './data.js?v=12';
import { KINDS, propose, brainAnswer, newsFor, newsLevel } from './kinds.js?v=12';

export const C = { mode: 'ask', plan: null, busy: false };
const has = (t, ...w) => w.some(x => t.includes(x));
const LAYOUT_WORDS = { plan: ['plan board', 'planning', 'plan layout', 'plan view'], produce: ['produce', 'production'], marketing: ['marketing', 'promo board', 'promotion'], showday: ['show day', 'show-day', 'tonight board'], wrap: ['wrap', 'report board', 'post-event'], today: ['today'] };
const KIND_WORDS = { funnel: ['funnel', 'conversion', 'drop off', 'drop-off', 'leak'], sponsors: ['sponsors', 'sponsorships', 'pipeline', 'partners'], finance: ['finance', 'p&l', 'profit', 'margin'], goals: ['goals', 'okrs', 'targets'], calendar: ['calendar', 'schedule'], social: ['social', 'posts'], inbox: ['inbox', 'comments', 'dms', 'messages'], ads: ['ads', 'campaign'], deliveries: ['deliveries', 'review'], creative: ['creative desk', 'brief'], apps: ['apps', 'connections', 'integrations'], agents: ['agents'], brain: ['brain', 'documents', 'docs'], activity: ['activity', 'receipts', 'log'], needs: ['needs you', 'approvals'], budget: ['budget'], run: ['run of show'], venues: ['venues'], talent: ['talent'], sales: ['tabulah', 'sales', 'tickets'], event: ['event'], dashboard: ['dashboard', 'kpis', 'numbers'], settings: ['settings', 'limits', 'themes'] };

function say(html, who = 'crew', agent) {
  const c = session(), m = c.msgs; m.push({ who, html, agent }); if (m.length > 80) m.splice(0, m.length - 80); c.at = Date.now();
  if (who === 'me' && c.title === 'New chat') c.title = html.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, "'").slice(0, 60) || 'Files';
}
const by = a => a ? `<span class="by">${esc(AGENTS.find(x => x.id === a)?.name || a)}</span>` : '';

const fsize = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
export const fchips = fs => fs.length ? `<div class="fchips">${fs.map(f => `<span class="att">${ic('file')}<b>${esc(f.name)}</b><small>${fsize(f.size)}</small></span>`).join('')}</div>` : '';
const RUN = /^\s*(yes|yeah|yep|run( it| the plan)?|go( ahead)?|do it|ok(ay)?|sure|approve( it)?|sounds good)\b/i;

export function ask(q, files = []) {
  q = String(q || '').trim(); if (!q && !files.length) return; const t = ' ' + q.toLowerCase() + ' ', e = cur();
  // “yes, run it”: runs the plan that's on the table
  if (C.plan && q && !files.length && RUN.test(q)) { const id = C.plan.id; say(esc(q), 'me'); runPlan(id); say('Done: the plan ran. Anything that posts, sends or spends is waiting in <b>Needs you</b>.<div class="ca"><button class="btn sm" data-act="tray">Open Needs you</button></div>'); return done(); }
  if (/^(new chat|new conversation|start over)$/i.test(q)) { newChat(); return done(); }
  if (/^(clear|erase|delete) (the |this )?(chat|conversation)$/i.test(q)) { session().msgs.length = 0; session().title = 'New chat'; toast('Chat cleared.'); return done(); }
  say(esc(q) + fchips(files), 'me'); C.plan = null;
  // connections are made by an admin in Apps, never by the crew
  if (/\b(connect|disconnect|link|unlink|log ?in to|sign ?in to|add)\b.*\b(instagram|tiktok|youtube|linkedin|threads|meta|google ads|stripe|slack|notion|shopify|account|app)s?\b/i.test(q)) {
    say(`Apps are connected by an owner or admin in <b>Apps</b>, never by the crew, so nothing can be linked or unlinked from the chat.${can('apps') ? '' : ` Your role (${esc(me().role === 'client' ? 'Client' : 'RASA team')}) can see what’s connected; ask an admin to add one.`}<div class="ca"><button class="btn sm" data-open="apps">Open Apps</button></div>`); return done();
  }
  // files: filed in the Brain, so the crew can answer from them
  if (files.length) {
    S.uploads = S.uploads || [];
    files.forEach(f => S.uploads.unshift({ id: nid('u'), title: f.name, kind: 'Added by you · ' + fsize(f.size), ev: e?.id, text: f.text || `${f.name}: added ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.`, up: true }));
    S.uploads.splice(30); receipt('You', 'write', `Added ${files.length === 1 ? files[0].name : files.length + ' files'} to the Brain`, e?.id);
    const readable = files.filter(f => f.text).length;
    if (!q) { say(`Filed ${files.length === 1 ? `<b>${esc(files[0].name)}</b>` : `<b>${files.length} files</b>`} in the Brain for ${esc(e?.name || 'this event')}.${readable ? ' I can answer from it now: ask me anything in it.' : ' The crew uses it as a reference; text files can be searched right away.'}<div class="ca"><button class="btn sm" data-open="brain">Open the Brain</button></div>`); return done(); }
  }
  // the news: what Scout found that could change an event
  if (/\b(news|headlines?|what'?s happening|anything i should know)\b/.test(t)) {
    window.__os.openWin('news'); const hot = newsFor();
    say(`${by('scout')}${hot.length ? `${hot.length} ${hot.length === 1 ? 'story' : 'stories'} could change an event:<ul>${hot.slice(0, 3).map(x => `<li><b>${esc(newsLevel(x.score)[0])}:</b> ${esc(x.title)}. <small>${esc(x.why)}</small></li>`).join('')}</ul>I opened <b>News</b>; the rest is under Everything.<div class="ca">${hot.slice(0, 2).map(x => `<button class="btn sm" data-q="${esc(x.q)}">${esc(x.q)}</button>`).join('')}</div>` : 'Nothing in the news changes an event right now. I opened <b>News</b> with everything Scout read.'}`);
    return done();
  }
  // which model runs what: answered here, changed only in Settings
  if (/\b(models?|llm|which ai|orchestrat)/.test(t)) {
    const r = S.route, n = id => esc(S.models.find(m => m.id === id)?.name || id);
    say(`The Conductor runs on <b>${n(r.conductor)}</b> and hands each ask to an agent. Plans and documents use <b>${n(r.brain)}</b>, quick replies <b>${n(r.social)}</b>, photos and files <b>${n(r.vision)}</b>; the voice is <b>${n(r.voice)}</b> and listening is <b>${n(r.ears)}</b>. ${S.smart ? 'Smart routing is on.' : ''} You add models and change the routing in Settings, Models${can('apps') ? '' : ' (adding a model needs an owner or admin)'}.<div class="ca"><button class="btn sm" data-act="open-models">Open Models</button></div>`);
    return done();
  }
  // the guide: where to start, what's next
  if (/(guide|how does (this|it) work|where do i start|what'?s next|next step|walk me through|show me how|^ help $| help me )/.test(t)) {
    window.__os.openWin('guide');
    const b = S.briefs.find(x => x.ev === e?.id && x.state !== 'delivered'), rv = S.deliveries.find(d => d.ev === e?.id && d.state === 'review');
    const nx = b ? ['Get the draft back', `The ${esc(b.type.toLowerCase())} brief is with RASA’s team.`, 'Deliver the draft (demo)'] : rv ? ['Approve the draft', `${esc(rv.title)} is waiting in Deliveries.`, null] : ['Brief RASA’s creative team', 'Say what you need, for example a teaser video.', 'Make a teaser video for the launch'];
    say(`I opened the <b>Demo guide</b>: the whole loop in ten steps.<br>Next on ${esc(e?.name || 'this event')}: <b>${nx[0]}</b>. ${nx[1]}${nx[2] ? `<div class="ca"><button class="btn sm" data-q="${esc(nx[2])}">${esc(nx[2])}</button></div>` : `<div class="ca"><button class="btn sm" data-open="deliveries">Open Deliveries</button></div>`}`);
    return done();
  }
  // demo: play RASA's side for the latest brief
  if (has(t, 'deliver', 'draft back', 'play rasa', 'rasa’s delivery', "rasa's delivery")) {
    const b = S.briefs.find(x => x.ev === e?.id && x.state !== 'delivered');
    if (!b) { say('No brief is waiting on RASA’s team for this event. Brief one first, for example: “Make a teaser video for the launch”.'); return done(); }
    A['b-deliver']({ dataset: { id: b.id } });
    say(`${by('promoter')}Demo: RASA’s team delivered the ${esc(b.type.toLowerCase())}. In the live product they do this; you get a notification. It’s in <b>Deliveries</b> to approve or send back.<div class="ca"><button class="btn sm" data-open="deliveries">Open Deliveries</button></div>`);
    return done();
  }
  // making creative: never generated here, always briefed to RASA's team
  if (has(t, 'make', 'create', 'design', 'generate', 'edit', 'shoot', 'film', 'cut ') && has(t, 'video', 'reel', 'poster', 'key art', 'creative', 'graphic', 'photo', 'website', ' site', 'content', 'thumbnail', 'story', 'stories', 'carousel', 'aftermovie', 'teaser')) {
    const type = has(t, 'site', 'website') ? 'Event site' : has(t, 'poster', 'key art', 'graphic') ? 'Key art' : has(t, 'story', 'stories') ? 'Story set' : has(t, 'carousel') ? 'Carousel' : has(t, 'photo', 'shoot') ? 'Photo and video crew' : 'Reel or video';
    return plan('promoter', `RASA’s creative team makes that. I’ll write the brief and send it to them; you approve what comes back.`, [
      ['write', 'Write the brief', `${type} for ${e.name}: “${q}”`], ['write', 'Send it to RASA’s creative team', 'First draft in 3 working days'], ['read', 'Track it in Deliveries', 'You approve or ask for changes there. In the demo, say “deliver the draft” to play RASA’s side'],
    ], () => { S.briefs.unshift({ id: nid('b'), ev: e.id, type, what: q, state: 'with' }); receipt('Promoter', 'write', `Briefed RASA’s creative team: ${type} for ${e.name}`, e.id); return ['creative', 'deliveries']; });
  }
  // guests, tickets and guest messaging belong to Tabulah
  if (has(t, 'ticket price', 'presale', 'pre-sale', 'guest list', 'text blast', 'sms', 'email blast', 'newsletter', 'invite', 'rsvp', 'refund', 'waitlist', 'loyalty', 'check-in', 'check in')) {
    say(`${by('ophelia')}That’s Tabulah’s side: guests, tickets, invites and messages to guests are handled by <b>Ophelia</b> in Tabulah, so nothing like that is sent from Studio. I can brief the creative it needs to RASA’s team, or post about it on your channels.<div class="ca"><a class="btn sm" href="../final/pages/tabulah.html" target="_blank" rel="noopener">${ic('ticket')}Open Tabulah</a><button class="btn sm" data-q="Post about ${esc(e.name)} this week">Post about it</button></div>`, 'crew'); return done();
  }
  // posting
  if (has(t, 'post', 'schedule', 'publish', 'share on', 'put it on') && !has(t, 'post-event')) {
    const ok = forEv(S.deliveries).filter(d => d.state === 'approved'); if (!ok.length) { say(`${by('social')}There’s no approved asset for ${esc(e.name)} yet. Review what RASA delivered first, or brief something new.<div class="ca"><button class="btn sm" data-open="deliveries">Open Deliveries</button><button class="btn sm" data-open="creative">Brief RASA</button></div>`); return done(); }
    const d = ok[0], chans = ['ig', 'tt', 'li'].filter(c => S.apps[c] === 'live' && (c !== 'li' || has(t, 'linkedin'))), when = has(t, 'now') ? 'now' : 'Thursday 6:00 pm';
    const cap = `${e.name}. ${new Date(e.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, ${e.city}.`;
    return plan('social', `Here’s the post. It goes out only after you approve it in Needs you.`, [
      ['read', 'Use the approved asset', `${d.title} (${d.kind})`], ['write', 'Draft the caption', `“${cap}”`], ['send', `Post on ${chans.map(c => CH[c][0]).join(' and ')}`, when === 'now' ? 'Right after approval' : when],
    ], () => { const p = { id: nid('p'), ev: e.id, ch: chans, asset: d.id, caption: cap, at: '2026-12-17T18:00', state: 'draft' }; S.posts.unshift(p); propose({ cls: 'send', ev: e.id, agent: 'social', title: 'Post: ' + d.title, payload: [['Channels', chans.map(c => CH[c][0]).join(', ')], ['When', when], ['Caption', cap], ['Asset', d.title + ' v' + d.v + ', approved']], link: p.id, exp: 'in 1 day' }); return ['needs', 'social']; });
  }
  // ad budgets
  if (has(t, 'raise', 'increase', 'boost', 'more budget', 'add budget', 'scale')) {
    const c = forEv(S.campaigns).filter(x => x.state === 'live').sort((a, b) => (a.cpa || 99) - (b.cpa || 99))[0]; if (!c) { say(`${by('ads')}No live campaign for ${esc(e.name)} to raise.`); return done(); }
    const amt = (q.match(/\$?\s?(\d+)\s?k/i) ? +q.match(/\$?\s?(\d+)\s?k/i)[1] * 1000 : 0) || 3000;
    return plan('ads', `The best performer is ${esc(c.name)} at $${c.cpa} per result. Raising it spends money, so it waits for you.`, [
      ['read', 'Check pacing', `${money(c.spent)} of ${money(c.budget)} spent`], ['spend', `Raise the budget by ${money(amt)}`, `${money(c.budget)} → ${money(c.budget + amt)}`],
    ], () => { propose({ cls: 'spend', ev: e.id, agent: 'ads', title: 'Raise ' + c.name, payload: [['Campaign', c.name], ['Change', money(c.budget) + ' → ' + money(c.budget + amt)], ['Why', `Lowest cost per result for this event ($${c.cpa})`]], cost: amt, link: c.id }); return ['needs', 'ads']; });
  }
  if (has(t, 'pause')) {
    const c = forEv(S.campaigns).filter(x => x.state === 'live').sort((a, b) => (b.cpa || 0) - (a.cpa || 0))[0]; if (!c) { say(`${by('ads')}Nothing live to pause for ${esc(e.name)}.`); return done(); }
    return plan('ads', `${esc(c.name)} has the highest cost per result ($${c.cpa}). Pausing it saves money, so it runs right away.`, [['write', 'Pause ' + c.name, 'Resume any time from Ads']], () => { c.state = 'paused'; receipt('Ads', 'write', 'Paused ' + c.name, e.id); return ['ads']; });
  }
  if (has(t, 'reply', 'answer the comments', 'respond')) {
    const ms = mine(S.inbox).filter(m => m.state === 'new' && !m.guest && !/ticket|refund|email|order/i.test(m.text)).slice(0, 3);
    if (!ms.length) { say(`${by('social')}No comments waiting for a reply.`); return done(); }
    return plan('social', `I drafted ${ms.length} replies. They’re sent only after you approve them.`, ms.map(m => ['send', `Reply to ${m.who}`, `on ${CH[m.ch]?.[0] || m.ch}`]), () => { ms.forEach(m => propose({ cls: 'send', ev: m.ev, agent: 'social', title: 'Reply to ' + m.who, payload: [['To', m.who], ['Reply', 'Thank you. See you there.'], ['Channel', CH[m.ch]?.[0] || m.ch]], link: m.id, exp: 'in 6 hours' })); return ['needs', 'inbox']; });
  }
  // build: layouts and windows
  for (const [k, ws] of Object.entries(LAYOUT_WORDS)) if (ws.some(w => t.includes(w)) && has(t, 'board', 'layout', 'set up', 'setup', 'build', 'arrange', 'view', 'show me', 'open')) { window.__os.layout(k); say(`Arranged the <b>${esc(window.__os.LAYOUTS[k].name)}</b> layout for ${esc(e.name)}.`, 'crew'); C.mode = 'build'; return done(); }
  if (has(t, 'open', 'show', 'bring up', 'go to')) for (const [k, ws] of Object.entries(KIND_WORDS)) if (ws.some(w => t.includes(w))) { window.__os.openWin(k); say(`Opened <b>${esc(KINDS[k].t)}</b>.`); C.mode = 'build'; return done(); }
  // ask
  if (has(t, 'need me', 'needs me', 'approve', 'approval', 'waiting on me', 'needs you')) {
    const n = mine(S.needs).filter(x => !x.state || x.state === 'open');
    say(n.length ? `${n.length} need${n.length === 1 ? 's' : ''} you:<ul>${n.map(x => `<li>${cls(x.cls)} ${esc(x.title)}${x.cost ? ' · ' + money(x.cost) : ''}</li>`).join('')}</ul><div class="ca"><button class="btn sm" data-act="tray">Open Needs you</button></div>` : 'Nothing needs you right now.'); return done();
  }
  if (has(t, 'tickets', 'sold', 'sales', 'revenue')) { say(`${esc(e.name)}: ${e.sold != null ? `<b>${num(e.sold)}</b> tickets sold on Tabulah.` : 'no ticket sales: this one is by invitation, and RSVPs live in Tabulah.'} <span class="smp">Sample data</span><div class="ca"><button class="btn sm" data-open="sales">Open On Tabulah</button></div>`); return done(); }
  if (has(t, 'budget', 'spent', 'spend', 'pacing', 'cost')) { const cs = forEv(S.campaigns); say(`${esc(e.name)}: ${e.budget ? `${money(e.spent)} of ${money(e.budget)} spent overall.` : 'no budget set yet.'}${cs.length ? ` Ads: ${money(cs.reduce((n, c) => n + c.spent, 0))} of ${money(cs.reduce((n, c) => n + c.budget, 0))}, best cost per result $${Math.min(...cs.filter(c => c.cpa).map(c => c.cpa))}.` : ''} This month: ${money(S.gate.month)} of your ${money(S.gate.cap)} ad cap.<div class="ca"><button class="btn sm" data-open="ads">Open Ads</button><button class="btn sm" data-open="budget">Open Budget</button></div>`); return done(); }
  const b = brainAnswer(q);
  if (b.cites.length) { say(`${esc(b.text)}<div class="cites">${b.cites.map((d, i) => `<span class="cite">[${i + 1}] ${esc(d.title)}</span>`).join('')}</div>`, 'crew'); return done(); }
  say(`I can post approved assets, brief RASA’s creative team, run ad budgets, reply to comments, arrange windows and answer from your documents. Try one:<div class="ca">${['Post the carousel tomorrow', 'What needs me?', 'Raise the best ad by $3K', 'Set up the marketing board', 'What time is the curfew?'].map(s => `<button class="btn sm" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`);
  return done();
}
function done() { save(); render(); window.__os?.showAnswer(); }
function plan(agent, intro, steps, run) {
  C.mode = 'do'; C.plan = { id: nid('pl'), agent, steps, run, state: 'ready' };
  const cost = steps.reduce((n, s) => n + (s[0] === 'spend' ? +(s[2].match(/\$([\d.,]+)K?/) ? 0 : 0) : 0), 0);
  say(`${by(agent)}${esc(intro)}<div class="plan" data-plan="${C.plan.id}"><ol>${steps.map(([c, l, d]) => `<li>${cls(c)}<span><b>${esc(l)}</b><small>${esc(d)}</small></span></li>`).join('')}</ol><div class="row"><span class="muted sm fl">${steps.some(s => s[0] === 'send' || s[0] === 'spend') ? 'Send and spend steps wait for your approval.' : 'Runs right away.'}</span><button class="btn sm pri" data-act="plan-run" data-id="${C.plan.id}">${ic('play')}Run plan</button></div></div>`, 'crew', agent);
  void cost; return done();
}
export function runPlan(id, el) {
  if (!C.plan || C.plan.id !== id) { toast('That plan already ran.'); return false; }
  const open = C.plan.run() || []; C.plan = null; el?.closest?.('.plan')?.classList.add('ran');
  const m = [...msgs()].reverse().find(x => x.html.includes(`data-plan="${id}"`)); if (m) m.html = m.html.replace('class="plan"', 'class="plan ran"').replace(/<button class="btn sm pri" data-act="plan-run"[^]*?<\/button>/, '<span class="chip good"><i></i>Ran</span>');
  save(); open.forEach(k => window.__os.openWin(k, true)); render(); toast('Plan ran. Anything that sends or spends is waiting in Needs you.'); return true;
}
act('plan-run', el => runPlan(el.dataset.id, el));
