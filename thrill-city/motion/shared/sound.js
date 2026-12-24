// Thrill City sound kit: every film builds its sound from its own hit list with these, so the films sound like one brand.
// Rendered offline with Tone.js (no live audio), so the WAV has the exact film length and every hit sits on its frame.
//   import { score } from '../shared/sound.js';
//   window.studio.wav = () => score(studio.duration, (k) => { k.hum(0, 8, 0.5); k.spark(1.2); k.thunk(2.4); k.riser(0.8, 2.4); k.chord(2.4, ['D3','A3','F4'], 3); });
// Everything is seeded: same film, same sound. Levels are relative (0..1); the kit ends in a limiter at -1 dB.
const TONE_URL = new URL('../node_modules/tone/build/Tone.js', import.meta.url).href;
let tonePromise;
export function loadTone() {
  if (window.Tone) return Promise.resolve(window.Tone);
  return tonePromise ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = TONE_URL; s.onload = () => ok(window.Tone); s.onerror = no; document.head.appendChild(s); });
}
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Render `duration` seconds of sound. `build(kit, Tone)` schedules everything. Returns a base64 WAV (48 kHz, 16 bit, stereo). */
export async function score(duration, build, o = {}) {
  const Tone = await loadTone();
  const buf = await Tone.Offline(() => {
    const lim = new Tone.Limiter(-1).toDestination();
    const master = new Tone.Gain(o.gain ?? 0.9).connect(lim);
    const verb = new Tone.Freeverb({ roomSize: o.room ?? 0.78, dampening: 2600, wet: 1 }).connect(new Tone.Gain(o.wet ?? 0.22).connect(master));
    const bus = (g = 1, send = 0.3, pan = 0) => { const p = new Tone.Panner(pan).connect(master); const n = new Tone.Gain(g).connect(p); if (send) n.connect(new Tone.Gain(send).connect(verb)); return n; };
    const R = rng(o.seed ?? 7);
    const kit = {
      Tone, bus, R,
      /** mains hum of a neon sign: 60 Hz with harmonics and a little buzz. Fades in and out over 0.05 s unless told otherwise. */
      hum(t0, t1, level = 0.5, fade = 0.05) {
        const out = bus(0, 0.1); out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(level * 0.16, t0 + fade); out.gain.setValueAtTime(level * 0.16, Math.max(t0 + fade, t1 - fade)); out.gain.linearRampToValueAtTime(0, t1);
        [[60, 1, 'sine'], [120, 0.55, 'sine'], [180, 0.22, 'triangle'], [360, 0.05, 'sawtooth']].forEach(([f, g, type]) => new Tone.Oscillator(f, type).connect(new Tone.Gain(g).connect(out)).start(t0).stop(t1 + 0.05));
        const buzz = new Tone.Noise('pink').connect(new Tone.Filter(3200, 'bandpass').connect(new Tone.Gain(0.05).connect(out))); buzz.start(t0).stop(t1 + 0.05);
      },
      /** electric crackle: a burst of tiny clicks. */
      spark(t, level = 0.5, len = 0.18, pan = 0) {
        const out = bus(level * 0.55, 0.25, pan); const n = Math.round(6 + R() * 8);
        for (let i = 0; i < n; i++) { const tt = t + R() * len * (i / n + 0.15), d = 0.004 + R() * 0.012;
          const nz = new Tone.Noise('white'), hp = new Tone.Filter(2500 + R() * 5000, 'highpass'), g = new Tone.Gain(0).connect(out); nz.connect(hp); hp.connect(g);
          g.gain.setValueAtTime(0.4 + R() * 0.6, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + d); nz.start(tt).stop(tt + d + 0.01); }
      },
      /** a relay or breaker closing, with a low body: the moment something big switches on. */
      thunk(t, level = 0.8) {
        const out = bus(level, 0.35);
        const m = new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 5, envelope: { attack: 0.001, decay: 0.5, sustain: 0, release: 0.2 } }).connect(new Tone.Gain(0.9).connect(out)); m.triggerAttackRelease('A0', 0.4, t);
        const c = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.035, sustain: 0 } }).connect(new Tone.Filter(1800, 'bandpass').connect(new Tone.Gain(0.5).connect(out))); c.triggerAttackRelease(0.03, t);
      },
      /** chain lift of a coaster: one metal clack. Call it once per clack. */
      clack(t, level = 0.5, pan = 0) {
        const out = bus(level * 0.6, 0.2, pan);
        const m = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.045, release: 0.02 }, harmonicity: 3.1 + R() * 0.4, modulationIndex: 12, resonance: 2400 + R() * 600, octaves: 1.2 }).connect(out);
        m.triggerAttackRelease(160 + R() * 30, 0.03, t, 0.5 + R() * 0.3);
      },
      /** air rushing past: filtered noise that sweeps. dir 1 = rising, -1 = falling. */
      whoosh(t, len = 0.6, level = 0.5, dir = 1, pan = 0) {
        const out = bus(0, 0.3, pan); const f = new Tone.Filter(dir > 0 ? 300 : 5000, 'bandpass'); f.Q.value = 0.9; const nz = new Tone.Noise('pink').connect(f); f.connect(out);
        f.frequency.setValueAtTime(dir > 0 ? 300 : 5000, t); f.frequency.exponentialRampToValueAtTime(dir > 0 ? 5200 : 280, t + len);
        out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(level * 0.9, t + len * 0.62); out.gain.linearRampToValueAtTime(0, t + len); nz.start(t).stop(t + len + 0.02);
      },
      /** tension rising to a hit at t1. */
      riser(t0, t1, level = 0.4) {
        const out = bus(0, 0.4); out.gain.setValueAtTime(0, t0); out.gain.exponentialRampToValueAtTime(Math.max(0.001, level * 0.5), t1); out.gain.linearRampToValueAtTime(0, t1 + 0.03);
        const o1 = new Tone.Oscillator(80, 'sawtooth'), f = new Tone.Filter(200, 'lowpass'); o1.connect(f); f.connect(out); o1.frequency.setValueAtTime(70, t0); o1.frequency.exponentialRampToValueAtTime(420, t1);
        f.frequency.setValueAtTime(200, t0); f.frequency.exponentialRampToValueAtTime(6000, t1); o1.start(t0).stop(t1 + 0.05);
        const nz = new Tone.Noise('white').connect(new Tone.Filter(4000, 'highpass').connect(new Tone.Gain(0.25).connect(out))); nz.start(t0).stop(t1 + 0.05);
      },
      /** deep hit under a title. */
      boom(t, level = 0.9) {
        const out = bus(level, 0.5); const m = new Tone.MembraneSynth({ pitchDecay: 0.12, octaves: 6, envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 0.4 } }).connect(out); m.triggerAttackRelease('E0', 1.2, t);
      },
      /** four-on-the-floor kick. */
      kick(t, level = 0.8) { const out = bus(level, 0.08); new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 4, envelope: { attack: 0.001, decay: 0.28, sustain: 0 } }).connect(out).triggerAttackRelease('C1', 0.2, t); },
      /** closed hat / shaker tick. */
      hat(t, level = 0.3, pan = 0.2) { const out = bus(level * 0.5, 0.1, pan); new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.03 + R() * 0.02, sustain: 0 } }).connect(new Tone.Filter(7000, 'highpass').connect(out)).triggerAttackRelease(0.03, t); },
      /** warm pad chord that swells: the glow when the sign is on. notes e.g. ['D3','A3','F4']. */
      chord(t, notes, len = 3, level = 0.5) {
        const out = bus(level * 0.22, 0.6); const f = new Tone.Filter(900, 'lowpass').connect(out); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2400, t + len * 0.5);
        const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 22 }, envelope: { attack: 0.25, decay: 0.4, sustain: 0.8, release: 1.2 } }).connect(f); s.triggerAttackRelease(notes, Math.max(0.2, len - 1.2), t);
      },
      /** bright bell: a letter lighting, a ticket landing. */
      ping(t, note = 'A5', level = 0.4, pan = 0) {
        const out = bus(level * 0.5, 0.5, pan); new Tone.FMSynth({ harmonicity: 3.01, modulationIndex: 6, envelope: { attack: 0.001, decay: 0.5, sustain: 0, release: 0.3 }, modulationEnvelope: { attack: 0.001, decay: 0.2, sustain: 0 } }).connect(out).triggerAttackRelease(note, 0.3, t);
      },
      /** bass note, for a groove. */
      bass(t, note = 'D1', len = 0.25, level = 0.6) { const out = bus(level * 0.6, 0.05); new Tone.MonoSynth({ oscillator: { type: 'square' }, filter: { Q: 2, type: 'lowpass' }, envelope: { attack: 0.005, decay: 0.2, sustain: 0.4, release: 0.08 }, filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.2, baseFrequency: 90, octaves: 2.6 } }).connect(out).triggerAttackRelease(note, len, t); },
      /** short paper or card tap: something light landing. */
      tap(t, level = 0.4, pan = 0) { const out = bus(level * 0.5, 0.15, pan); new Tone.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0 } }).connect(new Tone.Filter(900 + R() * 900, 'bandpass').connect(out)).triggerAttackRelease(0.04, t); },
      /** night air: a quiet bed so silence is never digital zero. */
      air(t0, t1, level = 0.3) { const out = bus(0, 0); out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(level * 0.06, t0 + 0.3); out.gain.setValueAtTime(level * 0.06, Math.max(t0 + 0.3, t1 - 0.3)); out.gain.linearRampToValueAtTime(0, t1); new Tone.Noise('brown').connect(new Tone.Filter(500, 'lowpass').connect(out)).start(t0).stop(t1 + 0.05); },
    };
    build(kit, Tone);
  }, duration, 2, 48000);
  return toWavBase64(buf.get());
}

export function toWavBase64(b) {
  const n = b.length, ch = b.numberOfChannels, sr = b.sampleRate, v = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const d = [...Array(ch)].map((_, c) => b.getChannelData(c));
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, d[c][i])) * 32767, true);
  let s = ''; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
}
