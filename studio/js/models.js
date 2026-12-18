// Who does what: the model behind each job, smart routing and adding a model. The same story as Studio OS's
// Settings, Models, told on the AI crew page. Sample data: the routing is stored, the models are not called from here.
import { S, save } from './store.js?v=27';
import { trail, isHQ } from './accounts.js?v=27';
import { act, form, refresh } from './bus.js?v=27';
import { esc, ic, chip, toast } from './ui.js?v=27';
import { liveTest } from './livemodel.js?v=27';

const BASE = [
  { id: 'claude', name: 'Claude', by: 'Anthropic', kind: 'Reasoning', where: 'Cloud', note: 'Plans, writing, long documents', on: true },
  { id: 'claude-fast', name: 'Claude (fast)', by: 'Anthropic', kind: 'Fast', where: 'Cloud', note: 'Quick answers, replies, tagging', on: true },
  { id: 'gemini', name: 'Gemini', by: 'Google', kind: 'Vision', where: 'Cloud', note: 'Reads photos, video and long PDFs', on: true },
  { id: 'gpt', name: 'GPT', by: 'OpenAI', kind: 'Reasoning', where: 'Cloud', note: 'A second opinion on plans and copy', on: false },
  { id: 'llama', name: 'Llama', by: 'Meta, open weights', kind: 'Fast', where: 'Your server', note: 'Private data that never leaves RASA', on: false },
  { id: 'kokoro', name: 'Kokoro', by: 'Open source', kind: 'Voice', where: 'On device', note: 'The natural voice, free', on: true },
  { id: 'whisper', name: 'Whisper', by: 'Open source', kind: 'Listening', where: 'On device', note: 'Turns speech into text', on: true },
];
// job, what it is, the kind of model it needs, its default
const JOBS = [
  ['conductor', 'Conductor: reads each ask and hands it to the right agent', 'text', 'claude'], ['strategist', 'Strategist: goals and the measurement plan', 'text', 'claude'],
  ['creative', 'Creative director: concepts and copy', 'text', 'claude'], ['producer', 'Producer: run of show, vendors, budget', 'text', 'claude'],
  ['talent', 'Talent and network: shortlists', 'text', 'claude-fast'], ['promoter', 'Promoter: site, ads and content briefs', 'text', 'claude-fast'],
  ['partners', 'Partnerships: sponsor activations', 'text', 'claude'], ['analyst', 'Analyst: reports and ROI', 'text', 'claude'],
  ['vision', 'Reads photos, decks and floor plans', 'vision', 'gemini'], ['voice', 'Speaks', 'voice', 'kokoro'], ['ears', 'Listens', 'listen', 'whisper'],
];
const FIT = { text: ['Reasoning', 'Fast'], vision: ['Vision', 'Reasoning'], voice: ['Voice'], listen: ['Listening'] };
const ai = () => {
  if (!S.ai) S.ai = { models: BASE.map(m => ({ ...m })), route: Object.fromEntries(JOBS.map(j => [j[0], j[3]])), smart: true };
  return S.ai;
};
const name = id => ai().models.find(m => m.id === id)?.name || id;
// the model a job runs on right now (the AI crew page sets it)
export const modelFor = job => name(ai().route[job] || ai().route.conductor);
// after the list of models changes, the page keeps each job's own pick (the redraw used to show the newest model everywhere) and clears the add form
const settle = () => requestAnimationFrame(() => { document.querySelectorAll('[data-ai=route]').forEach(s => { s.value = ai().route[s.dataset.j]; }); const f = document.querySelector('[data-form=ai-add]'); if (f) { f.reset(); f.querySelector('[name=n]').value = ''; } });

export function modelsCard() {
  const a = ai(), on = a.models.filter(m => m.on), admin = isHQ();
  const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
  return `<section class="card rv mdl" id="models" style="--i:8;margin-bottom:14px"><div class="ch"><h3>Who does what: the model behind each job</h3><span class="fl"></span>${chip('Sample data', 'sky')}</div>
    <p class="muted" style="margin:0 0 12px;font-size:13.5px;text-wrap:balance">You talk to the Conductor. It reads each ask, hands it to the right agent, and each job runs on the model you choose here. Add a model once, then route any job to it.</p>
    <div class="mflow">${['You ask', 'Conductor', 'An agent', 'A person approves'].map((x, i) => `<span class="${i === 1 ? 'on' : ''}">${esc(x)}${i === 1 ? `<small>${esc(name(a.route.conductor))}</small>` : ''}</span>`).join(ic('right'))}</div>
    <label class="row tg"><span><b>Smart routing</b><small>Quick asks go to a fast model; plans and long documents go to a reasoning one.</small></span><button type="button" class="sw ${a.smart ? 'on' : ''}" data-act="ai-smart" aria-pressed="${a.smart}"></button></label>
    <div class="mjobs">${JOBS.map(([k, l, ty]) => `<label class="mjob"><span>${esc(l)}</span><select class="inp" data-ai="route" data-j="${k}"${admin ? '' : ' disabled'}>${on.filter(m => FIT[ty].includes(m.kind)).map(m => opt(m.id, `${m.name} · ${m.kind}`, a.route[k])).join('')}</select></label>`).join('')}</div>
    <h4 class="mh">The models</h4><div class="mlist">${a.models.map(m => `<button type="button" class="mm ${m.on ? 'on' : ''}" data-act="ai-on" data-id="${m.id}"${admin ? '' : ' disabled'}><b>${esc(m.name)}</b><small>${esc(m.by)} · ${esc(m.kind)} · ${esc(m.where)}</small><em>${esc(m.note)}</em><span class="sw ${m.on ? 'on' : ''}"></span></button>`).join('')}</div>
    ${admin ? `<form class="row wrap madd" data-form="ai-add"><input class="inp" name="n" placeholder="Model name, e.g. Mistral Large" autocomplete="off"><select class="inp" name="by">${['Anthropic', 'OpenAI', 'Google', 'Mistral', 'Meta, open weights', 'Your own endpoint'].map(x => opt(x, x)).join('')}</select><select class="inp" name="k">${['Reasoning', 'Fast', 'Vision'].map(x => opt(x, x)).join('')}</select><button class="btn">${ic('plus')}Add model</button></form>
    <p class="muted" style="font-size:12px;margin:8px 0 0">Only admins add models or change routing. Keys live in Connections, never in the chat.</p>` : ''}
    ${admin ? `<h4 class="mh">Live model <small style="font-weight:400;opacity:.6">beta · off until you connect one</small></h4>
    <p class="muted" style="margin:0 0 10px;font-size:13px;text-wrap:balance">Questions the crew can’t answer from its own rules go to a real model, with what this account can see. The key stays on RASA’s server (the Worker in tools/conductor-worker); if it doesn’t answer in 9 seconds, the crew answers as before.</p>
    <form class="row wrap" data-form="model"><input class="inp fl" name="url" placeholder="https://rasa-conductor.your-team.workers.dev" value="${esc(S.cfg.modelUrl || '')}" autocomplete="off" style="min-width:220px"><button class="btn" type="submit">${S.cfg.modelUrl ? 'Save' : 'Connect'}</button>${S.cfg.modelUrl ? `<button class="btn" type="button" data-act="live-test">${ic('check')}Test</button>` : ''}</form>
    <p class="muted" style="font-size:12px;margin:8px 0 0">${S.cfg.modelUrl ? 'On: the Conductor asks the live model first for anything off-script. Clear the address to turn it off.' : 'Off: every answer comes from the scripted crew.'}</p>` : ''}
  </section>`;
}

document.addEventListener('change', e => {
  const el = e.target.closest('[data-ai=route]'); if (!el) return;
  const a = ai(), job = JOBS.find(j => j[0] === el.dataset.j); a.route[el.dataset.j] = el.value;
  trail(`Routed ${job[1].split(':')[0]} to ${name(el.value)}`); save(); toast(`${job[1].split(':')[0]} now runs on ${name(el.value)}.`); refresh();
});
act('live-test', async () => { toast('Asking the live model…'); try { const r = await liveTest(S.cfg.modelUrl); toast(r ? 'Connected. It said: ' + r.slice(0, 120) : 'It answered, but with nothing.'); } catch (e) { toast('No answer: ' + e.message + '. The crew keeps answering.'); } });
act('ai-smart', () => { const a = ai(); a.smart = !a.smart; trail(`Smart routing ${a.smart ? 'on' : 'off'}`); save(); toast(a.smart ? 'Smart routing is on: easy asks go to the quickest model.' : 'Smart routing is off: every job uses the model you picked.'); refresh(); });
act('ai-on', el => {
  const a = ai(), m = a.models.find(x => x.id === el.dataset.id); if (!m) return;
  if (m.on && Object.values(a.route).includes(m.id)) { toast(`${m.name} still runs a job. Route that job to another model first.`); return; }
  m.on = !m.on; trail(`${m.on ? 'Turned on' : 'Turned off'} ${m.name}`); save(); toast(m.on ? `${m.name} is on. Route a job to it above.` : `${m.name} is off.`); refresh(); settle();
});
form('ai-add', d => {
  const n = (d.n || '').trim(); if (!n) { toast('Add the model’s name.'); return; }
  const a = ai(), id = 'm' + Date.now().toString(36); a.models.push({ id, name: n, by: d.by, kind: d.k, where: d.by === 'Your own endpoint' ? 'Your server' : 'Cloud', note: 'Added by you', on: true });
  trail(`Added the model ${n}`); save(); toast(`${n} is added. Pick it for a job above.`); refresh(); settle();
});
