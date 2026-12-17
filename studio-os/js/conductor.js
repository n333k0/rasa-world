// The Conductor: one bar for everything. Ask answers from your data with sources, Build arranges windows,
// Do writes a plan with an action class on every step; read and write steps run, send and spend steps wait in Needs you.
import { S, save, nid, ev, cur, evs, daysTo, mine, forEv, receipt, esc, ic, money, num, cls, toast, act, A, render, msgs, session, newChat, can, me } from './core.js?v=14';
import { CH, AGENTS, NEWS } from './data.js?v=14';
import { KINDS, propose, brainAnswer, newsFor, newsLevel } from './kinds.js?v=14';
import { smallTalk } from '../../studio/js/talk.js?v=24';

export const C = { mode: 'ask', plan: null, busy: false, offer: null };
const has = (t, ...w) => w.some(x => t.includes(x));
const LAYOUT_WORDS = { plan: ['plan board', 'planning', 'plan layout', 'plan view'], produce: ['produce', 'production'], marketing: ['marketing', 'promo board', 'promotion'], showday: ['show day', 'show-day', 'tonight board'], wrap: ['wrap', 'report board', 'post-event'], today: ['today'] };
const KIND_WORDS = { assets: ['assets', 'asset library', 'my pieces', 'approved pieces', 'cuts', 'adaptations'], events: ['all events', 'events list', 'my events', 'every event'], tasks: ['work board', 'board', 'tasks', 'to do', 'todo'], team: ['team', 'people', 'org'], reports: ['report', 'recap'], playbooks: ['playbook', 'workflow'], audience: ['audience', 'personas', 'segments', 'who comes'], timeline: ['timeline', 'roadmap'], usage: ['ai usage', 'usage', 'tokens'], funnel: ['funnel', 'conversion', 'drop off', 'drop-off', 'leak'], sponsors: ['sponsors', 'sponsorships', 'pipeline', 'partners'], finance: ['finance', 'p&l', 'profit', 'margin'], goals: ['goals', 'okrs', 'targets'], calendar: ['calendar', 'schedule'], social: ['social', 'posts'], inbox: ['inbox', 'comments', 'dms', 'messages'], ads: ['ads', 'campaign'], deliveries: ['deliveries', 'review'], creative: ['creative desk', 'brief'], apps: ['apps', 'connections', 'integrations'], agents: ['agents'], brain: ['brain', 'documents', 'docs'], activity: ['activity', 'receipts', 'log'], needs: ['needs you', 'approvals'], budget: ['budget'], run: ['run of show'], venues: ['venues'], talent: ['talent'], sales: ['tabulah', 'sales', 'tickets'], event: ['event'], dashboard: ['dashboard', 'kpis', 'numbers'], settings: ['settings', 'limits', 'themes'] };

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
  if (C.plan && q && !files.length && RUN.test(q)) { const id = C.plan.id, after = C.plan.after, gated = C.plan.steps.some(x => x[0] === 'send' || x[0] === 'spend'), n0 = S.needs.length; say(esc(q), 'me'); runPlan(id); const added = S.needs.length - n0;
    say(after ? after : gated ? `Done. ${added > 1 ? `${added} steps are` : 'The step that sends or spends is'} waiting in <b>Needs you</b>; nothing goes out until you approve.<div class="ca"><button class="btn sm" data-act="tray">Open Needs you</button></div>` : 'Done: every step ran, and nothing needed your approval. It’s logged in <b>Activity</b>.<div class="ca"><button class="btn sm" data-open="activity">Open Activity</button></div>'); return done(); }
  // “yes” to a question the crew just asked (“Want to go through them?”) does that thing
  if (C.offer && !files.length && /^(ok(ay)?|alright|all right|sure|yes|yeah|yep|please|go ahead|go on|do it|let'?s do it|sounds good)( please)?[.!]*$/i.test(q)) { const o = C.offer; C.offer = null; return ask(o); }
  if (/^(new chat|new conversation|start over)$/i.test(q)) { newChat(); return done(); }
  if (/^(clear|erase|delete) (the |this )?(chat|conversation)$/i.test(q)) { session().msgs.length = 0; session().title = 'New chat'; toast('Chat cleared.'); return done(); }
  say(esc(q) + fchips(files), 'me'); C.plan = null; C.offer = null;
  // small talk gets a person's answer, and a nudge toward what's actually waiting
  if (!files.length) { const n = mine(S.needs).filter(x => !x.state || x.state === 'open'), rv = forEv(S.deliveries).find(d => d.state === 'review');
    const next = n.length ? `${n.length} thing${n.length === 1 ? '' : 's'} need${n.length === 1 ? 's' : ''} you. Want to go through ${n.length === 1 ? 'it' : 'them'}?` : rv ? `${rv.title} is waiting for your review. Want to see it?` : '';
    const st = smallTalk(q, { ev: e?.name, next });
    if (st) { if (next && st.includes(next)) C.offer = n.length ? 'What needs me?' : 'Open deliveries'; say(esc(st)); return done(); } }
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
  // a news story's follow-up (“Ask the crew” on a story)
  const nq = x => x.toLowerCase().replace(/[–—-]/g, '-').replace(/[’']/g, "'").replace(/[^a-z0-9' -]/g, '').trim(), story = NEWS.find(x => nq(x.q) === nq(q));
  if (story) return followUp(story);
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
    ], () => { S.briefs.unshift({ id: nid('b'), ev: e.id, type, what: q, state: 'with' }); receipt('Promoter', 'write', `Briefed RASA’s creative team: ${type} for ${e.name}`, e.id); return ['creative', 'deliveries']; },
      `Done. The brief is with RASA’s creative team, and the first draft lands in <b>Deliveries</b> in about 3 working days. In the demo, say “deliver the draft” to play their side.<div class="ca"><button class="btn sm" data-q="Deliver the draft">Deliver the draft</button><button class="btn sm" data-open="creative">Open the Creative desk</button></div>`);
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
  // how an event is doing: the numbers, what's ready, what's waiting, and the next move
  if (/\b(how('?s| is| are)\b.*\b(going|tracking|doing|looking|shaping up)|status|where (are|do) we stand|catch me up|update me|update on|brief me on|state of)\b/.test(t) && !has(t, ' ads', ' ad ', 'campaign')) {
    const x = evMatch(t) || e, d = daysTo(x.date), ok = S.deliveries.filter(a => a.ev === x.id && a.state === 'approved'), rv = S.deliveries.filter(a => a.ev === x.id && a.state === 'review'),
      ps = S.posts.filter(p => p.ev === x.id && p.state === 'scheduled'), nd = mine(S.needs).filter(n => n.ev === x.id && (!n.state || n.state === 'open')), o = x.outcome, cs = S.campaigns.filter(c => c.ev === x.id && c.state === 'live');
    const when = x.stage === 'done' ? 'wrapped' : x.stage === 'live' ? 'live tonight' : d > 0 ? `${d} day${d === 1 ? '' : 's'} out` : 'today';
    const pace = o && o.target ? Math.round(o.now / o.target * 100) : null;
    const next = nd.length ? `${nd.length} thing${nd.length === 1 ? '' : 's'} need${nd.length === 1 ? 's' : ''} you first` : rv.length ? `${rv[0].title} is waiting for your review` : !ps.length && ok.length ? 'nothing is scheduled yet: I can post an approved piece' : 'nothing is blocked';
    say(`${by('producer')}<b>${esc(x.name)}</b>, ${esc(x.city || '')}: ${when}, in the ${esc(x.stage)} stage.<ul>${o ? `<li>${esc(o.label)}: ${o.now ? `<b>${num(o.now)}</b> of ${num(o.target)}${pace != null && x.stage !== 'done' ? ` (${pace}%)` : ''}` : `goal ${num(o.target)}, counted from the first invites`}</li>` : ''}${x.budget ? `<li>Budget: ${x.spent ? `${money(x.spent)} of ${money(x.budget)} spent` : `${money(x.budget)}, nothing spent yet`}</li>` : ''}<li>${ok.length} asset${ok.length === 1 ? '' : 's'} ready${rv.length ? `, ${rv.length} in review` : ''}; ${ps.length} post${ps.length === 1 ? '' : 's'} scheduled${cs.length ? `; ${cs.length} ad${cs.length === 1 ? '' : 's'} live` : ''}</li></ul>Next: ${esc(next)}.<div class="ca">${nd.length ? '<button class="btn sm" data-act="tray">Open Needs you</button>' : ''}${x.id !== e?.id ? `<button class="btn sm" data-ev="${x.id}">Open the event</button>` : '<button class="btn sm" data-open="event">Open the event</button>'}</div>`);
    if (nd.length) C.offer = 'What needs me?'; return done();
  }
  // how the ads are doing: live campaigns, best and worst, with the two obvious moves
  if (has(t, ' ads', ' ad ', 'campaign') && /\b(how|doing|perform|pacing|going|working|best|worst|status)\b/.test(t)) {
    const x = evMatch(t) || e, cs = S.campaigns.filter(c => c.ev === x.id && c.state === 'live' && c.cpa).sort((a, b) => a.cpa - b.cpa);
    if (!cs.length) { say(`${by('ads')}No ads are live for ${esc(x.name)}.<div class="ca"><button class="btn sm" data-open="ads">Open Ads</button></div>`); return done(); }
    const sp = cs.reduce((n, c) => n + c.spent, 0), bu = cs.reduce((n, c) => n + c.budget, 0), b = cs[0], w = cs[cs.length - 1];
    say(`${by('ads')}${cs.length} ad${cs.length === 1 ? '' : 's'} live for ${esc(x.name)}: ${money(sp)} of ${money(bu)} spent.<ul>${cs.slice(0, 4).map(c => `<li>${esc(c.name)}: <b>$${c.cpa}</b> per result, ${money(c.spent)} of ${money(c.budget)}</li>`).join('')}</ul>${cs.length > 1 ? `${esc(b.name)} is the most efficient; ${esc(w.name)} costs ${Math.round(w.cpa / b.cpa * 10) / 10}× as much per result.` : ''}<div class="ca"><button class="btn sm" data-q="Raise the best ad by $3K">Raise the best by $3K</button>${cs.length > 1 ? '<button class="btn sm" data-q="Pause the worst ad">Pause the worst</button>' : ''}<button class="btn sm" data-open="ads">Open Ads</button></div>`);
    return done();
  }
  // what's ready to use: approved pieces and their cuts
  if (/\b(assets?|pieces|cuts|creative)\b/.test(t) && /\b(ready|approved|have|got|which|what)\b/.test(t) && !has(t, 'make', 'create', 'brief')) {
    const x = evMatch(t) || e, ok = S.deliveries.filter(a => a.ev === x.id && a.state === 'approved'), rv = S.deliveries.filter(a => a.ev === x.id && a.state === 'review');
    say(`${by('promoter')}${ok.length ? `${ok.length} piece${ok.length === 1 ? '' : 's'} ready for ${esc(x.name)}:<ul>${ok.slice(0, 5).map(a => `<li>${esc(a.title)}${a.kind && !a.title.toLowerCase().includes(a.kind.toLowerCase()) ? ` <small>${esc(a.kind)}</small>` : ''}</li>`).join('')}</ul>` : `Nothing approved yet for ${esc(x.name)}.`}${rv.length ? ` ${rv.length} more ${rv.length === 1 ? 'is' : 'are'} waiting for your review.` : ''} Each one comes cut for Stories, the feed and YouTube.<div class="ca"><button class="btn sm" data-open="assets">Open Assets</button>${ok.length ? `<button class="btn sm" data-q="Post the ${esc((ok[0].kind || 'asset').toLowerCase())} tomorrow">Post one tomorrow</button>` : ''}</div>`);
    return done();
  }
  // ask
  if (has(t, 'need me', 'needs me', 'approve', 'approval', 'waiting on me', 'needs you')) {
    const n = mine(S.needs).filter(x => !x.state || x.state === 'open');
    say(n.length ? `${n.length} need${n.length === 1 ? 's' : ''} you:<ul>${n.map(x => `<li>${cls(x.cls)} ${esc(x.title)}${x.cost ? ' · ' + money(x.cost) : ''}</li>`).join('')}</ul><div class="ca"><button class="btn sm" data-act="tray">Open Needs you</button></div>` : 'Nothing needs you right now.'); return done();
  }
  if (has(t, 'tickets', 'sold', 'sales', 'revenue')) { say(`${esc(e.name)}: ${e.sold != null ? `<b>${num(e.sold)}</b> tickets sold on Tabulah.` : 'no ticket sales: this one is by invitation, and RSVPs live in Tabulah.'} <span class="smp">Sample data</span><div class="ca"><button class="btn sm" data-open="sales">Open On Tabulah</button></div>`); return done(); }
  if (has(t, 'budget', 'spent', 'spend', 'pacing', 'cost')) { const cs = forEv(S.campaigns); say(`${esc(e.name)}: ${e.budget ? `${money(e.spent)} of ${money(e.budget)} spent overall.` : 'no budget set yet.'}${cs.length ? ` Ads: ${money(cs.reduce((n, c) => n + c.spent, 0))} of ${money(cs.reduce((n, c) => n + c.budget, 0))}, best cost per result $${Math.min(...cs.filter(c => c.cpa).map(c => c.cpa))}.` : ''} This month: ${money(S.gate.month)} of your ${money(S.gate.cap)} ad cap.<div class="ca"><button class="btn sm" data-open="ads">Open Ads</button><button class="btn sm" data-open="budget">Open Budget</button></div>`); return done(); }
  const b = brainAnswer(q);
  if (b.cites.length) { say(`${esc(b.text)}<div class="cites">${b.cites.map((d, i) => `<span class="cite">[${i + 1}] ${esc(d.title)}</span>`).join('')}</div>`, 'crew'); return done(); }
  say(`I’m not sure what to do with that yet. I can post approved pieces, brief RASA’s creative team, move ad budgets, reply to comments, open any window and answer from your documents. Try one:<div class="ca">${['Post the carousel tomorrow', 'What needs me?', 'Raise the best ad by $3K', 'Set up the marketing board', 'What time is the curfew?'].map(s => `<button class="btn sm" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`);
  return done();
}
// what the crew does with each news story, from the event's own data
function followUp(n) {
  const x = n.ev ? ev(n.ev) : cur(), short = (x?.name || '').split(':')[0];
  if (n.id === 'nw1') return plan('producer', `Three nights of rain on an outdoor walk. Here’s the plan: cover goes up, the route moves under it, and guests hear before they pack.`, [
    ['read', 'Check the forecast hour by hour', 'Heaviest 6 to 11 pm on Dec 19 and 20; showers on Dec 21'], ['write', 'Move the walk under cover', 'Clear-span tent on the plaza; the route shortens to the covered arcade'],
    ['write', 'Update the run of show', 'Doors 30 minutes earlier; the outdoor finale moves to the main hall'], ['spend', 'Book the rain tent', '$8.4K from the contingency line, held until Dec 18'],
    ['write', 'Hand the guest message to Ophelia', 'She sends “the walk is covered, bring a coat” from Tabulah, where the guest list lives'],
  ], () => { propose({ cls: 'spend', ev: x.id, agent: 'producer', title: 'Book the rain tent for ' + short, payload: [['What', 'Clear-span tent, plaza, Dec 19–21'], ['From', 'Contingency line'], ['Why', 'Heavy rain on all three nights']], cost: 8400, exp: 'Dec 18' }); receipt('Producer', 'write', `Rain plan for ${short}: walk under cover, doors 30 minutes earlier`, x.id); return ['run', 'needs']; });
  if (n.id === 'nw2') return plan('producer', `At 10 pm, ${short} loses its last 30 minutes: the headline set runs 9:45 to 10:30. Moving the night up half an hour keeps it whole.`, [
    ['read', 'Check the run of show', 'Headline set 9:45 to 10:30 pm; amplified sound after 10 would be cut'], ['write', 'Move the reveal and the set 30 minutes earlier', 'Reveal 7:30 pm, headline set 9:15 to 10:00 pm'],
    ['send', 'Send the new set time to the artist’s team', 'Same length, earlier start'],
  ], () => { propose({ cls: 'send', ev: x.id, agent: 'producer', title: 'New set time for the headline act', payload: [['To', 'The artist’s management'], ['Change', '9:45 → 9:15 pm, same 45 minutes'], ['Why', 'Santa Monica may move the sound limit to 10 pm']], exp: 'in 3 days' }); receipt('Producer', 'write', `Moved ${short}’s reveal and headline set 30 minutes earlier`, x.id); return ['run', 'needs']; });
  if (n.id === 'nw3') { const cs = S.campaigns.filter(c => /lookalike|alumni|last nights/i.test(c.name) && c.state === 'live');
    say(`${by('ads')}${cs.length} live campaign${cs.length === 1 ? '' : 's'} lean on lookalike audiences:<ul>${cs.map(c => `<li>${esc(c.name)}: $${c.cpa} per result, ${money(c.budget - c.spent)} left</li>`).join('')}</ul>From January those audiences get narrower, so expect cost per result to climb. My suggestion: move a third of each budget to interest and retargeting audiences now, while there’s still time to compare. Nothing changes until you approve it.<div class="ca"><button class="btn sm" data-open="ads">Open Ads</button></div>`);
    return done(); }
  if (n.id === 'nw4') return plan('promoter', `Yes, by a week. The rival preview has the same guest profile, and the first invitation usually wins the evening.`, [
    ['read', 'Compare the guest profiles', 'Same Beverly Hills collectors, same week'], ['write', 'Hand the earlier date to Ophelia', 'Invitations on Jan 8 instead of Jan 15, sent from Tabulah'],
    ['send', 'Move the save-the-date post up', 'Instagram and LinkedIn, Jan 8 at 9 am'],
  ], () => { propose({ cls: 'send', ev: x.id, agent: 'social', title: 'Save-the-date post, moved to Jan 8', payload: [['Channels', 'Instagram, LinkedIn'], ['When', 'Jan 8, 9:00 am'], ['Why', 'A rival preview books the same week']], exp: 'in 5 days' }); receipt('Promoter', 'write', `Asked Ophelia to send the ${short} invitations on Jan 8`, x.id); return ['social', 'needs']; });
  if (n.id === 'nw5') return plan('producer', `The new rules run to March 16, so they cover ${short} on March 14. Here’s what changes:`, [
    ['read', 'Read the extended rules', 'Earlier limits on amplified sound, more security on Ocean Drive'], ['read', 'Check the permits on file', 'Sound until midnight, no street closure'],
    ['write', 'List what changes', 'Sound ends 11 pm; four more guards; valet off Ocean Drive'], ['write', 'Put it on the Work board', 'Permit update for the producer, due Jan 10'],
  ], () => { S.tasks = S.tasks || []; S.tasks.unshift({ id: nid('t'), ev: x.id, t: `Update the ${short} permits for the spring-break rules`, st: 0, who: me().id, due: 'Jan 10' }); receipt('Producer', 'write', `Checked ${short}’s permits against the spring-break rules`, x.id); return ['tasks']; });
  if (n.id === 'nw6') { const o = x.outcome || {}, pace = o.target ? Math.round(o.now / o.target * 100) : 0;
    say(`${by('ads')}${esc(short)} has ${num(o.now || 0)} of ${num(o.target || 0)} ${esc((o.label || 'tickets').toLowerCase())}: ${pace}% of the goal, six months out. Last year’s edition was near 50% at this point, so pace is ahead. <span class="smp">Sample data</span><br>The two festivals land a week either side; the risk is the last 20%, after the lineup drop. Keep the presale campaign on and hold the lineup-drop budget until the festival lineups are out.<div class="ca"><button class="btn sm" data-open="sales">Open On Tabulah</button><button class="btn sm" data-open="ads">Open Ads</button></div>`);
    return done(); }
  if (n.id === 'nw7') { receipt('Promoter', 'write', 'Added “brands plan bigger experiential budgets for 2027” to the sponsor deck talking points');
    say(`${by('promoter')}Added to the sponsor deck talking points, under “Why now”, with the source. It’s a strong opener for the Pier Play partner calls.<div class="ca"><button class="btn sm" data-open="sponsors">Open Sponsors</button></div>`); return done(); }
  if (n.id === 'nw8') return plan('promoter', `Worth a test. I’ll brief a story set with the RSVP sticker to RASA’s creative team; you approve what comes back.`, [
    ['write', 'Write the brief', `Story set for ${short}: three frames, the RSVP sticker on the last`], ['write', 'Send it to RASA’s creative team', 'First draft in 2 working days'], ['read', 'Track it in Deliveries', 'You approve or ask for changes there'],
  ], () => { S.briefs.unshift({ id: nid('b'), ev: x.id, type: 'Story set', what: 'TikTok story set with the RSVP sticker', state: 'with' }); receipt('Promoter', 'write', `Briefed RASA’s creative team: TikTok story set for ${short}`, x.id); return ['creative', 'deliveries']; },
    `Done. The story-set brief is with RASA’s creative team; the draft lands in <b>Deliveries</b>.<div class="ca"><button class="btn sm" data-open="deliveries">Open Deliveries</button></div>`);
  say(esc(n.why)); return done();
}

// the event a question names (“how's Nomad going?”), else none
const SKIP = new Set(['night', 'nights', 'launch', 'preview', 'opening', 'weekend', 'edition', 'summer', 'private', 'lounge', 'club', 'party', 'dinner', 'tour', 'the', 'and']);
function evMatch(t) { const c = cur(), list = [c, ...evs().filter(x => x !== c)].filter(Boolean);
  return list.find(x => x.name.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !SKIP.has(w)).some(w => t.includes(' ' + w))); }
function done() { save(); render(); window.__os?.showAnswer(); }
function plan(agent, intro, steps, run, after) {
  C.mode = 'do'; C.plan = { id: nid('pl'), agent, steps, run, after, state: 'ready' };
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
