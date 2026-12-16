// State, helpers and the action registry. State lives in this browser only (localStorage), separate from Studio 1.
import { EVENTS, WORKSPACES, APPS, DELIVERIES, POSTS, CAMPAIGNS, INBOX, AGENTS, NEEDS, RECEIPTS } from './data.js?v=4';

const KEY = 'rasa-os-v1';
const clone = x => JSON.parse(JSON.stringify(x));
const fresh = () => ({
  ws: 'hq', ev: 'e1', view: 'space', pro: false, layout: 'today', wins: null, cam: { x: 0, y: 0, z: 1 }, focus: null,
  apps: Object.fromEntries(APPS.flatMap(g => g[1]).map(a => [a.id, a.st])),
  deliveries: clone(DELIVERIES), posts: clone(POSTS), campaigns: clone(CAMPAIGNS), inbox: clone(INBOX),
  agents: Object.fromEntries(AGENTS.map(a => [a.id, a.level])), needs: clone(NEEDS), receipts: clone(RECEIPTS),
  briefs: [], chat: [], saved: {}, gate: { above: 1000, cap: 60000, month: 41200, alert: 80, stop: true }, n: 100,
});
export let S;
try { S = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { S = fresh(); }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
export const reset = () => { localStorage.removeItem(KEY); location.reload(); };
export const nid = p => p + (++S.n);

/* ---------- workspace and events */
export const ws = () => WORKSPACES.find(w => w.id === S.ws) || WORKSPACES[0];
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
