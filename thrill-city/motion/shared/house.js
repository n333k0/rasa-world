// Thrill City house kit: a club groove for the films, built on the shared sound kit (sound.js).
// Tempo and tonal centre are measured from the 2025 Thrill City reel on the RASA event page (brand/video/reel-2025.mp4):
// 124 beats a minute, the note C on top of everything, F and A under it. The reel's own track is not ours to reuse, so this
// is a new groove written in code at that tempo and centre: four on the floor, off-beat hats and bass, claps on 2 and 4, stabs.
//
//   import { score } from '../shared/sound.js';
//   import { B, beat, groove, clap, stab, roll, drop } from '../shared/house.js';
//   window.studio.wav = () => score(duration, (k) => {
//     groove(k, { from: beat(0), to: beat(32), breaks: [[beat(12), beat(16)]] });   // the kick and bass stop in a break
//     roll(k, beat(14), beat(16));                                                  // snare roll into the drop
//     drop(k, beat(16));                                                            // the hit when everything comes back
//   }, { seed: 124, wet: 0.16 });
//
// Cut pictures on beat(n): at 30 frames a second a beat is 14.52 frames, so use Math.round(beat(n) * 30) for a frame.
export const BPM = 124, B = 60 / BPM, beat = (n) => n * B;
const ROOTS = ['C1', 'C1', 'C1', 'C1', 'C1', 'C1', 'C1', 'C1', 'F1', 'F1', 'F1', 'F1', 'A0', 'A0', 'G0', 'G0'];   // one root per beat, four bars
const STABS = [['C3', 'E3', 'G3', 'B3'], ['C3', 'E3', 'G3', 'B3'], ['F3', 'A3', 'C4', 'E4'], ['A2', 'C3', 'E3', 'G3']];   // one chord per bar

/** Hand clap: three fast noise bursts and a tail. */
export function clap(k, t, level = 0.5, pan = 0) {
  const Tone = k.Tone, out = k.bus(level * 0.55, 0.22, pan), f = new Tone.Filter(1500, 'bandpass'); f.Q.value = 1.1; f.connect(out);
  [0, 0.011, 0.023].forEach((d, i) => new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: i === 2 ? 0.16 : 0.012, sustain: 0 } }).connect(f).triggerAttackRelease(i === 2 ? 0.14 : 0.01, t + d));
}
/** Short organ-like chord stab, the classic house answer on the off beat. */
export function stab(k, t, notes = STABS[0], level = 0.5, len = 0.16) {
  const Tone = k.Tone, out = k.bus(level * 0.2, 0.35), f = new Tone.Filter(2600, 'lowpass'); f.connect(out);
  new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sawtooth' }, envelope: { attack: 0.004, decay: 0.12, sustain: 0.25, release: 0.12 } }).connect(f).triggerAttackRelease(notes, len, t);
}
/** Snare roll that speeds up and gets louder from t0 to t1: the build before a drop. */
export function roll(k, t0, t1, level = 0.5) {
  const Tone = k.Tone, out = k.bus(level * 0.5, 0.18), f = new Tone.Filter(1900, 'bandpass'); f.Q.value = 0.7; f.connect(out);
  for (let t = t0, i = 0; t < t1 - 0.02; i++) { const p = (t - t0) / (t1 - t0);
    new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0 } }).connect(f).triggerAttackRelease(0.04, t, 0.35 + 0.65 * p);
    t += p < 0.5 ? B / 2 : p < 0.8 ? B / 4 : B / 8; }
}
/** The drop: a low boom, a crash of noise and a downward sweep. Put the first kick of the groove on the same time. */
export function drop(k, t, level = 0.9) {
  const Tone = k.Tone; k.boom(t, level);
  const out = k.bus(0, 0.4), n = new Tone.Noise('white'), f = new Tone.Filter(9000, 'lowpass'); n.connect(f); f.connect(out);
  out.gain.setValueAtTime(level * 0.32, t); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); f.frequency.setValueAtTime(9000, t); f.frequency.exponentialRampToValueAtTime(700, t + 1.6); n.start(t).stop(t + 1.7);
}
/** The groove from o.from to o.to (seconds, both on beats). o.breaks: [[t0, t1], ...] where kick, clap and bass stop and only the tops run.
 *  Levels: o.kick 0.9, o.hat 0.7, o.clap 0.5, o.bass 0.8, o.stab 0.7 (0 turns a part off). o.bar0: which beat of the four-bar loop it starts on. */
export function groove(k, o = {}) {
  const t0 = o.from ?? 0, t1 = o.to, breaks = o.breaks ?? [], lv = (v, d) => v ?? d;
  const out = (t) => breaks.some(([a, b]) => t >= a - 1e-4 && t < b - 1e-4);
  for (let n = 0, t = t0; t < t1 - 1e-4; n++, t = t0 + n * B) {
    const i = n + (o.bar0 ?? 0), brk = out(t), hat = lv(o.hat, 0.7) * (brk ? 1.5 : 1);
    if (!brk && lv(o.kick, 0.9)) k.kick(t, lv(o.kick, 0.9));
    if (hat) { k.hat(t + B / 2, hat, 0.18); k.hat(t + B / 4, hat * 0.3, -0.25); k.hat(t + B * 0.75, hat * 0.36, -0.25); }
    if (!brk && i % 2 === 1 && lv(o.clap, 0.5)) clap(k, t, lv(o.clap, 0.5));
    if (!brk && lv(o.bass, 0.8)) k.bass(t + B / 2, ROOTS[i % 16], B * 0.42, lv(o.bass, 0.8));
    if (lv(o.stab, 0.7) && (i % 4 === 1 || i % 4 === 2)) stab(k, t + (i % 4 === 1 ? B / 2 : B * 0.75), STABS[Math.floor(i / 4) % 4], lv(o.stab, 0.7));
  }
}
