// Studio's tour: its steps, stories and "How do I" walkthroughs. The engine (launcher, cursor, voice, speed) is shared
// with Studio OS, in tourkit.js. The cursor walks the real pages: it opens them from the sidebar, types into the
// composers, approves, previews a client's portal and changes the look, exactly as you would.
import { S, save } from './store.js?v=27';
import { A, refresh } from './bus.js?v=27';
import { previewing, preview, USERS, ACCOUNTS } from './accounts.js?v=27';
import { look, setLook } from './look.js?v=27';
import { setupTour, startTour as start, offerTour as offer, touring, restore, W, glide, tap, type, vis, phone, $, $$ } from './tourkit.js?v=27';

// who is signed in (not whose portal is being previewed)
const hq = () => ACCOUNTS[USERS[S.session?.user]?.acct]?.kind === 'hq';
const here = () => location.hash.replace(/^#\/?/, '');
const dock = () => $('#dock');
const dockOpen = () => dock()?.classList.contains('on');
function closeMenus() {
  A['pal-close']?.(); $('#npanel')?.classList.remove('on'); A['menu-close']?.();
}
const closeDock = () => { if (dockOpen()) A['dk-close']?.(); };
const top = () => scrollTo({ top: 0 });
// open a page the way you would: from the sidebar on a computer, by its address on a phone
async function go(route, keepDock) {
  closeMenus(); if (!keepDock) closeDock();
  if (here() === route) { top(); await W(150); return; }
  const link = !phone() && $(`#nav a[href="#/${route}"]`);
  if (link && vis(link)) await tap(link, 200); else location.hash = '#/' + route;
  await W(850); top(); await W(150);
}
// the agent, beside the page
async function openAsk() { closeMenus(); if (!dockOpen()) await tap('.top .askbtn|#tabbar .tc', 700); }
async function askIt(q, wait = 9000) {
  await openAsk(); await type('#cmdIn', q); await tap('#cmdForm .rb.send[type=submit]', 400);
  const t0 = Date.now(); while (dock()?.classList.contains('busy') && Date.now() - t0 < wait) await W(250);
  await W(500);
}
const last = sel => $$(sel).filter(x => vis(x)).pop() || $$(sel).pop();
const scrollTo_ = async sel => { const el = $(sel); if (el) { el.scrollIntoView({ block: 'center' }); await W(400); } };
// a portal, read-only, as the client sees it
async function asClient(id) { closeMenus(); closeDock(); if (!phone() && await tap('.top .pvbtn', 700) && await tap(`#menu [data-act=preview][data-id=${id}]`, 900)) return; preview(id); location.hash = '#/home'; await W(900); }
async function backToHQ() { closeMenus(); if (!previewing()) return; if (!await tap('#pv [data-act=exit-preview]', 900)) { preview(null); location.hash = '#/home'; await W(900); } }
const setTheme = t => { setLook({ theme: t }); refresh(); };

/* ================================================================== the steps
   sel: what to light up · set: gets it ready (no cursor) · go: what the cursor does while you read · only: who sees it */
const STEPS = {
  /* ----- getting around */
  home: { ch: 'Basics', only: hq, sel: '.view .sh', t: 'Today', d: 'Your morning in one page: what needs you, what’s live tonight, and what the crew drafted since yesterday.', set: () => go('home') },
  nav: { ch: 'Basics', only: hq, sel: '#nav', phSel: '#tabbar', t: 'Every page, in the sidebar', d: 'Grouped the way the work flows: clients and events, make, sell, run, and the system. Keys 1 to 9 jump straight to a page.', ph: 'On a phone: Today, Events, Inbox and More, with Ask in the middle.',
    go: async () => { if (phone()) return; for (const r of ['events', 'dump', 'promote', 'live', 'crew']) await glide(`#nav a[href="#/${r}"]`); } },
  ws: { ch: 'Basics', sel: '#ws', t: 'The workspace', d: 'RASA World sees every client, event and dollar. Each client signs in to their own workspace and sees only theirs.', skipPhone: true, go: () => glide('#ws') },
  search: { ch: 'Basics', sel: '#pal|.top .search', t: 'Search anything', d: 'Search, or ⌘K, jumps to any page, event, client or person. Type a few letters and press Enter.', skipPhone: true,
    go: async () => { closeMenus(); await tap('.top .search', 600); await type('#palIn', 'rivian'); await W(1200); A['pal-close']?.(); } },
  notes: { ch: 'Basics', sel: '#npanel|.top [data-act=notes]', t: 'Notifications', d: 'The bell holds every kind of update: approvals waiting, a delivery back from RASA, spend alerts, sales milestones, an agent finishing a job, news, deadlines and reports. Tap one to open it.', skipPhone: true,
    go: async () => { closeMenus(); await tap('.top [data-act=notes]', 1500); } },
  me: { ch: 'Basics', sel: '.top .mebtn|.mtop .mebtn', t: 'You', d: 'Your profile, notifications, keyboard shortcuts, this tour, and switching account.', go: async () => { closeMenus(); await tap('.top .mebtn|.mtop .mebtn', 900); } },

  /* ----- Ask, the agent */
  ask: { ch: 'Ask', sel: '#dock|.top .askbtn', t: 'Ask Studio, your agent', d: 'Ask opens beside the page, or press ⌘J. It keeps your chats, and it stops before anything costs money or reaches a guest.', ph: 'Ask opens over the page. It keeps your chats, and it stops before anything costs money or reaches a guest.', go: () => openAsk() },
  askq: { ch: 'Ask', sel: '#dock', t: 'Ask a question', d: 'In your own words. Here: “What needs my approval?”. The answer lists each one, with a button to open it.', go: () => askIt('What needs my approval?') },
  askmore: { ch: 'Ask', sel: '#dock', t: 'Dates, people and money', d: 'Ask when something is, who someone is, how sales and spend look, or the margin. Here: “Who is our contact at Aston Martin?”. Say “move the Rivian launch a week later” and the venue and talent requests wait for your yes.', go: () => askIt('Who is our contact at Aston Martin?') },
  create: { ch: 'Ask', sel: '#dock', t: 'Create an event in a sentence', d: 'Say what you want: “Plan a launch for 300 VIPs in LA this April”. The crew drafts it with a budget range, venues that fit and a date.', go: () => askIt('Plan a launch for 300 VIPs in LA this April') },
  created: { ch: 'Ask', sel: '#dock', t: 'Pick a venue, then create it', d: 'Tap a venue to choose it, then Create the event. It lands in Events at the Brief stage, ready for the team.',
    go: async () => { const v = last('#thread [data-act=ag-venue]'); if (v) await tap(v, 700); const c = last('#thread [data-act=ag-create]'); if (c) await tap(c, 1600); } },
  chats: { ch: 'Ask', sel: '#dkHist|#dock .dk-hd', t: 'Your chats', d: 'Tap the title to see every chat; New starts a fresh one. Your chats are yours alone.', go: async () => { await tap('#dock [data-act=dk-hist]', 1400); await tap('#dock [data-act=dk-hist]', 300); } },
  tools: { ch: 'Ask', sel: '#cmdForm', t: 'Files, dictation and talking', d: 'The + adds contracts, decks and photos. The mic types what you say. The wave starts a hands-free conversation in this same voice.',
    go: async () => { for (const s of ['#cmdForm [data-att]', '#cmdForm [data-mic]', '#cmdForm [data-talk]']) await glide(s); } },
  composer: { ch: 'Ask', only: hq, sel: '.view form.comp', t: 'Or brief it from home', d: 'The box on Today works the same way: type, talk or drop a file, and the answer opens beside the page.', set: () => go('home'), go: () => glide('.view form.comp textarea') },

  /* ----- approvals */
  needs: { ch: 'Approvals', only: hq, sel: '[data-w=decisions]|.view .card.span2', t: 'What needs you', d: 'Anything that spends, signs or reaches a guest waits for a person. Approve, decline, or nudge whoever owes an answer.', set: () => go('home'), go: () => scrollTo_('[data-w=decisions]') },
  approve: { ch: 'Approvals', only: hq, sel: '[data-w=decisions]|.view .card.span2', t: 'Approve, once', d: 'Approve runs it exactly as shown and leaves a receipt in the log. Nothing else moves.', go: () => tap(last('.view [data-act=approve]'), 900) },
  nudge: { ch: 'Approvals', only: hq, sel: '.view .card:has([data-act=nudge])|[data-w=decisions]', t: 'Nudge someone', d: 'Waiting on a client? Nudge drafts a polite reminder, and it waits for your yes before it goes.', go: () => tap(last('.view [data-act=nudge]'), 900) },
  inbox: { ch: 'Approvals', only: hq, sel: '.view .card', t: 'The inbox', d: 'Every answer RASA owes and every one it’s waiting for, in one list.', set: () => go('inbox') },

  /* ----- clients and events */
  pipeline: { ch: 'Clients', only: hq, sel: '.view .card', t: 'Pipeline', d: 'Every deal and its stage. Move one forward in a tap; won deals become events.', set: () => go('pipeline'), go: () => tap(last('.view [data-act=deal-next]'), 900) },
  clients: { ch: 'Clients', only: hq, sel: '.view', t: 'Clients', d: 'Everyone RASA works with: brands, agencies, creators, sponsors, venues, talent and vendors, with their health and lead.', set: () => go('clients') },
  events: { ch: 'Events', only: hq, sel: '.view .board|.view', t: 'Events', d: 'Every event by stage, from brief to done, with budget and the next decision on each card. Board or List.', set: () => go('events'),
    go: async () => { await tap('.view .tabs a[href="#/events/list"]', 900); await tap('.view .tabs a[href="#/events"]', 600); } },
  event: { ch: 'Events', only: hq, sel: '.view .hero', t: 'Open an event', d: 'One event, the whole journey: overview, run of show, budget, team, guests, approvals and how it’s set up.', go: async () => { if (!await tap('.view a.kc[href="#/event/e1/overview"]', 900)) { location.hash = '#/event/e1/overview'; await W(900); } top(); } },
  evtabs: { ch: 'Events', only: hq, sel: '.view .tabs', t: 'Every part of the event', d: 'The tabs open each part. Run of show is minute by minute; Budget is spent against plan; Approvals are this event’s decisions.',
    go: async () => { for (const t of ['run', 'budget', 'team', 'approvals']) await tap(`.view .tabs a[href="#/event/e1/${t}"]`, 900); await tap('.view .tabs a[href="#/event/e1/overview"]', 400); } },
  calendar: { ch: 'Clients', only: hq, sel: '.view .card', t: 'The 2027 calendar', d: 'The moments brands activate on, with packages ready to offer. An offer drafts the proposal and waits for you.', set: () => go('calendar'), go: () => tap(last('.view [data-act=offer-pack]'), 900) },

  /* ----- making events */
  dump: { ch: 'Make', only: hq, sel: '.view form.comp|.view .card', t: 'Brain dump', d: 'Say or type the idea, however messy. Studio turns it into a brief: goal, guests, format, budget range and the open questions.', set: () => go('dump'),
    go: async () => { await type('#dumpIn', 'A rooftop dinner for 120 founders in Miami in March, something intimate with a chef and a DJ'); await tap('.view [data-act=kb-dump]', 1400); } },
  budget: { ch: 'Make', only: hq, sel: '.view .card', t: 'Budget builder', d: 'Type, guests, city, nights and level give a real range before the first call. Turn it into an event in one tap.', set: () => go('budget'), go: async () => { await glide('[data-kb="budget.guests"]'); await glide('[data-kb="budget.city"]'); await glide('.view [data-act=kb-budget-go]'); } },
  production: { ch: 'Make', only: hq, sel: '.view .card', t: 'Production map', d: 'Every step, who owns it, and what a delay would cost. Take one on yourself with a tap.', set: () => go('production'), go: () => glide('.view [data-act=kb-own]') },
  creative: { ch: 'Make', only: hq, sel: '#dirs|.view .card', t: 'Creative directions', d: 'Three directions for the client to choose from. Ask for another, or pick one: the choice is logged and approved.', set: () => go('creative'), go: async () => { await glide('.view [data-act=gen-dir]'); await tap(last('.view [data-act=pick-dir]'), 900); } },
  promote: { ch: 'Make', only: hq, sel: '[data-w=pm-site]|.view .card', t: 'Promote: site, ads and content', d: 'Brief the event site, the ads and the content in one tap. RASA’s creative team makes them; you approve, then Studio publishes and tracks.', set: () => go('promote'),
    go: async () => { await tap('.view [data-act=pm-brief][data-k=ads]', 1500); await glide('.view [data-act=pm-approve]'); } },
  assets: { ch: 'Make', only: hq, sel: '.view .libg|.view', t: 'Assets, ready to use', d: 'Every video, still and deck RASA’s team delivered, event by event. Ready, In review or All, filtered by type, with this week’s posts below.', set: () => go('assets'), go: () => glide('.view .libc') },
  cuts: { ch: 'Make', only: hq, sel: '.view', t: 'A cut for every channel', d: 'Open a piece to see its cuts: 9:16 for Stories, 1:1 for the feed, 16:9 for YouTube. Ask for another cut and the team makes it, then schedule it as a post.', go: async () => { await tap('.view .libc', 1100); top(); await W(200); await glide('.view [data-form=lib-cut] select'); await glide('.view [data-form=lib-post] textarea|.view [data-form=lib-post] input'); } },
  viewer: { ch: 'Make', only: hq, keepView: true, sel: '#aview .avnav.next|#aview .avst|.view', phSel: '#aview .avst', t: 'See it in every size', d: 'Tap the piece or any cut to see it big, in the frame of the place it runs: a story on a phone, a feed post, a player, the site. Step through every size; videos play. Use it in a post from here.', go: async () => { await tap('.view .avhero', 1300); await tap('#aview .avnav.next', 1300); await tap('#aview .avnav.next', 1300); }, ph: 'Tap the piece or any cut to see it big, in the frame of the place it runs: a story on a phone, a feed post, a player. Swipe through every size; videos play.' },
  network: { ch: 'Make', only: hq, sel: '.view .card', t: 'The network', d: 'Six hundred venues and the people behind them, with fit scores and open dates. A hold waits for your approval.', set: () => go('network') },

  /* ----- selling */
  partners: { ch: 'Sell', only: hq, sel: '.view .card', t: 'Sponsors', d: 'Partners pay for what actually happens. Pick the placements, then send the activation: it waits for your yes.', set: () => go('partners'), go: async () => { await tap('.view [data-act=place][data-id=offer]', 600); await glide('.view [data-act=send-act]'); } },
  tabulah: { ch: 'Sell', only: hq, sel: '[data-w=stats]|.view .card', t: 'On Tabulah', d: 'Tickets, guests and loyalty live in Tabulah. Here: what came back, and profit per event. Studio never sells tickets.', set: () => go('tabulah') },

  /* ----- running and proving */
  live: { ch: 'Run', only: hq, sel: '.view .card', t: 'Live, show night', d: 'Tonight minute by minute: the run of show, the door and the crew. Log an incident in a tap and the producer picks it up.', set: () => go('live'), go: () => tap('.view [data-act=incident]', 900) },
  insights: { ch: 'Run', only: hq, sel: '.view .card', t: 'Insights', d: 'Did it do what the brief asked? Results against goals, returning guests, partner outcomes. Share the report with the client.', set: () => go('insights'), go: () => glide('.view [data-act=share-report]') },
  finance: { ch: 'Run', only: hq, sel: '.view .card', t: 'Finance', d: 'Cash in, cash out and margin per night. Send an invoice, or have the crew draft a reminder.', set: () => go('finance'), go: async () => { await tap('.view [data-act=send-inv]', 900); await glide('.view [data-act=remind-inv]'); } },
  mbrief: { ch: 'Run', only: hq, sel: '.view .card', t: 'The Monday brief', d: 'Every Monday at 7:00 the crew writes your week on one page: cash, margin, pipeline, the shows, what slipped and what needs you. Read it out, email it or ask about it.', ph: 'Your week on one page, every Monday at 7:00.', set: () => go('brief'), go: async () => { await glide('.view [data-act=mb-read]'); await glide('.view [data-act=mb-mail]'); } },
  closeout: { ch: 'Run', only: hq, sel: '.view .card', t: 'The close-out pack', d: 'When a show ends, the crew packs the proof: the goal against target, the best posts, press, what each sponsor got back and the final invoice. One tap sends it to the client.', ph: 'The proof a show worked, packed and sent in one tap.', set: () => go('closeout'), go: () => glide('.view [data-act=co-send]') },

  /* ----- the crew and the setup */
  crew: { ch: 'The crew', only: hq, sel: '.view .card', t: 'Your AI crew', d: 'Studio is run by agents, each with its own job: Conductor, Strategist, Creative director, Producer, Promoter, Partnerships, Analyst. Set how far each goes on its own: suggest, draft, or act within limits.', set: () => go('crew'),
    go: async () => { const b = $('.view [data-act=level][data-id=talent][data-v=draft]'); if (b) await tap(b, 900); } },
  models: { ch: 'The crew', only: hq, sel: '#models', t: 'Who does what', d: 'You talk to the Conductor. It hands each ask to the right agent, and each job runs on the model you choose: a reasoning model for plans, a fast one for replies, a vision model for photos.', set: async () => { if (here() !== 'crew') await go('crew'); await scrollTo_('#models'); }, go: () => glide('#models .mflow') },
  route: { ch: 'The crew', only: hq, sel: '#models', t: 'The model for each job', d: 'Every job gets its own model, the voice and listening included. Smart routing sends easy work to the quickest model and saves the big ones for hard calls.', go: async () => { await glide('#models [data-ai=route]'); await glide('#models [data-act=ai-smart]'); } },
  addmodel: { ch: 'The crew', only: hq, sel: '#models', t: 'Bring any model', d: 'Add a model by name and maker, then route a job to it. Only admins can, and keys live in Connections, never in the chat.', go: async () => { await scrollTo_('#models .madd'); await glide('#models .madd input'); await glide('#models .madd .btn'); } },
  livemodel: { ch: 'The crew', only: hq, sel: '#models', t: 'Plug in the real model', d: 'Off by default: the scripted crew answers everything. Paste the Conductor’s address and questions off the script go to a real model, with only what this account can see. The key stays on the server.', ph: 'Paste an address and off-script questions go to a real model.', go: async () => { await scrollTo_('#models [data-form=model]'); await glide('#models [data-form=model] input'); } },
  runs: { ch: 'The crew', only: hq, sel: '.view .card', t: 'Watch the crew work', d: 'Crew at work: every run today, which agent, which model, how long and what it cost. Open one to see each step, or replay it.', ph: 'Every run: the agent, the model, the time and the cost.', set: () => go('runs'), go: async () => { await tap('.view .cwh', 900); await glide('.view [data-cwrep]'); } },
  access: { ch: 'Setup', only: hq, sel: '.view .card', t: 'Team and access', d: 'Who can see what: admins, producers, partnerships and finance at RASA, and approvers, editors and viewers at each client. Invite in a tap.', set: () => go('access'), go: () => tap('.view [data-act=invite]', 900) },
  connections: { ch: 'Setup', only: hq, sel: '.view .card', t: 'Connections', d: 'Calendar, mail, CRM, Slack, payments, ads and the models. Only an admin connects them, here, never through the chat.', set: () => go('connections'), go: async () => { const c = $$('.view [data-act=connect]').find(x => vis(x)); if (c) await tap(c, 1300); } },
  voice: { ch: 'Setup', only: hq, sel: '[data-act=voice-test]', t: 'The voice', d: 'Pick the voice, the language you speak and whether answers are read out loud. It installs by itself when Studio opens, then it’s instant.', go: () => scrollTo_('.view [data-act=voice-test]') },
  platform: { ch: 'Setup', only: hq, sel: '.view .card', t: 'Who Studio serves', d: 'Every kind of client, why they use Studio, and a button to see their portal.', set: () => go('platform') },
  guide: { ch: 'Setup', only: hq, sel: '.view .card', t: 'The guide', d: 'From brief to results in order, each step with a button that does it. Open it any time from the sidebar.', set: () => go('guide') },

  /* ----- as the client sees it */
  preview: { ch: 'Clients', only: hq, sel: '#pv|.top .pvbtn|.mtop .pvbtn|.view .sh', t: 'Preview as a client', d: 'Preview as opens any client’s portal exactly as they see it, read-only. Here: Rivian.', set: () => go('home'), go: () => asClient('rivian') },
  portal: { ch: 'Clients', only: hq, sel: '.view .sh', t: 'Rivian’s portal', d: 'Their events, their approvals, creative to review and their results. No other clients, no costs that aren’t theirs.', go: () => glide('#pv') },
  papprove: { ch: 'Clients', only: hq, sel: '.view', t: 'What the client approves', d: 'Scope, creative and spend, one tap each, or ask for changes. In preview nothing you click changes their account.', go: async () => { location.hash = '#/approvals'; await W(900); top(); } },
  preview2: { ch: 'Clients', only: hq, sel: '#pv|.top .pvbtn|.view .sh', t: 'Back to RASA HQ', d: 'Exit preview, and you’re back in RASA World.', go: () => backToHQ() },

  /* ----- look and feel */
  look: { ch: 'Look', sel: '[data-look]', t: 'Look and feel', d: 'Settings, Look and feel. Glass, frosted over a glow. Light, bright for daytime. And Flat, solid and quiet, like a chat app.', set: async () => { await go('settings'); await scrollTo_('[data-look]'); },
    go: async () => { await tap('[data-act=look-theme][data-k=glass]', 1500); await tap('[data-act=look-theme][data-k=light]', 1500); await tap('[data-act=look-theme][data-k=flat]', 900); } },
  background: { ch: 'Look', sel: '[data-look]', t: 'Backgrounds', d: 'The Glow, plain, each page’s own photo, changing photos, or one you pick: show night, venues, the crowd, the crew.', set: () => scrollTo_('[data-look]'),
    go: async () => { await tap('[data-act=look-bg][data-k=scene]', 1500); await tap('[data-act=look-bg][data-k=bg-live]', 1500); await tap('[data-act=look-bg][data-k=aurora]', 700); } },
  home2: { ch: 'Look', sel: '.view .card', t: 'Make Studio yours', d: 'Choose which cards your home shows, your accent colour and how we reach you. These choices are yours alone.', go: async () => { await scrollTo_('.view [data-act=w-toggle]'); await glide('.view [data-act=w-toggle]'); } },

  end: { ch: 'End', sel: null, t: 'That’s RASA Studio', d: 'Take the tour again from Tour at the top, pick a story, or choose “How do I…” whenever you need a hand.', ph: 'Take it again from Tour any time.', set: async () => { closeMenus(); closeDock(); if (previewing()) preview(null); restore(); await go('home'); } },
};
/* other kinds of account get a short walk round their own portal */
const PORTAL = {
  phome: { ch: 'Your portal', only: () => !hq(), sel: '.view .sh', t: 'Your home', d: 'Your events, what needs you and what’s next, in one page.', set: () => go('home') },
  pevents: { ch: 'Your portal', only: () => !hq() && !!$('#nav a[href="#/events"]'), sel: '.view', t: 'Your events', d: 'Every event you have with RASA, its stage and the next decision.', set: () => go('events') },
  papprovals: { ch: 'Your portal', only: () => !hq() && !!$('#nav a[href="#/approvals"]'), sel: '.view', t: 'Approvals', d: 'Scope, creative and spend: approve in a tap, or ask for changes.', set: () => go('approvals') },
};
Object.assign(STEPS, PORTAL);

/* ================================================================== what to watch */
const ALL = ['crew', 'models', 'route', 'addmodel', 'livemodel', 'runs', 'ask', 'askq', 'askmore', 'create', 'created', 'chats', 'tools', 'composer', 'needs', 'approve', 'nudge',
  'home', 'nav', 'ws', 'search', 'notes', 'me', 'phome', 'pevents', 'papprovals', 'inbox',
  'mbrief', 'pipeline', 'clients', 'events', 'event', 'evtabs', 'calendar', 'dump', 'budget', 'production', 'creative', 'assets', 'cuts', 'viewer', 'promote', 'network', 'partners', 'tabulah', 'live', 'insights', 'closeout', 'finance',
  'access', 'connections', 'voice', 'platform', 'preview', 'portal', 'papprove', 'preview2', 'guide', 'look', 'background', 'home2', 'end'];
export const TOURS = {
  all: { name: 'Everything', ids: ALL, intro: 'RASA Studio is a workspace run by AI agents. You say what you want; the crew plans it, does the work, and asks before anything spends, signs or reaches a guest. First the crew, then everything they run.' },
  crewtour: { name: 'Meet the AI crew', intro: 'Who does what: the agents, the model behind each job, and how one sentence becomes an event.', ids: ['crew', 'models', 'route', 'addmodel', 'runs', 'ask', 'create', 'created', 'needs', 'approve', 'end'] },
  brief: { name: 'Idea to event', intro: 'An idea becomes an event: a brain dump, a budget, the agent drafts it, and it lands in Events.', ids: ['dump', 'budget', 'ask', 'create', 'created', 'events', 'event', 'evtabs', 'end'] },
  launch: { name: 'Launch week', intro: 'Rivian’s launch: creative, the cuts for every channel, promotion, sponsors and what needs RASA’s yes.', ids: ['creative', 'assets', 'cuts', 'viewer', 'promote', 'partners', 'needs', 'approve', 'nudge', 'end'] },
  showday: { name: 'Show night', intro: 'Nights of Wonder is live tonight: the run of show, an incident, and the numbers from Tabulah.', ids: ['live', 'tabulah', 'needs', 'approve', 'end'] },
  client: { name: 'The client’s view', intro: 'What Rivian sees in their own portal, and what they approve.', ids: ['preview', 'portal', 'papprove', 'preview2', 'end'] },
  money: { name: 'Money and results', intro: 'The Monday brief, the pipeline, finance, and the close-out pack that proves a show worked.', ids: ['mbrief', 'pipeline', 'calendar', 'finance', 'insights', 'closeout', 'end'] },
  setup: { name: 'Set up the studio', intro: 'For admins: the crew and its models, people and access, connections, the voice and the look.', ids: ['crew', 'models', 'route', 'addmodel', 'livemodel', 'access', 'connections', 'voice', 'look', 'background', 'home2', 'end'] },
};
export const HOW = {
  create: { name: 'Create an event', intro: 'Ask in one sentence, pick a venue, create it. Then open it in Events.', ids: ['ask', 'create', 'created', 'events', 'event', 'end'] },
  dumphow: { name: 'Turn an idea into a brief', intro: 'Brain dump: say it messy, get a structured brief. Then price it in the budget builder.', ids: ['dump', 'budget', 'end'] },
  askhow: { name: 'Ask the agent anything', intro: 'Ask opens beside the page: type, talk or add a file.', ids: ['ask', 'askq', 'askmore', 'tools', 'chats', 'end'] },
  approvehow: { name: 'Approve what’s waiting', intro: 'Today and the inbox: approve, decline or nudge.', ids: ['needs', 'approve', 'nudge', 'inbox', 'end'] },
  eventhow: { name: 'Find everything about an event', intro: 'Events, then one event: run of show, budget, team, guests and approvals.', ids: ['events', 'event', 'evtabs', 'end'] },
  promotehow: { name: 'Promote an event', intro: 'Brief the site, ads and content; RASA makes them; you approve.', ids: ['promote', 'creative', 'end'] },
  sponsorhow: { name: 'Sell a sponsorship', intro: 'Pick the placements and send the activation; it waits for your yes.', ids: ['partners', 'calendar', 'needs', 'end'] },
  showhow: { name: 'Run show night', intro: 'The Live page: run of show, the door, the crew and incidents.', ids: ['live', 'tabulah', 'end'] },
  invoicehow: { name: 'Send an invoice', intro: 'Finance: send an invoice, or have a reminder drafted.', ids: ['finance', 'end'] },
  reporthow: { name: 'Share results with a client', intro: 'Insights: results against the brief, then share the report.', ids: ['insights', 'preview', 'portal', 'preview2', 'end'] },
  clienthow: { name: 'See what a client sees', intro: 'Preview as: any portal, read-only.', ids: ['preview', 'portal', 'papprove', 'preview2', 'end'] },
  invitehow: { name: 'Invite someone', intro: 'Team and access: who can see what, and an invite in one tap.', ids: ['access', 'end'] },
  connecthow: { name: 'Connect a tool', intro: 'Connections: admins connect calendar, mail, payments and ads here.', ids: ['connections', 'end'] },
  crewhow: { name: 'Set how far the crew goes', intro: 'The AI crew: suggest, draft or act, agent by agent.', ids: ['crew', 'end'] },
  modelhow: { name: 'Choose the AI models', intro: 'The AI crew page: who does what, the model for each job, smart routing, adding a model and plugging in the real one.', ids: ['models', 'route', 'addmodel', 'livemodel', 'end'] },
  runshow: { name: 'See what the crew did', intro: 'Crew at work: every run, step by step, with the model and the cost.', ids: ['runs', 'end'] },
  briefhow: { name: 'Read the Monday brief', intro: 'Your week on one page: read it out, email it or ask about it.', ids: ['mbrief', 'end'] },
  closehow: { name: 'Close out a show', intro: 'The close-out pack: results, posts, press, sponsors and the final invoice, sent to the client.', ids: ['closeout', 'end'] },
  assethow: { name: 'Find an asset or a cut', intro: 'Assets: every piece by event, its cuts for each channel, and how to ask for another.', ids: ['assets', 'cuts', 'viewer', 'end'] },
  voicehow: { name: 'Talk to it by voice', intro: 'The mic, the hands-free conversation and the voice settings.', ids: ['ask', 'tools', 'voice', 'end'] },
  findhow: { name: 'Find anything fast', intro: 'Search, the bell with every kind of update, and the sidebar.', ids: ['search', 'notes', 'nav', 'end'] },
  lookhow: { name: 'Change the look', intro: 'Settings, Look and feel: Glass, Flat or Light, and the background.', ids: ['look', 'background', 'home2', 'end'] },
};

setupTour({ key: 'rasa-studio', steps: STEPS, tours: TOURS, how: HOW, title: 'Meet the AI crew that runs your events', closeMenus,
  pops: '#menu.on, #npanel.on, #pal.on .pal-card, #dkHist.on', find: 'The tour is always one click away: Tour, at the top, or in your profile menu.', findPh: 'The tour is always one tap away: the play button at the top, or your profile menu.',
  getTheme: () => look().theme, setTheme,
  onBegin: () => { if (previewing()) { preview(null); location.hash = '#/home'; } },
  snapshot: () => { const l = look(); return { theme: l.theme, bg: l.bg, pv: S.session?.preview || null }; },
  restore: b => { setLook({ theme: b.theme, bg: b.bg }); if ((S.session?.preview || null) !== b.pv) { preview(b.pv); save(); } refresh(); } });
export const startTour = k => start(k);
// opens once per visit, after the welcome (if it's showing) is closed
export function offerTour(delay = 900) { const t0 = Date.now(); setTimeout(() => { if (!S.session || touring() || $('#tour')?.innerHTML.trim()) return; offer(0, t0); }, delay); }
