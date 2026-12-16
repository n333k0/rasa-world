// The spoken reply. With an ElevenLabs key (entered in Connections, kept only in this browser), Studio speaks with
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

let audio = null, seq = 0, warned = false;
export function hush() { seq++; if (audio) { audio.pause(); audio.src = ''; audio = null; } try { self.speechSynthesis?.cancel(); } catch {} }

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
  if (!self.speechSynthesis) return;
  const v = best(), parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  parts.forEach(t => { if (my !== seq) return; const u = new SpeechSynthesisUtterance(t.trim()); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = navigator.language || 'en-US'; u.rate = 1; u.pitch = 1; speechSynthesis.speak(u); });
}
async function eleven(text, c, my) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(c.voice)}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': c.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5', voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
  });
  if (!r.ok) { const e = new Error('voice ' + r.status); e.status = r.status; throw e; }
  const blob = await r.blob(); if (my !== seq) return;
  audio = new Audio(URL.createObjectURL(blob)); audio.onended = () => { URL.revokeObjectURL(audio?.src || ''); };
  await audio.play();
}
// speak plain text; returns how it was spoken
export async function say(text, onNote) {
  hush(); const my = seq; text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600); if (!text) return null;
  const c = vcfg();
  if (c.key) {
    try { await eleven(text, c, my); return 'eleven'; }
    catch (e) {
      if (!warned && onNote) { warned = true; onNote(e.status === 401 ? 'The ElevenLabs key was refused. Check it in Connections; using this device’s voice for now.' : e.status === 402 || e.status === 429 ? 'ElevenLabs is out of credits or busy. Using this device’s voice for now.' : 'ElevenLabs didn’t answer. Using this device’s voice for now.'); }
    }
  }
  if (my === seq) device(text, my); return 'device';
}

/* ------------------------------------------------------------------ the Voice card in Connections */
import { act, form, refresh } from './bus.js?v=13';
import { toast } from './ui.js?v=13';
const q = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const voiceForm = () => { const c = vcfg();
  return `<form class="vform" data-form="voice" style="margin-top:12px"><input class="inp" name="key" type="password" autocomplete="off" spellcheck="false" placeholder="${c.key ? 'Key saved in this browser · paste a new one to replace it' : 'Paste your ElevenLabs API key'}">
  <select class="inp" name="voice" aria-label="Voice">${VOICES.map(([id, l]) => `<option value="${id}"${id === c.voice ? ' selected' : ''}>${q(l)}</option>`).join('')}</select>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" type="submit">Save</button><button class="btn sm" type="button" data-act="voice-test">Play a sample</button>${c.key ? '<button class="btn sm" type="button" data-act="voice-clear">Remove the key</button>' : ''}<span class="muted fl" style="font-size:12px;min-width:180px">The key stays in this browser only. Without it, Studio uses the most natural voice on this device.</span></div></form>`; };
form('voice', d => { const c = vcfg(); if ((d.key || '').trim()) c.key = d.key.trim(); c.voice = d.voice || c.voice; setVcfg(c); toast(c.key ? 'Saved. Spoken replies now use ElevenLabs.' : 'Voice saved.'); refresh(); });
act('voice-test', () => say('Hi, I’m your RASA Studio crew. Ask me anything about your events, and I’ll answer out loud.', toast));
act('voice-clear', () => { const c = vcfg(); delete c.key; setVcfg(c); hush(); toast('Key removed. Studio uses this device’s voice.'); refresh(); });
