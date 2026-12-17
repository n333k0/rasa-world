// Connectors: one adapter per outside service, all with the same shape.
// Each has a mock twin so the prototype runs on sample data; a real build sets an endpoint per connector
// on the Studio API (keys never live in the browser).
import { S, save, log, emit } from './store.js?v=20';
import { CONNECTORS, SEGMENTS } from './data.js?v=20';

const wait = ms => new Promise(r => setTimeout(r, ms));

export const REGISTRY = CONNECTORS;

export const adapters = {
  tabulah: {
    async segments() { await wait(250); return SEGMENTS; },
    async createCampaign(c) { await wait(400); S.campaigns.unshift(c); save(); return c; },
    async sales(evId) { await wait(200); const e = S.events.find(x => x.id === evId); return { sold: e?.sold || 0, returning: e?.returning || 0 }; },
    async checkIn(evId, n = 1) { S.checkins[evId] = (S.checkins[evId] || 0) + n; save(); return S.checkins[evId]; },
  },
  calendar: { async hold(title, date) { await wait(300); return { id: 'cal-' + Date.now(), title, date, state: 'tentative' }; } },
  mail: { async draft(to, subject, body) { await wait(300); return { to, subject, body, state: 'draft' }; } },
  // Cloud model through a server-side proxy the team controls. POST {prompt, context} -> {reply, steps:[{agent,label}]}
  model: {
    configured: () => !!S.cfg.modelUrl,
    async plan(prompt, context) {
      const r = await fetch(S.cfg.modelUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt, context }) });
      if (!r.ok) throw new Error('Model proxy answered ' + r.status);
      return r.json();
    },
  },
  // The browser's own model (Chrome's Prompt API on desktop). Progressive: absent everywhere else.
  local: {
    async status() { try { if (!('LanguageModel' in self)) return 'unavailable'; return await self.LanguageModel.availability(); } catch (e) { return 'unavailable'; } },
    async summarize(text) { const s = await self.LanguageModel.create(); const out = await s.prompt('Summarize this event brief in one short sentence for a producer: ' + text); s.destroy?.(); return out; },
  },
};

export async function connect(id) {
  S.conn[id] = 'connecting'; emit('conn');
  await wait(900);
  S.conn[id] = 'on'; save(); emit('conn');
  const c = CONNECTORS.find(x => x.id === id); log('conductor', `Connected ${c.name} (sample account)`);
}
export function disconnect(id) { S.conn[id] = 'off'; save(); emit('conn'); }

// What Studio publishes to outside agents (Claude, ChatGPT, a client's own assistant) over MCP.
export const MCP_TOOLS = [
  { name: 'get_event', description: 'Read one event: brief, plan, budget, run of show, status.', input: { event_id: 'string' } },
  { name: 'list_approvals', description: 'Approvals waiting for the caller, with their honest state.', input: { event_id: 'string?' } },
  { name: 'request_change', description: 'Ask RASA for a change to scope, run of show or budget. Creates a proposal, never applies it.', input: { event_id: 'string', change: 'string' } },
  { name: 'get_report', description: 'The outcome report: goal vs result, returning guests, partner outcomes.', input: { event_id: 'string' } },
  { name: 'create_brief', description: 'Start a new brief from a description. Returns a preliminary plan.', input: { company: 'string', needs: 'string' } },
];
