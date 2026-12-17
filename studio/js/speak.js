// The spoken reply (no imports, so Studio OS can use it too), best first:
// 1) ElevenLabs, with a key entered in Connections (kept only in this browser);
// 2) Kokoro, a free open-source voice that runs on this device (downloaded once, about 90 MB, then cached);
// 3) the most natural voice the device has, read sentence by sentence (used while Kokoro is still getting ready).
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
export const vcfg = () => { const d = { voice: VOICES[0][0], free: 'af_bella', lang: 'en-US', speed: 1 }; try { return { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return d; } };
export const speechLang = () => vcfg().lang || navigator.language || 'en-US';
export const setVcfg = c => localStorage.setItem(KEY, JSON.stringify(c));
export const hasKey = () => !!vcfg().key;

let audio = null, seq = 0, warned = false, waiters = [], srcs = [], ac = null, playingUntil = 0;
const wake = () => waiters.splice(0).forEach(f => f());
export function hush() { seq++; if (audio) { audio.pause(); audio.src = ''; audio = null; } srcs.splice(0).forEach(s => { try { s.onended = null; s.stop(); } catch {} }); playingUntil = 0; try { self.speechSynthesis?.cancel(); } catch {} wake(); }
export const speaking = () => !!(audio && !audio.paused) || !!self.speechSynthesis?.speaking || (ac && ac.currentTime < playingUntil);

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
    try { w = new Worker(new URL('./tts-worker.js?v=15', import.meta.url), { type: 'module' }); } catch (e) { kstate = 'failed'; tell(); return Promise.reject(e); }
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
// it was downloaded before, so it's in the browser's cache: warm it up quietly
export const warm = () => { try { if (localStorage.getItem(READY) && kstate === 'idle') prepare().catch(() => {}); } catch {} };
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

// natural-sounding device voices first; the old novelty and Eloquence voices last
const BAD = /albert|bad news|bells|boing|bubbles|cellos|fred|jester|junior|organ|superstar|trinoids|whisper|wobble|zarvox|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|good news/i;
function best() {
  const vs = self.speechSynthesis?.getVoices() || [], full = speechLang(), lang = full.slice(0, 2);
  const score = v => (v.lang || '').slice(0, 2) !== lang ? -99 : BAD.test(v.name) ? -50
    : (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 22 : 0)
      + (/ava|zoe|samantha|allison|evan|nathan|jenny|aria|serena|karen|daniel|moira|tessa/i.test(v.name) ? 12 : 0)
      + (v.lang === full ? 6 : 0) + (/female|samantha|ava|zoe|allison|aria|jenny|serena|karen|moira|tessa/i.test(v.name) ? 5 : 0) + (v.localService ? 0 : 3);
  return vs.slice().sort((a, b) => score(b) - score(a))[0] || null;
}
if (self.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
function device(text, my) {
  if (!self.speechSynthesis) return wake();
  const v = best(), parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  parts.forEach((t, k) => { if (my !== seq) return; const u = new SpeechSynthesisUtterance(t.trim()); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = speechLang(); u.rate = 1; u.pitch = 1; if (k === parts.length - 1) u.onend = u.onerror = () => { if (my === seq) wake(); }; speechSynthesis.speak(u); });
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
// speak plain text; returns how it was spoken
export async function say(text, onNote) {
  hush(); const my = seq; text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 700); if (!text) return null;
  const c = vcfg(), en = !/^es/.test(c.lang || '');
  fin = new Promise(r => { waiters.push(r); setTimeout(r, (c.key || kstate === 'ready' ? 20000 : 2500) + text.length * 80); });
  if (c.key) {
    try { await eleven(text, c, my); return 'eleven'; }
    catch (e) {
      if (!warned && onNote) { warned = true; onNote(e.status === 401 ? 'The ElevenLabs key was refused. Check it in Connections; using the free voice for now.' : e.status === 402 || e.status === 429 ? 'ElevenLabs is out of credits or busy. Using the free voice for now.' : 'ElevenLabs didn’t answer. Using the free voice for now.'); }
    }
  }
  if (en && c.free !== 'off') {
    if (kstate === 'ready') { try { await kokoro(text, c, my); return 'free'; } catch (e) { /* fall through to the device voice */ } }
    else if (kstate !== 'failed') prepare().catch(() => {}); // ready for the next reply
  }
  if (my === seq) device(text, my); return 'device';
}
