// The live model, when RASA connects one: the Conductor sends the question and a small snapshot of the data to an endpoint
// the team runs (tools/conductor-worker), which holds the API key and asks the model. The browser never sees a key.
// Off by default; when the endpoint is slow or down, the scripted crew answers instead, so a demo never hangs.
export async function liveAsk(url, question, snapshot, ms = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, snapshot }), signal: c.signal });
    if (!r.ok) throw new Error('the endpoint answered ' + r.status);
    const j = await r.json(); return String(j.reply || j.text || '').trim();
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'no answer in ' + Math.round(ms / 1000) + ' seconds' : e.message); }
  finally { clearTimeout(t); }
}
// a quick check from Settings: does the endpoint answer at all?
export const liveTest = url => liveAsk(url, 'Reply with one short sentence: are you connected?', { test: true }, 9000);
// keep the snapshot small: the model gets what it needs to answer, not the whole store
export const trimEvent = e => ({ id: e.id, name: e.name, stage: e.stage, date: e.date, city: e.city, guests: e.guests, budget: e.budget, spent: e.spent, sold: e.sold, outcome: e.outcome && `${e.outcome.label}: ${e.outcome.now} of ${e.outcome.target}`, next: e.next });
