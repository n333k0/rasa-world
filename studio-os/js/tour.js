// Studio OS's tour: its steps, stories and "How do I" walkthroughs. The engine (launcher, cursor, voice, speed) is shared
// with Studio, in studio/js/tourkit.js.
import { S, save, A, render } from './core.js?v=17';
import { D, brainAnswer } from './kinds.js?v=17';
import { setupTour, launcher, startTour as start, offerTour as offer, restore, W, glide, tap, type, choose, vis, pick, phone, $, $$ } from '../../studio/js/tourkit.js?v=27';

const os = () => window.__os;
const closeMenus = () => $$('.menu').forEach(m => m.remove());
const hideAns = () => { const a = $('#ans'); if (a && !a.hidden) a.hidden = true; };
// send something to the Conductor, as if typed
async function ask(text) { await type('#cin', text); await tap('#cform .send', 900); }

/* ---------- app helpers */
const focusOn = async k => { os().tray(false); closeMenus(); hideAns(); os().openWin(k, true); const w = S.wins.find(x => x.k === k); if (w) S.focus = w.id; os().setView(phone() ? 'focus' : 'focus'); render(); await W(200); };
const setTab = async (t) => { D.stab = t; await focusOn('settings'); render(); await W(150); };
const asUser = id => { if (S.user !== id) os().switchUser(id); };
const space = async (lay) => { os().tray(false); closeMenus(); hideAns(); os().setView('space'); if (lay) os().layout(lay); await W(250); };
const win = k => `.win[data-k=${k}]`;

/* ================================================================== the steps
   sel: what to light up · set: gets it ready (no cursor) · go: what the cursor does while you read
   ph / phSel: the phone's words or target · skipPhone: desktop only */
const STEPS = {
  /* ----- the basics */
  rail: { ch: 'Basics', sel: '#rail', phSel: '#tabs', t: 'The rail: every window, one tap away', d: 'Work is your board and Needs you holds what waits for a yes. Below them sits every window, grouped: Events, Content, Growth, Money and results, Team and work. It scrolls; You and Settings stay at the bottom.', ph: 'The tabs at the bottom: your windows, Chat, Needs you and Apps.', set: () => space('today'),
    go: async () => { if (phone()) return; for (const s of ['#rail [data-act=tray]', '#rail [data-open=dashboard]', '#rail [data-open=brain]', '#rail [data-open=settings]']) await glide(s); } },
  ws: { ch: 'Basics', sel: '#wsb', t: 'Workspaces', d: 'Tap the name to switch workspace. RASA World sees every client; a client’s workspace shows only its own events, deliveries and numbers.', go: async () => { await tap('#wsb', 1400); closeMenus(); } },
  ev: { ch: 'Basics', sel: '.evp', t: 'Pick the event', d: 'Choose the event here and every window follows it: Social, Ads, Deliveries, Budget and the Run of show.', go: () => glide('.evp select') },
  views: { ch: 'Basics', sel: '#views', phSel: '#tabs', t: 'Five views', d: 'The same windows, five ways: Space, Grid, Page, Focus and Chat.', ph: 'On a phone: your windows, Chat and Needs you, a tap apart.' },
  space: { ch: 'Basics', sel: '#space', t: 'Space: windows on a canvas', d: 'To move a window, drag it by its title. To resize it, drag the bottom-right corner. Scroll to move around the board.', ph: 'On a phone the windows are a list; tap one to open it.', set: () => space(),
    go: async () => { if (phone()) return; const w = S.wins[0], n = w && $(`.win[data-w=${w.id}] .wh b`); if (!n) return; await glide(n); for (let k = 0; k < 8; k++) { w.x += 14; w.y += 6; render(); await W(45); } await W(500); for (let k = 0; k < 8; k++) { w.x -= 14; w.y -= 6; render(); await W(45); } await glide(`.win[data-w=${w.id}] .wr`); } },
  zoom: { ch: 'Basics', sel: '#zoom', t: 'Zoom, 100%, Fit and Tidy', d: 'Minus and plus step the zoom (or ⌘ + scroll). The number takes you back to 100%. Fit shows every window at once; Tidy lines them up in rows, nothing overlapping.', skipPhone: true, set: () => space(),
    go: async () => { await tap('#zoom [data-act=zoom-out]', 500); await tap('#zoom [data-act=zoom-out]', 500); await tap('#zoom [data-act=zoom-in]', 500); await tap('#zoom [data-act=zoom-in]', 500); await tap('#zoom [data-act=zoom-in]', 700); await tap('#zoom [data-act=fit]', 900); await tap('#zoom [data-act=tidy]', 700); await tap('#zoom [data-act=fit]', 500); } },
  grid: { ch: 'Basics', sel: '#space', t: 'Grid: a bento board', d: 'Every window sized to what it holds, no gaps. Drag one from any empty spot to move it, or pull its corner to make it bigger.', skipPhone: true, go: () => tap('#views [data-view=grid]', 600) },
  page: { ch: 'Basics', sel: '#space', t: 'Page: scroll by section', d: 'Each window becomes a full-width section, like a document. The chips on top jump straight to one.', skipPhone: true, go: async () => { await tap('#views [data-view=page]', 700); const b = $$('#strip [data-pg]')[2]; if (b) await tap(b, 900); } },
  focus: { ch: 'Basics', sel: '#strip', t: 'Focus', d: 'One window, big. The tabs on top switch windows; “All windows” takes you back to the board.', set: async () => { if (phone()) await focusOn('today'); },
    go: async () => { if (!phone()) await tap('#views [data-view=focus]', 600); const b = $$('#strip [data-fw]')[1]; if (b) await tap(b, 700); const c = $$('#strip [data-fw]')[2]; if (c) await tap(c, 500); } },
  add: { ch: 'Basics', sel: '#top [data-act=add-menu]', t: 'Add any window', d: 'Tap +, then pick from every window, grouped like the rail. It opens at 100%, centred, ready to move. Here: News.', skipPhone: true, set: () => space(),
    go: async () => { await tap('#top [data-act=add-menu]', 900); await tap('#addm [data-open=news]', 700); } },
  wctl: { ch: 'Basics', sel: '.win[data-k=news] .wh', t: 'Every window’s four buttons', d: 'Comments, Share, Focus to open it big, and × to close it. Closing never deletes anything; open it again from + or the rail.', skipPhone: true,
    go: async () => { for (const a of ['comment', 'share', 'focus', 'close']) await glide(`.win[data-k=news] [data-wa=${a}]`); } },
  layouts: { ch: 'Basics', sel: '.layp', t: 'A layout for each phase', d: 'Today, Plan, Produce, Marketing, Show night and Wrap. Plan opens the event, the Work board, Budget, Venues, Talent and the Timeline; Produce brings Deliveries and Assets. Move things around and save it as your own.', skipPhone: true,
    set: () => space(), go: async () => { await tap('#laysel', 300); for (const l of ['plan', 'produce', 'marketing', 'today']) { os().layout(l); render(); await W(1300); } } },

  /* ----- the Conductor and chat */
  chat: { ch: 'Chat', sel: '#chatv', t: 'Chat: your conversations with the crew', d: 'One place to ask, build and give jobs. Your chats are yours alone; what the crew does (approvals, Activity, the Brain) is shared with the team.', go: () => tap(phone() ? '#tabs [data-view=chat]' : '#views [data-view=chat]', 600) },
  chats: { ch: 'Chat', sel: '#clist', t: 'Start, switch or clear a chat', d: 'New starts a fresh chat; tap one to go back to it; the bin deletes it. You can also type “clear the chat”.', skipPhone: true, go: () => tap('#clist [data-act=chat-new]', 600) },
  modes: { ch: 'Chat', sel: '#modes', t: 'Ask, Build or Do', d: 'Ask answers questions. Build arranges windows. Do gives the crew a job. Or just type: it works out which.', go: async () => { for (const m of ['ask', 'build', 'do', 'ask']) await tap(`#modes [data-mode=${m}]`, 300); } },
  askq: { ch: 'Chat', sel: '#ans|#log', t: 'Ask anything', d: 'Type a question about your events, in your words. Here: “What needs me?”. The answer lists what waits for you, with a button to open it.', set: async () => { os().tray(false); closeMenus(); os().setView('chat'); await W(150); }, go: () => ask('What needs me?') },
  askmore: { ch: 'Chat', sel: '#ans|#log', t: 'Dates, people and money', d: 'Ask who’s on the team, the margin, which sponsors to chase or the weather for show night. Here: “What’s our margin on R2 Launch Night?”. Say “move it a week later” and you get a plan: the venue and talent requests wait in Needs you.', set: async () => { os().tray(false); closeMenus(); os().setView('chat'); await W(150); }, go: () => ask('What’s our margin on R2 Launch Night?') },
  newsq: { ch: 'Chat', sel: '#ans|#log', t: 'Ask for the news', d: '“Any news?” brings the stories that could change your events, with a button to ask the crew for a plan.', go: () => ask('Any news I should know?') },
  doq: { ch: 'Chat', sel: '#ans|#log', t: 'Give the crew a job', d: 'Say what you want done. You get a plan first: read and write steps run straight away; anything that posts, sends or spends waits for you.', go: () => ask('Make a teaser video for the launch') },
  runplan: { ch: 'Chat', sel: '#ans|#log|#space', t: 'Run the plan', d: 'Run it, or say “run it”. Video and design are never generated here: the brief goes to RASA’s creative team.', go: async () => { const b = $$('#ans:not([hidden]) [data-act=plan-run], #log [data-act=plan-run]').filter(x => vis(x)).pop(); if (b) await tap(b, 1200); hideAns(); } },
  files: { ch: 'Chat', sel: '#cform [data-act=c-att]', t: 'Add files', d: 'The + adds contracts, riders, decks and briefs. They’re filed in the Brain, and the crew answers from them, with the source.', go: () => glide('#cform [data-act=c-att]') },
  dictate: { ch: 'Chat', sel: '#cform [data-act=c-mic]', t: 'Dictate', d: 'The mic types what you say: tap, talk, tap again. It waits for your last words before sending, and the answer is read out loud.', go: () => glide('#cform [data-act=c-mic]') },
  talkv: { ch: 'Chat', sel: '#cform [data-act=c-talk]', t: 'Talk it through, hands-free', d: 'The wave starts a voice conversation, like a call, in this same voice. Ask, interrupt by tapping the circle, and say “run it” to run a plan.', go: () => glide('#cform [data-act=c-talk]') },
  voiceset: { ch: 'Chat', sel: win('settings'), t: 'The voice', d: 'Settings, Voice: pick Bella, Nicole, Heart, Sky, Emma or Michael, the language you speak, and whether answers are read out loud. It installs by itself when Studio opens, then it’s instant.', set: () => setTab('voice'), go: async () => { await glide('[data-act-change=v-free]'); await glide('[data-act-change=v-lang]'); await glide('[data-act=v-sample]'); } },

  /* ----- events, assets and the work */
  events: { ch: 'Events and assets', sel: win('events'), t: 'Every event at a glance', d: 'Each event with its stage, assets ready, posts scheduled, what needs you and how close it is to its goal. Tap one and every window follows it.', set: () => focusOn('events'), go: () => glide(`${win('events')} .evr`) },
  assets: { ch: 'Events and assets', sel: win('assets'), t: 'Assets, ready to use', d: 'Every video, still and deck RASA’s team delivered, event by event. Ready, In review or All, and filter by type.', set: async () => { D.aSel = null; await focusOn('assets'); }, go: () => glide(`${win('assets')} .acard`) },
  cuts: { ch: 'Events and assets', sel: win('assets'), t: 'A cut for every channel', d: 'Open a piece to see its cuts: 9:16 for Stories, 1:1 for the feed, 16:9 for YouTube. Ask for another cut and the team makes it; then use it in a post or run it as an ad.', go: async () => { await tap(`${win('assets')} .acard`, 900); await glide(`${win('assets')} [data-act=as-cut]`); await glide(`${win('assets')} [data-act=d-use]`); } },
  viewer: { ch: 'Events and assets', keepView: true, sel: '#aview .avnav.next|#aview .avst|' + win('assets'), phSel: '#aview .avst', t: 'See it in every size', d: 'Tap the piece or any cut to see it big, in the frame of the place it runs: a story on a phone, a feed post, a player, the site. Step through every size; videos play. Use it in a post or run it as an ad from here.', go: async () => { await tap(`${win('assets')} .avhero`, 1300); await tap('#aview .avnav.next', 1300); await tap('#aview .avnav.next', 1300); }, ph: 'Tap the piece or any cut to see it big, in the frame of the place it runs: a story on a phone, a feed post, a player. Swipe through every size; videos play.' },
  tasks: { ch: 'Events and assets', sel: win('tasks'), t: 'The Work board', d: 'What the crew and the team are doing, in four columns. Briefs, reviews and approvals land here by themselves; add a card or move one along.', set: () => focusOn('tasks'), go: () => glide(`${win('tasks')} [data-act=tk-move]`) },
  timeline: { ch: 'Events and assets', sel: win('timeline'), t: 'The timeline', d: 'Every event on one line, from brief to show night, with today marked. The quickest way to see what overlaps.', set: () => focusOn('timeline') },
  /* ----- making content with RASA's team */
  creative: { ch: 'Content', sel: win('creative'), t: 'Brief RASA’s creative team', d: 'One: open the Creative desk. Two: pick what you need. Three: say what it’s for. Four: Send to RASA. Their designers and editors make it; the draft comes back in Deliveries.', set: () => focusOn('creative'),
    go: async () => { await choose(`${win('creative')} [data-d=btype]`, 'Reel or video'); await type(`${win('creative')} [data-d=bwhat]`, 'A 15-second teaser for the test-drive lane, for TikTok and Reels'); await tap(`${win('creative')} .bf [type=submit]`, 800); } },
  deliver: { ch: 'Content', sel: win('deliveries') + '|' + win('creative'), t: 'The draft comes back', d: 'In real life RASA delivers it and you get a notification. In the demo, “Play RASA’s delivery” brings it back right now.', go: async () => { const b = $(`${win('creative')} [data-act=b-deliver]`); if (b) await tap(b, 900); } },
  review: { ch: 'Content', sel: win('deliveries'), t: 'Ask for changes', d: 'Not quite right? Tap Ask for changes, write it in one line, and Send. RASA’s team sends the next version here.', set: () => focusOn('deliveries'),
    go: async () => { if (!await tap(`${win('deliveries')} [data-act=d-ask]`, 500)) return; await type(`${win('deliveries')} [data-d^="chg."]`, 'Make the logo bigger in the last frame'); await tap(`${win('deliveries')} [data-act=d-chg]`, 700); } },
  v2: { ch: 'Content', sel: win('deliveries'), t: 'Version two', d: 'The next version lands as v2, ready for review again.', go: () => tap(`${win('deliveries')} [data-act=d-v2]`, 800) },
  approvecut: { ch: 'Content', sel: win('deliveries'), t: 'Approve it', d: 'Happy with it? Approve. It’s now ready for posts and ads, and the approval is in Activity.', go: () => tap(`${win('deliveries')} [data-act=d-ok]`, 800) },
  usepost: { ch: 'Content', sel: win('social'), t: 'Use it in a post', d: '“Use in a post” sends the approved asset straight to Social.', go: async () => { if (!await tap(`${win('deliveries')} [data-act=d-use]`, 700)) await focusOn('social'); const w = S.wins.find(x => x.k === 'social'); if (w) { S.focus = w.id; os().setView('focus'); } await W(300); } },

  /* ----- social */
  social: { ch: 'Social', sel: win('social'), t: 'Post or schedule', d: 'One: pick an approved asset. Two: tap the channels. Three: write the caption. Four: pick when. Five: Schedule. It shows on the week below.', set: () => focusOn('social'),
    go: async () => { const a = $(`${win('social')} [data-act=s-asset]`); if (a) await tap(a, 300); const tt = $(`${win('social')} [data-act=s-ch][data-c=tt]:not(.on)`); if (tt) await tap(tt, 300); await type(`${win('social')} [data-d=cap]`, 'Rivian R2 Launch Night. Feb 26, Santa Monica Pier. Test drives all night.'); await choose(`${win('social')} [data-d=when]`, 'Friday 5:00 pm'); await tap(`${win('social')} [data-act=s-post]`, 900); } },
  week: { ch: 'Social', sel: `${win('social')} .wk`, t: 'The week', d: 'What’s going out and when, day by day. A channel that isn’t connected says Connect: that’s done in Apps.', go: () => glide(`${win('social')} .wk .pc`) },
  inbox: { ch: 'Social', sel: win('inbox'), t: 'The social inbox', d: 'Every comment and message from every channel, in one list. Filter by Comments or Messages.', set: () => focusOn('inbox'),
    go: async () => { await tap(`${win('inbox')} [data-act=i-f][data-f=comment]`, 500); await tap(`${win('inbox')} [data-act=i-f][data-f=dm]`, 500); await tap(`${win('inbox')} [data-act=i-f][data-f=all]`, 400); } },
  reply: { ch: 'Social', sel: win('inbox'), t: 'Reply in one tap', d: 'Tap Draft a reply: Social writes it in your voice. Change anything, then Send.', go: async () => { if (!await tap(`${win('inbox')} [data-act=i-draft]`, 900)) return; await tap(`${win('inbox')} [data-act=i-send]`, 700); } },
  hand: { ch: 'Social', sel: win('inbox'), t: 'Guest questions go to Tabulah', d: 'Tickets, refunds and guest lists live in Tabulah, so those questions go to Ophelia there, where the order is. One tap hands it over.', go: () => tap(`${win('inbox')} [data-act=i-hand]`, 700) },

  /* ----- approvals */
  tray: { ch: 'Approvals', sel: '#tray', t: 'Needs you', d: 'Anything that posts, sends or spends waits here for a yes. The count is on the bell and on the rail.', set: async () => { closeMenus(); D.trayTab = 'needs'; os().setView(phone() ? 'focus' : 'space'); }, go: () => tap(phone() ? '#tabs [data-act=tray]' : '#rail [data-act=tray]', 600) },
  updates: { ch: 'Approvals', sel: '#tray', t: 'Updates: everything else', d: 'The second tab: deliveries, mentions, spend alerts, sales milestones, agents finishing a job, news, deadlines and reports. Tap one to open where it happened.', set: () => os().tray(true), go: async () => { await tap('#traytabs [data-k=updates]', 1200); await glide('#tray .nt'); } },
  needread: { ch: 'Approvals', sel: '#tray .need', t: 'Exactly what will happen', d: 'Each card says what will happen, who asked, when it expires and what it costs. Open “Exactly what happens” for every detail.', set: () => { D.trayTab = 'needs'; os().tray(true); }, go: () => tap('#tray .need details summary', 900) },
  approve: { ch: 'Approvals', sel: '#tray', t: 'Approve, once', d: 'Approve runs it once, exactly as shown, and leaves a receipt in Activity.', set: () => { D.trayTab = 'needs'; os().tray(true); }, go: () => tap('#tray .need [data-act=n-ok]', 900) },
  decline: { ch: 'Approvals', sel: '#tray', t: 'Or decline', d: 'Decline, and nothing is sent or spent. The agent learns you said no.', set: () => { D.trayTab = 'needs'; os().tray(true); }, go: () => tap('#tray .need [data-act=n-no]', 900) },

  /* ----- ads and money */
  ads: { ch: 'Money', sel: win('ads'), t: 'Ads', d: 'Pacing, cost per result and return for every campaign. Switch between this event and all events.', set: () => focusOn('ads'), go: async () => { await tap(`${win('ads')} [data-act=a-all][data-v="1"]`, 900); await tap(`${win('ads')} [data-act=a-all][data-v="0"]`, 500); } },
  raise: { ch: 'Money', sel: win('ads'), t: 'Raise a budget', d: 'Tap Raise budget. Above your limit it goes to Needs you first: nothing is spent until you approve.', go: () => tap(`${win('ads')} [data-act=a-raise]`, 900) },
  pause: { ch: 'Money', sel: win('ads'), t: 'Pause and resume', d: 'Pause stops the spend at once; Resume picks it up again. Saving money never waits for approval.', go: async () => { const b = $$(`${win('ads')} [data-act=a-pause]`).pop(); if (!b) return; const id = b.dataset.id; await tap(b, 900); await tap(`${win('ads')} [data-act=a-pause][data-id="${id}"]`, 500); } },
  budget: { ch: 'Money', sel: win('budget'), t: 'Budget', d: 'Spent against plan, line by line: venue, production, talent, creative, ads. Payments above your limit wait for approval.', set: () => focusOn('budget') },
  limits: { ch: 'Money', sel: win('settings'), t: 'Spend limits', d: 'Settings, Spend limits: what needs approval, the monthly cap, when to warn you, and a hard stop. Only owners and admins can change them.', set: () => setTab('limits'), go: async () => { await glide('[data-act-change=g-above]'); await glide('[data-act-change=g-cap]'); await glide('[data-act-change=g-stop]'); } },

  /* ----- running events */
  sales: { ch: 'Events', sel: win('sales'), t: 'Sales, read from Tabulah', d: 'Tickets sold, revenue and check-ins come from Tabulah, where tickets and guests live. Studio plans around them; it never sells.', set: () => focusOn('sales') },
  runshow: { ch: 'Events', sel: win('run'), t: 'Run of show', d: 'Tonight minute by minute, with who owns each cue. “Send the call sheet” gets the crew message ready; it waits for your yes.', set: () => focusOn('run'), go: () => tap(`${win('run')} [data-act=r-send]`, 900) },
  venues: { ch: 'Events', sel: win('venues'), t: 'Venues', d: 'Scored for this event’s guests and city. Hold one in a tap; the hold request waits in Needs you.', set: () => focusOn('venues'), go: () => tap(`${win('venues')} [data-act=v-hold]`, 900) },
  talent: { ch: 'Events', sel: win('talent'), t: 'Talent', d: 'People RASA has booked before, with their fee. Send an offer; RASA’s producer handles the contract.', set: () => focusOn('talent'), go: () => glide(`${win('talent')} [data-act=t-book]`) },

  /* ----- knowing what's going on */
  news: { ch: 'Knowing', sel: win('news'), t: 'News that matters', d: 'Scout reads the news around your events, cities, venues and platforms. You only hear about what could change an event, like rain on a show night.', set: () => focusOn('news'), go: () => glide(`${win('news')} .nw`) },
  newsping: { ch: 'Knowing', sel: win('news'), t: 'How loud the news is', d: '“Ping me for”: only urgent, important and up, or everything. Ask the crew turns a story into a plan; Got it clears it.', go: async () => { await choose(`${win('news')} [data-act-change=news-at]`, 80); await choose(`${win('news')} [data-act-change=news-at]`, 60); } },
  mbrief: { ch: 'Knowing', sel: win('brief'), t: 'The Monday brief', d: 'Every Monday at 7:00 the crew writes your week on one page: cash, margin, pipeline, the shows, what slipped and what needs you. Read it out, email it or ask about it.', ph: 'Your week on one page, every Monday at 7:00.', set: () => focusOn('brief'), go: async () => { await glide(`${win('brief')} [data-act=mb-read]`); await glide(`${win('brief')} [data-act=mb-mail]`); } },
  closeout: { ch: 'Knowing', sel: win('closeout'), t: 'The close-out pack', d: 'When a show ends, the crew packs the proof: the goal against target, the best posts, press, what each sponsor got back and the final invoice. One tap sends it to the client.', ph: 'The proof a show worked, packed and sent in one tap.', set: () => focusOn('closeout'), go: () => glide(`${win('closeout')} [data-act=co-send]`) },
  dash: { ch: 'Knowing', sel: win('dashboard'), t: 'Dashboard', d: 'Every event’s numbers on one screen: goals, budgets, ad spend, content, and what waits on you. Each number opens its window.', set: () => focusOn('dashboard'), go: () => glide(`${win('dashboard')} .kpi`) },
  dashrow: { ch: 'Knowing', sel: win('event'), t: 'Open any event', d: 'Tap an event in the table to open it: date, place, guests, the stage it’s in and what’s next.', go: async () => { await tap(`${win('dashboard')} tr[data-ev]`, 700); const w = S.wins.find(x => x.k === 'event'); if (w) { S.focus = w.id; os().setView('focus'); render(); } await W(300); } },
  brain: { ch: 'Knowing', sel: win('brain'), t: 'Brain: ask the documents', d: 'One: open Brain. Two: ask in plain words. Three: the answer comes with its source. Here it finds the curfew in the pier contract.', set: async () => { D.bview = 'list'; D.ans = null; await focusOn('brain'); },
    go: async () => { await type(`${win('brain')} [data-d=q]`, 'What time is the curfew?'); await tap(`${win('brain')} [data-form=brain] [type=submit]`, 900); if (!D.ans) { D.q = 'What time is the curfew?'; D.ans = brainAnswer(D.q); render(); } } },
  upload: { ch: 'Knowing', sel: `${win('brain')} [data-act=c-att]`, t: 'Add a document', d: 'Add a contract, rider or deck with +. It’s read once, filed under its event, and cited in every answer.', go: () => glide(`${win('brain')} [data-act=c-att]`) },
  brainmap: { ch: 'Knowing', sel: win('brain'), t: 'The Brain as a map', d: 'The same knowledge as a map: the workspace in the middle, each event around it, every document around its event. Tap one to read what the crew knows.', go: async () => { await tap(`${win('brain')} [data-act=b-view][data-k=map]`, 700); await tap(`${win('brain')} .bn.d`, 900); } },
  activity: { ch: 'Knowing', sel: win('activity'), t: 'Activity: every receipt', d: 'Who did what, of which kind, and what it cost. Filter by kind. Nothing here can be edited.', set: () => focusOn('activity'), go: async () => { const f = $$(`${win('activity')} [data-act=ac-f]`); if (f[2]) await tap(f[2], 600); if (f[0]) await tap(f[0], 400); } },

  /* ----- the crew and the setup */
  agents: { ch: 'The crew', sel: win('agents'), t: 'Your AI crew', d: 'Six agents each own a job: Producer, Promoter, Social, Ads, Finance and Scout, plus Ophelia in Tabulah. Set how far each may go on its own, see when it runs, and run it now.', set: () => focusOn('agents'), go: async () => { await glide(`${win('agents')} [data-act-change=ag-level]`); await tap(`${win('agents')} [data-act=ag-run]`, 900); } },
  models: { ch: 'The crew', sel: win('settings'), t: 'Who does what', d: 'You talk to one Conductor. It hands each ask to the right agent, and each job runs on the model you choose: a reasoning model for plans, a fast one for replies, a vision model for photos.', set: () => setTab('models'), go: () => glide(`${win('settings')} .flow`) },
  route: { ch: 'The crew', sel: win('settings'), t: 'The model for each job', d: 'Plans, replies, ads, news, photos, the voice and listening each get their own model. Smart routing sends easy work to the quickest model and saves the big ones for hard calls.', go: async () => { await glide(`${win('settings')} [data-act-change=route]`); await glide(`${win('settings')} [data-act-change=smart]`); } },
  addmodel: { ch: 'The crew', sel: win('settings'), t: 'Bring any model', d: 'Add model: its name, who makes it and what it’s for, then route a job to it. Owners and admins only.', go: async () => { if (!await tap(`${win('settings')} [data-act=m-add-o]`, 900)) return; await glide('#mname'); await tap(`${win('settings')} [data-act=m-add-x]`, 300); } },
  livemodel: { ch: 'The crew', sel: win('settings'), t: 'Plug in the real model', d: 'Off by default: the scripted crew answers everything. Paste the Conductor’s address and questions off the script go to a real model, with your events as context. The key stays on the server.', ph: 'Paste an address and off-script questions go to a real model.', set: () => setTab('models'), go: async () => { const f = $(`${win('settings')} [data-form=live-save]`); f?.scrollIntoView({ block: 'center', behavior: 'smooth' }); await glide('#liveurl'); } },
  crewrun: { ch: 'The crew', sel: win('runs'), t: 'Watch the crew work', d: 'Crew at work: every run today, which agent, which model, how long and what it cost. Open one to see each step, or replay it.', ph: 'Every run: the agent, the model, the time and the cost.', set: () => focusOn('runs'), go: async () => { await tap(`${win('runs')} .cwh`, 900); await glide(`${win('runs')} [data-cwrep]`); } },
  apps: { ch: 'Setup', sel: win('apps'), t: 'Connect an app', d: 'One: open Apps. Two: search or scroll. Three: Connect, and see the permissions. Only owners and admins can, and never through the chat, so nobody breaks a live connection.', set: () => focusOn('apps'),
    go: async () => { await type(`${win('apps')} [data-d=appQ]`, 'slack'); await W(300); const b = $(`${win('apps')} .app:not(.on) [data-act=app]`); if (b) await tap(b, 900); const q = $(`${win('apps')} [data-d=appQ]`); if (q) { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); } } },
  team: { ch: 'Setup', sel: win('settings'), t: 'Invite someone', d: 'Settings, Team and access. One: name. Two: email. Three: role. Four: Invite. They see only what their role allows.', set: () => setTab('team'),
    go: async () => { await type('[data-d="inv.name"]', 'Sofia Ruiz'); await type('[data-d="inv.email"]', 'sofia@rasa.world'); await choose('[data-d="inv.role"]', 'team'); await tap('.inv [type=submit]', 900); } },
  roles: { ch: 'Setup', sel: `${win('settings')} .acc`, t: 'Who can do what', d: 'Owner and Admin run everything. The RASA team works the events. A Client sees only their workspace: their events, deliveries to approve, and comments. Anything that posts, sends or spends still waits in Needs you.', go: () => glide(`${win('settings')} .acc`) },
  asclient: { ch: 'Setup', sel: win('deliveries') + '|#wsb', phSel: win('deliveries'), t: 'As the client sees it', d: 'From your avatar, tap Switch person. Marcus, at Rivian, sees only Rivian: its events, its deliveries and comments. No apps, no limits, no other clients.', set: () => space(),
    go: async () => { if (!phone()) { await tap('#meb', 900); if (!await tap('.mem [data-user=marcus]', 900)) asUser('marcus'); } else asUser('marcus'); await W(400); await focusOn('deliveries'); } },
  back: { ch: 'Setup', sel: '#wsb', phSel: '#tabs', t: 'Back as the owner', d: 'Switch back the same way, then pick RASA World again. Each person keeps their own chats.', set: () => space(),
    go: async () => { if (phone()) asUser('neeko'); else { await tap('#meb', 800); if (!await tap('.mem [data-user=neeko]', 600)) asUser('neeko'); } await W(300); if (S.ws !== 'hq') { if (!phone()) { await tap('#wsb', 700); await tap('.wsm [data-ws=hq]', 500); } if (S.ws !== 'hq') { S.ws = 'hq'; save(); render(); } } } },

  /* ----- sharing */
  share: { ch: 'Sharing', sel: '#top [data-act=share-all]', t: 'Share this board view', d: 'One link opens exactly this board: the same windows, layout and event. Choose view, comment or edit, then Copy link. Each window can be shared on its own too.', skipPhone: true, set: () => space(),
    go: async () => { await tap('#top [data-act=share-all]', 1800); closeMenus(); } },
  comments: { ch: 'Sharing', sel: win('deliveries'), t: 'Comment on a window', d: 'One: tap the speech bubble on any window. Two: write the note. Three: Post. The count shows on the window for everyone, the client included.', set: () => focusOn('deliveries'),
    go: async () => { if (!await tap(`${win('deliveries')} [data-wa=comment]`, 600)) return; await type('#cmtin', 'Love this cut. Can we see it with the music from the teaser?'); await tap('.cmt [type=submit]', 900); closeMenus(); } },

  /* ----- look and feel */
  look: { ch: 'Look', sel: win('settings'), t: 'Look and feel', d: 'Settings, Look and feel. Three themes: Glass, frosted over a glow. Light, flat and bright for daytime. And Flat, solid and quiet, like a chat app.', set: () => setTab('look'),
    go: async () => { await tap('[data-act=theme][data-k=glass]', 1500); await tap('[data-act=theme][data-k=light]', 1500); await tap('[data-act=theme][data-k=flat]', 900); } },
  background: { ch: 'Look', sel: win('settings'), t: 'Backgrounds', d: 'The Glow, plain, a photo that changes with the board, changing photos, or one you pick: show night, poolside, a villa, a light show and more.', go: async () => { await tap('[data-act=bg][data-k=bg-live]', 1500); await tap('[data-act=bg][data-k=bg-crew]', 1500); await tap('[data-act=bg][data-k=aurora]', 700); } },
  notify: { ch: 'Look', sel: win('settings'), t: 'Notifications', d: 'Choose what reaches you: what needs you, spend alerts, the daily summary, wins, and how important news has to be.', set: () => setTab('notify'), go: () => glide(`${win('settings')} [data-act-change=nt]`) },
  you: { ch: 'Look', sel: win('settings'), t: 'You', d: 'Your role, your workspaces and your chats. Reset the demo here to start fresh.', set: () => setTab('you') },
  guide: { ch: 'Look', sel: win('guide'), t: 'The guide', d: 'The whole marketing loop in ten steps, each with a button that does it. Open it from the rail any time.', set: () => focusOn('guide') },
  end: { ch: 'End', sel: null, t: 'That’s RASA Studio', d: 'Take the tour again from Tour at the top, pick a story, or choose “How do I…” whenever you need a hand.', ph: 'Take it again from Tour any time.', set: async () => { restore(); await space('today'); } },
};

/* ================================================================== what to watch */
const ALL = ['agents', 'models', 'route', 'addmodel', 'livemodel', 'crewrun', 'chat', 'chats', 'modes', 'doq', 'runplan', 'tray', 'needread', 'approve', 'decline', 'updates', 'askq', 'askmore', 'newsq', 'files', 'dictate', 'talkv', 'voiceset',
  'rail', 'ws', 'ev', 'layouts', 'views', 'space', 'zoom', 'grid', 'page', 'focus', 'add', 'wctl',
  'events', 'assets', 'cuts', 'viewer', 'tasks', 'timeline', 'creative', 'deliver', 'review', 'v2', 'approvecut', 'usepost', 'social', 'week', 'inbox', 'reply', 'hand', 'ads', 'raise', 'pause', 'budget', 'limits',
  'sales', 'runshow', 'venues', 'talent', 'news', 'newsping', 'mbrief', 'dash', 'dashrow', 'closeout', 'brain', 'upload', 'brainmap', 'activity', 'apps', 'team', 'roles', 'asclient', 'back',
  'share', 'comments', 'look', 'background', 'notify', 'you', 'guide', 'end'];
export const TOURS = {
  all: { name: 'Everything', ids: ALL, intro: 'RASA Studio is a workspace run by AI agents. You say what you want; the crew plans it, does the work, and asks before anything posts, sends or spends. First the crew, then everything they run.' },
  crew: { name: 'Meet the AI crew', intro: 'Who does what: the agents, the model behind each job, and how a job goes from one sentence to done.', ids: ['agents', 'models', 'route', 'addmodel', 'crewrun', 'doq', 'runplan', 'tray', 'approve', 'activity', 'end'] },
  launch: { name: 'Launch week', ev: 'e1', intro: 'Launch week for the Rivian R2: brief a teaser, approve it, cut it for every channel, post it and push the ads.', ids: ['ev', 'doq', 'runplan', 'deliver', 'review', 'v2', 'approvecut', 'assets', 'cuts', 'viewer', 'usepost', 'social', 'week', 'ads', 'raise', 'tray', 'approve', 'end'] },
  showday: { name: 'Show night', ev: 'e5', intro: 'Nights of Wonder is live in San Francisco tonight. Weather, the run of show, guests and approvals.', ids: ['ev', 'news', 'newsping', 'runshow', 'inbox', 'reply', 'hand', 'tray', 'approve', 'activity', 'end'],
    say: { news: 'Scout spotted heavy rain for Dec 19 to 21. It pinged you because the walk is outdoors; one tap asks the crew for a rain plan.' } },
  client: { name: 'Client approvals', ev: 'e1', intro: 'What Marcus at Rivian sees, and how he approves and comments.', ids: ['asclient', 'review', 'approvecut', 'comments', 'back', 'share', 'end'] },
  monday: { name: 'Monday numbers', intro: 'Monday morning, before the team call: the brief, every event’s numbers, the ads, the news and the crew.', ids: ['mbrief', 'events', 'dash', 'dashrow', 'ads', 'budget', 'news', 'agents', 'models', 'end'] },
  wrap: { name: 'Wrap and report', ev: 'e6', intro: 'Thrill City is wrapped: the close-out pack, the numbers, the documents, the receipts, and a board for the sponsor.', ids: ['closeout', 'dash', 'brain', 'brainmap', 'activity', 'share', 'end'] },
  setup: { name: 'Set up the studio', intro: 'For owners and admins: people, apps, agents, models, limits and the look.', ids: ['team', 'roles', 'apps', 'agents', 'models', 'route', 'addmodel', 'livemodel', 'limits', 'notify', 'voiceset', 'look', 'background', 'end'] },
};
export const HOW = {
  brief: { name: 'Brief a video or design', intro: 'One: Creative desk. Two: pick what you need. Three: say what it’s for. Four: send it. Then review the draft in Deliveries.', ids: ['creative', 'deliver', 'review', 'v2', 'approvecut', 'end'] },
  approvecut: { name: 'Approve or send back a draft', intro: 'Deliveries: ask for changes in a line, get the next version, approve it, and use it in a post.', ids: ['deliver', 'review', 'v2', 'approvecut', 'usepost', 'end'] },
  post: { name: 'Post or schedule', intro: 'Social: an approved asset, the channels, the caption, the time. Then it’s on the week.', ids: ['usepost', 'social', 'week', 'end'] },
  reply: { name: 'Reply to comments and DMs', intro: 'The social inbox: filter, draft a reply, send it, and hand guest questions to Tabulah.', ids: ['inbox', 'reply', 'hand', 'end'] },
  needs: { name: 'Approve what’s waiting', intro: 'Needs you: read exactly what will happen, then approve or decline. Updates holds everything else.', ids: ['tray', 'needread', 'approve', 'decline', 'updates', 'end'] },
  assets: { name: 'Find an asset or a cut', intro: 'Assets: every approved piece by event, its cuts for each channel, and how to ask for another.', ids: ['assets', 'cuts', 'viewer', 'usepost', 'end'] },
  work: { name: 'See who’s doing what', intro: 'Events, the Work board and the Timeline: every event, every task and how they line up.', ids: ['events', 'tasks', 'timeline', 'end'] },
  ads: { name: 'Raise or pause an ad', intro: 'Ads: check pacing, raise a budget (it waits for you), approve it, or pause one.', ids: ['ads', 'raise', 'tray', 'approve', 'pause', 'end'] },
  ask: { name: 'Ask the crew anything', intro: 'Chat: ask in your words, get the answer and a button to act on it.', ids: ['chat', 'modes', 'askq', 'askmore', 'newsq', 'end'] },
  job: { name: 'Give the crew a job', intro: 'Say what you want done, read the plan, run it, and approve what needs you.', ids: ['chat', 'doq', 'runplan', 'tray', 'approve', 'end'] },
  voice: { name: 'Talk to it by voice', intro: 'Dictate with the mic, or talk it through hands-free with the wave. Choose the voice in Settings.', ids: ['chat', 'dictate', 'talkv', 'voiceset', 'end'] },
  docs: { name: 'Find it in the documents', intro: 'Brain: ask in plain words, get the answer with its source, add documents, see the map.', ids: ['brain', 'upload', 'brainmap', 'files', 'end'] },
  news: { name: 'Catch important news', intro: 'News: what Scout found, how loud it should be, and how it reaches you.', ids: ['news', 'newsping', 'newsq', 'notify', 'end'] },
  numbers: { name: 'See every event’s numbers', intro: 'Dashboard: goals, budgets, ad spend and content for every event, then open one.', ids: ['dash', 'dashrow', 'budget', 'sales', 'end'] },
  board: { name: 'Arrange my board', intro: 'Layouts for each phase, then move and resize windows, zoom, Fit, Tidy, Grid, Page, Focus and adding windows.', ids: ['layouts', 'rail', 'space', 'zoom', 'grid', 'page', 'focus', 'add', 'wctl', 'end'] },
  share: { name: 'Share with a client', intro: 'Share a board or a window, comment on it, and see what the client sees.', ids: ['share', 'comments', 'asclient', 'back', 'end'] },
  invite: { name: 'Invite someone and set access', intro: 'Settings, Team and access: invite, pick the role, and check who can do what.', ids: ['team', 'roles', 'asclient', 'back', 'end'] },
  connect: { name: 'Connect Instagram or any app', intro: 'Apps: search, connect, see the permissions. Owners and admins only, never through the chat.', ids: ['apps', 'week', 'end'] },
  models: { name: 'Choose the AI models', intro: 'Settings, Models: who does what, the model for each job, smart routing, adding a model and plugging in the real one.', ids: ['models', 'route', 'addmodel', 'livemodel', 'end'] },
  crewruns: { name: 'See what the crew did', intro: 'Crew at work: every run, step by step, with the model and the cost.', ids: ['crewrun', 'end'] },
  mondayhow: { name: 'Read the Monday brief', intro: 'Your week on one page: read it out, email it or ask about it.', ids: ['mbrief', 'end'] },
  closehow: { name: 'Close out a show', intro: 'The close-out pack: results, posts, press, sponsors and the final invoice, sent to the client.', ids: ['closeout', 'end'] },
  limits: { name: 'Set spend limits', intro: 'Settings, Spend limits, and the Budget window.', ids: ['limits', 'budget', 'end'] },
  showday: { name: 'Run show night', intro: 'The news, the run of show, the call sheet, guest messages and approvals.', ids: ['news', 'runshow', 'inbox', 'hand', 'tray', 'end'], ev: 'e5' },
  book: { name: 'Book a venue or talent', intro: 'Venues scored for your event, talent with fees, and the approvals they wait for.', ids: ['venues', 'talent', 'tray', 'end'] },
  look: { name: 'Change the look', intro: 'Settings, Look and feel: Glass, Flat or Light, and the background.', ids: ['look', 'background', 'end'] },
  chats: { name: 'Start, find or clear a chat', intro: 'Your chats: new, switch, delete, or say “clear the chat”.', ids: ['chat', 'chats', 'modes', 'end'] },
};


setupTour({ key: 'rasa-os', steps: STEPS, tours: TOURS, how: HOW, title: 'Meet the AI crew that runs your events', closeMenus,
  find: 'The tour is always one tap away: Tour, at the top.', pops: '.menu',
  getTheme: () => S.theme, setTheme: t => { S.theme = t; save(); render(); },
  onBegin: x => { if (x.ev) S.ev = x.ev; document.getElementById('cond')?.classList.remove('min'); },
  snapshot: () => ({ theme: S.theme, bg: S.bg, user: S.user }),
  restore: b => { S.theme = b.theme; S.bg = b.bg; save(); if (S.user !== b.user) os().switchUser(b.user); else render(); } });
export const startTour = (auto, k) => start(k);
export const offerTour = () => offer(600);
