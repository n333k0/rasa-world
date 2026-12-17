// The spoken reply (no imports, so Studio OS can use it too), best first:
// 1) ElevenLabs, with a key entered in Connections (kept only in this browser);
// 2) Kokoro, a free open-source voice that runs on this device (downloaded once, about 90 MB, then cached);
// Never the device's own robotic voice: if Kokoro isn't ready yet, the reply waits for it.
const KEY = 'rasa-studio-voice';
export const VOICES = [
  ['cgSgspJ2msm6clMCkdW9', 'Jessica · bright, warm (any plan)'],
  ['zHGX9VSXpW8cGSDRCqy0', 'Emily · warm, trustworthy (paid plans)'],
  ['j08RBkJwvXYv5AZ961JE', 'Annika · relaxed, witty (paid plans)'],
  ['KxR7w7QY9Rc4gig86VPG', 'Dylan · clear, calm (paid plans)'],
  ['XxGp0QgHUscY6yYqUxAi', 'Lowell · confident, natural (paid plans)'],
];
// the free voices: Kokoro's, chosen for a soft, warm delivery
export const FREE = [
  ['af_bella', 'Bella · soft, warm, smooth'],
  ['af_nicole', 'Nicole · breathy, delicate, close'],
  ['af_heart', 'Heart · warm and bright'],
  ['af_sky', 'Sky · light, airy'],
  ['bf_emma', 'Emma · British, gentle'],
  ['am_michael', 'Michael · calm, low'],
];
// what you speak in, for speech to text (the app is in English; set it if your browser's language differs)
export const LANGS = [['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['es-AR', 'Español (Argentina)'], ['es-ES', 'Español (España)'], ['es-MX', 'Español (México)'], ['', 'Same as this browser']];
export const vcfg = () => { const d = { voice: VOICES[0][0], free: 'af_bella', lang: 'en-US', speed: 1 }; let c = d; try { c = { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {} if (!FREE.some(f => f[0] === c.free)) c.free = 'af_bella'; return c; };
export const speechLang = () => vcfg().lang || navigator.language || 'en-US';
export const setVcfg = c => localStorage.setItem(KEY, JSON.stringify(c));
export const hasKey = () => !!vcfg().key;

let audio = null, seq = 0, warned = false, waiters = [], srcs = [], ac = null, playingUntil = 0;
const wake = () => waiters.splice(0).forEach(f => f());
export function hush() { seq++; if (audio) { audio.pause(); audio.src = ''; audio = null; } srcs.splice(0).forEach(s => { try { s.onended = null; s.stop(); } catch {} }); playingUntil = 0; wake(); }
export const speaking = () => !!(audio && !audio.paused) || (ac && ac.currentTime < playingUntil);

/* ---------- Kokoro, in a worker */
let w = null, kstate = 'idle', kprog = 0, kid = 0; const kjobs = new Map(), kwait = [], kfans = new Set();
const READY = 'rasa-voice-ready';
export const natural = () => ({ state: kstate, progress: kprog });
export const onNatural = f => { kfans.add(f); return () => kfans.delete(f); };
const tell = () => kfans.forEach(f => { try { f(natural()); } catch {} });
// start getting the free voice ready (once); resolves when it can speak
export function prepare() {
  if (kstate === 'ready') return Promise.resolve();
  if (!w) {
    try { w = new Worker(new URL('./tts-worker.js?v=17', import.meta.url), { type: 'module' }); } catch (e) { kstate = 'failed'; tell(); return Promise.reject(e); }
    kstate = 'loading'; tell();
    w.onmessage = e => { const m = e.data;
      if (m.type === 'progress') { kprog = m.value; tell(); }
      else if (m.type === 'ready') { kstate = 'ready'; kprog = 1; try { localStorage.setItem(READY, '1'); } catch {} kwait.splice(0).forEach(x => x[0]()); tell(); }
      else if (m.type === 'error') { kstate = 'failed'; w?.terminate(); w = null; kwait.splice(0).forEach(x => x[1](new Error(m.message))); kjobs.forEach(j => j[1](new Error(m.message))); kjobs.clear(); tell(); }
      else { const j = kjobs.get(m.id); kjobs.delete(m.id); if (j) m.type === 'audio' ? j[0](m) : j[1](new Error(m.message)); } };
    w.onerror = e => { kstate = 'failed'; w = null; kwait.splice(0).forEach(x => x[1](new Error(e.message || 'voice'))); tell(); };
    w.postMessage({ type: 'load' });
  }
  return new Promise((ok, no) => kwait.push([ok, no]));
}
// always have it installed: start downloading (or, after the first time, loading from the cache) as soon as the page settles
export const warm = () => { if (kstate !== 'idle') return;
  // where the browser has no speech-to-text of its own (Brave), the listening model installs too
  const ears = () => { if (navigator.brave || !(self.SpeechRecognition || self.webkitSpeechRecognition)) import('./stt.js?v=17').then(m => m.load()).catch(() => {}); };
  const go = () => { prepare().catch(() => {}); setTimeout(ears, 1500); }; 'requestIdleCallback' in self ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 800); };
export const wasReady = () => { try { return !!localStorage.getItem(READY); } catch { return false; } };
const gen = (text, voice, speed) => new Promise((ok, no) => { const id = ++kid; kjobs.set(id, [ok, no]); w.postMessage({ type: 'say', id, text, voice, speed }); });
const actx = () => { if (!ac) { const AC = self.AudioContext || self.webkitAudioContext; ac = new AC(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
async function kokoro(text, c, my) {
  // sentences, joined into short phrases, generated one after another while the previous one plays
  const bits = text.match(/[^.!?;:,]+[.!?;:,]*\s*/g) || [text], parts = [];
  // the first phrase is short so the voice starts quickly; the rest is read in longer phrases
  for (const b of bits) { const l = parts.length - 1; if (l < 0) parts.push(b); else if (l === 0 ? parts[0].length < 24 && parts[0].length + b.length < 60 : parts[l].length + b.length < 150) parts[l] += b; else parts.push(b); }
  const ctx = actx(); let t = 0;
  for (let i = 0; i < parts.length; i++) {
    const a = await gen(parts[i].trim(), c.free, c.speed || 1); if (my !== seq) return;
    const buf = ctx.createBuffer(1, a.audio.length, a.rate); buf.copyToChannel(a.audio, 0);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
    t = Math.max(t, ctx.currentTime + .03); src.start(t); t += buf.duration; playingUntil = t; srcs.push(src);
    if (i === parts.length - 1) src.onended = () => { if (my === seq) { srcs.length = 0; wake(); } };
  }
}

async function eleven(text, c, my) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(c.voice)}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': c.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
  });
  if (!r.ok) { const e = new Error('voice ' + r.status); e.status = r.status; throw e; }
  const blob = await r.blob(); if (my !== seq) return;
  audio = new Audio(URL.createObjectURL(blob)); audio.onended = audio.onerror = () => { URL.revokeObjectURL(audio?.src || ''); if (my === seq) wake(); };
  await audio.play();
}
// resolves once the reply that's playing has been spoken (or was stopped); a generous guess covers voices that never report the end
let fin = Promise.resolve();
export const done = () => fin;
// speak plain text; returns how it was spoken. A reply that comes while the voice is still loading waits for it.
export async function say(text, onNote, o = {}) {
  hush(); const my = seq; text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, o.max || 700); if (!text) return null;
  const c = { ...vcfg(), ...(o.speed ? { speed: o.speed } : {}) };
  let end; fin = new Promise(r => { end = r; waiters.push(r); });
  if (c.key) {
    try { await eleven(text, c, my); return 'eleven'; }
    catch (e) {
      if (!warned && onNote) { warned = true; onNote(e.status === 401 ? 'The ElevenLabs key was refused. Check it in Connections; using the free voice for now.' : e.status === 402 || e.status === 429 ? 'ElevenLabs is out of credits or busy. Using the free voice for now.' : 'ElevenLabs didn’t answer. Using the free voice for now.'); }
    }
  }
  if (kstate !== 'ready') {
    if (kstate === 'failed') { kstate = 'idle'; }
    try { await prepare(); } catch (e) { if (onNote) onNote('The voice couldn’t load on this browser, so replies stay on screen.'); end(); return null; }
    if (my !== seq) { end(); return null; }
  }
  setTimeout(end, 30000 + text.length * 90); // a generous guess, in case the end is never reported
  try { await kokoro(text, c, my); return 'free'; } catch (e) { end(); return null; }
}
