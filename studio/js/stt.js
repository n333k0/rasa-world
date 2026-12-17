// The page's side of on-device speech to text: one worker, loaded the first time a browser needs it.
let w = null, state = 'idle', seq = 0, onProg = null, wake = [];
const jobs = new Map();

function boot() {
  if (w) return;
  w = new Worker(new URL('./stt-worker.js?v=19', import.meta.url), { type: 'module' });
  state = 'loading';
  w.onmessage = e => {
    const m = e.data;
    if (m.type === 'progress') onProg?.(Math.min(.99, m.value));
    else if (m.type === 'ready') { state = 'ready'; onProg?.(1); wake.splice(0).forEach(x => x[0]()); }
    else if (m.type === 'error') { state = 'failed'; wake.splice(0).forEach(x => x[1](new Error(m.message))); jobs.forEach(j => j[1](new Error(m.message))); jobs.clear(); }
    else if (m.type === 'text' || m.type === 'fail') { const j = jobs.get(m.id); jobs.delete(m.id); if (j) m.type === 'text' ? j[0](clean(m.text)) : j[1](new Error(m.message)); }
  };
  w.onerror = e => { state = 'failed'; wake.splice(0).forEach(x => x[1](new Error(e.message || 'worker'))); jobs.forEach(j => j[1](new Error('worker'))); jobs.clear(); };
  w.postMessage({ type: 'load' });
}
export const ready = () => state === 'ready';
export const failed = () => state === 'failed';
// resolves when the model is in memory; progress is 0 to 1 while it downloads (once, then it's cached)
export function load(progress) { onProg = progress || onProg; if (state === 'ready') return Promise.resolve(); if (state === 'failed') { w?.terminate(); w = null; } boot(); return new Promise((ok, no) => wake.push([ok, no])); }
export function transcribe(audio) { boot(); const id = ++seq; return new Promise((ok, no) => { jobs.set(id, [ok, no]); w.postMessage({ type: 'run', id, audio }, [audio.buffer]); }); }

// Whisper labels silence and noise; none of that belongs in a text box
const clean = t => t.replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(you|thank you\.?|thanks for watching[.!]?|bye\.?|\.+)$/i, '');

// the microphone's samples (any rate) → mono 16 kHz, the last `maxS` seconds; null when it is silence
export function to16k(chunks, rate, maxS = 0) {
  let n = chunks.reduce((a, c) => a + c.length, 0); const all = new Float32Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const src = maxS && n > maxS * rate ? all.subarray(n - Math.floor(maxS * rate)) : all, step = rate / 16000, out = new Float32Array(Math.floor(src.length / step));
  let peak = 0;
  for (let i = 0; i < out.length; i++) { const a = Math.floor(i * step), b = Math.min(src.length, Math.floor((i + 1) * step)); let s = 0; for (let j = a; j < b; j++) s += src[j]; const v = s / Math.max(1, b - a); out[i] = v; const m = v < 0 ? -v : v; if (m > peak) peak = m; }
  if (peak < .012) return null;
  if (peak < .5) { const g = Math.min(8, .6 / peak); for (let i = 0; i < out.length; i++) out[i] *= g; } // quiet microphones: bring them up before the model listens
  return out;
}
