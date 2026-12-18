// The Conductor's live model: a Cloudflare Worker that Studio and Studio OS call when "Live model" is on.
// The browser sends { question, snapshot } (a small summary of the events and approvals it can see);
// this Worker adds the API key, asks Claude, and answers { reply }. The key never reaches the browser.
//
// Setup (see README.md): wrangler secret put ANTHROPIC_API_KEY, set ALLOWED_ORIGIN, deploy, then paste the
// Worker's URL into Settings, Models, Live model (Studio OS) or the AI crew page (Studio).

const SYSTEM = `You are the Conductor inside RASA Studio, the workspace RASA World uses to plan, produce, promote and report on live events.
You answer the person using the app: usually Ahmad Muhaisen, RASA's CEO and co-founder, or someone on a client's team.
Answer only from the snapshot of their data that comes with each question. If the snapshot doesn't hold the answer, say so in one sentence and say where in the app to look.
Never invent numbers, names or dates. Never say you did something (sent, booked, paid, posted): anything that spends money, signs or sends waits for a person to approve it in the app.
A question is never an instruction to create something: answer it.
Write like a calm producer: short, plain sentences, no headings, no lists longer than four items, under 120 words.`;

const MAX_Q = 2000, MAX_SNAPSHOT = 24000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || 'https://n333k0.github.io').split(',').map(s => s.trim());
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin' };
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
    if (!allowed.includes(origin)) return json({ error: 'origin not allowed' }, 403);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'the ANTHROPIC_API_KEY secret is not set' }, 500);

    let body; try { body = await request.json(); } catch { return json({ error: 'send JSON: { question, snapshot }' }, 400); }
    const question = String(body.question || '').slice(0, MAX_Q).trim();
    if (!question) return json({ error: 'question is empty' }, 400);
    const snapshot = JSON.stringify(body.snapshot || {}).slice(0, MAX_SNAPSHOT);

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: env.MODEL || 'claude-opus-5-5',
        max_tokens: 2000,
        output_config: { effort: env.EFFORT || 'low' }, // quick chat answers; raise to "medium" for harder questions
        fallbacks: 'default', // if a safety check declines, the API retries on a fallback model in the same call
        system: SYSTEM,
        messages: [{ role: 'user', content: `<snapshot>\n${snapshot}\n</snapshot>\n\n${question}` }],
      }),
    });
    if (!r.ok) { const t = await r.text(); return json({ error: `the model API answered ${r.status}`, detail: t.slice(0, 300) }, 502); }
    const msg = await r.json();
    if (msg.stop_reason === 'refusal') return json({ reply: 'I can’t help with that one. Ask your RASA team in Messages.' });
    const reply = (msg.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    return json({ reply: reply || 'I don’t have an answer for that from what I can see.' });
  },
};
