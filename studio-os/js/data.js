// Studio OS sample data. Events, venues and talent come from Studio 1 so both versions tell the same story;
// everything marketing (apps, posts, campaigns, deliveries, inbox) lives here. All of it is labelled sample data.
export { EVENTS, VENUES, TALENT, RUN, TODAY } from '../../studio/js/data.js?v=25';

// a Studio 1 image path, seen from this folder
export const im = p => !p ? '' : p.startsWith('img/') ? '../studio/' + p : p;

export const WORKSPACES = [
  { id: 'hq', name: 'RASA World', sub: 'RASA HQ', img: '../studio/img/m-purple.webp', client: null },
  { id: 'rivian', name: 'Rivian', sub: 'Client · Elevate', img: '../studio/img/ev-rivian.webp', client: 'rivian' },
  { id: 'aston', name: 'Aston Martin', sub: 'Client · Manifest', img: '../studio/img/ev-aston.webp', client: 'aston' },
];

// the team: who uses Studio and what each role may do. Clients see only their own workspace.
export const TEAM = [
  { id: 'neeko', name: 'Ahmad Muhaisen', title: 'CEO and Co-founder, RASA', role: 'owner', ws: ['hq', 'rivian', 'aston'] },
  { id: 'jordan', name: 'Jordan Reyes', title: 'Executive producer, RASA', role: 'team', ws: ['hq', 'rivian', 'aston'] },
  { id: 'sam', name: 'Sam Okafor', title: 'Social and partnerships, RASA', role: 'team', ws: ['hq', 'rivian', 'aston'] },
  { id: 'lena', name: 'Lena Moreau', title: 'Finance, RASA', role: 'admin', ws: ['hq', 'rivian', 'aston'] },
  { id: 'marcus', name: 'Marcus Lee', title: 'Experiential marketing, Rivian', role: 'client', ws: ['rivian'] },
  { id: 'clara', name: 'Clara Weiss', title: 'Brand experience, Aston Martin', role: 'client', ws: ['aston'] },
];
export const ROLES = {
  owner: ['Owner', 'Everything: apps, team, limits, every workspace.'],
  admin: ['Admin', 'Everything except ownership: connects apps, manages the team and the spend limits.'],
  team: ['RASA team', 'Runs the work in every client workspace: posts, ads, inbox, briefs and approvals. Can’t connect apps, change the team or the limits.'],
  client: ['Client', 'Their own workspace only: briefs RASA, reviews deliveries, approves what posts, sends or spends, and talks to the crew.'],
};
// what each permission needs
export const PERMS = { apps: ['owner', 'admin'], team: ['owner', 'admin'], limits: ['owner', 'admin'], agents: ['owner', 'admin', 'team'], operate: ['owner', 'admin', 'team'] };

// the connected-apps hub. kind: what Studio may do with it (read, write, send, spend)
export const APPS = [
  ['Social', [
    ['ig', 'Instagram', 'IG', '#e1306c', 'Post, schedule, reels and stories; read comments and DMs', ['read', 'send'], 'live'],
    ['tt', 'TikTok', 'TT', '#25f4ee', 'Post and schedule; read comments', ['read', 'send'], 'live'],
    ['yt', 'YouTube', 'YT', '#ff3b3b', 'Upload recaps and shorts; read comments', ['read', 'send'], 'off'],
    ['x', 'X', 'X', '#f3f2f7', 'Post and reply', ['read', 'send'], 'off'],
    ['li', 'LinkedIn', 'in', '#4f9bff', 'Company page posts for B2B events', ['read', 'send'], 'live'],
    ['th', 'Threads', '@', '#c3b2ff', 'Post and reply', ['read', 'send'], 'off'],
  ]],
  ['Ads', [
    ['meta', 'Meta Ads', 'M', '#4f9bff', 'Campaigns, audiences, budgets on Instagram and Facebook', ['read', 'write', 'spend'], 'live'],
    ['tta', 'TikTok Ads', 'TA', '#25f4ee', 'Spark ads and budgets', ['read', 'write', 'spend'], 'live'],
    ['gads', 'Google Ads', 'G', '#ffd6a8', 'Search and YouTube campaigns', ['read', 'write', 'spend'], 'off'],
    ['spot', 'Spotify Ads', 'S', '#9ef0c4', 'Audio ads around a lineup drop', ['read', 'write', 'spend'], 'off'],
  ]],
  ['Selling', [
    ['tab', 'Tabulah', 'T', '#c3b2ff', 'Tickets, tables, guests and check-in. Studio reads sales and hands guest messages to Ophelia', ['read'], 'live'],
    ['shop', 'Shopify', 'Sh', '#9ef0c4', 'Event merch drops', ['read', 'write'], 'off'],
    ['stripe', 'Stripe', '$', '#b49cff', 'Deposits, invoices, sponsor payments', ['read', 'write'], 'live'],
  ]],
  ['From RASA’s creative team', [
    ['frame', 'Frame.io', 'F', '#8fd3ff', 'Where RASA’s editors deliver cuts for your review', ['read'], 'live'],
    ['drive', 'Google Drive', 'D', '#ffd6a8', 'Decks, riders, floor plans, final files', ['read', 'write'], 'live'],
    ['figma', 'Figma', 'Fi', '#ff9fd8', 'View the key art and site designs RASA shares', ['read'], 'off'],
    ['dbx', 'Dropbox', 'Db', '#4f9bff', 'Photo and video hand-off after the show', ['read'], 'off'],
  ]],
  ['Team and messages', [
    ['slack', 'Slack', 'Sl', '#ff9fd8', 'Crew channel, alerts, show-day incidents', ['read', 'send'], 'live'],
    ['wa', 'WhatsApp Business', 'W', '#9ef0c4', 'Vendor and talent threads', ['read', 'send'], 'off'],
    ['gmail', 'Gmail', 'Gm', '#ff9fb0', 'Briefs, vendor replies, press', ['read', 'send'], 'live'],
    ['cal', 'Google Calendar', 'C', '#8fd3ff', 'Milestones, calls, holds', ['read', 'write'], 'live'],
    ['notion', 'Notion', 'N', '#f3f2f7', 'Production docs', ['read'], 'off'],
  ]],
  ['Money and data', [
    ['qb', 'QuickBooks', 'Q', '#9ef0c4', 'Vendor bills and margins', ['read', 'write'], 'off'],
    ['sign', 'DocuSign', 'DS', '#ffd6a8', 'Contracts and riders', ['read', 'send'], 'live'],
    ['ga', 'Google Analytics', 'GA', '#ffd6a8', 'Event site traffic and conversions', ['read'], 'live'],
  ]],
].map(([g, list]) => [g, list.map(([id, name, mono, color, does, perms, st]) => ({ id, name, mono, color, does, perms, st }))]);

export const CH = { ig: ['Instagram', 'IG'], tt: ['TikTok', 'TT'], li: ['LinkedIn', 'in'], x: ['X', 'X'], yt: ['YouTube', 'YT'], th: ['Threads', '@'] };

// deliveries from RASA's creative team: made by people, reviewed here, then usable in posts and ads
export const DELIVERIES = [
  { id: 'd1', ev: 'e1', title: 'Launch teaser reel', kind: 'Reel · 0:15', img: '../studio/img/m-rivian4.webp', by: 'Ana Ruiz, editor', v: 2, state: 'review', due: 'Dec 17' },
  { id: 'd2', ev: 'e1', title: 'Key art, three sizes', kind: 'Key art', img: '../studio/img/hx-rivian.webp', by: 'Leo Park, designer', v: 3, state: 'approved', due: 'Dec 12' },
  { id: 'd3', ev: 'e1', title: 'Test-drive carousel', kind: 'Carousel · 5', img: '../studio/img/m-carousel.webp', by: 'Ana Ruiz, editor', v: 1, state: 'approved', due: 'Dec 14' },
  { id: 'd4', ev: 'e2', title: 'Lineup drop stories', kind: 'Story set · 6', img: '../studio/img/m-lasers.webp', by: 'Mila Chen, motion', v: 1, state: 'review', due: 'Dec 18' },
  { id: 'd5', ev: 'e2', title: 'Pier Play aftermovie cut', kind: 'Video · 0:45', img: '../studio/img/hx-pierplay.webp', by: 'Ana Ruiz, editor', v: 2, state: 'approved', due: 'Dec 10' },
  { id: 'd6', ev: 'e4', title: 'Vantage invitation film', kind: 'Video · 0:30', img: '../studio/img/hx-aston.webp', by: 'Leo Park, director', v: 1, state: 'changes', due: 'Dec 19' },
  { id: 'd7', ev: 'e3', title: 'Lounge night key art', kind: 'Key art', img: '../studio/img/hx-delta.webp', by: 'Leo Park, designer', v: 1, state: 'review', due: 'Dec 20' },
  { id: 'd8', ev: 'e5', title: 'Wonder walk reels', kind: 'Reel · 0:20', img: '../studio/img/m-purple.webp', by: 'Mila Chen, motion', v: 2, state: 'approved', due: 'Dec 8' },
];

export const POSTS = [
  { id: 'p1', ev: 'e1', ch: ['ig', 'tt'], asset: 'd3', caption: 'Drive it before anyone else. Feb 26, Santa Monica Pier. Test drives open now.', at: '2026-12-17T18:00', state: 'scheduled' },
  { id: 'p2', ev: 'e1', ch: ['li'], asset: 'd2', caption: 'R2 Launch Night: 600 guests, one pier, the first test drives in LA.', at: '2026-12-19T09:00', state: 'scheduled' },
  { id: 'p3', ev: 'e1', ch: ['ig'], asset: 'd2', caption: 'Rivian R2 Launch Night. Save the date: February 26.', at: '2026-12-14T19:00', state: 'posted', reach: 48200 },
  { id: 'p4', ev: 'e2', ch: ['ig', 'tt'], asset: 'd5', caption: 'Pier Play is back. Summer Edition, June 12–13. Presale Friday.', at: '2026-12-18T17:00', state: 'scheduled' },
  { id: 'p5', ev: 'e2', ch: ['tt'], asset: 'd5', caption: 'POV: 5,000 people and one Ferris wheel.', at: '2026-12-12T20:00', state: 'posted', reach: 212000 },
  { id: 'p6', ev: 'e5', ch: ['ig'], asset: 'd8', caption: 'Floor 1 tonight. Nights of Wonder runs until Dec 27.', at: '2026-12-16T17:30', state: 'posted', reach: 31400 },
  { id: 'p7', ev: 'e5', ch: ['ig', 'tt'], asset: 'd8', caption: 'Last ten nights. Bring someone.', at: '2026-12-20T18:00', state: 'scheduled' },
];

export const CAMPAIGNS = [
  { id: 'c1', ev: 'e1', ch: 'meta', name: 'Test drives · LA lookalikes', budget: 18000, spent: 9400, cpa: 21, roas: null, conv: 448, unit: 'test-drive sign-ups', state: 'live' },
  { id: 'c2', ev: 'e1', ch: 'tta', name: 'Teaser · Spark ads', budget: 8000, spent: 6900, cpa: 34, roas: null, conv: 203, unit: 'test-drive sign-ups', state: 'live' },
  { id: 'c3', ev: 'e2', ch: 'meta', name: 'Presale · Pier Play alumni', budget: 22000, spent: 11800, cpa: 9, roas: 6.4, conv: 1310, unit: 'tickets', state: 'live' },
  { id: 'c4', ev: 'e2', ch: 'tta', name: 'Lineup drop · 21–34 LA', budget: 15000, spent: 13900, cpa: 14, roas: 4.1, conv: 990, unit: 'tickets', state: 'live' },
  { id: 'c5', ev: 'e5', ch: 'meta', name: 'Last nights · Bay Area', budget: 12000, spent: 10100, cpa: 11, roas: 5.2, conv: 918, unit: 'tickets', state: 'live' },
  { id: 'c6', ev: 'e4', ch: 'meta', name: 'Private viewing · HNW lookalikes', budget: 6000, spent: 0, cpa: null, roas: null, conv: 0, unit: 'viewing requests', state: 'review' },
];

export const INBOX = [
  { id: 'm1', ev: 'e1', ch: 'ig', kind: 'comment', who: '@janelle.drives', text: 'Is the test drive free or do I need a ticket??', t: '12 min', state: 'new' },
  { id: 'm2', ev: 'e2', ch: 'tt', kind: 'comment', who: '@ferriswheelfan', text: 'who is headlining this year 👀', t: '25 min', state: 'new' },
  { id: 'm3', ev: 'e2', ch: 'ig', kind: 'dm', who: '@sunset.collective', text: 'Hi! We’re a creator collective, 1.1M combined. Any room for a content partnership at Pier Play?', t: '1 h', state: 'new' },
  { id: 'm4', ev: 'e1', ch: 'li', kind: 'comment', who: 'Dana Whitfield, Motor Trend', text: 'Is there a press slot for the launch night? Happy to bring a crew.', t: '2 h', state: 'new' },
  { id: 'm5', ev: 'e5', ch: 'ig', kind: 'dm', who: '@miles.k', text: 'Bought 2 tickets for Saturday but put the wrong email. Can you fix it?', t: '3 h', state: 'new', guest: true },
  { id: 'm6', ev: 'e5', ch: 'ig', kind: 'comment', who: '@wonder.sf', text: 'Floor 3 was unreal last night', t: '5 h', state: 'replied' },
];

export const AGENTS = [
  { id: 'producer', name: 'Producer', does: 'Run of show, vendors, venue holds, call sheets', level: 'draft', icon: 'crew', every: 'Fridays 10:00 · run-of-show check', last: 'Today 08:12' },
  { id: 'promoter', name: 'Promoter', does: 'Writes briefs for RASA’s creative team and tracks every delivery', level: 'draft', icon: 'wand', every: 'Daily 09:00 · delivery status', last: 'Today 09:00' },
  { id: 'social', name: 'Social', does: 'Schedules approved posts, drafts replies to comments and DMs', level: 'approve', icon: 'msg', every: 'Every 2 h · new comments and DMs', last: '14 min ago' },
  { id: 'ads', name: 'Ads', does: 'Pacing and budgets; pauses a campaign when cost per result runs high', level: 'approve', icon: 'chart', every: 'Every 6 h · pacing check', last: '2 h ago' },
  { id: 'finance', name: 'Finance', does: 'Vendor bills, deposits, spend against budget', level: 'suggest', icon: 'cash', every: 'Mondays 08:00 · spend digest', last: 'Mon 08:00' },
  { id: 'scout', name: 'Scout', does: 'Reads the news around your events, cities, venues and platforms; pings you only when it could change an event', level: 'suggest', icon: 'globe', every: 'Every 30 min · news watch', last: '9 min ago' },
  { id: 'ophelia', name: 'Ophelia (Tabulah)', does: 'Guests, tickets, presales and guest messages. Lives in Tabulah; Studio hands these to her', level: 'external', icon: 'ticket', every: 'Runs in Tabulah', last: 'Linked' },
];
export const LEVELS = [['suggest', 'Suggests only'], ['draft', 'Drafts for you'], ['approve', 'Acts after you approve'], ['auto', 'Acts alone under the limit']];

// approvals: every outward action waits here with its class, exact payload, cost and expiry. It runs once.
export const NEEDS = [
  { id: 'n1', cls: 'send', ev: 'e1', agent: 'social', title: 'Post the test-drive carousel', payload: [['Channels', 'Instagram, TikTok'], ['When', 'Dec 17, 6:00 pm'], ['Caption', 'Drive it before anyone else. Feb 26, Santa Monica Pier. Test drives open now.'], ['Asset', 'Test-drive carousel v1, approved by you']], cost: 0, exp: 'in 1 day', link: 'p1' },
  { id: 'n2', cls: 'spend', ev: 'e2', agent: 'ads', title: 'Raise the lineup-drop budget', payload: [['Campaign', 'TikTok Ads · Lineup drop · 21–34 LA'], ['Change', '$15,000 → $20,000'], ['Why', '93% spent, cost per ticket $14 against a $16 target'], ['Runs until', 'Dec 31']], cost: 5000, exp: 'in 2 days', link: 'c4' },
  { id: 'n3', cls: 'send', ev: 'e1', agent: 'social', title: 'Reply to Motor Trend on LinkedIn', payload: [['To', 'Dana Whitfield, Motor Trend'], ['Reply', 'Yes, we’d love to have you. We’ll send the press slot details by email today.'], ['Channel', 'LinkedIn comment']], cost: 0, exp: 'in 6 hours', link: 'm4' },
  { id: 'n4', cls: 'write', ev: 'e1', agent: 'promoter', title: 'Brief: event site, ticket page update', payload: [['To', 'RASA creative team'], ['What', 'Add the test-drive sign-up and the run of show to the event site'], ['Due', 'Dec 20'], ['Fee', 'Included in Elevate']], cost: 0, exp: 'in 3 days' },
  { id: 'n5', cls: 'spend', ev: 'e4', agent: 'ads', title: 'Start the private-viewing campaign', payload: [['Campaign', 'Meta Ads · Private viewing · HNW lookalikes'], ['Budget', '$6,000 over 14 days'], ['Audience', 'Lookalikes of past Aston Martin guests, Beverly Hills radius']], cost: 6000, exp: 'in 2 days', link: 'c6' },
];

export const RECEIPTS = [
  { t: 'Today 09:14', who: 'Social', cls: 'send', what: 'Posted “Floor 1 tonight” to Instagram', ev: 'e5', cost: 0 },
  { t: 'Today 08:40', who: 'You', cls: 'write', what: 'Approved key art v3 for Rivian R2 Launch Night', ev: 'e1', cost: 0 },
  { t: 'Today 08:12', who: 'Producer', cls: 'read', what: 'Checked the run of show for Nights of Wonder: no gaps', ev: 'e5', cost: 0 },
  { t: 'Yesterday 18:02', who: 'Ads', cls: 'spend', what: 'Moved $1,200 from Meta to TikTok within the approved Pier Play budget', ev: 'e2', cost: 0 },
  { t: 'Yesterday 16:30', who: 'Promoter', cls: 'write', what: 'Sent the lineup-drop story brief to RASA’s motion team', ev: 'e2', cost: 0 },
  { t: 'Yesterday 11:05', who: 'You', cls: 'spend', what: 'Approved $9,000 for arrival, valet and press wall', ev: 'e4', cost: 9000 },
];

// the Brain: documents Studio answers from, always with the source
export const DOCS = [
  { id: 'b1', ev: 'e1', title: 'Rivian R2 brief', kind: 'Brief', text: 'Goal: 1,200 test drives booked. 600 guests on Santa Monica Pier, Feb 26. Tone: adventurous, quiet luxury, no stunts. Press: Motor Trend, Electrek, The Verge invited. Must: test-drive lane on the deck, charging lounge.' },
  { id: 'b2', ev: 'e1', title: 'Santa Monica Pier contract', kind: 'Contract', text: 'Load-in from 6:00 am. Amplified sound ends 11:00 pm. Fire marshal walk-through the day before. Deposit 30% paid, balance due 14 days before. Weather plan: tent on the west deck.' },
  { id: 'b3', ev: 'e1', title: 'Sora Vale rider', kind: 'Rider', text: 'Headline set 60 minutes. Two CDJ-3000 and a DJM-V10. Green room for 6. Arrival 90 minutes before set. Fee $35K, 50% on signing.' },
  { id: 'b4', ev: 'e6', title: 'Thrill City 2026 report', kind: 'Report', text: '9,800 guests, 38% returning. NPS 71. Best channel: TikTok Spark ads at $12 per ticket. Aston Martin lounge: 640 VIP scans, 112 viewing requests.' },
  { id: 'b5', ev: 'e2', title: 'Pier Play sponsor deck', kind: 'Deck', text: 'Presenting partner $100K. Brand village $40K. Activation zone $20K. Audience 62% aged 21–34, LA music, fashion and creator scene.' },
  { id: 'b6', ev: null, title: 'RASA brand and tone guide', kind: 'Guide', text: 'Write short. No exclamation marks. Say what happens, not how amazing it is. Photos over renders. Every post names the date and the place.' },
];

export const BUDGET_SPLIT = [['Venue', .22], ['Production and AV', .3], ['Talent', .12], ['Food and bar', .14], ['Marketing', .1], ['Staff and security', .07], ['Contingency', .05]];
// one set of budget lines for every window (Budget, Finance, the Conductor): planned and spent per line, adding up to the event's own totals
export function budgetLines(e) {
  if (!e?.budget) return [];
  const w = BUDGET_SPLIT.map(([, s], i) => s * [1.2, .95, .7, 1.05, .8, 1.1, .3][i]), tw = w.reduce((a, x) => a + x, 0);
  const L = BUDGET_SPLIT.map(([l, s], i) => [l, Math.round(e.budget * s), Math.round((e.spent || 0) * w[i] / tw)]);
  L.forEach(x => { x[2] = Math.min(x[2], x[1]); }); const gap = (e.spent || 0) - L.reduce((a, x) => a + x[2], 0); if (gap > 0) { const r = L.find(x => x[1] - x[2] >= gap); if (r) r[2] += gap; }
  return L;
}

// the news Scout reads (sample headlines for the demo). score: how much it could change an event, 0-100
export const NEWS = [
  { id: 'nw1', ev: 'e5', tag: 'Weather', src: 'Weather service', t: '22 min ago', score: 92, title: 'Heavy rain forecast for the Bay Area, Dec 19–21', why: 'Nights of Wonder has an outdoor walk on all three nights. Rain plan and a guest message may be needed.', q: 'Make a rain plan for Nights of Wonder on Dec 19–21' },
  { id: 'nw2', ev: 'e1', tag: 'Venue', src: 'Local news', t: '1 h ago', score: 84, title: 'Santa Monica to review late-night sound limits on the pier', why: 'R2 Launch Night’s headline set runs until 10:30 pm. A 10 pm limit would cut its last 30 minutes.', q: 'What happens to R2 Launch Night if the pier sound limit moves to 10 pm?' },
  { id: 'nw3', tag: 'Platform', src: 'Platform update', t: '3 h ago', score: 71, title: 'Meta narrows lookalike targeting for event ads from January', why: 'Three live campaigns use lookalikes (test drives, presale, last nights). Costs may rise.', q: 'Which of our campaigns use lookalikes, and what should we change before January?' },
  { id: 'nw4', ev: 'e4', tag: 'Competition', src: 'Trade press', t: '5 h ago', score: 62, title: 'A rival luxury marque books a Beverly Hills preview the same week', why: 'Same guest list profile as the Vantage Preview on Jan 29. RSVPs may split.', q: 'Should we move up the Vantage Preview invitations?' },
  { id: 'nw5', ev: 'e3', tag: 'City', src: 'Local news', t: 'Yesterday', score: 55, title: 'Miami Beach extends spring-break rules into mid-March', why: 'Delta One Lounge Night is March 14: permits, street closures and security may change.', q: 'Check the permits for Delta One Lounge Night against the spring-break rules' },
  { id: 'nw6', ev: 'e2', tag: 'Culture', src: 'Music press', t: 'Yesterday', score: 44, title: 'Two LA festivals announce dates near Pier Play weekend', why: 'Pier Play is June 12. Worth watching ticket pace after the lineup drop.', q: 'How is Pier Play’s ticket pace against last year?' },
  { id: 'nw7', tag: 'Industry', src: 'Trade survey', t: 'Mon', score: 30, title: 'Brands plan bigger experiential budgets for 2027', why: 'Good context for sponsor decks and new client pitches.', q: 'Add this to the sponsor deck talking points' },
  { id: 'nw8', tag: 'Platform', src: 'Platform update', t: 'Mon', score: 22, title: 'TikTok adds event RSVP stickers to posts', why: 'A small win for invitations: worth a test on the next story set.', q: 'Brief a TikTok story set with the RSVP sticker' },
];
// the models the crew runs on. Admins add them (with a key, in Apps); the team routes each job to one
export const MODELS = [
  { id: 'claude', name: 'Claude', by: 'Anthropic', kind: 'Reasoning', where: 'Cloud', note: 'Plans, writing, long documents', on: true },
  { id: 'claude-fast', name: 'Claude (fast)', by: 'Anthropic', kind: 'Fast', where: 'Cloud', note: 'Quick answers, replies, tagging', on: true },
  { id: 'gemini', name: 'Gemini', by: 'Google', kind: 'Vision', where: 'Cloud', note: 'Reads photos, video and long PDFs', on: true },
  { id: 'gpt', name: 'GPT', by: 'OpenAI', kind: 'Reasoning', where: 'Cloud', note: 'A second opinion on plans and copy', on: false },
  { id: 'llama', name: 'Llama', by: 'Meta, open weights', kind: 'Fast', where: 'Your server', note: 'Private data that never leaves RASA', on: false },
  { id: 'kokoro', name: 'Kokoro', by: 'Open source', kind: 'Voice', where: 'On device', note: 'The natural voice, free', on: true },
  { id: 'whisper', name: 'Whisper', by: 'Open source', kind: 'Listening', where: 'On device', note: 'Turns speech into text', on: true },
];
export const JOBS = [
  ['conductor', 'Conductor: reads each ask and hands it to the right agent', 'text', 'claude'], ['producer', 'Producer agent', 'text', 'claude'], ['promoter', 'Promoter agent', 'text', 'claude'],
  ['social', 'Social agent: replies and captions', 'text', 'claude-fast'], ['ads', 'Ads agent', 'text', 'claude-fast'], ['finance', 'Finance agent', 'text', 'claude'],
  ['scout', 'Scout: the news watch', 'text', 'claude-fast'], ['brain', 'Brain: answers from documents', 'text', 'claude'], ['vision', 'Reads photos and files', 'vision', 'gemini'],
  ['voice', 'Speaks', 'voice', 'kokoro'], ['ears', 'Listens', 'listen', 'whisper'],
];
