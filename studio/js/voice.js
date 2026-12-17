// The Voice card in Connections; the speaking itself is in speak.js.
import { VOICES, FREE, LANGS, vcfg, setVcfg, hush, say, prepare, natural } from './speak.js?v=15';
export * from './speak.js?v=15';
import { act, form, refresh } from './bus.js?v=15';
import { toast } from './ui.js?v=15';
const q = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const opts = (list, on) => list.map(([id, l]) => `<option value="${q(id)}"${id === on ? ' selected' : ''}>${q(l)}</option>`).join('');
export const voiceForm = () => { const c = vcfg();
  return `<form class="vform" data-form="voice" style="margin-top:12px">
  <label class="vf"><small>Voice (free, natural, runs on this device)</small><select class="inp" name="free" aria-label="Free voice">${opts([...FREE, ['off', 'Off: use this device’s own voice']], c.free)}</select></label>
  <label class="vf"><small>I speak in</small><select class="inp" name="lang" aria-label="Speech language">${opts(LANGS, c.lang)}</select></label>
  <details class="vf"${c.key ? ' open' : ''}><summary class="muted" style="font-size:12.5px;cursor:pointer">Studio voice with ElevenLabs (optional)</summary>
  <input class="inp" name="key" type="password" autocomplete="off" spellcheck="false" style="margin-top:8px" placeholder="${c.key ? 'Key saved in this browser · paste a new one to replace it' : 'Paste your ElevenLabs API key'}">
  <select class="inp" name="voice" aria-label="ElevenLabs voice" style="margin-top:8px">${opts(VOICES, c.voice)}</select></details>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" type="submit">Save</button><button class="btn sm" type="button" data-act="voice-test">Play a sample</button>${c.key ? '<button class="btn sm" type="button" data-act="voice-clear">Remove the key</button>' : ''}<span class="muted fl" style="font-size:12px;min-width:180px">The free voice downloads once (about 90 MB), then it’s instant. The key stays in this browser only.</span></div></form>`; };
form('voice', d => { const c = vcfg(); if ((d.key || '').trim()) c.key = d.key.trim(); c.voice = d.voice || c.voice; c.free = d.free || c.free; c.lang = d.lang ?? c.lang; setVcfg(c); toast(c.key ? 'Saved. Spoken replies use ElevenLabs.' : 'Voice saved.'); refresh(); });
export async function sample(note = toast) {
  const c = vcfg(), line = 'Hi, I’m your RASA crew. Ask me anything about your events, and I’ll answer out loud.';
  if (!c.key && c.free !== 'off' && natural().state !== 'ready') { note('Getting the natural voice ready, one time only…'); try { await prepare(); } catch (e) { note('The natural voice couldn’t load here; using this device’s voice.'); } }
  say(line, note);
}
act('voice-test', () => sample());
act('voice-clear', () => { const c = vcfg(); delete c.key; setVcfg(c); hush(); toast('Key removed. Studio uses the free voice.'); refresh(); });
