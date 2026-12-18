// The free natural voice: Kokoro runs here, in a worker, so the page stays smooth. Nothing leaves the device;
// the model (about 90 MB) ships with Studio, on the same site (so no browser shield or network filter can block it),
// and is cached by the browser after the first time. Hugging Face is only the fallback.
import { KokoroTTS, env } from '../vendor/tts/kokoro.web.js?v=25';
env.wasmPaths = new URL('../vendor/stt/', import.meta.url).href;
const tf = env.tf; tf.allowLocalModels = true; tf.allowRemoteModels = true;
tf.localModelPath = new URL('../vendor/tts/models/', import.meta.url).href; tf.voicesUrl = new URL('../vendor/tts/voices/', import.meta.url).href;

let loading = null, queue = Promise.resolve();
const got = {};
const load = () => loading || (loading = KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
  dtype: 'q8', device: 'wasm',
  progress_callback: p => { if (p.status !== 'progress' || !/\.onnx$/.test(p.file || '')) return; got[p.file] = [p.loaded, p.total]; const v = Object.values(got); postMessage({ type: 'progress', value: v.reduce((a, x) => a + x[0], 0) / Math.max(1, v.reduce((a, x) => a + x[1], 0)) }); },
}).then(t => { postMessage({ type: 'ready' }); return t; }).catch(e => { loading = null; throw e; }));

self.onmessage = e => {
  const m = e.data;
  // one sentence at a time, in order
  queue = queue.then(async () => {
    try {
      const tts = await load(); if (m.type !== 'say') return;
      const out = await tts.generate(m.text, { voice: m.voice || 'af_bella', speed: m.speed || 1 });
      const a = out.audio; postMessage({ type: 'audio', id: m.id, audio: a, rate: out.sampling_rate }, [a.buffer]);
    } catch (err) { postMessage({ type: m.type === 'say' ? 'fail' : 'error', id: m.id, message: String(err?.message || err) }); }
  });
};
