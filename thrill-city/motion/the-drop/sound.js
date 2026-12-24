// Sound for "The drop", built from the film's own hit list with the shared Thrill City kit.
// The wheel roar and the wind read the same speed profile as the picture, so they rise and die with the train.
import { score } from '../shared/sound.js';

export function makeSound(K, T, CLACKS) {
  return () => score(T.duration, (k) => {
    const Tone = k.Tone, vAt = (t) => K.vOf(t) / K.vMax;
    k.air(0, T.duration, 0.9);                                                  // night air, the whole way
    CLACKS.forEach((t, i) => k.clack(Math.max(0.015, t), 0.34 + 0.08 * ((i * 7) % 3) / 2, i % 2 ? 0.28 : -0.28));   // chain lift, left right left
    { const out = k.bus(0, 0.1), n = new Tone.Noise('brown'), f = new Tone.Filter(160, 'lowpass'); n.connect(f); f.connect(out);   // chain motor under the clacks
      out.gain.setValueAtTime(0.0001, 0); out.gain.linearRampToValueAtTime(0.6, 0.15); out.gain.setValueAtTime(0.6, 2.35); out.gain.linearRampToValueAtTime(0.0001, T.hang0); n.start(0).stop(T.hang0 + 0.05); }
    k.riser(1.5, T.hang0, 0.6);                                                  // tension into the crest
    { const out = k.bus(0, 0.35), o = new Tone.Oscillator(90, 'sawtooth'), f = new Tone.Filter(300, 'lowpass'); o.connect(f); f.connect(out);       // the kit's riser, doubled so it is there
      out.gain.setValueAtTime(0.0001, 1.5); out.gain.exponentialRampToValueAtTime(0.2, T.hang0 - 0.02); out.gain.linearRampToValueAtTime(0.0001, T.hang0 + 0.04);
      o.frequency.setValueAtTime(90, 1.5); o.frequency.exponentialRampToValueAtTime(360, T.hang0); f.frequency.setValueAtTime(300, 1.5); f.frequency.exponentialRampToValueAtTime(4200, T.hang0); o.start(1.5).stop(T.hang0 + 0.06); }
    // the hang: almost nothing, one small tick of metal settling
    k.tap(T.hang0 + 0.27, 0.12, 0.2);
    // the drop: one long rush, plus the wheels and the wind following the train's speed
    k.whoosh(T.hang1, T.brake0 - T.hang1 + 0.2, 0.95, 1);
    { const roar = k.bus(0, 0.12), rn = new Tone.Noise('brown'), rf = new Tone.Filter(220, 'lowpass'); rn.connect(rf); rf.connect(roar);
      const wind = k.bus(0, 0.2), wn = new Tone.Noise('pink'), wf = new Tone.Filter(1400, 'bandpass'); wf.Q.value = 0.6; wn.connect(wf); wf.connect(wind);
      roar.gain.setValueAtTime(0.0001, T.hang1); wind.gain.setValueAtTime(0.0001, T.hang1);
      for (let t = T.hang1; t <= T.brake1 + 0.001; t += 1 / 30) { const v = vAt(t);
        roar.gain.linearRampToValueAtTime(0.0001 + 1.5 * Math.pow(v, 1.3), t + 1 / 30); wind.gain.linearRampToValueAtTime(0.0001 + 0.9 * v * v, t + 1 / 30);
        rf.frequency.linearRampToValueAtTime(180 + 900 * v, t + 1 / 30); wf.frequency.linearRampToValueAtTime(700 + 2400 * v, t + 1 / 30); }
      rn.start(T.hang1).stop(T.brake1 + 0.1); wn.start(T.hang1).stop(T.brake1 + 0.1); }
    T.rings.forEach((t, i) => { const len = 0.34 - i * 0.05; k.whoosh(t - len * 0.62, len, 0.9 + i * 0.08, -1, [-0.35, 0.35, 0][i]); k.ping(t, ['E5', 'A5', 'C6'][i], 0.24, [-0.3, 0.3, 0][i]); });   // one short rush per ring
    // the brake: steel on steel. Two squealing tones that fall as the train slows, grit on top, then the air valve.
    { const t0 = T.brake0, t1 = T.brake1, out = k.bus(0, 0.3);
      out.gain.setValueAtTime(0.0001, t0); out.gain.linearRampToValueAtTime(0.5, t0 + 0.03);
      for (let t = t0 + 0.03; t <= t1; t += 1 / 30) out.gain.linearRampToValueAtTime(0.0001 + 0.5 * Math.pow(Math.max(0, vAt(t) / vAt(t0)), 0.45), t + 1 / 30);
      out.gain.linearRampToValueAtTime(0.0001, t1 + 0.05);
      const bp = new Tone.Filter(2600, 'bandpass'); bp.Q.value = 2.2; bp.connect(out);
      [[2350, 1280, 'sawtooth', 0.5], [3120, 1730, 'square', 0.28], [4710, 2500, 'sawtooth', 0.16]].forEach(([f0, f1, type, g], i) => {
        const o = new Tone.Oscillator(f0, type), og = new Tone.Gain(g); o.connect(og); og.connect(bp);
        o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t1);
        const lfo = new Tone.LFO(31 + i * 9, -18, 18); lfo.connect(o.detune); lfo.start(t0).stop(t1 + 0.1); o.start(t0).stop(t1 + 0.1); });
      bp.frequency.setValueAtTime(3000, t0); bp.frequency.exponentialRampToValueAtTime(1700, t1);
      const grit = new Tone.Noise('white'), gf = new Tone.Filter(5200, 'highpass'), gg = new Tone.Gain(0.35); grit.connect(gf); gf.connect(gg); gg.connect(out); grit.start(t0).stop(t1 + 0.1);
      const air = k.bus(0, 0.25), an = new Tone.Noise('white'), af = new Tone.Filter(3800, 'highpass'); an.connect(af); af.connect(air);                       // the valve letting go
      air.gain.setValueAtTime(0.0001, t1); air.gain.linearRampToValueAtTime(0.2, t1 + 0.015); air.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.42); an.start(t1).stop(t1 + 0.45); }
    k.thunk(T.brake0, 0.55);                                                      // the brake fins grab
    k.boom(T.brake1, 0.7);                                                       // stopped, in front of the sign
    k.hum(T.brake0 - 0.5, T.duration, 0.8, 0.5);                                  // the sign
    k.chord(T.words - 0.15, ['D3', 'A3', 'F4', 'C5'], T.duration - T.words + 0.15, 0.85);   // warm, under the words
    k.tap(T.words + 0.12, 0.3);
  }, { seed: 31 });
}
