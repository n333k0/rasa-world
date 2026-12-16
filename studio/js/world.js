// Sample data for the portals around the events: deals, the 2027 calendar, money, files, messages, review rounds,
// venue dates, talent offers and the guest's wallet. Illustrative only.

// Who decides each approval (account id). Clients only ever see the ones addressed to them.
export const APPROVAL_FOR = { a1: 'aston', a2: 'pier', a3: 'delta', a4: 'rivian', a5: 'hq', a6: 'rivian', a7: 'northwind', a8: 'aston' };

// Sales pipeline, by RASA's three service models plus white-label and Tabulah.
export const DEAL_STAGES = [['lead', 'Lead'], ['qualified', 'Qualified'], ['proposal', 'Proposal'], ['negotiation', 'Negotiation'], ['won', 'Won']];
export const DEALS = [
  { id: 'd1', name: 'Lumen Audio launch', acct: null, brief: 'b1', model: 'Elevate', stage: 'qualified', value: 210000, prob: .4, owner: 'u2', next: 'Send preliminary plan', due: 'Dec 18' },
  { id: 'd2', name: 'Nomad Tequila brand village', acct: 'nomad', brief: 'b2', model: 'Activate', stage: 'proposal', value: 40000, prob: .6, owner: 'u3', next: 'Package sent via Halo', due: 'Dec 20' },
  { id: 'd3', name: 'Northwind Client Summit', acct: 'northwind', brief: 'b3', model: 'White-label', stage: 'negotiation', value: 390000, prob: .7, owner: 'u3', next: 'Concept approval', due: 'Dec 21' },
  { id: 'd4', name: 'Aston Martin at Thrill City 2027', acct: 'aston', model: 'Activate', stage: 'proposal', value: 60000, prob: .5, owner: 'u3', next: 'Renewal call', due: 'Jan 9' },
  { id: 'd5', name: 'Delta One Lounge Night', acct: 'delta', model: 'Elevate', stage: 'won', value: 180000, prob: 1, owner: 'u2', next: 'In production', due: '' },
  { id: 'd6', name: 'Rivian R2 Launch Night', acct: 'rivian', model: 'Elevate', stage: 'won', value: 420000, prob: 1, owner: 'u2', next: 'In production', due: '' },
  { id: 'd7', name: 'MONUMENTS Paris presenting partner', acct: null, model: 'Activate', stage: 'lead', value: 250000, prob: .15, owner: 'u3', next: 'Shortlist luxury houses', due: 'Jan 15' },
  { id: 'd8', name: 'Afterglow Society on Tabulah Pro', acct: 'afterglow', model: 'Tabulah', stage: 'won', value: 14400, prob: 1, owner: 'u3', next: 'Onboarded', due: '' },
  { id: 'd9', name: 'Six Flags venue programme 2027', acct: null, model: 'Venue programme', stage: 'qualified', value: 300000, prob: .35, owner: 'u1', next: 'Revenue share terms', due: 'Jan 20' },
];

// RASA's own events for 2027, with sponsorship inventory a brand can book.
export const CALENDAR = [
  { id: 'c1', ev: 'e2', name: 'Pier Play: Summer Edition', date: 'Jun 12–13, 2027', city: 'Santa Monica Pier', img: 'img/ev-pierplay.webp', guests: '5,000 a night', aud: '62% 21–34 · music, fashion, LA creators',
    packs: [['Presenting partner', 100000, 1, 0], ['Brand village', 40000, 3, 1], ['Activation zone', 20000, 6, 2], ['Ticket tier partner', 8000, 4, 1]] },
  { id: 'c2', ev: null, name: 'MONUMENTS: Paris', date: 'Sep 18, 2027', city: 'Paris landmark', img: 'img/ev-eiffel.webp', guests: '900, invitation only', aud: 'Luxury, art and fashion week guests',
    packs: [['Presenting partner', 250000, 1, 0], ['Salon partner', 60000, 2, 0], ['Champagne partner', 35000, 1, 0]] },
  { id: 'c3', ev: null, name: 'Thrill City 2027', date: 'Oct 23–24, 2027', city: 'Six Flags Magic Mountain', img: 'img/ev-thrillcity.webp', guests: '10,000 a night', aud: '58% 21–34 · EDM, gaming, car culture',
    packs: [['Presenting partner', 100000, 1, 0], ['Ride takeover', 45000, 4, 1], ['Activation zone', 20000, 8, 3], ['VIP deck partner', 30000, 2, 1]] },
  { id: 'c4', ev: null, name: 'Portalverse 2027', date: 'Dec 2027', city: 'LA Comic Con closing party', img: 'img/m-portal.webp', guests: '3,000', aud: 'Fandom, gaming, creators',
    packs: [['Presenting partner', 75000, 1, 0], ['Activation zone', 15000, 6, 0]] },
  { id: 'c5', ev: null, name: 'Nights of Wonder 2027', date: 'Dec 2027, 18 nights', city: 'Transamerica Pyramid', img: 'img/ev-transamerica.webp', guests: '1,200 a night', aud: 'Bay Area tech, couples, gifting season',
    packs: [['Season partner', 80000, 1, 0], ['Sky lounge partner', 25000, 2, 0], ['Ticket tier partner', 6000, 6, 0]] },
];

// Money. Clients see their own invoices; finance sees all.
export const INVOICES = [
  { id: 'INV-2411', acct: 'rivian', ev: 'e1', what: 'Deposit, 50%', amt: 210000, due: 'Nov 30', state: 'paid' },
  { id: 'INV-2438', acct: 'rivian', ev: 'e1', what: 'Balance, 50%', amt: 210000, due: 'Feb 12', state: 'scheduled' },
  { id: 'INV-2440', acct: 'rivian', ev: 'e2', what: 'Pier Play test-drive tier, deposit', amt: 9000, due: 'Jan 10', state: 'open' },
  { id: 'INV-2442', acct: 'delta', ev: 'e3', what: 'Concept and holds', amt: 18000, due: 'Dec 20', state: 'open' },
  { id: 'INV-2444', acct: 'aston', ev: 'e4', what: 'Deposit, 50%', amt: 120000, due: 'Dec 22', state: 'draft' },
  { id: 'INV-2401', acct: 'aston', ev: 'e6', what: 'Thrill City activation', amt: 60000, due: 'Oct 1', state: 'paid' },
  { id: 'INV-2446', acct: 'halo', ev: 'e8', what: 'Northwind summit, deposit (white-label)', amt: 117000, due: 'Jan 5', state: 'draft' },
  { id: 'INV-2399', acct: 'delta', ev: null, what: 'Strategy session', amt: 6000, due: 'Sep 2', state: 'overdue' },
];

// Files per event. `who` limits a file to RASA only when internal.
export const FILES = [
  { id: 'f1', ev: 'e1', name: 'R2 Launch Night proposal v4.pdf', kind: 'Proposal', size: '8.2 MB', when: 'Dec 2', internal: false },
  { id: 'f2', ev: 'e1', name: 'Pier floor plan and test-drive lane.pdf', kind: 'Floor plan', size: '3.1 MB', when: 'Dec 9', internal: false },
  { id: 'f3', ev: 'e1', name: 'Run of show v3.pdf', kind: 'Run of show', size: '420 KB', when: 'Dec 14', internal: false },
  { id: 'f4', ev: 'e1', name: 'Margin model.xlsx', kind: 'Internal', size: '96 KB', when: 'Dec 14', internal: true },
  { id: 'f5', ev: 'e4', name: 'Vantage Preview scope.pdf', kind: 'Scope', size: '2.4 MB', when: 'Dec 12', internal: false },
  { id: 'f6', ev: 'e4', name: 'Master services agreement.pdf', kind: 'Contract', size: '610 KB', when: 'Nov 20', internal: false },
  { id: 'f7', ev: 'e3', name: 'Three directions deck.pdf', kind: 'Creative', size: '22 MB', when: 'Dec 15', internal: false },
  { id: 'f8', ev: 'e6', name: 'Thrill City 2026 partner recap.pdf', kind: 'Report', size: '14 MB', when: 'Nov 6', internal: false },
  { id: 'f9', ev: 'e8', name: 'After Hours Summit concept.pdf', kind: 'Concept', size: '9.8 MB', when: 'Dec 15', internal: false },
  { id: 'f10', ev: 'e2', name: 'Pier Play sponsor deck 2027.pdf', kind: 'Sponsor deck', size: '18 MB', when: 'Nov 28', internal: false },
];

// Creative review rounds: versions, comments and a decision per asset.
export const ASSETS = [
  { id: 'r1', ev: 'e1', name: 'Hero key visual', img: 'img/hx-rivian.webp', v: 3, state: 'waiting', due: 'Dec 18', comments: [['Marcus Lee', 'Can the R2 sit higher in frame?', 'v2'], ['Jordan Reyes', 'Done in v3, also warmer light on the pier.', 'v3']] },
  { id: 'r2', ev: 'e1', name: 'Invitation and RSVP page', img: 'img/m-lasers.webp', v: 2, state: 'changes', due: 'Dec 19', comments: [['Marcus Lee', 'Add the test-drive question to the RSVP.', 'v2']] },
  { id: 'r3', ev: 'e3', name: 'Midnight Runway moodboard', img: 'img/m-purple.webp', v: 1, state: 'waiting', due: 'Dec 19', comments: [] },
  { id: 'r4', ev: 'e4', name: 'Vantage reveal sequence', img: 'img/hx-aston.webp', v: 2, state: 'approved', due: 'Dec 10', comments: [['Clara Weiss', 'Approved. Keep the reveal under 90 seconds.', 'v2']] },
  { id: 'r5', ev: 'e8', name: 'Summit stage design', img: 'img/m-carousel.webp', v: 1, state: 'waiting', due: 'Dec 21', comments: [] },
  { id: 'r6', ev: 'e2', name: 'Rivian test-drive pass', img: 'img/tab-passes.webp', v: 2, state: 'waiting', due: 'Dec 22', comments: [['Sam Okafor', 'Pass now shows the booking time.', 'v2']] },
  { id: 'r7', ev: 'e1', name: 'Test-drive lane signage', img: 'img/m-rivian4.webp', v: 1, state: 'waiting', due: 'Dec 20', comments: [['Jordan Reyes', 'Lane markers in Rivian yellow, booking QR at each bay.', 'v1']] },
  { id: 'r8', ev: 'e3', name: 'Lounge menu card', img: 'img/m-club.webp', v: 2, state: 'waiting', due: 'Dec 20', comments: [['Ana Ruiz', 'Swap the dessert wine for a Delta signature cocktail.', 'v1']] },
  { id: 'r9', ev: 'e4', name: 'Owner invitation', img: 'img/hx-aston.webp', v: 1, state: 'waiting', due: 'Dec 19', comments: [] },
  { id: 'r10', ev: 'e8', name: 'Summit badge and app', img: 'img/tab-checkin.webp', v: 1, state: 'waiting', due: 'Dec 23', comments: [] },
  { id: 'r11', ev: 'e2', name: 'Pier Play 2027 poster', img: 'img/hx-pierplay.webp', v: 3, state: 'waiting', due: 'Dec 22', comments: [['Sam Okafor', 'Sponsor row now sits under the dates.', 'v3']] },
  { id: 'r12', ev: 'e6', name: 'Thrill City recap film, cut 2', img: 'img/hx-thrillcity.webp', v: 2, state: 'waiting', due: 'Dec 18', comments: [['Jordan Reyes', 'Shorter open, more of the crowd.', 'v1']] },
];

// Message threads between an account and its RASA team.
export const THREADS = [
  { id: 'm1', acct: 'rivian', ev: 'e1', title: 'R2 Launch Night', last: 'Reveal moved to 8:00 pm in run of show v3.', who: 'Jordan Reyes', when: '10:12 am', unread: 1,
    msgs: [['Marcus Lee', 'Can we push the reveal later so more guests are in?', '9:40 am'], ['Jordan Reyes', 'Reveal moved to 8:00 pm in run of show v3.', '10:12 am']] },
  { id: 'm2', acct: 'aston', ev: 'e4', title: 'Vantage Preview', last: 'Scope is ready for your approval.', who: 'Jordan Reyes', when: 'Yesterday', unread: 1,
    msgs: [['Jordan Reyes', 'Scope is ready for your approval.', 'Yesterday']] },
  { id: 'm3', acct: 'delta', ev: 'e3', title: 'Delta One Lounge Night', last: 'Three directions are in your review queue.', who: 'Sam Okafor', when: 'Dec 15', unread: 0,
    msgs: [['Sam Okafor', 'Three directions are in your review queue.', 'Dec 15']] },
  { id: 'm4', acct: 'halo', ev: 'e8', title: 'Northwind Client Summit', last: 'Concept is white-labelled and ready to share.', who: 'Sam Okafor', when: 'Dec 15', unread: 1,
    msgs: [['Sam Okafor', 'Concept is white-labelled and ready to share.', 'Dec 15']] },
  { id: 'm5', acct: 'pier', ev: 'e1', title: 'Feb 26 hold', last: 'Could you confirm the hold by Dec 22?', who: 'Jordan Reyes', when: '9:42 am', unread: 1,
    msgs: [['Jordan Reyes', 'Could you confirm the hold by Dec 22?', '9:42 am']] },
  { id: 'm6', acct: 'sora', ev: 'e1', title: 'R2 Launch Night offer', last: 'Offer sent: 60 min headline, Feb 26.', who: 'Jordan Reyes', when: 'Dec 14', unread: 1,
    msgs: [['Jordan Reyes', 'Offer sent: 60 min headline, Feb 26.', 'Dec 14']] },
  { id: 'm7', acct: 'novaav', ev: 'e1', title: 'Pier load-in', last: 'Load-in window is 10 am to 4 pm.', who: 'Jordan Reyes', when: 'Dec 13', unread: 0,
    msgs: [['Jordan Reyes', 'Load-in window is 10 am to 4 pm.', 'Dec 13']] },
];

// Venue partner: dates on the venue calendar and requests from RASA.
export const HOLDS = [
  { id: 'h1', venue: 'v1', date: 'Feb 26, 2027', ev: 'e1', what: 'Rivian R2 Launch Night · 600 guests', opt: 'First option', state: 'requested', expires: 'Dec 22' },
  { id: 'h2', venue: 'v1', date: 'Jun 12, 2027', ev: 'e2', what: 'Pier Play: Summer Edition, night 1', opt: 'Confirmed', state: 'confirmed', expires: '' },
  { id: 'h3', venue: 'v1', date: 'Jun 13, 2027', ev: 'e2', what: 'Pier Play: Summer Edition, night 2', opt: 'Confirmed', state: 'confirmed', expires: '' },
  { id: 'h4', venue: 'v1', date: 'Apr 18, 2027', ev: null, what: 'Launch for 300 VIPs (new brief)', opt: 'Second option', state: 'requested', expires: 'Jan 4' },
  { id: 'h5', venue: 'v1', date: 'Aug 21, 2027', ev: null, what: 'Open date, RASA would like to programme it', opt: 'Proposal', state: 'proposal', expires: 'Jan 30' },
];
export const VENUE_DOCS = [
  ['Special event permit, Jun 12–13', 'City of Santa Monica', 'Approved'], ['Certificate of insurance, $5M', 'RASA World', 'On file'],
  ['Load-in plan, Feb 26', 'Nova AV', 'Draft'], ['Security plan, 24 staff', 'Shield Group', 'In review'], ['Noise curfew waiver', 'City of Santa Monica', 'Requested'],
];

// Talent and vendors: offers, call sheets and payouts.
export const OFFERS = [
  { id: 'of1', acct: 'sora', ev: 'e1', what: 'Headline set, 60 min', fee: 35000, deposit: .5, date: 'Feb 26, 2027 · 8:20 pm', state: 'sent', terms: 'Rider covered up to $2K · 2 guest-list spots · travel not needed' },
  { id: 'of2', acct: 'sora', ev: 'e6', what: 'Thrill City 2026 closing set', fee: 30000, deposit: .5, date: 'Oct 24, 2026', state: 'paid', terms: 'Settled Oct 31' },
  { id: 'of3', acct: 'sora', ev: null, what: 'MONUMENTS: Paris, sunset set (hold)', fee: 40000, deposit: .5, date: 'Sep 18, 2027', state: 'hold', terms: 'Soft hold, no fee until confirmed' },
  { id: 'of4', acct: 'novaav', ev: 'e1', what: 'Sound, light and LED, pier', fee: 86000, deposit: .3, date: 'Feb 26, 2027', state: 'accepted', terms: 'Load-in 10 am to 4 pm · strike by 2 am' },
  { id: 'of5', acct: 'novaav', ev: 'e4', what: 'Reveal lighting, W rooftop', fee: 24000, deposit: .3, date: 'Jan 29, 2027', state: 'sent', terms: 'Load-in 2 pm · rooftop weight limits apply' },
];

// The guest: a Tabulah member with tickets, points and the data they share.
export const GUEST = {
  tier: 'Gold', points: 2480, next: 3000, since: '2024', events: 7, referrals: 3,
  tickets: [
    { ev: 'e5', what: 'Nights of Wonder · GA + Sky lounge', when: 'Tonight · doors 7:00 pm', seat: 'Entry B', code: 'NW-74219', state: 'tonight' },
    { ev: 'e2', what: 'Pier Play: Summer Edition · Night 1', when: 'Jun 12, 2027', seat: 'Early bird', code: 'PP-11802', state: 'upcoming' },
  ],
  past: [['Thrill City 2026', 'Oct 24'], ['Pier Play 2026', 'Jun 14'], ['Portalverse 2025', 'Dec 6']],
  perks: [['Early access to presales', 'Gold'], ['Skip-the-line entry', 'Gold'], ['A friend joins free, once a year', 'Platinum'], ['Backstage moment at one show', 'Platinum']],
  sharing: [['RASA World', 'Tickets, check-ins, preferences', true], ['Rivian', 'Test-drive booking from Pier Play', true], ['Aston Martin', 'Nothing shared yet', false]],
};

// Audit trail: every sign-in, preview, approval and change, with who did it.
export const AUDIT = [
  ['10:12 am', 'Jordan Reyes', 'RASA HQ', 'Uploaded run of show v3 to Rivian R2 Launch Night'],
  ['9:58 am', 'Neeko', 'RASA HQ', 'Previewed the Aston Martin portal (read-only)'],
  ['9:42 am', 'Producer agent', 'RASA HQ', 'Requested a first-option hold at Santa Monica Pier'],
  ['Yesterday', 'Clara Weiss', 'Aston Martin', 'Approved the Vantage reveal sequence v2'],
  ['Yesterday', 'Tessa Hale', 'Halo & Co.', 'Changed white-label domain to live.haloandco.com'],
];

// What an event can switch on. Each event carries its own list, so no two need to look alike.
export const MODULES = [
  ['guests', 'Guest list and RSVPs', 'Invitations, waitlist, check-in'], ['tickets', 'Ticketing', 'Tiers, drops, all-in prices'],
  ['creative', 'Creative review', 'Versions, comments, approvals'], ['sponsors', 'Sponsors', 'Packages, outcomes, proof pack'],
  ['talent', 'Talent', 'Offers, riders, call sheets'], ['live', 'Live mode', 'Door, run of show, incidents'],
  ['content', 'Photos and clips', 'Delivered to guests and brands after the night'], ['report', 'Results report', 'The outcome, with sources'],
];
// Event types. RASA's admins can add, change or remove these in Settings.
export const EVENT_TYPES = [
  { id: 'vip', name: 'VIP dinner or salon', note: '20 to 150 guests, invitation only', img: 'img/f-vip.webp', guests: 60, mods: ['guests', 'creative', 'talent', 'content', 'report'], outcome: 'Private meetings booked' },
  { id: 'launch', name: 'Product launch', note: 'Press, creators and a reveal', img: 'img/f-launch.webp', guests: 300, mods: ['guests', 'creative', 'talent', 'live', 'content', 'report'], outcome: 'Pre-orders and press mentions' },
  { id: 'activation', name: 'Brand activation or pop-up', note: 'Inside a RASA event or on its own', img: 'img/m-carousel.webp', guests: 2000, mods: ['creative', 'sponsors', 'live', 'content', 'report'], outcome: 'Samples redeemed and opt-ins' },
  { id: 'festival', name: 'Festival or flagship', note: 'Thousands of guests, many partners', img: 'img/f-fest.webp', guests: 5000, mods: ['guests', 'tickets', 'creative', 'sponsors', 'talent', 'live', 'content', 'report'], outcome: 'Tickets sold' },
  { id: 'ticketed', name: 'Ticketed night', note: 'A club night, concert or series', img: 'img/f-tix.webp', guests: 450, mods: ['tickets', 'guests', 'talent', 'live', 'report'], outcome: 'Tickets sold' },
  { id: 'summit', name: 'Summit or conference', note: 'Sessions by day, a night to remember', img: 'img/f-summit.webp', guests: 600, mods: ['guests', 'creative', 'sponsors', 'live', 'content', 'report'], outcome: 'Meetings booked' },
  { id: 'gala', name: 'Gala or milestone', note: 'Anniversaries, awards, celebrations', img: 'img/f-conf.webp', guests: 400, mods: ['guests', 'creative', 'talent', 'live', 'content', 'report'], outcome: 'Guest NPS' },
  { id: 'landmark', name: 'Landmark takeover', note: 'A pier, a park, a monument', img: 'img/v-palace.webp', guests: 900, mods: ['guests', 'tickets', 'creative', 'sponsors', 'talent', 'live', 'content', 'report'], outcome: 'Partner revenue' },
  { id: 'custom', name: 'Something new', note: 'Start blank and switch on what you need', img: 'img/m-purple.webp', guests: 200, mods: ['guests', 'report'], outcome: 'You decide' },
];
export const COVERS = ['img/hx-thrillcity.webp', 'img/hx-pierplay.webp', 'img/m-purple.webp', 'img/m-lasers.webp', 'img/f-vip.webp', 'img/f-launch.webp', 'img/hx-transamerica.webp', 'img/v-palace.webp'];
// What each kind of account can show or hide on its own home.
export const WIDGETS = {
  hq: [['stats', 'Numbers at a glance'], ['brief', 'Today’s brief'], ['decisions', 'Decisions for RASA'], ['events', 'Events in motion'], ['clients', 'Waiting on clients']],
  brand: [['stats', 'Numbers at a glance'], ['needs', 'Needs you'], ['next', 'Your next event'], ['events', 'Your events'], ['side', 'Team messages and shortcuts']],
  organizer: [['stats', 'Numbers at a glance'], ['sales', 'Sales this week'], ['drop', 'Next drop'], ['events', 'Your events'], ['grow', 'Grow with RASA']],
  venue: [['stats', 'Numbers at a glance'], ['holds', 'Hold requests'], ['docs', 'Documents']],
  supplier: [['stats', 'Numbers at a glance'], ['offers', 'Offers'], ['call', 'Next call sheet']],
};
WIDGETS.agency = WIDGETS.brand;
export const DROPS = [
  { id: 'dr1', org: 'afterglow', ev: 'o1', name: 'Solstice final release', when: 'Dec 18 · 10:00 am', wait: 212, notify: 540, left: 62, state: 'scheduled' },
  { id: 'dr2', org: 'afterglow', ev: 'o2', name: 'Rooftop series announce', when: 'Jan 6 · noon', wait: 0, notify: 540, left: 900, state: 'draft' },
  { id: 'dr3', org: 'hq', ev: 'e2', name: 'Pier Play presale, wave 2', when: 'Jan 8 · 10:00 am', wait: 1840, notify: 6200, left: 1590, state: 'scheduled' },
  { id: 'dr4', org: 'hq', ev: 'e5', name: 'Nights of Wonder, last 4 nights', when: 'Sent Dec 14', wait: 0, notify: 2100, left: 310, state: 'sent' },
];
// The shared activity feed: one line per thing that everyone on the event should know.
export const FEED = [
  { ev: 'e1', t: '10:12 am', who: 'Jordan Reyes', org: 'RASA World', text: 'Uploaded run of show v3' },
  { ev: 'e1', t: '9:42 am', who: 'Jordan Reyes', org: 'RASA World', text: 'Asked Santa Monica Pier for a first-option hold, Feb 26' },
  { ev: 'e4', t: 'Yesterday', who: 'Clara Weiss', org: 'Aston Martin', text: 'Approved the Vantage reveal sequence v2' },
  { ev: 'e4', t: 'Dec 12', who: 'Jordan Reyes', org: 'RASA World', text: 'Shared the scope and budget for approval' },
];
