// Bella's recorded lines: the tour's narration and the fixed things the talk mode says (vendor/tts/tour/<hash>.mp3).
// They play at once on any phone or browser, with nothing to install. One audio element plays them all, and the
// first tap anywhere unlocks it, which is what iPhones ask for. The file name is a hash of the line's words.
export const clean = x => String(x || '').replace(/\s+/g, ' ').trim();
export const hashL = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const CLIPS = new URL('../vendor/tts/tour/', import.meta.url).href;
let clip = null, res = null, tok = 0, open = false, tag = null, unlocked = false;
const el = () => { if (!clip) { clip = new Audio(); clip.preload = 'auto'; clip.setAttribute('playsinline', ''); } return clip; };
export function unlockClip() {
  if (unlocked) return; const a = el(); unlocked = true;
  if (open) return; a.src = CLIPS + 'silent.mp3'; const p = a.play(); if (p) p.catch(() => { unlocked = false; });
}
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, unlockClip, { capture: true, passive: true }));
const settle = r => { const f = res; res = null; open = false; if (f) f(r); };
// plays one line; resolves 'ok' when it ends, 'missing' if there's no recording, 'blocked' if the browser wants a tap first,
// 'slow' if it didn't start in time, 'stopped' if something cut it
export function playLine(t, rate = 1, key = null) {
  const a = el(), my = ++tok; settle('stopped'); tag = key;
  return new Promise(ok => {
    res = ok; open = true; let started = false;
    a.onplaying = () => { started = true; };
    a.onended = () => my === tok && settle('ok');
    a.onerror = () => my === tok && settle(started ? 'ok' : 'missing');
    a.src = CLIPS + hashL(clean(t)) + '.mp3'; a.defaultPlaybackRate = a.playbackRate = rate; a.preservesPitch = true;
    const p = a.play(); if (p) p.catch(e => my === tok && settle(e?.name === 'NotAllowedError' ? 'blocked' : started ? 'stopped' : 'missing'));
    setTimeout(() => { if (my === tok && !started && open && !a.paused) settle('slow'); }, 9000);
  });
}
export const stopClip = () => { tok++; if (clip && !clip.paused) clip.pause(); settle('stopped'); };
export const clipPlaying = () => open && !!clip && !clip.paused;
// where the line that's playing is: seconds in, its length, its speed, and whose it is
export const clipPos = () => open && clip ? { t: clip.currentTime, d: clip.duration, rate: clip.playbackRate, key: tag } : null;
export const pauseClip = () => { if (!clipPlaying()) return false; clip.pause(); return true; };
// picks a paused line back up where it stopped (only the one with this key); then() runs when it ends
export function resumeClip(key, then) {
  if (!(open && clip?.paused && tag === key && clip.currentTime > 0)) return false;
  clip.play().catch(() => {}); if (then) { const f = res; res = r => { f?.(r); then(r); }; } return true;
}
// the next line loads while this one plays, so there's no gap
export const warmLine = t => { try { fetch(CLIPS + hashL(clean(t)) + '.mp3', { priority: 'low' }).catch(() => {}); } catch {} };
