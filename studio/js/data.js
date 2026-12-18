// Sample data for the prototype. Every record here is illustrative and marked as such in the UI.
export const TODAY = '2026-12-16';

export const STAGES = [
  ['brief', 'Brief'], ['plan', 'Plan'], ['approve', 'Approve'], ['produce', 'Produce'], ['invite', 'Invite'], ['live', 'Live'], ['done', 'Done'],
];

export const BRANDS = {
  rasa: { name: 'RASA World', img: 'img/m-purple.webp' },
  rivian: { name: 'Rivian', img: 'img/ev-rivian.webp' },
  delta: { name: 'Delta', img: 'img/ev-delta.webp' },
  aston: { name: 'Aston Martin', img: 'img/ev-aston.webp' },
  lumen: { name: 'Lumen Audio', img: 'img/m-club.webp' },
  northwind: { name: 'Northwind Bank', img: 'img/m-carousel.webp' },
  afterglow: { name: 'Afterglow Society', img: 'img/m-lasers.webp' },
  nomad: { name: 'Nomad Tequila', img: 'img/v-finca.webp' },
};

export const EVENTS = [
  { id: 'e1', client: 'rivian', model: 'Elevate', talent: ['t1', 't2'], vendors: ['novaav'], name: 'Rivian R2 Launch Night', brand: 'rivian', stage: 'produce', date: '2027-02-26', city: 'Los Angeles', venue: 'v1', format: 'Launch', guests: 600, budget: 420000, spent: 188000, img: 'img/ev-rivian.webp', hero: 'img/hx-rivian.webp',
    outcome: { label: 'Test drives booked', target: 1200, now: 651, unit: '' }, health: 'good', next: 'Run of show sign-off · Jan 12' },
  { id: 'e2', client: 'hq', model: 'RASA original', sponsors: ['rivian', 'nomad'], agencyClients: ['nomad'], talent: ['t3'], vendors: ['novaav'], name: 'Pier Play: Summer Edition', brand: 'rasa', stage: 'invite', date: '2027-06-12', city: 'Santa Monica', venue: 'v1', format: 'Festival', guests: 5000, budget: 610000, spent: 142000, img: 'img/ev-pierplay.webp', hero: 'img/hx-pierplay.webp',
    outcome: { label: 'Tickets sold', target: 5000, now: 3410, unit: '' }, sold: 3410, returning: 0.41, health: 'good', next: 'Pre-sale wave 2 · Jan 8' },
  { id: 'e3', client: 'delta', model: 'Elevate', talent: ['t3'], name: 'Delta One Lounge Night', brand: 'delta', stage: 'plan', date: '2027-03-14', city: 'Miami', venue: 'v8', format: 'VIP event', guests: 250, budget: 180000, spent: 9000, img: 'img/ev-delta.webp', hero: 'img/hx-delta.webp',
    outcome: { label: 'Premium card sign-ups', target: 400, now: 0, unit: '' }, health: 'warn', next: 'Pick a creative direction · Dec 19' },
  { id: 'e4', client: 'aston', model: 'Manifest', talent: ['t5'], vendors: ['novaav'], name: 'Aston Martin Vantage Preview', brand: 'aston', stage: 'approve', date: '2027-01-29', city: 'Beverly Hills', venue: 'v5', format: 'VIP event', guests: 150, budget: 240000, spent: 0, img: 'img/ev-aston.webp', hero: 'img/hx-aston.webp',
    outcome: { label: 'Private viewings booked', target: 60, now: 0, unit: '' }, health: 'warn', next: 'Scope and budget approval · Dec 18' },
  { id: 'e5', client: 'hq', model: 'RASA original', talent: ['t2'], name: 'Nights of Wonder', brand: 'rasa', stage: 'live', date: '2026-12-10', end: '2026-12-27', city: 'San Francisco', venue: 'v3', format: 'Ticketed event', guests: 1200, budget: 520000, spent: 486000, share: .5, img: 'img/ev-transamerica.webp', hero: 'img/hx-transamerica.webp',
    outcome: { label: 'Guests tonight', target: 1200, now: 742, unit: '' }, sold: 18240, returning: 0.36, health: 'good', next: 'Tonight · doors 7:00 pm' },
  { id: 'e6', client: 'hq', model: 'RASA original', sponsors: ['aston', 'rivian'], talent: ['t1', 't4'], vendors: ['novaav'], name: 'Thrill City 2026', brand: 'rasa', stage: 'done', date: '2026-10-24', city: 'Los Angeles', venue: 'v2', format: 'Festival', guests: 9800, budget: 1250000, spent: 1180000, rev: 1903000, sponsorRev: 981800, img: 'img/ev-thrillcity.webp', hero: 'img/hx-thrillcity.webp',
    outcome: { label: 'Returning guests', target: 0.35, now: 0.38, unit: '%' }, sold: 9800, returning: 0.38, nps: 71, health: 'done', next: 'Report shared · Nov 6' },
  { id: 'e7', client: 'hq', model: 'RASA original', name: 'MONUMENTS: Paris 2027', brand: 'rasa', stage: 'brief', date: '2027-09-18', city: 'Paris', venue: null, format: 'Landmark', guests: 900, budget: 0, spent: 0, img: 'img/ev-eiffel.webp', hero: 'img/hx-eiffel.webp',
    outcome: { label: 'Partner revenue', target: 750000, now: 0, unit: '$' }, health: 'good', next: 'Partner shortlist · Jan 15' },
  { id: 'e8', client: 'northwind', agency: 'halo', model: 'White-label', name: 'Northwind Client Summit', brand: 'northwind', stage: 'approve', date: '2027-04-22', city: 'New York', venue: null, format: 'Customer summit', guests: 600, budget: 390000, spent: 12000, img: 'img/m-lasers.webp', hero: 'img/hx-thrillcity.webp',
    outcome: { label: 'Client meetings booked', target: 240, now: 0, unit: '' }, health: 'good', next: 'Concept approval · Dec 21' },
  { id: 'o1', org: 'afterglow', model: 'Tabulah', name: 'Afterglow: Solstice', brand: 'afterglow', stage: 'invite', date: '2026-12-21', city: 'Los Angeles', venue: null, format: 'Ticketed event', guests: 450, budget: 0, spent: 0, img: 'img/m-purple.webp', hero: 'img/m-purple.webp',
    outcome: { label: 'Tickets sold', target: 450, now: 388, unit: '' }, sold: 388, returning: 0.44, health: 'good', next: 'Final release · Dec 18' },
  { id: 'o2', src: 'tabulah', org: 'afterglow', model: 'Tabulah', name: 'Afterglow Rooftop Series', brand: 'afterglow', stage: 'plan', date: '2027-02-13', city: 'Los Angeles', venue: null, format: 'Series', guests: 300, budget: 0, spent: 0, img: 'img/m-lasers.webp', hero: 'img/m-lasers.webp',
    outcome: { label: 'Tickets sold', target: 900, now: 0, unit: '' }, health: 'good', next: 'Announce · Jan 6' },
  // more sample events, so every account has some in each stage: new briefs, work in progress and past editions with results
  { id: 'e9', client: 'lumen', model: 'Manifest', name: 'Lumen Pulse Listening Sessions', brand: 'lumen', stage: 'brief', date: '2027-05-20', city: 'New York', venue: null, format: 'Launch', guests: 200, budget: 0, spent: 0, img: 'img/m-club.webp', hero: 'img/m-club.webp',
    outcome: { label: 'Pre-orders', target: 1500, now: 0, unit: '' }, health: 'good', next: 'RASA replies with a plan · Dec 19' },
  { id: 'e10', client: 'lumen', model: 'Manifest', talent: ['t2'], name: 'Lumen Studio Pop-up', brand: 'lumen', stage: 'done', date: '2026-09-12', city: 'Los Angeles', venue: 'v5', format: 'Launch', guests: 180, budget: 85000, spent: 81200, img: 'img/f-launch.webp', hero: 'img/f-launch.webp',
    outcome: { label: 'Pre-orders', target: 600, now: 710, unit: '' }, nps: 68, health: 'done', next: 'Report shared · Sep 30' },
  { id: 'e11', client: 'aston', model: 'Activate', talent: ['t4'], vendors: ['novaav'], name: 'Aston Martin DB12 Track Day', brand: 'aston', stage: 'done', date: '2026-08-22', city: 'Los Angeles', venue: 'v2', format: 'VIP event', guests: 120, budget: 310000, spent: 296000, img: 'img/m-thrill.webp', hero: 'img/m-thrill.webp',
    outcome: { label: 'Test drives booked', target: 90, now: 104, unit: '' }, nps: 74, health: 'done', next: 'Report shared · Sep 8' },
  { id: 'e12', client: 'aston', model: 'Elevate', name: 'Aston Martin Owners Gala', brand: 'aston', stage: 'brief', date: '2027-06-05', city: 'Monaco', venue: null, format: 'VIP event', guests: 220, budget: 0, spent: 0, img: 'img/f-vip.webp', hero: 'img/f-vip.webp',
    outcome: { label: 'Owners attending', target: 180, now: 0, unit: '' }, health: 'good', next: 'Venue shortlist · Jan 9' },
  { id: 'e13', client: 'rivian', model: 'Activate', talent: ['t3'], name: 'Rivian Adventure Weekend', brand: 'rivian', stage: 'invite', date: '2027-04-10', city: 'Malibu', venue: 'v7', format: 'Experience', guests: 400, budget: 260000, spent: 98000, img: 'img/m-rivian4.webp', hero: 'img/m-rivian4.webp',
    outcome: { label: 'RSVPs', target: 400, now: 268, unit: '' }, health: 'good', next: 'Second invite wave · Jan 14' },
  { id: 'e14', client: 'rivian', model: 'Elevate', talent: ['t1'], vendors: ['novaav'], name: 'Rivian R1S Owners Night', brand: 'rivian', stage: 'done', date: '2026-07-18', city: 'San Francisco', venue: 'v4', format: 'VIP event', guests: 500, budget: 210000, spent: 204000, img: 'img/v-palace.webp', hero: 'img/v-palace.webp',
    outcome: { label: 'Returning guests', target: 0.35, now: 0.42, unit: '%' }, returning: 0.42, nps: 77, health: 'done', next: 'Report shared · Aug 2' },
  { id: 'e15', client: 'delta', model: 'Elevate', vendors: ['novaav'], name: 'Delta Sky Club Opening', brand: 'delta', stage: 'produce', date: '2027-02-04', city: 'Los Angeles', venue: 'v9', format: 'Launch', guests: 320, budget: 230000, spent: 121000, img: 'img/f-summit.webp', hero: 'img/f-summit.webp',
    outcome: { label: 'Card sign-ups', target: 300, now: 0, unit: '' }, health: 'good', next: 'Floor plan sign-off · Jan 7' },
  { id: 'e16', client: 'delta', model: 'Elevate', name: 'Delta Holiday Lounge', brand: 'delta', stage: 'done', date: '2026-11-20', city: 'Atlanta', venue: null, format: 'VIP event', guests: 260, budget: 140000, spent: 133500, img: 'img/v-whotel.webp', hero: 'img/v-whotel.webp',
    outcome: { label: 'Card sign-ups', target: 250, now: 291, unit: '' }, nps: 70, health: 'done', next: 'Report shared · Dec 4' },
  { id: 'e17', client: 'northwind', agency: 'halo', model: 'White-label', name: 'Northwind Private Wealth Dinner', brand: 'northwind', stage: 'plan', date: '2027-03-03', city: 'New York', venue: null, format: 'VIP event', guests: 80, budget: 95000, spent: 4000, img: 'img/v-nightingale.webp', hero: 'img/v-nightingale.webp',
    outcome: { label: 'Advisor meetings', target: 60, now: 0, unit: '' }, health: 'good', next: 'Menu and venue · Jan 10' },
  { id: 'e18', client: 'nomad', agency: 'halo', model: 'Activate', talent: ['t5'], name: 'Nomad Tequila Agave Nights', brand: 'nomad', stage: 'produce', date: '2027-01-22', city: 'Los Angeles', venue: 'v6', format: 'Experience', guests: 350, budget: 160000, spent: 71000, img: 'img/v-finca.webp', hero: 'img/v-finca.webp',
    outcome: { label: 'Bottles sold on site', target: 900, now: 0, unit: '' }, health: 'warn', next: 'Bar plan approval · Dec 22' },
  { id: 'o3', org: 'afterglow', model: 'Tabulah', name: 'Afterglow: Masquerade', brand: 'afterglow', stage: 'done', date: '2026-10-31', city: 'Los Angeles', venue: null, format: 'Ticketed event', guests: 520, budget: 0, spent: 0, img: 'img/t-knights.webp', hero: 'img/t-knights.webp',
    outcome: { label: 'Tickets sold', target: 500, now: 520, unit: '' }, sold: 520, returning: 0.39, health: 'done', next: 'Sold out · recap sent' },
  { id: 'o4', org: 'afterglow', model: 'Tabulah', name: 'Afterglow: New Year Rooftop', brand: 'afterglow', stage: 'produce', date: '2026-12-31', city: 'Los Angeles', venue: null, format: 'Ticketed event', guests: 400, budget: 0, spent: 0, img: 'img/m-lafw.webp', hero: 'img/m-lafw.webp',
    outcome: { label: 'Tickets sold', target: 400, now: 140, unit: '' }, sold: 140, health: 'good', next: 'Line-up reveal · Dec 20' },
];

export const BRIEFS = [
  { id: 'b1', name: 'Mara Chen', email: 'mara@lumenaudio.co', company: 'Lumen Audio', web: 'lumenaudio.co', received: '2 h ago', fit: 92,
    services: ['Production', 'Creative direction', 'Talent', 'Content'], build: ['Launches', 'VIP Events'],
    needs: 'Launch our first over-ear headphones to 300 tastemakers in LA in April. We want press, creators and early pre-orders.' },
  { id: 'b2', name: 'Diego Alvarez', email: 'diego@nomadtequila.com', company: 'Nomad Tequila', web: 'nomadtequila.com', received: 'Yesterday', fit: 84,
    services: ['Sponsorship at a RASA event', 'Production'], build: ['Festivals'],
    needs: 'A brand village at a summer festival with sampling and a VIP bar for around 2,000 guests.' },
  { id: 'b3', name: 'Priya Shah', email: 'priya@northwind.com', company: 'Northwind Bank', web: 'northwind.com', received: 'Dec 12', fit: 71,
    services: ['Venue sourcing', 'Production', 'Staffing'], build: ['Customer Summits', 'Conferences'],
    needs: 'Our annual client summit for 600 in New York, with a night-time experience the clients talk about.' },
];

export const VENUES = [
  { id: 'v1', name: 'Santa Monica Pier', city: 'Los Angeles', cap: 5000, type: 'Outdoor landmark', img: 'img/v-pier.webp', fit: 94, free: ['Feb 26', 'Jun 12', 'Jun 13'] },
  { id: 'v2', name: 'Six Flags Magic Mountain', city: 'Los Angeles', cap: 12000, type: 'Theme park takeover', img: 'img/v-sixflags.webp', fit: 81, free: ['Oct 23', 'Oct 24'] },
  { id: 'v3', name: 'Transamerica Pyramid', city: 'San Francisco', cap: 1200, type: 'Iconic landmark', img: 'img/v-transamerica.webp', fit: 88, free: ['Mar 20', 'Apr 3'] },
  { id: 'v4', name: 'Palace of Fine Arts', city: 'San Francisco', cap: 2500, type: 'Historic hall', img: 'img/v-palace.webp', fit: 79, free: ['Apr 17'] },
  { id: 'v5', name: 'W Hollywood Rooftop', city: 'Los Angeles', cap: 600, type: 'Rooftop', img: 'img/v-whotel.webp', fit: 90, free: ['Jan 29', 'Feb 5'] },
  { id: 'v6', name: 'Finca Delica', city: 'Ibiza', cap: 800, type: 'Private estate', img: 'img/v-finca.webp', fit: 76, free: ['Jul 8', 'Aug 2'] },
  { id: 'v7', name: 'Cove Beach', city: 'Dubai', cap: 1500, type: 'Beach club', img: 'img/v-cove.webp', fit: 72, free: ['Nov 14'] },
  { id: 'v8', name: 'Nightingale', city: 'Miami', cap: 400, type: 'Club', img: 'img/v-nightingale.webp', fit: 86, free: ['Mar 14', 'Mar 21'] },
  { id: 'v9', name: 'H. Lorenzo', city: 'Los Angeles', cap: 250, type: 'Fashion house', img: 'img/v-hlorenzo.webp', fit: 83, free: ['Apr 10'] },
  { id: 'v10', name: 'Bob Hope Patriotic Hall', city: 'Los Angeles', cap: 3000, type: 'Historic hall, three floors', img: 'img/v-bobhope.webp', fit: 87, free: ['Mar 6', 'May 22'] },
  { id: 'v11', name: 'Eiffel Tower view terrace', city: 'Paris', cap: 900, type: 'Landmark (MONUMENTS)', img: '../final/assets/img/final/cases/monuments/02-venue-eiffel-3.webp', fit: 91, free: ['Sep 18', 'Sep 19'] },
  { id: 'v12', name: 'Private island', city: 'Ibiza', cap: 350, type: 'Island buyout', img: '../final/assets/img/final/cases/ibiza/01-ibiza-private-island.webp', fit: 84, free: ['Jun 27', 'Jul 18'] },
  { id: 'v13', name: 'Seaspice', city: 'Miami', cap: 500, type: 'Waterfront restaurant buyout', img: '../final/assets/img/final/venues/seaspice.webp', fit: 85, free: ['Dec 4', 'Mar 13'] },
  { id: 'v14', name: 'Transamerica Skybar', city: 'San Francisco', cap: 180, type: 'Sky bar, dinners and salons', img: '../final/assets/img/final/cases/transamerica/03-skybar-pyramid-bar.webp', fit: 82, free: ['Feb 12', 'Apr 9'] },
];

export const TALENT = [
  { id: 't1', name: 'Sora Vale', role: 'Headline DJ', fee: 35000, img: 'img/t-dj1.webp', match: 93, tags: ['House', 'LA'] },
  { id: 't2', name: 'Halo Aerial Collective', role: 'Aerial troupe', fee: 22000, img: 'img/t-perf1.webp', match: 88, tags: ['Immersive', 'Touring'] },
  { id: 't3', name: 'Kai Monroe', role: 'Open-format DJ', fee: 12000, img: 'img/t-dj2.webp', match: 85, tags: ['Fashion', 'LA'] },
  { id: 't4', name: 'Velvet Veil', role: 'Costume performers', fee: 14000, img: 'img/t-perf2.webp', match: 81, tags: ['Walkabout'] },
  { id: 't5', name: 'Nova Sound', role: 'Live band', fee: 28000, img: 'img/t-dj3.webp', match: 78, tags: ['Funk', 'Brass'] },
  { id: 't6', name: 'The Knights', role: 'Themed cast', fee: 9000, img: 'img/t-knights.webp', match: 74, tags: ['Renaissance'] },
];

export const SEGMENTS = [
  { id: 's1', name: 'Pier Play alumni, opted in', size: 8420, ret: 0.41, city: 'Los Angeles', note: 'Bought at least once since 2024' },
  { id: 's2', name: 'LA tastemakers', size: 2310, ret: 0.52, city: 'Los Angeles', note: 'Creators, editors, nightlife hosts' },
  { id: 's3', name: 'VIP collectors', size: 640, ret: 0.63, city: 'All cities', note: 'Two or more VIP tables or upgrades' },
  { id: 's4', name: 'Thrill City buyers', size: 12900, ret: 0.38, city: 'Los Angeles', note: 'Ticket buyers, Oct 2026' },
  { id: 's5', name: 'Bay Area wonder seekers', size: 5110, ret: 0.29, city: 'San Francisco', note: 'Nights of Wonder guests' },
  { id: 's6', name: 'Car enthusiasts, opted in', size: 1870, ret: 0.33, city: 'Los Angeles', note: 'Answered the test-drive question' },
];

// One source for the numbers several pages show, so Guests, Tabulah, the portals, Finance and the Conductor agree.
const RSVP = { produce: .62, invite: .7 };
export const rsvpOf = e => e.rsvp ?? e.sold ?? Math.round((e.guests || 0) * (RSVP[e.stage] ?? (['live', 'done'].includes(e.stage) ? 1 : .1)));
export const invitedOf = e => Math.round((e.guests || 0) * 2.2);
// money in (tickets on Tabulah, plus sponsors where there are any), the cost (spend plus the venue's share), and the margin
export const pnl = e => {
  const rev = e.rev ?? (e.sold ? e.sold * (e.org ? 48 : 94) : 0), share = Math.round(rev * (e.share || 0)), cost = (e.spent || 0) + share;
  // a margin is only real once the event has run (live or done); before that, the plan's margin stands
  return { rev, tickets: rev - (e.sponsorRev || 0), sponsors: e.sponsorRev || 0, share, cost, profit: rev - cost, margin: rev && ['live', 'done'].includes(e.stage) ? (rev - cost) / rev : null };
};
// margins from the signed plans, for events that haven't sold yet
export const PLAN_MARGIN = { e1: .34, e2: .41, e3: .29 };
// the vendors on an event: booked lines only once the money is committed, and the rest of the committed spend as talent and content
export function vendorsOf(e) {
  const booked = VENDORS.filter(v => v.state === 'Booked').reduce((a, v) => a + v.amt, 0), spent = e.spent || 0;
  if (spent < booked) return VENDORS.map(v => v.state === 'Booked' ? { ...v, state: 'Quote in' } : v);
  return [...VENDORS.slice(0, 2), { name: 'Talent and content', role: 'Fees and deposits, signed', state: 'Booked', amt: spent - booked }, ...VENDORS.slice(2)];
}

export const VENDORS = [
  { name: 'Nova AV', role: 'Sound, light, LED', state: 'Booked', amt: 86000 },
  { name: 'Salt & Ember', role: 'Catering, 600 covers', state: 'Quote in', amt: 54000 },
  { name: 'Shield Group', role: 'Security, 24 staff', state: 'Held', amt: 18000 },
  { name: 'RASA Crew', role: 'Staffing, 40 people', state: 'Booked', amt: 30000 },
  { name: 'Bloom Atelier', role: 'Florals and scenic', state: 'Proposed', amt: 22000 },
];

export const APPROVALS = [
  { id: 'a1', for: 'aston', ev: 'e4', title: 'Scope and budget', detail: '$240K · 150 guests · Jan 29', who: 'Aston Martin', state: 'waiting', kind: 'scope' },
  { id: 'a2', for: 'pier', ev: 'e1', title: 'Venue hold: Santa Monica Pier', detail: 'Feb 26 · first option requested, answer by Dec 22', who: 'RASA producer', state: 'waiting', kind: 'venue' },
  { id: 'a3', for: 'delta', ev: 'e3', title: 'Creative direction', detail: 'Three directions ready to choose from', who: 'Delta', state: 'waiting', kind: 'creative' },
  { id: 'a4', for: 'rivian', ev: 'e2', title: 'Partner tier: Test-drive pass', detail: 'Rivian confirms outcome tracking', who: 'Rivian', state: 'waiting', kind: 'partner' },
  { id: 'a5', for: 'hq', ev: 'e1', title: 'Talent offer: Sora Vale', detail: '$35K · headline set 60 min', who: 'RASA producer', state: 'waiting', kind: 'talent' },
  { id: 'a6', for: 'rivian', ev: 'e1', title: 'Run of show v3', detail: 'Reveal moved to 8:00 pm, test drives until 10:30', who: 'Rivian', state: 'waiting', kind: 'creative' },
  { id: 'a7', for: 'northwind', ev: 'e8', title: 'Concept: After Hours Summit', detail: 'Day sessions, then the city opens up at night', who: 'Northwind Bank', state: 'waiting', kind: 'creative' },
  { id: 'a8', for: 'aston', ev: 'e4', title: 'Arrival: valet and press wall', detail: '$9K · 4 valets, step and repeat, 5:30 pm call', who: 'RASA producer', state: 'waiting', kind: 'budget' },
  { id: 'a9', for: 'rivian', ev: 'e1', title: 'Catering: menu and bars', detail: '$54K · 3 courses, 2 bars, quote valid to Jan 5', who: 'RASA producer', state: 'waiting', kind: 'budget' },
  { id: 'a10', for: 'delta', ev: 'e3', title: 'Stage and lighting design v2', detail: '$22K · LED arch and 12 moving heads', who: 'RASA producer', state: 'waiting', kind: 'budget' },
  { id: 'a11', for: 'aston', ev: 'e4', title: 'Talent: string quartet at arrival', detail: '$12K · 60 minutes, then DJ', who: 'RASA producer', state: 'waiting', kind: 'talent' },
  { id: 'a12', for: 'northwind', ev: 'e8', title: 'Venue hold: Bob Hope Patriotic Hall', detail: 'Mar 18 · held until Jan 8', who: 'Halo & Co.', state: 'waiting', kind: 'venue' },
  { id: 'a13', for: 'nomad', ev: 'e2', title: 'Activation: tasting bar at Pier Play', detail: '$18K · both nights, paid per opted-in lead', who: 'Halo & Co.', state: 'waiting', kind: 'partner' },
  { id: 'a14', for: 'hq', ev: 'e2', title: 'Sponsor deck: Pier Play 2027', detail: 'Solace, Rivian and Nomad tiers, ready to send', who: 'Partnerships agent', state: 'waiting', kind: 'message' },
  { id: 'a15', for: 'hq', ev: 'e6', title: 'Final invoice: Thrill City', detail: '$96K to Aston Martin, net 15', who: 'RASA finance', state: 'waiting', kind: 'budget' },
  { id: 'a16', for: 'hq', ev: 'e5', title: 'Crew overtime: Nights of Wonder', detail: '+$4.2K · 2 extra hours for strike', who: 'Producer agent', state: 'waiting', kind: 'budget' },
];

export const RUN = {
  e1: [['5:00 pm', 'Crew call and sound check', 'Production'], ['6:30 pm', 'Doors and arrival drinks', 'Guest flow'], ['7:15 pm', 'Test-drive lane opens', 'Partner'], ['8:00 pm', 'Reveal: R2 on the pier', 'Show'], ['8:30 pm', 'Dinner on the deck, test drives continue', 'Guest flow'], ['9:30 pm', 'Sora Vale headline set, to 10:30', 'Talent'], ['10:30 pm', 'Last test drives', 'Partner'], ['11:00 pm', 'Close: amplified sound ends', 'Production']],
  e5: [['6:00 pm', 'Doors for VIP', 'Guest flow'], ['7:00 pm', 'General admission', 'Guest flow'], ['7:45 pm', 'Wonder walk, floor 1', 'Show'], ['8:30 pm', 'Aerial set: Halo Aerial Collective', 'Talent'], ['9:15 pm', 'Sky lounge opens', 'Hospitality'], ['10:30 pm', 'Finale and light show', 'Show'], ['11:30 pm', 'Close', 'Production']],
};

export const AGENTS = [
  { id: 'conductor', name: 'Conductor', role: 'Understands the ask, plans the steps, hands off', icon: 'crew', level: 'draft' },
  { id: 'strategist', name: 'Strategist', role: 'Goals, outcomes and the measurement plan', icon: 'shield', level: 'draft' },
  { id: 'creative', name: 'Creative director', role: 'Concepts, moodboards, copy', icon: 'spark', level: 'draft' },
  { id: 'producer', name: 'Producer', role: 'Run of show, vendors, holds, budget', icon: 'box', level: 'act' },
  { id: 'talent', name: 'Talent and network', role: 'Talent shortlists, tastemaker invites', icon: 'mic', level: 'suggest' },
  { id: 'promoter', name: 'Promoter', role: 'Briefs the creative team, then publishes and tracks the site, ads and content', icon: 'wand', level: 'draft' },
  { id: 'audience', name: 'Ophelia (Tabulah)', role: 'Tabulah’s own assistant: segments, forecasts, guest messages. Studio hands off to her', icon: 'users', level: 'suggest' },
  { id: 'partners', name: 'Partnerships', role: 'Sponsor activations and outcomes', icon: 'hand', level: 'suggest' },
  { id: 'analyst', name: 'Analyst', role: 'Reports, ROI, returning guests', icon: 'chart', level: 'act' },
];

export const CONNECTORS = [
  { id: 'tabulah', name: 'Tabulah', what: 'Tickets, guests, CRM, check-in. Studio reads and hands off', group: 'RASA', state: 'demo', tools: ['get_sales', 'get_checkins', 'create_listing', 'hand_off_creative'] },
  { id: 'calendar', name: 'Google Calendar', what: 'Holds, calls and milestones', group: 'Work', state: 'off', tools: ['create_event', 'find_time'] },
  { id: 'mail', name: 'Gmail / Outlook', what: 'Briefs, replies, vendor threads', group: 'Work', state: 'off', tools: ['draft', 'send_after_approval'] },
  { id: 'crm', name: 'HubSpot / Salesforce', what: 'Pipeline and accounts', group: 'Work', state: 'off', tools: ['upsert_deal', 'log_activity'] },
  { id: 'pay', name: 'Stripe', what: 'Deposits, invoices, payouts', group: 'Money', state: 'off', tools: ['create_invoice', 'refund'] },
  { id: 'sign', name: 'DocuSign', what: 'Contracts and riders', group: 'Money', state: 'off', tools: ['send_envelope', 'status'] },
  { id: 'ads', name: 'Meta Ads', what: 'Runs the ads Promote makes', group: 'Growth', state: 'off', tools: ['create_audience', 'launch_campaign'] },
  { id: 'slack', name: 'Slack', what: 'Crew channel and alerts', group: 'Work', state: 'off', tools: ['post', 'alert'] },
  { id: 'drive', name: 'Google Drive', what: 'Decks, riders, floor plans', group: 'Work', state: 'off', tools: ['search', 'upload'] },
  { id: 'model', name: 'AI model', what: 'Cloud planning model via your proxy', group: 'AI', state: 'off', tools: ['plan', 'write'], config: true },
  { id: 'voice', name: 'Studio voice', what: 'Natural spoken replies with ElevenLabs', group: 'AI', state: 'off', tools: ['speak'], config: 'voice' },
  { id: 'local', name: 'On-device AI', what: 'Private drafts in the browser where supported', group: 'AI', state: 'auto', tools: ['summarize', 'rewrite'] },
  { id: 'mcp', name: 'Studio MCP server', what: 'Lets a client’s own assistant act on their events', group: 'AI', state: 'spec', tools: ['get_event', 'list_approvals', 'request_change', 'get_report'] },
];

export const LOG = [
  { t: '9:42 am', who: 'producer', text: 'Asked Santa Monica Pier for a first-option hold on Feb 26 (answer by Dec 22)', ev: 'e1' },
  { t: '9:10 am', who: 'promoter', text: 'Briefed the Pier Play ad set to the creative team: 3 formats', ev: 'e2' },
  { t: '8:55 am', who: 'analyst', text: 'Nights of Wonder: 742 of 1,200 checked in last night', ev: 'e5' },
  { t: '8:31 am', who: 'creative', text: 'Three directions ready for Delta One Lounge Night', ev: 'e3' },
  { t: 'Yesterday', who: 'partners', text: 'Test-drive tier sent to Rivian for confirmation', ev: 'e2' },
];

export const FIRST = ['Ava','Liam','Noah','Mia','Zoe','Leo','Ivy','Kai','Luca','Nora','Eli','Maya','Jude','Rosa','Theo','Sage','Iris','Omar','Lena','Remy','Cleo','Nico','Ines','Milo'];
export const LAST = ['Reyes','Park','Moreau','Okafor','Silva','Chen','Rossi','Novak','Haddad','Kim','Ward','Ortega','Sato','Laurent','Bauer','Diaz'];
