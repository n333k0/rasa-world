// The Voice card in Connections; the speaking itself is in speak.js.
import { VOICES, vcfg, setVcfg, hush, say } from './speak.js?v=14';
export * from './speak.js?v=14';
import { act, form, refresh } from './bus.js?v=14';
import { toast } from './ui.js?v=14';
const q = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const voiceForm = () => { const c = vcfg();
  return `<form class="vform" data-form="voice" style="margin-top:12px"><input class="inp" name="key" type="password" autocomplete="off" spellcheck="false" placeholder="${c.key ? 'Key saved in this browser · paste a new one to replace it' : 'Paste your ElevenLabs API key'}">
  <select class="inp" name="voice" aria-label="Voice">${VOICES.map(([id, l]) => `<option value="${id}"${id === c.voice ? ' selected' : ''}>${q(l)}</option>`).join('')}</select>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" type="submit">Save</button><button class="btn sm" type="button" data-act="voice-test">Play a sample</button>${c.key ? '<button class="btn sm" type="button" data-act="voice-clear">Remove the key</button>' : ''}<span class="muted fl" style="font-size:12px;min-width:180px">The key stays in this browser only. Without it, Studio uses the most natural voice on this device.</span></div></form>`; };
form('voice', d => { const c = vcfg(); if ((d.key || '').trim()) c.key = d.key.trim(); c.voice = d.voice || c.voice; setVcfg(c); toast(c.key ? 'Saved. Spoken replies now use ElevenLabs.' : 'Voice saved.'); refresh(); });
act('voice-test', () => say('Hi, I’m your RASA Studio crew. Ask me anything about your events, and I’ll answer out loud.', toast));
act('voice-clear', () => { const c = vcfg(); delete c.key; setVcfg(c); hush(); toast('Key removed. Studio uses this device’s voice.'); refresh(); });
