// State, helpers and the action registry. State lives in this browser only (localStorage), separate from Studio 1.
import { EVENTS, WORKSPACES, APPS, DELIVERIES, POSTS, CAMPAIGNS, INBOX, AGENTS, NEEDS, RECEIPTS, TEAM, PERMS, MODELS, JOBS, im } from './data.js?v=17';
import { piecesFor, postsFor } from '../../studio/js/adapt.js?v=27';
import { SHOW } from './showcase.js?v=17';

const KEY = 'rasa-os-v1';
const clone = x => JSON.parse(JSON.stringify(x));
const fresh = () => ({
  ws: 'hq', ev: 'e1', view: 'space', layout: 'today', user: 'neeko', team: clone(TEAM), chats: {}, chatCur: {}, comments: {},
  theme: 'flat', bg: 'aurora', lookV: 2, notify: { needs: true, spend: true, daily: true, wins: false, push: true }, newsAt: 60, newsOff: [], models: clone(MODELS), route: Object.fromEntries(JOBS.map(j => [j[0], j[3]])), smart: true, wins: null, cam: { x: 0, y: 0, z: 1 }, focus: null,
  apps: Object.fromEntries(APPS.flatMap(g => g[1]).map(a => [a.id, a.st])),
  deliveries: clone(DELIVERIES), posts: clone(POSTS), campaigns: clone(CAMPAIGNS), inbox: clone(INBOX),
  agents: Object.fromEntries(AGENTS.map(a => [a.id, a.level])), needs: clone(NEEDS), receipts: clone(RECEIPTS),
  briefs: [], chat: [], saved: {}, gate: { above: 1000, cap: 60000, month: 41200, alert: 80, stop: true }, n: 100,
});
export let S;
try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { S = fresh(); }
// one-time moves from older saves: the single chat becomes the owner's first chat
if (Array.isArray(S.chat)) { if (S.chat.length) S.chats.neeko = [{ id: 'c0', title: (S.chat.find(m => m.who === 'me')?.html || 'Chat').replace(/<[^>]+>/g, '').slice(0, 60), at: Date.now(), msgs: S.chat }, ...(S.chats.neeko || [])]; delete S.chat; }
delete S.pro;
if (S.agents && !S.agents.scout) S.agents.scout = 'suggest';
if (S.lookV !== 2) { S.theme = 'flat'; S.bg = 'aurora'; S.lookV = 2; } // everyone starts Flat over the Glow
// every event has pieces and a week of posts in the demo (older saves get them too)
function seed(S) {
  EVENTS.filter(e => !e.org).forEach((e, i) => {
    let mine = S.deliveries.filter(d => d.ev === e.id);
    if (mine.length < 3 || !mine.some(d => d.state === 'approved')) { const have = new Set(mine.filter(d => d.state === 'approved').map(d => d.kind.split(' ')[0])); piecesFor(e, i).filter(p => !have.has(p.kind.split(' ')[0])).forEach((p, k) => S.deliveries.push({ id: `g${e.id}-${k}`, ev: e.id, ...p, img: im(p.img) })); mine = S.deliveries.filter(d => d.ev === e.id); }
    if (!S.posts.some(p => p.ev === e.id)) postsFor(e, i).forEach((p, k) => { const ok = mine.filter(d => d.state === 'approved'), a = mine[p.piece] && mine[p.piece].state === 'approved' ? mine[p.piece] : ok[k % Math.max(1, ok.length)] || mine[0];
      S.posts.push({ id: `gp${e.id}-${k}`, ev: e.id, ch: p.ch, asset: a?.id, caption: p.caption, at: p.at, state: p.state, ...(p.reach ? { reach: p.reach } : {}) }); });
  });
}
if ((S.seedV || 0) < 13) { seed(S); S.seedV = 13; }
// the owner's chats start as real conversations with the crew (old test chats are cleared once), with what they changed
if ((S.showV || 0) < 1) {
  S.chats.neeko = clone(SHOW.chats); S.chats.neeko.forEach((c, i) => { c.at = Date.now() - (i * 95 + 14) * 6e4; }); S.chatCur.neeko = SHOW.chats[0]?.id;
  for (const k of ['needs', 'briefs', 'deliveries', 'posts']) { const have = new Set(S[k].map(x => x.id)); S[k].unshift(...clone(SHOW[k]).filter(x => !have.has(x.id))); }
  S.receipts.unshift(...clone(SHOW.receipts)); S.n = Math.max(S.n || 0, 90100); S.showV = 2;
}
// re-recorded chats (new set times, no demo wording): saved demos get the new conversations and the needs they made
if (S.showV < 2) { S.chats.neeko = clone(SHOW.chats); S.chats.neeko.forEach((c, i) => { c.at = Date.now() - (i * 95 + 14) * 6e4; }); S.chatCur.neeko = SHOW.chats[0]?.id;
  for (const k of ['needs', 'briefs', 'deliveries']) for (const x of SHOW[k]) { const i = S[k].findIndex(y => y.id === x.id || (y.title && y.title === x.title && y.ev === x.ev)); if (i >= 0) S[k][i] = { ...clone(x), state: S[k][i].state }; else S[k].unshift(clone(x)); }
  S.showV = 2; }
// the owner is Ahmad (RASA's CEO and co-founder), with initials until there's a photo; saved demos follow
if ((S.nameV || 0) < 1) { const o = (S.team || []).find(u => u.id === 'neeko'); if (o) { o.name = 'Ahmad Muhaisen'; o.title = 'CEO and Co-founder, RASA'; delete o.img; }
  const j = JSON.stringify(S); if (j.includes('Neeko')) S = JSON.parse(j.replaceAll('Neeko', 'Ahmad')); S.nameV = 1; }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
export const reset = () => { localStorage.removeItem(KEY); location.reload(); };
export const nid = p => p + (++S.n);

/* ---------- people, roles and chats: each person has their own chats; approvals, activity and the Brain are shared */
export const me = () => S.team.find(u => u.id === S.user) || S.team[0];
export const can = p => !PERMS[p] || PERMS[p].includes(me().role);
export const wsOk = id => me().ws.includes(id);
export function session() {
  const u = S.user, list = S.chats[u] || (S.chats[u] = []);
  let c = list.find(x => x.id === S.chatCur[u]) || list[0];
  if (!c) { c = { id: nid('c'), title: 'New chat', at: Date.now(), msgs: [] }; list.unshift(c); }
  S.chatCur[u] = c.id; return c;
}
export const msgs = () => session().msgs;
export function newChat() { const c = { id: nid('c'), title: 'New chat', at: Date.now(), msgs: [] }; (S.chats[S.user] || (S.chats[S.user] = [])).unshift(c); S.chatCur[S.user] = c.id; return c; }
export const initials = n => String(n || '?').split(' ').map(w => w[0]).slice(0, 2).join('');
export const avatar = (u, cls = '') => u?.img ? `<img class="av ${cls}" src="${u.img}" alt="">` : `<span class="av avh ${cls}">${esc(initials(u?.name))}</span>`;

/* ---------- workspace and events */
export const ws = () => WORKSPACES.find(w => w.id === S.ws && wsOk(w.id)) || WORKSPACES.find(w => wsOk(w.id)) || WORKSPACES[0];
export const evs = () => { const c = ws().client; return EVENTS.filter(e => !e.org && (!c || e.client === c || (e.sponsors || []).includes(c))); };
export const ev = id => EVENTS.find(e => e.id === id);
export const cur = () => { const list = evs(); return list.find(e => e.id === S.ev) || list.find(e => e.stage !== 'done') || list[0]; };
export const mine = arr => { const ids = new Set(evs().map(e => e.id)); return arr.filter(x => !x.ev || ids.has(x.ev)); };
export const forEv = (arr, e = cur()) => arr.filter(x => x.ev === e?.id);

/* ---------- receipts: append-only */
export function receipt(who, cls, what, evId, cost = 0) {
  const d = new Date(), t = 'Today ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  S.receipts.unshift({ t, who, cls, what, ev: evId || null, cost });
}

/* ---------- helpers */
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENT[c]);
export const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const money = n => n == null ? '—' : n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 ? 2 : 0).replace(/\.?0+$/, '') + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(n % 1e3 && n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'K' : '$' + Math.round(n);
export const num = n => n == null ? '—' : Math.round(n).toLocaleString('en-US');
export const chip = (t, c = '') => `<span class="chip ${c}"><i></i>${esc(t)}</span>`;
export const bar = (v, c = '') => `<div class="bar ${c}"><i style="width:${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%"></i></div>`;
export const day = iso => { if (!iso) return 'TBD'; const d = new Date(iso.slice(0, 10) + 'T12:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
export const daysTo = iso => Math.round((Date.parse(iso) - Date.parse('2026-12-16')) / 864e5);
export const CLS = { read: ['Read', 'sky'], write: ['Write', 'acc2'], send: ['Send', 'warn'], spend: ['Spend', 'bad'], destroy: ['Delete', 'bad'] };
export const cls = c => `<span class="cls ${CLS[c]?.[1] || ''}" title="Action class">${esc(CLS[c]?.[0] || c)}</span>`;
export const sample = () => `<span class="smp" title="Demo numbers, not a live connection">Sample data</span>`;
export const appOn = id => S.apps[id] === 'live';

export function toast(t) {
  const box = document.getElementById('toasts'), same = [...box.children].find(x => x.textContent === t && !x.dataset.out);
  if (same) { clearTimeout(same._t); same._t = setTimeout(() => gone(same), 3600); return; }
  const n = document.createElement('div'); n.className = 'toast'; n.textContent = t; box.appendChild(n);
  if (box.children.length > 3) gone(box.children[0]);
  requestAnimationFrame(() => n.classList.add('on')); n._t = setTimeout(() => gone(n), 3600);
}
function gone(n) { n.dataset.out = 1; clearTimeout(n._t); n.classList.remove('on'); setTimeout(() => n.remove(), 400);
}

/* ---------- actions: data-act="name" on any element */
export const A = {};
export const act = (name, fn) => { A[name] = fn; };
let _render = () => {};
export const setRender = fn => { _render = fn; };
export const render = () => _render();
