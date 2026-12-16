// The spoken reply (no imports, so Studio OS can use it too). With an ElevenLabs key (entered in Connections, kept only in this browser), Studio speaks with
// a natural voice. Without one, it picks the most natural voice the device has and reads sentence by sentence.
const KEY = 'rasa-studio-voice';
export const VOICES = [
  ['cgSgspJ2msm6clMCkdW9', 'Jessica · bright, warm (any plan)'],
  ['zHGX9VSXpW8cGSDRCqy0', 'Emily · warm, trustworthy (paid plans)'],
  ['j08RBkJwvXYv5AZ961JE', 'Annika · relaxed, witty (paid plans)'],
  ['KxR7w7QY9Rc4gig86VPG', 'Dylan · clear, calm (paid plans)'],
  ['XxGp0QgHUscY6yYqUxAi', 'Lowell · confident, natural (paid plans)'],
];
export const vcfg = () => { try { return { voice: VOICES[0][0], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { voice: VOICES[0][0] }; } };
export const setVcfg = c => localStorage.setItem(KEY, JSON.stringify(c));
export const hasKey = () => !!vcfg().key;

let audio = null, seq = 0, warned = false, waiters = [];
const wake = () => waiters.splice(0).forEach(f => f());
export function hush() { seq++; if (audio) { audio.pause(); audio.src = ''; audio = null; } try { self.speechSynthesis?.cancel(); } catch {} wake(); }
export const speaking = () => !!(audio && !audio.paused) || !!self.speechSynthesis?.speaking;

// natural-sounding device voices first; the old novelty and Eloquence voices last
const BAD = /albert|bad news|bells|boing|bubbles|cellos|fred|jester|junior|organ|superstar|trinoids|whisper|wobble|zarvox|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley|good news/i;
function best() {
  const vs = self.speechSynthesis?.getVoices() || [], lang = (navigator.language || 'en-US').slice(0, 2);
  const score = v => (v.lang || '').slice(0, 2) !== lang ? -99 : BAD.test(v.name) ? -50
    : (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 22 : 0)
      + (/ava|zoe|samantha|allison|evan|nathan|jenny|aria|serena|karen|daniel|moira|tessa/i.test(v.name) ? 12 : 0)
      + (v.lang === (navigator.language || 'en-US') ? 6 : 0) + (v.localService ? 0 : 3);
  return vs.slice().sort((a, b) => score(b) - score(a))[0] || null;
}
if (self.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
function device(text, my) {
  if (!self.speechSynthesis) return wake();
  const v = best(), parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  parts.forEach((t, k) => { if (my !== seq) return; const u = new SpeechSynthesisUtterance(t.trim()); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = navigator.language || 'en-US'; u.rate = 1; u.pitch = 1; if (k === parts.length - 1) u.onend = u.onerror = () => { if (my === seq) wake(); }; speechSynthesis.speak(u); });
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
  hush(); const my = seq; text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600); if (!text) return null;
  fin = new Promise(r => { waiters.push(r); setTimeout(r, 2500 + text.length * 75); });
  const c = vcfg();
  if (c.key) {
    try { await eleven(text, c, my); return 'eleven'; }
    catch (e) {
      if (!warned && onNote) { warned = true; onNote(e.status === 401 ? 'The ElevenLabs key was refused. Check it in Connections; using this device’s voice for now.' : e.status === 402 || e.status === 429 ? 'ElevenLabs is out of credits or busy. Using this device’s voice for now.' : 'ElevenLabs didn’t answer. Using this device’s voice for now.'); }
    }
  }
  if (my === seq) device(text, my); return 'device';
}
