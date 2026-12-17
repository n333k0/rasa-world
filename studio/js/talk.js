// Talking with the crew, like a voice call: it listens, notices when you stop, answers out loud and listens again.
// Used by Studio 1 (the agent panel) and Studio OS (the Conductor). It also gives both apps one microphone engine:
// the browser's speech-to-text where it works, and Whisper on this device where it doesn't (Brave, Firefox).
import { say, hush as hush0, done, speechLang, prepare, natural, onNatural, vcfg, speaking, unlock } from './speak.js?v=22';
import { playLine, stopClip, unlockClip, clipPlaying } from './clips.js?v=22';
const touringNow = () => document.documentElement.classList.contains('touring');
const hush = f => { hush0(f); if (!touringNow()) stopClip(); };

const SVG = {
  mic: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="6" y="2" width="4" height="7.5" rx="2"/><path d="M3.8 8a4.2 4.2 0 0 0 8.4 0M8 12.2V14"/></svg>',
  off: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="6" y="2" width="4" height="7.5" rx="2"/><path d="M3.8 8a4.2 4.2 0 0 0 8.4 0M8 12.2V14M2.5 2.5l11 11"/></svg>',
  x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  up: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M4 7.5l4-4 4 4"/></svg>',
};
const CSS = `
#talk{position:fixed;inset:0;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px 20px calc(24px + env(safe-area-inset-bottom));
  background:radial-gradient(60% 50% at 50% 42%,rgba(120,92,255,.20),transparent 70%),rgba(7,6,13,.9);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);color:#fff;opacity:0;transition:opacity .25s;font-family:inherit}
#talk.on{opacity:1}
#talk .tk-top{position:static;flex:none;padding-top:env(safe-area-inset-top);text-align:center;font-size:13px;color:rgba(255,255,255,.6)}
#talk .tk-top b{display:block;color:#fff;font-size:15px;font-weight:600;margin-bottom:2px}
#talk .orb{--lv:0;position:relative;flex:none;width:min(46vw,210px,24vh);aspect-ratio:1;border-radius:50%;border:0;padding:0;cursor:pointer;
  background:radial-gradient(circle at 34% 30%,#fff 0,#e5dcff 14%,#c3b2ff 38%,#7b6cff 66%,#3a2f8f 100%);
  box-shadow:0 0 calc(40px + var(--lv)*90px) calc(6px + var(--lv)*24px) rgba(150,128,255,.45),inset -18px -22px 40px rgba(20,10,70,.55);
  transform:scale(calc(.92 + var(--lv)*.22));transition:transform .09s linear,box-shadow .09s linear}
#talk .orb::before{content:"";position:absolute;inset:-14%;border-radius:50%;background:conic-gradient(from 0deg,rgba(143,211,255,0),rgba(143,211,255,.5),rgba(195,178,255,0) 40%,rgba(195,178,255,.45) 70%,rgba(143,211,255,0));filter:blur(14px);animation:tkspin 6s linear infinite;z-index:-1}
#talk[data-st=think] .orb{animation:tkpulse 1.1s ease-in-out infinite}
#talk[data-st=muted] .orb,#talk[data-st=idle] .orb{filter:saturate(.25) brightness(.7)}
@keyframes tkspin{to{transform:rotate(1turn)}}
@keyframes tkpulse{50%{transform:scale(.86)}}
#talk .tk-st{font-size:15px;color:rgba(255,255,255,.75);min-height:20px;text-align:center}
#talk .tk-log{width:min(660px,100%);max-height:min(36vh,340px);overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px;padding:18px 6px 4px;text-align:center;scrollbar-width:thin;
  -webkit-mask:linear-gradient(transparent 0,#000 26px);mask:linear-gradient(transparent 0,#000 26px)}
#talk .tk-log p{margin:0}
#talk .tk-you{font-size:14.5px;color:rgba(255,255,255,.58);font-style:italic;line-height:1.4}
#talk .tk-re{font-size:clamp(17px,2.1vw,20px);line-height:1.45;text-wrap:pretty}
#talk .tk-log .old{opacity:.5}#talk .tk-log .old.tk-re{font-size:15.5px}
#talk .tk-bar{display:flex;align-items:center;gap:12px;width:min(560px,100%)}
#talk .tk-bar form{flex:1;min-width:0;height:56px;display:flex;align-items:center;gap:6px;padding:0 6px 0 18px;border-radius:999px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
#talk .tk-bar input{flex:1;min-width:0;border:0;outline:0;background:none;color:#fff;font:inherit;font-size:14px}
#talk .tk-b{flex:none;width:56px;height:56px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
#talk .tk-b.sm{width:44px;height:44px;background:#c3b2ff;color:#140d33}
#talk .tk-b.end{background:#e5484d}
#talk .tk-b.on{background:#fff;color:#140d33}
#talk .tk-b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#talk .tk-b.sm svg{width:18px;height:18px}
#talk .tk-b.end{width:56px;height:56px}
#talk .tk-slow{font-size:12px;color:rgba(255,255,255,.45);text-align:center;max-width:440px;text-wrap:balance}
#talk .tk-hint{font-size:12px;color:rgba(255,255,255,.4);text-align:center}
#talk .tk-x{position:absolute;top:calc(14px + env(safe-area-inset-top));right:14px;width:56px;height:56px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);touch-action:manipulation;z-index:2}
#talk .tk-x svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#talk button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#talk .tk-b.end{position:relative}#talk .tk-b.end::after{content:"";position:absolute;inset:-10px;border-radius:50%}
@media (max-width:520px){#talk .tk-b,#talk .tk-b.end{width:52px;height:52px}#talk .tk-bar form{height:52px}#talk .tk-b.sm{width:40px;height:40px}#talk .tk-bar{gap:8px}#talk .tk-re{font-size:17px}#talk .tk-log{max-height:36vh}}
@media (prefers-reduced-motion:reduce){#talk .orb::before,#talk[data-st=think] .orb{animation:none}}
`;
const SR = () => self.SpeechRecognition || self.webkitSpeechRecognition;
let sttMod = null;
const stt = async () => sttMod || (sttMod = await import('./stt.js?v=22'));

/* ------------------------------------------------------------------ the microphone engine
   hear({ auto, onWords, onLevel, onNote, onEnd }) starts listening and returns { stop(go) }.
   auto: ends by itself when you stop talking and calls onEnd(text). Otherwise stop(true) finishes and resolves the words. */
export function hear(o = {}) {
  let live = true, stream = null, ac = null, an = null, r = null, text = '', base = '', lastWord = 0, raf = 0, timer = 0;
  let pcm = [], pcmN = 0, onDevice = false, heardAt = 0, quietAt = 0, startN = 0, busy = false, restarts = [];
  const md = navigator.mediaDevices, buf = new Uint8Array(512); let lv = 0;
  const words = t => { text = t.trim(); o.onWords?.(text); };
  const note = m => o.onNote?.(m);
  let resolveStop; const stopped = new Promise(r_ => (resolveStop = r_));
  const tickLevel = () => {
    if (!live) return;
    if (an) { an.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } lv = Math.min(1, Math.sqrt(s / buf.length) * 5.5); }
    else lv = performance.now() - lastWord < 600 ? .3 + Math.random() * .4 : .04;
    o.onLevel?.(lv); raf = requestAnimationFrame(tickLevel);
  };
  async function mic() {
    if (!md?.getUserMedia) return;
    try {
      stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!live) { stream.getTracks().forEach(t => t.stop()); return; }
      const AC = self.AudioContext || self.webkitAudioContext; ac = new AC(); an = ac.createAnalyser(); an.fftSize = 512;
      const src = ac.createMediaStreamSource(stream); src.connect(an);
      const sp = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(); mute.gain.value = 0; src.connect(sp); sp.connect(mute); mute.connect(ac.destination);
      sp.onaudioprocess = e => { if (!live || pcmN > ac.sampleRate * 240) return; const d = e.inputBuffer.getChannelData(0); pcm.push(new Float32Array(d)); pcmN += d.length; };
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') throw new Error('The microphone is blocked for this site. Allow it from the icon by the address bar, then try again.');
      if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') throw new Error('No microphone found. Check it’s connected and not in use by another app.');
    }
  }
  // speech-to-text on this device: Whisper, loaded once and cached
  async function device(why) {
    if (r) { r.onend = null; try { r.abort(); } catch (e) {} r = null; }
    if (!ac) { finish(false); note(why + ' Type instead, or use your keyboard’s dictation.'); return; }
    if (onDevice) return; onDevice = true;
    let m; try { m = await stt(); } catch (e) { note('Voice isn’t available here. Type instead.'); return; }
    if (!m.ready()) m.load(p => { if (live) note(p < 1 ? `Getting voice ready on this device, one time only (${Math.round(p * 100)}%)` : ''); }).catch(() => note('Voice couldn’t load on this device. Type instead.'));
    if (!o.auto) timer = setInterval(async () => { // dictation: words appear while you talk
      if (!live || busy || !m.ready() || pcmN < ac.sampleRate * 1.2 || pcmN > ac.sampleRate * 28) return;
      const a = m.to16k(pcm, ac.sampleRate); if (!a) return; busy = true;
      try { const t = await m.transcribe(a); if (live && t) { words(base + t); lastWord = performance.now(); } } catch (e) {} busy = false;
    }, 1400);
  }
  function srStart() {
    const S = SR(); r = new S(); r.lang = speechLang(); r.interimResults = true; r.continuous = true;
    r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; words(base + t); lastWord = performance.now(); };
    r.onend = () => {
      if (!live || !r) return;
      const now = Date.now(); restarts = restarts.filter(x => now - x < 4000); restarts.push(now);
      if (restarts.length > 4 && !text) return device('Speech-to-text keeps stopping in this browser.');
      base = text ? text + ' ' : ''; try { r.start(); } catch (e) {}
    };
    r.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      if (e.error === 'audio-capture' && stream) { stream.getTracks().forEach(t => t.stop()); stream = null; an = null; return; }
      if (e.error === 'language-not-supported' && r.lang !== 'en-US') { r.lang = 'en-US'; return; }
      device(e.error === 'network' ? 'This browser can’t reach its speech-to-text service.' : 'Speech-to-text is switched off in this browser.');
    };
    try { r.start(); } catch (e) { device('Speech-to-text didn’t start.'); }
  }
  // auto mode: notice the end of what you said
  function watch() {
    const thr = .09;
    timer = setInterval(async () => {
      if (!live || busy) return; const now = performance.now();
      if (!onDevice) { if (text && now - lastWord > 1250 && lv < thr * 1.6) finish(true); return; }
      if (!ac) return;
      if (lv > thr) { if (!heardAt) { heardAt = now; startN = Math.max(0, pcmN - ac.sampleRate * .4); } quietAt = 0; lastWord = now; }
      else if (heardAt && !quietAt) quietAt = now;
      if (heardAt && ((quietAt && now - quietAt > 1100) || now - heardAt > 25000)) finish(true);
    }, 120);
  }
  async function finish(go) {
    if (!live) return; live = false; clearInterval(timer); cancelAnimationFrame(raf); o.onLevel?.(0);
    if (r) { const rr = r; r = null; rr.onend = null;
      // the browser sends the last words just after it stops listening: wait for them (briefly)
      if (go) { await new Promise(ok => { const tm = setTimeout(ok, 1200); rr.onresult = e => { let x = ''; for (const y of e.results) x += y[0].transcript; text = (base + x).trim(); o.onWords?.(text); }; rr.onend = () => { clearTimeout(tm); ok(); }; try { rr.stop(); } catch (e) { clearTimeout(tm); ok(); } }); }
      else { try { rr.abort(); } catch (e) {} } }
    let out = go ? text : '';
    if (go && onDevice && ac && pcmN > ac.sampleRate * .5) {
      note(o.auto ? '' : 'Finishing your words…'); o.onBusy?.(true);
      try {
        const m = await stt(), from = o.auto ? startN : 0, part = []; let n = 0;
        for (const c of pcm) { const e = n + c.length; if (e > from) part.push(from > n ? c.subarray(from - n) : c); n = e; }
        const a = m.to16k(part, ac.sampleRate);
        if (a) out = await Promise.race([m.load().then(() => m.transcribe(a)), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 60000))]);
        out = (base + (out || '')).trim();
      } catch (e) { out = text; }
      o.onBusy?.(false);
    }
    if (stream) stream.getTracks().forEach(t => t.stop()); if (ac) ac.close().catch(() => {});
    resolveStop(out); if (go && o.auto) o.onEnd?.(out);
  }
  (async () => {
    try { await mic(); } catch (e) { finish(false); o.onFail?.(e.message); return; }
    if (!live) return;
    if (!stream && !SR()) { finish(false); o.onFail?.('This browser has no microphone access. Try Chrome, Edge or Safari, or type.'); return; }
    raf = requestAnimationFrame(tickLevel);
    if (SR() && !navigator.brave) srStart(); else device('This browser can’t turn speech into text.');
    if (o.auto) watch();
  })();
  return { stop: go => { finish(!!go); return stopped; }, get text() { return text; } };
}

/* ------------------------------------------------------------------ a reply's words, without buttons and labels */
export function plain(html) {
  const d = document.createElement('div'); d.innerHTML = html;
  const sug = [...d.querySelectorAll('.chip, .ca button')].map(n => n.textContent.trim()).filter(t => t && t.length < 60).slice(0, 3);
  d.querySelectorAll('.by, .ca, .out, .dcard, .cites, .fchips, button, .plan, .smp, .cls, .chip, svg, script, style').forEach(n => n.remove());
  d.querySelectorAll('li, p, div, h3, h4, tr, br').forEach(n => { n.before('\u2029'); n.after('\u2029'); });
  d.querySelectorAll('b + small, strong + small').forEach(n => n.before(', '));
  let t = d.textContent.replace(/\[\d+\]/g, '').replace(/\s*·\s*/g, ', ').replace(/\s*\u2029[\s\u2029]*/g, '. ').replace(/([.:!?])\s*\.(\s|$)/g, '$1$2').replace(/\s+/g, ' ').replace(/^[.\s]+|[\s.]+$/g, '').trim();
  // “Try one:” followed by buttons: say the options instead of a dangling colon
  if (/:$/.test(t)) t = sug.length ? t + ' ' + sug.map(x => `“${x}”`).join(sug.length > 2 ? ', ' : ' or ').replace(/, (“[^”]*”)$/, ' or $1') + '.' : t.replace(/\s*(try one( of these)?|try these|for example|try)\s*:$/i, '').replace(/:$/, '.');
  return t.replace(/[;,]$/, '.').replace(/[^.!?”]$/, '$&.');
}

/* ------------------------------------------------------------------ the conversation */
let T = null;
export const talking = () => !!T;
export function openTalk({ title = 'Talking with your crew', ask, greet = 'I’m listening. What should happen next?' }) {
  if (T) return; hush();
  if (!document.getElementById('talk-css')) { const s = document.createElement('style'); s.id = 'talk-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.id = 'talk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="tk-top"><b>${title}</b>Talk naturally. It answers out loud, then listens again.</div>
  <button class="orb" type="button" aria-label="Tap to finish speaking, or to interrupt"></button>
  <div class="tk-st" aria-live="polite"></div>
  <div class="tk-log" aria-live="polite"></div>
  <div class="tk-bar"><button class="tk-b" type="button" data-tk="mute" aria-label="Mute the microphone">${SVG.mic}</button><form><input placeholder="Or type here" aria-label="Type instead"><button class="tk-b sm" type="submit" aria-label="Send">${SVG.up}</button></form><button class="tk-b end" type="button" data-tk="end" aria-label="End the conversation">${SVG.x}</button></div>
  <div class="tk-hint">Say “stop” to end · Esc closes</div>
  <div class="tk-slow">Demo: the voice runs inside your browser, so it can take a few seconds to answer. The live product answers in real time.</div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const $ = s => el.querySelector(s), orb = $('.orb'), st = $('.tk-st'), log = $('.tk-log'), mute = $('[data-tk=mute]');
  // the whole conversation stays: older turns fade, the newest is at the bottom, and it scrolls
  const line = cls => { log.querySelectorAll('p:not(.old)').forEach(p => { if (p !== log.lastElementChild || cls === 'tk-you') p.classList.add('old'); }); const p = document.createElement('p'); p.className = cls; log.appendChild(p); return p; };
  let youP = null;
  const you = { set textContent(t) { if (!t) { if (youP && !youP.textContent) youP.remove(); youP = null; return; } if (!youP) youP = line('tk-you'); youP.textContent = t; log.scrollTop = log.scrollHeight; } };
  const re = { set textContent(t) { youP = null; const p = line('tk-re'); p.textContent = t; log.scrollTop = log.scrollHeight; } };
  // ask for the microphone now, while the tap that opened this still counts (phones only ask inside a tap), and unlock the speaker
  unlock(); unlockClip();
  try { navigator.mediaDevices?.getUserMedia?.({ audio: true }).then(s => s.getTracks().forEach(t => t.stop())).catch(() => {}); } catch {}
  let ctl = null, muted = false, wave = 0;
  const lvl = v => orb.style.setProperty('--lv', v.toFixed(3));
  const state = (k, msg) => { el.dataset.st = k; st.textContent = msg; };
  const speakWave = on => { cancelAnimationFrame(wave); if (!on) return lvl(0); const t0 = performance.now(); const f = now => { const t = (now - t0) / 1000; lvl(.25 + .2 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + .12 * Math.sin(t * 13)); wave = requestAnimationFrame(f); }; wave = requestAnimationFrame(f); };
  function listen() {
    if (!T || muted) return; ctl?.stop(false); you.textContent = '';
    state('listen', 'Listening…');
    ctl = hear({ auto: true, onWords: t => { you.textContent = t; }, onLevel: lvl, onNote: m => m && state('listen', m), onBusy: b => b && state('think', 'Turning your voice into text…'),
      onFail: m => { state('muted', m); muted = true; mute.classList.add('on'); mute.innerHTML = SVG.off; },
      onEnd: t => { ctl = null; t ? handle(t) : listen(); } });
  }
  let asked = false;
  async function handle(t) {
    asked = true;
    t = String(t || '').trim(); if (!t || !T) return listen();
    ctl?.stop(false); ctl = null; you.textContent = t;
    if (/^(stop|goodbye|bye|end( the)? (call|conversation)|that'?s all|that is all|thanks,? that'?s it)[.!]?$/i.test(t)) return close();
    state('think', 'Thinking… a few seconds in the demo'); lvl(0);
    let reply = '';
    try { reply = String(await ask(t) || '').trim(); } catch (e) { reply = 'Something went wrong there. Try saying it another way.'; }
    if (!T) return;
    re.textContent = reply || 'Done.';
    const said = await voice(reply || 'Done.'); speakWave(false);
    if (!said && T && el.dataset.st !== 'listen' && el.dataset.st !== 'muted') { state('think', voiceNote()); await new Promise(z => setTimeout(z, 1400)); }
    if (T && el.dataset.st !== 'listen' && el.dataset.st !== 'muted') listen();
  }
  function close() { if (!T) return; T = null; ctl?.stop(false); hush(); cancelAnimationFrame(wave); removeEventListener('keydown', key, true); el.classList.remove('on'); setTimeout(() => el.remove(), 260); }
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
  addEventListener('keydown', key, true);
  orb.addEventListener('click', () => { const s = el.dataset.st; if (s === 'speak' || (s === 'think' && !ctl)) { hush(); speakWave(false); listen(); } else if (s === 'listen' && ctl) { const c = ctl; ctl = null; c.stop(true).then(t => (t ? handle(t) : listen())); } else if (s === 'muted') { muted = false; mute.classList.remove('on'); mute.innerHTML = SVG.mic; listen(); } });
  mute.addEventListener('click', () => { muted = !muted; mute.classList.toggle('on', muted); mute.innerHTML = muted ? SVG.off : SVG.mic; mute.setAttribute('aria-label', muted ? 'Unmute the microphone' : 'Mute the microphone'); if (muted) { ctl?.stop(false); ctl = null; hush(); speakWave(false); state('muted', 'Muted. Tap the microphone, or type.'); } else listen(); });
  $('[data-tk=end]').addEventListener('click', close);
  $('form').addEventListener('submit', e => { e.preventDefault(); const i = $('input'), t = i.value.trim(); if (!t) return; i.value = ''; hush(); handle(t); });
  T = { el, handle, close };
  window.__talk = T; // lets the demo tests speak without a microphone
  // Bella says it out loud: her recording when there is one (the greeting always has one, so it starts at once on any phone),
  // otherwise the natural voice. Nothing waits for the voice to install: it gets ready in the background while you talk.
  const audible = () => speaking() || clipPlaying();
  // shows "Getting the voice ready" until sound actually comes out, then "Speaking"; gives up after a while instead of hanging
  function watchVoice(limit) { let heard = false; const t0 = performance.now();
    state('think', 'Getting the voice ready…'); lvl(0);
    return new Promise(ok => { const f = () => { if (!T || el.dataset.st === 'listen' || el.dataset.st === 'muted') return ok(heard);
      if (audible()) { if (!heard) { heard = true; state('speak', 'Speaking… tap the circle to interrupt'); speakWave(true); } }
      else if (heard) { speakWave(false); return ok(true); }
      else if (performance.now() - t0 > limit) return ok(false);
      setTimeout(f, 150); }; setTimeout(f, 60); }); }
  async function voice(t) {
    if (touringNow()) return false; // the tour's narrator has the floor
    if (vcfg().key || natural().state === 'ready') { const w = watchVoice(15000 + t.length * 20); say(t); const ok = await w; if (!ok) hush(); return ok; }
    const w = watchVoice(6000); const r = await playLine(t); const ok = await w; if (r === 'ok' || ok) return true;
    if (natural().state === 'ready') { const w2 = watchVoice(15000 + t.length * 20); say(t); const ok2 = await w2; if (!ok2) hush(); return ok2; }
    return false;
  }
  const voiceNote = () => { const n = natural(); return n.state === 'loading' ? `The voice is getting ready (${Math.round(n.progress * 100)}%). Answers are on screen until then.` : n.state === 'failed' ? 'The voice couldn’t load here, so answers are on screen.' : 'Answers are on screen. Listening again…'; };
  if (!vcfg().key && natural().state !== 'ready') prepare().catch(() => {});
  re.textContent = greet;
  voice(greet).then(() => { speakWave(false); if (T && !asked && el.dataset.st !== 'listen' && el.dataset.st !== 'muted') listen(); });
}
export const closeTalk = () => T?.close();
