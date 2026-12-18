// One store for the whole app: the event record and everything around it.
// Saved in the browser so a demo keeps its state; a real build swaps this for the Studio API.
import * as D from './data.js?v=27';
import * as W from './world.js?v=27';
import { SHOW } from './showcase.js?v=27';

const KEY = 'rasa-studio-v3';
const fresh = () => JSON.parse(JSON.stringify({
  role: 'producer',
  events: D.EVENTS, briefs: D.BRIEFS, approvals: D.APPROVALS, log: D.LOG, run: D.RUN,
  agents: Object.fromEntries(D.AGENTS.map(a => [a.id, a.level])),
  conn: Object.fromEntries(D.CONNECTORS.map(c => [c.id, c.state])),
  cfg: { modelUrl: '', types: W.EVENT_TYPES, off: {}, limits: { approve: 5000, admin: 25000 } },
  prefs: {}, onboarded: {}, feed: W.FEED, requests: [], drops: W.DROPS, dropCfg: {}, draftEv: null,
  campaigns: [],
  activations: [{ id: 'x1', ev: 'e2', partner: 'Rivian', outcome: 'Test drive booked', places: ['tier', 'offer', 'question', 'pass'], price: 45, target: 400, state: 'waiting',
    funnel: [['Saw the partner', 18400], ['Clicked the offer', 2140], ['Booked a test drive', 312], ['Confirmed by Rivian', 248]] }],
  directions: {},
  checkins: { e5: 742 },
  incidents: [{ t: '7:52 pm', text: 'Coat check queue over 10 min, second line opened', ok: true }],
  seq: 20,
  session: null, // { user, preview } — set by sign-in
  deals: W.DEALS, invoices: W.INVOICES, files: W.FILES, assets: W.ASSETS, threads: W.THREADS, holds: W.HOLDS, offers: W.OFFERS,
  guest: W.GUEST, audit: W.AUDIT, label: W.LABEL || null, booked: [],
}));

// saved demos keep their state, and pick up sample items added since (by id, never twice)
const topUp = (have, add) => { add.forEach(x => { if (!have.some(y => y.id === x.id)) have.push(JSON.parse(JSON.stringify(x))); }); };
// version 12: guest lists are Tabulah's, so those two approvals became production ones; the Promoter joined the crew
function tabSplit(s) { ['a8', 'a10'].forEach(id => { const a = s.approvals.find(x => x.id === id), n = D.APPROVALS.find(x => x.id === id); if (a && n && a.kind === 'guests') Object.assign(a, { title: n.title, detail: n.detail, who: n.who, kind: n.kind }); }); s.agents.promoter = s.agents.promoter || 'draft'; const o = s.events.find(e => e.id === 'o2'); if (o) o.src = 'tabulah'; }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.events) { if ((s.mig || 0) < 5) { topUp(s.approvals, D.APPROVALS); topUp(s.assets, W.ASSETS); s.mig = 5; } if (s.mig < 6) { tabSplit(s); s.mig = 6; } if (s.mig < 7) { topUp(s.events, D.EVENTS); s.mig = 7; } return s; } } catch (e) {} return { ...fresh(), mig: 7 }; }
export const S = load();
// chats start as real conversations with the crew (old test chats are cleared once), with what they changed:
// the event made in chat, its approval, the log lines, and that event's promotion state
if ((S.showV || 0) < 1) {
  const cl = x => JSON.parse(JSON.stringify(x));
  S.chats = cl(SHOW.chats); Object.values(S.chats).forEach(l => l.forEach((c, i) => { c.at = Date.now() - (i * 95 + 14) * 6e4; })); S.chatCur = { ...(S.chatCur || {}), ...cl(SHOW.chatCur) };
  for (const [k, list] of Object.entries(SHOW.add)) { S[k] = S[k] || []; const have = new Set(S[k].map(x => x.id)); S[k].unshift(...cl(list).filter(x => !have.has(x.id))); }
  for (const [k, list] of Object.entries(SHOW.pre)) if (Array.isArray(S[k])) S[k].unshift(...cl(list));
  const made = new Set((SHOW.add.events || []).map(e => e.id));
  for (const k of ['promo', 'run', 'glist']) for (const [id, v] of Object.entries(SHOW.keys[k] || {})) if (made.has(id)) { S[k] = S[k] || {}; S[k][id] = cl(v); }
  S.seq = Math.max(S.seq || 0, 9100); S.showV = 2;
}
// version 2: the chats were re-recorded (Ahmad, the question answers), so saved demos get the new ones
if (S.showV < 2) {
  const cl = x => JSON.parse(JSON.stringify(x));
  Object.entries(cl(SHOW.chats)).forEach(([k, l]) => { l.forEach((c, i) => { c.at = Date.now() - (i * 95 + 14) * 6e4; }); S.chats = S.chats || {}; S.chats[k] = l; }); S.chatCur = { ...(S.chatCur || {}), ...cl(SHOW.chatCur) };
  for (const [k, list] of Object.entries(SHOW.add)) { S[k] = S[k] || []; const have = new Set(S[k].map(x => x.id)); S[k].unshift(...cl(list).filter(x => !have.has(x.id))); }
  S.showV = 2;
}
// the founder account is Ahmad (RASA's CEO and co-founder): saved demos get the new name too
if ((S.nameV || 0) < 1) { const j = JSON.stringify(S); if (j.includes('Neeko')) Object.assign(S, JSON.parse(j.replaceAll('"who":"Neeko"', '"who":"Ahmad Muhaisen"').replaceAll('Neeko', 'Ahmad'))); S.nameV = 1; }
// version 1 of the numbers: one source for guests, money and the venue hold, so every page agrees
if ((S.numV || 0) < 1) {
  D.EVENTS.forEach(n => { const e = S.events.find(x => x.id === n.id); if (e) ['share', 'rev', 'sponsorRev'].forEach(k => { if (n[k] != null) e[k] = n[k]; }); });
  const a = S.approvals.find(x => x.id === 'a2'), n = D.APPROVALS.find(x => x.id === 'a2'); if (a && a.state === 'held') Object.assign(a, { state: n.state, detail: n.detail });
  const l = S.log.find(x => /^Held Santa Monica Pier for Feb 26/.test(x.text)); if (l) l.text = D.LOG.find(x => /Feb 26/.test(x.text))?.text || l.text;
  S.numV = 1;
}
let t; export function save() { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 120); }
export function reset() { try { localStorage.removeItem(KEY); } catch (e) {} location.hash = '#/signin'; location.reload(); }

const subs = new Set();
export const on = fn => (subs.add(fn), () => subs.delete(fn));
export const emit = what => subs.forEach(fn => fn(what));

const clock = () => { const d = new Date(); let h = d.getHours(), m = d.getMinutes(); const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
// the event bus: every change is logged with who did it
export function log(who, text, ev) { S.log.unshift({ t: clock(), who, text, ev }); S.log = S.log.slice(0, 60); save(); emit('log'); }
export const ev = id => S.events.find(e => e.id === id);
// every meaningful action is written to the audit trail with the person and account behind it
export function audit(who, acct, text) { S.audit.unshift([clock(), who, acct, text]); S.audit = S.audit.slice(0, 80); save(); }
if ((S.seq || 0) < 9200) S.seq = 9200; // above the seeded showcase ids (e9101, a9102)
// Rivian's ads are live (they are in Studio OS too), so Promote and the crew say so
if (S.promo?.e1 && !S.promo.e1.ads) Object.assign(S.promo.e1, { ads: 'live', content: 'approved' });
export const nextId = p => p + (++S.seq);
export { clock };
