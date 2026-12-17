// The agent panel: always one tap away on the right (⌘J), it squeezes the page instead of covering it on wide screens
// and goes full screen on phones. It keeps chats as sessions per person and account, starts a new one whenever you
// ask from a page, takes files and photos, and listens like Claude: tap the mic once, see your voice as a wave, tap ✓.
import { S, save } from './store.js?v=24';
import { conduct } from './agent.js?v=24';
import { crew, createDraft, draftCard } from './crew.js?v=24';
import { AGENTS } from './data.js?v=24';
import { acct, acctId, kind, isHQ, viewer } from './accounts.js?v=24';
import { $, $$, esc, ic, toast, compBody } from './ui.js?v=24';
import { A, refresh } from './bus.js?v=24';
import { say as voiceSay, hush, speechLang } from './speak.js?v=24';
import { openTalk, talking, plain } from './talk.js?v=24';

const dock = $('#dock'), thread = $('#thread'), dform = $('#cmdForm'), hist = $('#dkHist'), scrim = $('#scrim');
dform.innerHTML = compBody('Ask, or tell the crew what to make…', '<span class="ctx" id="dkCtx"></span>');
const dIn = $('textarea', dform); dIn.id = 'cmdIn';
const AG = Object.fromEntries(AGENTS.map(a => [a.id, a]));
const wide = () => innerWidth >= 1024;
const D = () => (S.dock = S.dock || { open: false, w: 420 });

const STARTERS = {
  hq: ['Plan a launch for 300 VIPs in LA this April', 'What needs my approval?', 'How much is a 200 guest gala in Miami?', 'Which Pier Play sponsorships are still open?'],
  brand: ['Create a launch for 300 guests in LA in April', 'What needs my approval?', 'Find a venue in Miami for 200', 'How are RSVPs going?'],
  agency: ['Plan a summit for 600 guests in New York in May', 'What needs approval across my clients?', 'Prepare the Northwind update'],
  organizer: ['Create a rooftop party for 400 in LA in June', 'How are Solstice sales?', 'Invite my returning guests to the rooftop series'],
  venue: ['Which holds need an answer?', 'What is programmed in June?', 'How much did we earn this year?'],
  supplier: ['Which offers are open?', 'When is my next load-in?', 'When do I get paid?'],
  sponsor: ['How many leads did Pier Play bring?', 'What do I still owe for Thrill City?', 'What can I book for 2027?'],
  guest: ['When are doors tonight?', 'What can I do with my points?', 'Who else is going to Pier Play?'],
};

/* ---------- sessions: every person keeps their own chats, per account they are in */
const ck = () => S.session ? S.session.user + '@' + acctId() : '';
const chats = () => { const all = S.chats = S.chats || {}; return (all[ck()] = all[ck()] || []); };
let cur = null, shownFor = '', busy = false;
function newChat() { cur = { id: 'c' + Date.now().toString(36), title: 'New chat', at: Date.now(), html: '' }; (S.chatCur = S.chatCur || {})[ck()] = cur.id; drawChat(); }
function loadChat(id) { const c = chats().find(x => x.id === id); if (!c) return newChat(); cur = c; S.chatCur[ck()] = c.id; drawChat(); save(); }
function drawChat() {
  thread.innerHTML = cur.html || empty();
  $$('.rv', thread).forEach(n => n.classList.remove('rv')); $$('.plan.working', thread).forEach(n => n.classList.remove('working'));
  $('#dkTitle').textContent = cur.title; closeHist(); scrollThread(true);
}
export function dockSave() {
  if (!cur || !$('.msg', thread)) return;
  const tmp = thread.cloneNode(true); $$('.typing', tmp).forEach(n => n.remove());
  cur.html = tmp.innerHTML; cur.at = Date.now();
  const list = chats(); if (!list.includes(cur)) list.unshift(cur); else { list.splice(list.indexOf(cur), 1); list.unshift(cur); }
  list.splice(24); (S.chatCur = S.chatCur || {})[ck()] = cur.id; save();
}
function empty() {
  const k = kind(), who = esc(viewer().name.split(' ')[0]);
  const line = isHQ() ? 'Tell me what you need in one sentence. I show the plan before anything runs, and I stop before anything costs money or reaches a guest.'
    : k === 'guest' ? 'Ask about your tickets, the night or your membership. I only answer from what the organizers confirmed.'
      : ['brand', 'agency', 'organizer'].includes(k) ? `Describe an event and I’ll draft it with the crew: venues, budget and a name. Or ask about anything on ${esc(acct().name)}.`
        : `Ask about anything on ${esc(acct().name)}. I only see what your account can see, and I never approve for you.`;
  return `<div class="dk-empty"><h3>Hi ${who}. What should we <span class="acc">make happen?</span></h3><p>${line}</p><div class="dk-sugs">${(STARTERS[k] || []).map(s => `<button class="chip" type="button" data-act="ask" data-q="${esc(s)}">${ic('spark')}${esc(s)}</button>`).join('')}</div><p class="dk-tip"><span>${ic('plus')}Files and photos</span><span>${ic('mic')}Dictate</span><button type="button" class="dk-talk" data-act="talk">${ic('wave')}Talk it through, hands-free</button><span class="dk-kb"><kbd>⌘J</kbd>Open or close</span></p></div>`;
}
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
function openHist() {
  const list = chats();
  hist.innerHTML = `<div class="hh"><span class="mono muted">Your chats · ${esc(acct().name)}</span><button class="btn sm" type="button" data-act="dk-new">${ic('pen')}New chat</button></div>` + (list.length ? list.map(c => `<div class="hrow ${cur && c.id === cur.id ? 'on' : ''}"><button type="button" data-act="dk-load" data-id="${c.id}"><b>${esc(c.title)}</b><small>${ago(c.at)}${c.draft ? ' · draft open' : ''}</small></button><button class="ib" type="button" data-act="dk-del" data-id="${c.id}" aria-label="Delete chat">${ic('trash')}</button></div>`).join('') : `<p class="muted" style="padding:10px 12px;margin:0">No chats yet. Everything you ask is kept here.</p>`);
  hist.classList.add('on'); dock.classList.add('histon');
}
function closeHist() { hist.classList.remove('on'); dock.classList.remove('histon'); }

/* ---------- open, close, squeeze */
const isOpen = () => dock.classList.contains('on');
function openDock(focus) {
  if (!S.session) return;
  if (!cur) sync();
  dock.classList.add('on'); dock.removeAttribute('aria-hidden');
  document.documentElement.classList.add('docked'); scrim.classList.toggle('on', !wide());
  if (wide()) { D().open = true; save(); }
  if (focus) setTimeout(() => dIn.focus({ preventScroll: true }), 80);
}
function closeDock() { hush();
  if (vo && vo.f === dform) vo.stop(false); if (self.speechSynthesis) speechSynthesis.cancel();
  dock.classList.remove('on'); dock.setAttribute('aria-hidden', 'true'); closeHist();
  document.documentElement.classList.remove('docked'); scrim.classList.remove('on');
  if (wide()) { D().open = false; save(); }
}
document.documentElement.style.setProperty('--dockw', D().w + 'px');
// called by the shell after every render: the panel follows the account and knows the page you are on
export function sync() {
  if (vo && !vo.f.isConnected) vo.stop(false); // you left the page you were talking into
  if (!S.session) { if (isOpen()) closeDock(); shownFor = ''; cur = null; return; }
  if (shownFor !== ck()) { shownFor = ck(); const id = (S.chatCur || {})[ck()], c = chats().find(x => x.id === id); if (c) { cur = c; drawChat(); } else newChat(); if (D().open && wide() && !isOpen()) openDock(); }
  const cr = $('#crumb b')?.textContent || '';
  $('#dkCtx').innerHTML = cr ? `${ic('eye')}<span>On ${esc(cr)}</span>` : '';
  $('#dkCtx').title = cr ? `The crew sees the page you are on: ${cr}` : '';
}

/* ---------- the conversation */
const scrollThread = now => requestAnimationFrame(() => thread.scrollTo({ top: thread.scrollHeight, behavior: now ? 'auto' : 'smooth' }));
const actHtml = ([l, h]) => h === 'ask' ? `<button class="chip" type="button" data-act="ask" data-q="${esc(l)}">${ic('spark')}${esc(l)}</button>` : h.startsWith('act:') ? `<button class="btn sm" type="button" data-act="${h.slice(4)}">${esc(l)}</button>` : `<a class="btn sm" href="${h}" data-act="closego">${esc(l)}${ic('arrow')}</a>`;
const typing = () => { if (!$('.typing', thread)) thread.insertAdjacentHTML('beforeend', `<div class="msg typing"><span class="who"><i class="rl"></i></span><div class="bub"><i></i><i></i><i></i></div></div>`); scrollThread(); };
function say(html, actions, who = 'crew', quiet, agent) {
  $$('.typing', thread).forEach(n => n.remove());
  if (who !== 'me' && !quiet) speak(html);
  const a = agent || { name: isHQ() ? 'Conductor' : 'Studio crew', icon: 'crew' };
  const m = document.createElement('div'); m.className = 'msg rv ' + (who === 'me' ? 'mine' : '');
  m.innerHTML = (who === 'me' ? '' : `<span class="who"><i class="rl"></i></span>`) + `<div class="bub">${who === 'me' ? '' : `<span class="by">${ic(a.icon)}${esc(a.name)}</span>`}${html}${actions && actions.length ? `<div class="out">${actions.map(actHtml).join('')}</div>` : ''}</div>`;
  thread.appendChild(m); scrollThread(); dockSave();
}
function plan(steps) {
  $$('.typing', thread).forEach(n => n.remove());
  const m = document.createElement('div'); m.className = 'msg rv';
  m.innerHTML = `<span class="who"><i class="rl"></i></span><div class="plan working" style="flex:1;min-width:0"><span class="beam"></span><div class="ch" style="margin-bottom:4px"><span class="mono muted">Plan · ${steps.length} steps</span></div>${steps.map(s => `<div class="step"><span class="ic">${ic(AG[s.agent]?.icon || s.icon || 'crew')}</span><div><b>${esc(s.label)}</b><small>${esc(s.detail || AG[s.agent]?.name || '')}</small></div><span></span></div>`).join('')}</div>`;
  thread.appendChild(m); scrollThread();
  const rows = $$('.step', m), card = $('.plan', m);
  return {
    set(i, st, res) { const r = rows.at(i); if (!r) return; r.className = 'step ' + st; if (res) r.querySelector('small').textContent = res; r.lastElementChild.innerHTML = st === 'wait' ? '<span class="chip warn"><i></i>Needs you</span>' : st === 'ok' ? '<span class="chip good"><i></i>Done</span>' : ''; scrollThread(); },
    done() { card.classList.remove('working'); dockSave(); },
  };
}
const ui = { say, plan };
const filesHtml = files => files.length ? `<div class="fchips">${files.map(f => `<span class="fchip">${f.thumb ? `<img src="${f.thumb}" alt="">` : ic(f.voice ? 'mic' : 'file')}<b>${esc(f.name)}</b><small>${esc(f.voice ? f.dur : f.size)}</small></span>`).join('')}</div>` : '';
async function send(text, files) {
  const q = (text ?? dIn.value).trim(); files = files || takeFiles(dform);
  if (!q && !files.length) return;
  if (/^(new chat|new conversation|reset|start over|clear( the)?( chat)?)$/i.test(q)) { dIn.value = ''; newChat(); openDock(true); return; }
  if (busy) { toast('One moment, the crew is still answering.'); return; }
  if (!cur) sync(); openDock();
  if (text == null) { dIn.value = ''; grow(dIn); }
  $('.dk-empty', thread)?.remove(); closeHist();
  busy = true; dock.classList.add('busy');
  say(esc(q).replace(/\n/g, '<br>') + filesHtml(files), null, 'me');
  if (cur.title === 'New chat') { cur.title = (q || files[0].name).replace(/\s+/g, ' ').slice(0, 64); $('#dkTitle').textContent = cur.title; }
  typing();
  try { const done = await crew(q, ui, { files, chat: cur }); if (!done) await conduct(q, ui); }
  catch (e) { say('Something went wrong: ' + esc(e.message)); }
  $$('.typing', thread).forEach(n => n.remove());
  busy = false; dock.classList.remove('busy'); dockSave(); refresh();
}
// a composer on a page: what you type there starts a fresh chat in the panel (or continues the open one), and the page stays put
function fromPage(f, text) {
  const ta = $('textarea', f), q = (text ?? ta.value).trim(), files = takeFiles(f);
  if (!q && !files.length) { ta.focus(); return; }
  if (!isOpen() || busy) { if (!busy) newChat(); }
  ta.value = ''; grow(ta); ta.blur();
  openDock(); send(q, files);
}
// a question from a chip, the search palette or the tab bar
function ask(q) { if (!isOpen() && !busy) newChat(); openDock(); send(q, []); }

document.addEventListener('submit', e => { const f = e.target.closest('form.comp'); if (!f) return; e.preventDefault(); spokeLast = false; f === dform ? send() : fromPage(f); }, true);
document.addEventListener('keydown', e => { const ta = e.target.closest?.('form.comp textarea'); if (!ta || e.key !== 'Enter' || e.shiftKey || e.isComposing) return; e.preventDefault(); spokeLast = false; ta.form === dform ? send() : fromPage(ta.form); });
const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 200) + 'px'; };
document.addEventListener('input', e => { const ta = e.target.closest?.('form.comp textarea'); if (!ta) return; grow(ta); ta.form.classList.toggle('typed', !!ta.value.trim()); });

/* ---------- files and photos: the + button, or drop them on any composer */
const size = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
async function thumb(file) {
  if (!/^image\//.test(file.type) || !self.createImageBitmap) return '';
  try { const bm = await createImageBitmap(file), s = 96 / Math.max(bm.width, bm.height), c = document.createElement('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); } catch (e) { return ''; }
}
async function addFiles(f, list) {
  const add = await Promise.all(list.slice(0, 8).map(async x => ({ name: x.name || 'Photo', size: size(x.size), type: x.type, thumb: await thumb(x) })));
  f._files = (f._files || []).concat(add).slice(0, 8); drawAtts(f);
}
function drawAtts(f) {
  const fs = f._files || [];
  $('.atts', f).innerHTML = fs.map((x, i) => `<span class="att">${x.thumb ? `<img src="${x.thumb}" alt="">` : ic(x.voice ? 'mic' : 'file')}<span><b>${esc(x.name)}</b><small>${esc(x.voice ? x.dur : x.size)}</small></span><button type="button" data-attx="${i}" aria-label="Remove ${esc(x.name)}">${ic('x')}</button></span>`).join('');
  f.classList.toggle('has', fs.length > 0);
}
function takeFiles(f) { const fs = f._files || []; f._files = []; drawAtts(f); return fs; }
document.addEventListener('click', e => {
  const b = e.target.closest('form.comp [data-att]'); if (b) { e.preventDefault(); $('[data-file]', b.form).click(); return; }
  const x = e.target.closest('form.comp [data-attx]'); if (x) { e.preventDefault(); const f = x.closest('form'); f._files.splice(+x.dataset.attx, 1); drawAtts(f); }
});
document.addEventListener('change', e => { const inp = e.target.closest?.('form.comp [data-file]'); if (!inp) return; addFiles(inp.form, [...inp.files]); inp.value = ''; });
document.addEventListener('dragover', e => { const f = e.target.closest?.('form.comp'); if (f && e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); f.classList.add('drop'); } });
document.addEventListener('dragleave', e => { const f = e.target.closest?.('form.comp'); if (f && !f.contains(e.relatedTarget)) f.classList.remove('drop'); });
document.addEventListener('drop', e => { const f = e.target.closest?.('form.comp'); if (!f || !e.dataTransfer?.files?.length) return; e.preventDefault(); f.classList.remove('drop'); addFiles(f, [...e.dataTransfer.files]); });
document.addEventListener('paste', e => { const ta = e.target.closest?.('form.comp textarea'); const fl = [...(e.clipboardData?.files || [])]; if (ta && fl.length) { e.preventDefault(); addFiles(ta.form, fl); } });

/* ---------- voice: tap the mic once. The microphone itself drives the wave (so you see it hearing you), speech
   recognition writes the words live, ✓ sends and ✕ cancels. Where the browser's own speech service is missing or blocked
   (Brave, Firefox, Safari without Siri), the words are worked out on this device instead: same wave, same ✓. */
let vo = null, spokeLast = false;
/* ---------- a voice conversation: like a call with the crew. Each answer is spoken, then it listens again */
async function talkAsk(q) {
  if (busy) { for (let i = 0; i < 40 && busy; i++) await new Promise(r => setTimeout(r, 250)); }
  const n = thread.children.length;
  await send(q, []);
  const said = [...thread.children].slice(n).filter(m => m.classList.contains('msg') && !m.classList.contains('mine') && !m.classList.contains('typing'))
    .map(m => { const b = m.querySelector('.bub'), dn = b?.querySelector('.dname'); return dn ? `The draft is on screen: ${dn.textContent}.` : b ? plain(b.innerHTML) : m.querySelector('.plan') ? 'I made a plan; it’s in the chat.' : ''; }).filter(Boolean);
  return said.join(' ').slice(0, 600) || 'Done. It’s in the chat.';
}
function startTalk() { if (!S.session) return; if (!cur) sync(); openDock(true); openTalk({ title: isHQ() ? 'Talking with the Conductor' : 'Talking with your Studio crew', ask: talkAsk, greet: 'Hi, I’m listening.', try: 'Try “create a launch for 300 guests in LA”, “how is my launch going?” or “what needs me?”' }); }
A['talk'] = startTalk;
document.addEventListener('click', e => { const t = e.target.closest('.comp [data-talk]'); if (!t) return; e.preventDefault(); if (vo) vo.stop(false); startTalk(); });
document.addEventListener('click', e => {
  const b = e.target.closest('.comp [data-mic], .comp [data-vok], .comp [data-vx]'); if (!b) return; e.preventDefault();
  const f = b.closest('.comp');
  if (b.hasAttribute('data-mic')) listen(f); else if (vo) vo.stop(b.hasAttribute('data-vok'));
});
async function listen(f) {
  hush();
  if (f._vbusy) return;
  if (vo) { const same = vo.f === f; vo.stop(same); if (same) return; }
  const SR = self.SpeechRecognition || self.webkitSpeechRecognition, md = navigator.mediaDevices;
  if (!SR && !md?.getUserMedia) { toast('This browser has no microphone access. Try Chrome, Edge or Safari, or your keyboard’s dictation.'); return; }
  if (self.speechSynthesis) speechSynthesis.cancel();
  const box = $('textarea', f), mic = $('[data-mic]', f), cv = $('canvas.vwave', f), ph = box.dataset.ph || (box.dataset.ph = box.placeholder);
  const orig = box.value, say_ = m => { box.placeholder = m; };
  let base = orig ? orig.trim() + ' ' : '', live = true, stream = null, ac = null, an = null, raf = 0, r = null, rec = null, chunks = [], t0 = Date.now(), talkUntil = 0, restarts = [], gotWords = false;
  let pcm = [], pcmN = 0, stt = null, onDevice = false, hearing = false, tick = 0;
  f.classList.add('voice'); mic?.classList.add('rec'); say_('Listening… say it your way, then tap ✓');
  // the wave: a scrolling history of how loud you are, drawn on one small canvas
  const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  const fit = () => { cv.width = Math.max(1, Math.round(cv.clientWidth * dpr)); cv.height = Math.max(1, Math.round(cv.clientHeight * dpr)); };
  fit(); const buf = new Uint8Array(512); let last = 0;
  const hist = new Array(Math.floor(cv.width / (4.5 * dpr))).fill(0); // the line spans the whole bar from the first frame
  const grad = () => { const g = ctx.createLinearGradient(0, 0, cv.width, 0); g.addColorStop(0, 'rgba(195,178,255,.35)'); g.addColorStop(.6, '#c3b2ff'); g.addColorStop(1, '#8fd3ff'); return g; };
  let fill = grad();
  const draw = now => {
    if (!live) return;
    if (now - last > 45) {
      last = now; let lv;
      if (an) { an.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } lv = Math.min(1, Math.sqrt(s / buf.length) * 5.5); }
      else lv = now < talkUntil ? .25 + Math.random() * .55 : .03 + Math.random() * .04;
      hist.push(lv);
      if (cv.width !== Math.round(cv.clientWidth * dpr)) { fit(); fill = grad(); }
      const bw = 2 * dpr, gap = 2.5 * dpr, n = Math.floor(cv.width / (bw + gap)); if (hist.length > n) hist.splice(0, hist.length - n);
      ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = fill;
      const h = cv.height, x0 = cv.width - hist.length * (bw + gap);
      for (let i = 0; i < hist.length; i++) { const bh = Math.max(2 * dpr, hist[i] * h); ctx.fillRect(x0 + i * (bw + gap), (h - bh) / 2, bw, bh); }
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  function fail(msg) { stop(false); toast(msg); }
  // 1) the microphone: asks for permission up front, and the wave follows your real voice
  if (md?.getUserMedia) {
    try {
      stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (!live) { stream.getTracks().forEach(t => t.stop()); return; }
      const AC = self.AudioContext || self.webkitAudioContext; ac = new AC(); an = ac.createAnalyser(); an.fftSize = 512; const src = ac.createMediaStreamSource(stream); src.connect(an);
      // keep what the microphone hears, so this device can turn it into words if the browser can't
      const sp = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(); mute.gain.value = 0; src.connect(sp); sp.connect(mute); mute.connect(ac.destination);
      sp.onaudioprocess = e => { if (!live || pcmN > ac.sampleRate * 240) return; const d = e.inputBuffer.getChannelData(0); pcm.push(new Float32Array(d)); pcmN += d.length; };
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') return fail('The microphone is blocked for this site. Allow it from the icon by the address bar, then tap the mic again.');
      if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') return fail('No microphone found. Check it’s connected and not in use by another app.');
    }
  }
  // 2) the words
  const record = async why => {
    if (r) { r.onend = null; try { r.abort(); } catch (e) {} r = null; }
    if (!stream || !ac) return fail(why + ' Use your keyboard’s dictation instead, or type.');
    if (onDevice) return; onDevice = true;
    if (self.MediaRecorder) try { rec = new MediaRecorder(stream); rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.start(); } catch (e) { rec = null; } // last resort: a voice note
    const hint = () => say_(gotWords ? 'Tap ✓ to send' : 'Listening… say it your way, then tap ✓');
    hint();
    try { stt = await import('./stt.js?v=24'); } catch (e) { stt = null; return; }
    stt.load(p => { if (live && !gotWords) p < 1 ? say_(`Listening… getting voice ready, one time only (${Math.round(p * 100)}%)`) : hint(); }).catch(() => {});
    // words while you talk: every couple of seconds, read back what was said so far
    tick = setInterval(async () => {
      if (!live || hearing || !stt.ready() || pcmN < ac.sampleRate * 1.2 || pcmN > ac.sampleRate * 28) return;
      const a = stt.to16k(pcm, ac.sampleRate); if (!a) return;
      hearing = true;
      try { const t = await stt.transcribe(a); if (live && t) { box.value = (base + t).trimStart(); grow(box); f.classList.add('typed'); gotWords = true; hint(); } } catch (e) {}
      hearing = false;
    }, 1400);
  };
  const startSR = () => {
    r = new SR(); r.lang = speechLang(); r.interimResults = true; r.continuous = true;
    r.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; box.value = (base + t).trimStart(); grow(box); f.classList.add('typed'); gotWords = true; talkUntil = performance.now() + 700; say_('Tap ✓ to send'); };
    r.onspeechstart = () => { talkUntil = performance.now() + 900; };
    r.onend = () => {
      if (!live || !r) return;
      const now = Date.now(); restarts = restarts.filter(x => now - x < 4000); restarts.push(now);
      if (restarts.length > 4 && !gotWords) return record('Speech-to-text keeps stopping in this browser.');
      base = box.value ? box.value.trim() + ' ' : ''; try { r.start(); } catch (e) {}
    };
    r.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      if (e.error === 'audio-capture' && stream) { stream.getTracks().forEach(t => t.stop()); stream = null; an = null; return; } // some phones allow one listener only: let recognition have the mic
      if (e.error === 'language-not-supported' && r.lang !== 'en-US') { r.lang = 'en-US'; return; }
      if (e.error === 'not-allowed' && !stream) return fail('The microphone is blocked for this site. Allow it from the icon by the address bar, then tap the mic again.');
      record(e.error === 'network' ? 'This browser can’t reach its speech-to-text service (Brave and some privacy browsers block it).' : e.error === 'service-not-allowed' || e.error === 'not-allowed' ? 'This browser has speech-to-text switched off (on a Mac, Safari needs Siri or Dictation on).' : 'Speech-to-text stopped.');
    };
    try { r.start(); } catch (e) { record('Speech-to-text didn’t start.'); }
  };
  if (SR && !navigator.brave) startSR(); else record('This browser can’t turn speech into text.');
  async function stop(go) {
    if (!live) return; live = false; vo = null; cancelAnimationFrame(raf); clearInterval(tick);
    // the browser sends the last words just after it stops listening: wait for them (briefly)
    if (r) { const rr = r; rr.onend = null;
      if (go) await new Promise(ok => { const tm = setTimeout(ok, 1200); rr.onresult = e => { let t = ''; for (const x of e.results) t += x[0].transcript; box.value = (base + t).trimStart(); gotWords = gotWords || !!t; }; rr.onend = () => { clearTimeout(tm); ok(); }; try { rr.stop(); } catch (e) { clearTimeout(tm); ok(); } });
      else try { rr.abort(); } catch (e) {} }
    const finish = blob => {
      if (stream) stream.getTracks().forEach(t => t.stop()); if (ac) ac.close().catch(() => {});
      f.classList.remove('voice'); mic?.classList.remove('rec'); box.placeholder = ph; ctx.clearRect(0, 0, cv.width, cv.height);
      if (!go) { box.value = orig; grow(box); f.classList.toggle('typed', !!orig.trim()); return; }
      // a box that isn't a chat (the brain dump): keep the words where they are and let the page take it from there
      if (f.tagName !== 'FORM') { box.dispatchEvent(new Event('input', { bubbles: true })); if (!gotWords && blob?.size) toast('This browser didn’t turn your voice into text. Type it, or use your keyboard’s dictation.'); else if (f.dataset.onvoice) A[f.dataset.onvoice]?.(f); return; }
      if (blob && blob.size && !gotWords) { const s = Math.round((Date.now() - t0) / 1000); f._files = (f._files || []).concat([{ name: 'Voice note', size: size(blob.size), voice: true, dur: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }]); drawAtts(f); }
      if (box.value.trim() || (f._files || []).length) { spokeLast = true; f === dform ? send() : fromPage(f); }
    };
    const end = () => { f._vbusy = false; f.classList.remove('vbusy'); if (rec && rec.state !== 'inactive') { rec.onstop = () => finish(new Blob(chunks, { type: rec.mimeType })); rec.stop(); } else finish(); };
    if (!(go && onDevice && stt && ac && pcmN > ac.sampleRate * .5)) return end();
    // on this device: one last, complete read of everything that was said
    f._vbusy = true; f.classList.add('vbusy'); say_(gotWords ? 'Finishing your words…' : 'Turning your voice into text…');
    const a = stt.to16k(pcm, ac.sampleRate); pcm = [];
    if (!a) return end();
    Promise.race([stt.load().then(() => stt.transcribe(a)), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 60000))])
      .then(t => { if (t) { box.value = (base + t).trimStart(); grow(box); gotWords = true; } }).catch(() => {}).then(end);
  }
  vo = { stop, f };
}
// read the crew's answer aloud when the question was spoken
function speak(html) {
  if (!spokeLast || talking()) return;
  const d = document.createElement('div'); d.innerHTML = html; $$('.by, .out, .dcard', d).forEach(n => n.remove());
  const t = d.textContent.replace(/\s+/g, ' ').trim(); if (t) voiceSay(t, toast);
}

/* ---------- resize from the left edge, like a real side panel */
const grip = $('.dk-grip', dock);
grip.addEventListener('pointerdown', e => {
  if (!wide()) return; e.preventDefault(); grip.setPointerCapture(e.pointerId); dock.classList.add('sizing');
  const mv = ev => { const w = Math.round(Math.max(340, Math.min(Math.min(720, innerWidth * .5), innerWidth - ev.clientX - 14))); D().w = w; document.documentElement.style.setProperty('--dockw', w + 'px'); };
  const up = () => { grip.removeEventListener('pointermove', mv); dock.classList.remove('sizing'); save(); };
  grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up, { once: true }); grip.addEventListener('pointercancel', up, { once: true });
});
addEventListener('resize', () => { if (isOpen()) scrim.classList.toggle('on', !wide()); });

addEventListener('keydown', e => {
  if (!S.session) return;
  const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'j') { e.preventDefault(); isOpen() ? closeDock() : openDock(true); }
  if (e.key === 'Escape') { if (vo) vo.stop(false); else if (hist.classList.contains('on')) closeHist(); else if (isOpen() && (!wide() || dock.contains(document.activeElement))) closeDock(); }
});

/* ---------- actions */
Object.assign(A, {
  cmd: el => el.dataset.q ? ask(el.dataset.q) : isOpen() ? closeDock() : openDock(true),
  ask: el => send(el.dataset.q, []),
  close: () => closeDock(),
  'dk-close': () => closeDock(),
  closego: () => { if (!wide()) closeDock(); },
  'dk-new': () => { newChat(); openDock(true); },
  'dk-hist': () => hist.classList.contains('on') ? closeHist() : openHist(),
  'dk-load': el => loadChat(el.dataset.id),
  'dk-del': el => { const list = chats(), i = list.findIndex(c => c.id === el.dataset.id); if (i < 0) return; list.splice(i, 1); save(); if (cur && cur.id === el.dataset.id) newChat(); openHist(); },
  'ag-create': () => cur?.draft ? createDraft(ui, cur).then(dockSave) : toast('That draft was already created or discarded.'),
  'ag-edit': () => { const d = cur?.draft; if (!d) return; const t = S.cfg.types.find(x => x.id === d.type) || S.cfg.types[0]; S.draftEv = { type: t.id, name: d.name, date: d.date, city: d.city, guests: d.guests, budget: kind() === 'organizer' ? '' : d.total, client: '', mods: [...t.mods], outcome: d.outcome }; save(); if (!wide()) closeDock(); location.hash = '#/create'; },
  'ag-venue': el => { const d = cur?.draft; if (!d) return; d.venue = el.dataset.id; const c = el.closest('.dcard'); if (c) c.outerHTML = draftCard(d); dockSave(); },
});
export { openDock, closeDock, ask };
