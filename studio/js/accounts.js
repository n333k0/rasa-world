// Who is signed in, which account they act for, and what that account may see and do.
// In the real product this comes from the Studio API (sign-in, memberships, roles); here it is sample data.

// Every organisation in Studio is an account of one kind. The kind decides the whole app: navigation, home, data scope.
export const KINDS = {
  hq: { label: 'RASA HQ', who: 'RASA team', note: 'Admin: every client, event, deal and setting' },
  brand: { label: 'Brand', who: 'Brand clients and sponsors', note: 'Your events, approvals, guests and results' },
  agency: { label: 'Agency', who: 'Agencies and in-house teams', note: 'White-label: your clients, under your brand' },
  organizer: { label: 'Event creator', who: 'Independent event creators', note: 'Produce your own events; tickets and guests run on Tabulah', reframed: 'Was “Organizer on Tabulah”, which repeated Tabulah. Now Studio is where they produce; Tabulah stays where they sell.' },
  sponsor: { label: 'Sponsor', who: 'Sponsors on RASA events', note: 'Placements, deliverables, leads and renewals', added: true },
  venue: { label: 'Venue', who: 'Venue partners', note: 'Dates, holds, programmes and revenue share' },
  supplier: { label: 'Talent and vendors', who: 'Talent and vendors', note: 'Offers, call sheets, documents and payments' },
  guest: { label: 'Guest', who: 'Guests', note: 'Tickets, membership and your data', discarded: 'Guests don’t create events. Tickets and membership belong in Tabulah and RASA Pass, not in a production tool. Kept so the UI can still be seen.' },
};

export const ACCOUNTS = {
  hq: { kind: 'hq', name: 'RASA World', sub: 'RASA HQ', img: 'img/m-purple.webp' },
  lumen: { kind: 'brand', name: 'Lumen Audio', sub: 'Startup brand · Manifest', img: 'img/f-launch.webp', models: ['Manifest'], lead: 'u2', since: '2026', tier: 'Founder', founder: true },
  aston: { kind: 'brand', name: 'Aston Martin', sub: 'Brand client · Elevate, Activate', img: 'img/ev-aston.webp', models: ['Elevate', 'Activate'], lead: 'u2', since: '2025', tier: 'Enterprise', health: 82 },
  rivian: { kind: 'brand', name: 'Rivian', sub: 'Brand client · Elevate, Activate', img: 'img/ev-rivian.webp', models: ['Elevate', 'Activate'], lead: 'u2', since: '2024', tier: 'Enterprise', health: 91 },
  delta: { kind: 'brand', name: 'Delta', sub: 'Brand client · Elevate', img: 'img/ev-delta.webp', models: ['Elevate'], lead: 'u3', since: '2025', tier: 'Enterprise', health: 64 },
  halo: { kind: 'agency', name: 'Halo & Co.', sub: 'Agency · white-label', img: 'img/m-lafw.webp', clients: ['northwind', 'nomad'], lead: 'u3', since: '2026', tier: 'Partner',
    label: { name: 'Halo Live', color: '#ffd6a8', domain: 'live.haloandco.com', showRasa: false } },
  northwind: { kind: 'brand', name: 'Northwind Bank', sub: 'Client of Halo & Co.', img: 'img/m-carousel.webp', via: 'halo', models: ['White-label'] },
  nomad: { kind: 'brand', name: 'Nomad Tequila', sub: 'Client of Halo & Co.', img: 'img/v-finca.webp', via: 'halo', models: ['Activate'] },
  afterglow: { kind: 'organizer', name: 'Afterglow Society', sub: 'Event creator · sells on Tabulah', img: 'img/m-lasers.webp', since: '2026', tier: 'Tabulah Pro', plan: 'Pro' },
  solace: { kind: 'sponsor', name: 'Solace Sparkling', sub: 'Sponsor · Activate', img: 'img/m-veuve.webp', events: ['e2', 'e6'], since: '2026', tier: 'Activate' },
  pier: { kind: 'venue', name: 'Santa Monica Pier', sub: 'Venue partner', img: 'img/v-pier.webp', venue: 'v1', since: '2023', share: 0.12 },
  sora: { kind: 'supplier', name: 'Sora Vale', sub: 'Talent · Headline DJ', img: 'img/t-dj1.webp', talent: 't1' },
  novaav: { kind: 'supplier', name: 'Nova AV', sub: 'Vendor · Sound, light, LED', img: 'img/m-lasers.webp', vendor: 'Nova AV' },
  zoe: { kind: 'guest', name: 'Zoe Park', sub: 'Tabulah member · Gold', img: 'img/m-portal.webp' },
};

// People. Initials only, no photos of real people.
export const USERS = {
  u1: { name: 'Ahmad Muhaisen', title: 'CEO and Co-founder', acct: 'hq', role: 'admin' },
  u2: { name: 'Jordan Reyes', title: 'Executive producer', acct: 'hq', role: 'producer' },
  u3: { name: 'Sam Okafor', title: 'Partnerships lead', acct: 'hq', role: 'partnerships' },
  u4: { name: 'Lena Moreau', title: 'Finance', acct: 'hq', role: 'finance' },
  u5: { name: 'Clara Weiss', title: 'Head of brand experience', acct: 'aston', role: 'approver' },
  u6: { name: 'Marcus Lee', title: 'Experiential marketing', acct: 'rivian', role: 'approver' },
  u7: { name: 'Ana Ruiz', title: 'Premium brand events', acct: 'delta', role: 'approver' },
  u8: { name: 'Tessa Hale', title: 'Managing partner', acct: 'halo', role: 'admin' },
  u9: { name: 'Rafa Gómez', title: 'Founder', acct: 'afterglow', role: 'admin' },
  u10: { name: 'Erin Cole', title: 'Events office', acct: 'pier', role: 'admin' },
  u11: { name: 'Sora Vale', title: 'Artist (with Mika, manager)', acct: 'sora', role: 'admin' },
  u12: { name: 'Dev Patel', title: 'Account manager', acct: 'novaav', role: 'admin' },
  u13: { name: 'Zoe Park', title: 'Gold member since 2024', acct: 'zoe', role: 'self' },
  u14: { name: 'Priya Shah', title: 'Client events', acct: 'northwind', role: 'viewer' },
  u15: { name: 'Mara Chen', title: 'Founder', acct: 'lumen', role: 'admin' },
  u16: { name: 'Noa Brandt', title: 'Partnerships manager', acct: 'solace', role: 'approver' },
};
export const DEMO = ['u1', 'u5', 'u6', 'u15', 'u8', 'u9', 'u16', 'u10', 'u11', 'u12', 'u13'];

// Roles inside an account. Approver can approve spend and scope; editor can comment and upload; viewer only reads.
export const ROLES = {
  hq: [['admin', 'Admin', 'Everything, including access and finance'], ['producer', 'Producer', 'Events, network, approvals within budget'], ['partnerships', 'Partnerships', 'Pipeline, sponsors, calendar'], ['finance', 'Finance', 'Invoices, payouts, margins']],
  client: [['admin', 'Admin', 'Team, billing and approvals'], ['approver', 'Approver', 'Approves scope, creative and spend'], ['editor', 'Editor', 'Comments, uploads, guest lists'], ['viewer', 'Viewer', 'Reads only']],
};

// Navigation per kind: [id, label, icon]. Groups are labels shown in the sidebar.
export const NAV = {
  hq: [[null, [['home', 'Today', 'home'], ['inbox', 'Inbox', 'inbox'], ['pipeline', 'Pipeline', 'cash']]],
    ['Clients and events', [['clients', 'Clients', 'users'], ['events', 'Events', 'cal'], ['calendar', '2027 calendar', 'ticket']]],
    ['Make', [['dump', 'Brain dump', 'mic'], ['budget', 'Budget builder', 'cash'], ['production', 'Production map', 'grid'], ['creative', 'Creative', 'spark'], ['assets', 'Assets', 'eye'], ['promote', 'Promote', 'wand'], ['network', 'Network', 'globe']]],
    ['Sell', [['partners', 'Sponsors', 'hand'], ['tabulah', 'On Tabulah', 'ticket']]],
    ['Run', [['brief', 'Monday brief', 'file'], ['live', 'Live', 'live'], ['insights', 'Insights', 'chart'], ['finance', 'Finance', 'cash'], ['closeout', 'Close-out', 'check']]],
    ['System', [['guide', 'Guide', 'play'], ['platform', 'Who Studio serves', 'users'], ['crew', 'AI crew', 'crew'], ['runs', 'Crew at work', 'wave'], ['access', 'Team and access', 'lock'], ['connections', 'Connections', 'plug'], ['settings', 'Settings', 'gear']]]],
  brand: [[null, [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['approvals', 'Approvals', 'check']]],
    ['Plan', [['dump', 'Brain dump', 'mic'], ['budget', 'Budget builder', 'cash'], ['venues', 'Venues', 'pin'], ['talent', 'Talent', 'star']]],
    ['Your events', [['review', 'Creative review', 'eye'], ['assets', 'Assets', 'spark'], ['promote', 'Promote', 'wand'], ['guests', 'Guests', 'users'], ['sponsorships', 'Sponsorships', 'hand'], ['reports', 'Reports', 'chart'], ['roi', 'ROI calculator', 'chart']]],
    ['Account', [['guide', 'Guide', 'play'], ['files', 'Files', 'file'], ['messages', 'Messages', 'msg'], ['billing', 'Billing', 'cash'], ['team', 'Team', 'crew'], ['settings', 'Settings', 'gear']]]],
  agency: [[null, [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['approvals', 'Approvals', 'check']]],
    ['Plan', [['dump', 'Brain dump', 'mic'], ['budget', 'Budget builder', 'cash'], ['venues', 'Venues', 'pin'], ['talent', 'Talent', 'star']]],
    ['Your clients', [['clients', 'Clients', 'users'], ['review', 'Creative review', 'eye'], ['assets', 'Assets', 'spark'], ['promote', 'Promote', 'wand'], ['guests', 'Guests', 'users'], ['reports', 'Reports', 'chart'], ['roi', 'ROI calculator', 'chart']]],
    ['Account', [['guide', 'Guide', 'play'], ['files', 'Files', 'file'], ['messages', 'Messages', 'msg'], ['billing', 'Billing', 'cash'], ['whitelabel', 'White-label', 'wand'], ['team', 'Team', 'crew'], ['settings', 'Settings', 'gear']]]],
  organizer: [[null, [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['create', 'Create an event', 'plus']]],
    ['Produce', [['dump', 'Brain dump', 'mic'], ['budget', 'Budget builder', 'cash'], ['production', 'Production map', 'grid'], ['venues', 'Venues', 'pin'], ['talent', 'Talent', 'star'], ['promote', 'Promote', 'wand'], ['assets', 'Assets', 'eye']]],
    ['Sell', [['tabulah', 'On Tabulah', 'ticket']]],
    ['Account', [['reports', 'Reports', 'chart'], ['upgrade', 'RASA services', 'spark'], ['billing', 'Plan and payouts', 'cash'], ['team', 'Team', 'crew'], ['settings', 'Settings', 'gear']]]],
  sponsor: [[null, [['home', 'Home', 'home'], ['placements', 'Placements', 'grid'], ['leads', 'Leads', 'users']]],
    ['Grow', [['inventory', '2027 inventory', 'ticket'], ['roi', 'ROI calculator', 'chart'], ['proof', 'Proof of placement', 'camera']]],
    ['Account', [['messages', 'Messages', 'msg'], ['billing', 'Billing', 'cash'], ['team', 'Team', 'crew'], ['settings', 'Settings', 'gear']]]],
  venue: [[null, [['home', 'Home', 'home'], ['dates', 'Dates and holds', 'cal'], ['programmes', 'Programmes', 'ticket']]],
    ['Partner', [['spaces', 'Spaces and capacity', 'grid'], ['revenue', 'Revenue share', 'cash'], ['docs', 'Permits and docs', 'file'], ['reports', 'Reports', 'chart'], ['messages', 'Messages', 'msg'], ['settings', 'Settings', 'gear']]]],
  supplier: [[null, [['home', 'Home', 'home'], ['offers', 'Offers', 'inbox'], ['schedule', 'Call sheets', 'clock']]],
    ['Account', [['availability', 'Availability', 'cal'], ['docs', 'Contracts and riders', 'file'], ['payments', 'Payments', 'cash'], ['messages', 'Messages', 'msg'], ['settings', 'Settings', 'gear']]]],
  guest: [[null, [['home', 'Tickets', 'ticket'], ['discover', 'Discover', 'globe'], ['membership', 'Membership', 'star'], ['profile', 'You and your data', 'shield']]]],
};
// Phone tab bar per kind: four destinations around the Ask button.
export const TABS = {
  hq: [['home', 'Today', 'home'], ['events', 'Events', 'cal'], ['inbox', 'Inbox', 'inbox'], ['more', 'More', 'grid']],
  brand: [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['approvals', 'Approvals', 'check'], ['more', 'More', 'grid']],
  agency: [['home', 'Home', 'home'], ['clients', 'Clients', 'users'], ['approvals', 'Approvals', 'check'], ['more', 'More', 'grid']],
  organizer: [['home', 'Home', 'home'], ['events', 'Events', 'cal'], ['create', 'Create', 'plus'], ['more', 'More', 'grid']],
  sponsor: [['home', 'Home', 'home'], ['placements', 'Placements', 'grid'], ['leads', 'Leads', 'users'], ['more', 'More', 'grid']],
  venue: [['home', 'Home', 'home'], ['dates', 'Dates', 'cal'], ['programmes', 'Shows', 'ticket'], ['more', 'More', 'grid']],
  supplier: [['home', 'Home', 'home'], ['offers', 'Offers', 'inbox'], ['schedule', 'Call sheets', 'clock'], ['more', 'More', 'grid']],
  guest: [['home', 'Tickets', 'ticket'], ['discover', 'Discover', 'globe'], ['membership', 'Membership', 'star'], ['profile', 'You', 'shield']],
};

/* ---------- session: who is signed in and which account the screen speaks for */
import { S, save } from './store.js?v=27';
export const me = () => USERS[S.session?.user] || null;
export const acctId = () => S.session?.preview || me()?.acct || null;
export const acct = () => ACCOUNTS[acctId()] || null;
export const kind = () => acct()?.kind || null;
export const previewing = () => !!S.session?.preview;
export const isHQ = () => kind() === 'hq';
export const nameOf = id => ACCOUNTS[id]?.name || (id === 'hq' ? 'RASA World' : id);
// an agency acts for its own clients; everyone else only for itself
export const actsFor = (id = acctId()) => { const a = ACCOUNTS[id]; return a?.kind === 'agency' ? [id, ...a.clients] : [id]; };

// The one rule for events: RASA sees what it produces, never an organizer's private Tabulah events;
// a client sees events it commissioned or sponsors; a venue sees dates at its venue; talent and vendors see where they are booked.
export function sees(e, id = acctId()) {
  const a = ACCOUNTS[id]; if (!a || !e) return false;
  if (a.kind === 'hq') return !e.org;
  if (a.kind === 'organizer') return e.org === id;
  if (e.org) return false;
  if (a.kind === 'brand') return e.client === id || (e.sponsors || []).includes(id);
  if (a.kind === 'agency') return e.agency === id || a.clients.some(c => e.client === c || (e.sponsors || []).includes(c));
  if (a.kind === 'venue') return e.venue === a.venue;
  if (a.kind === 'supplier') return (a.talent && (e.talent || []).includes(a.talent)) || (e.vendors || []).includes(id);
  if (a.kind === 'sponsor') return (a.events || []).includes(e.id);
  if (a.kind === 'guest') return (S.guest.tickets || []).some(t => t.ev === e.id);
  return false;
}
export const scoped = () => S.events.filter(e => sees(e));
// approvals addressed to this account (an agency also answers for its clients); RASA sees its own plus what waits on clients
export const myApprovals = () => { const ids = actsFor(); return S.approvals.filter(a => isHQ() ? sees({ id: a.ev, ...(S.events.find(e => e.id === a.ev) || {}) }) : ids.includes(a.for)); };
export const mine = list => { const ids = actsFor(); return isHQ() ? list : list.filter(x => ids.includes(x.acct)); };
// read-only while RASA previews a client's portal: nothing is approved, sent or changed on their behalf
export const canWrite = () => !previewing();
export function signIn(user) { S.session = { user, preview: null }; save(); }
export function signOut() { S.session = null; save(); }
export function preview(id) { if (!S.session) return; S.session.preview = id && id !== 'hq' ? id : null; save(); }
// the audit trail line for anything a person does
import { audit } from './store.js?v=27';
export const trail = text => audit(me()?.name || 'Someone', nameOf(acctId()), text);
// whose eyes the screen is for: in a preview, the client's own lead person, never the RASA admin
export const viewer = () => previewing() ? (Object.values(USERS).find(u => u.acct === acctId()) || me()) : me();
// each person's own choices: what their home shows, their shortcuts, their alerts. In a preview, the client's choices, read-only.
export const prefs = () => { const u = previewing() ? (Object.keys(USERS).find(id => USERS[id].acct === acctId()) || S.session.user) : S.session.user; S.prefs = S.prefs || {}; return S.prefs[u] || (S.prefs[u] = { hide: [], links: [], accent: '', notif: { digest: true, approvals: true, sms: true, push: false } }); };
