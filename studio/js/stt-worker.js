// Speech to text on this device, for browsers whose own speech service is missing or blocked (Brave, Firefox,
// Safari without Siri). Whisper runs here in a worker, so the page stays smooth; the audio never leaves the device.
// Whisper base (downloaded once from Hugging Face, then cached) hears much better than tiny; tiny ships with Studio as the fallback.
import { pipeline, env } from '../vendor/stt/transformers.min.js';

const base = new URL('../vendor/stt/', import.meta.url).href;
env.allowRemoteModels = true; env.allowLocalModels = true; env.localModelPath = base + 'models/';
env.backends.onnx.wasm.wasmPaths = base;

let loading = null;
const got = {};
const mk = id => pipeline('automatic-speech-recognition', id, {
  dtype: 'q8', device: 'wasm',
  progress_callback: p => { if (p.status !== 'progress' || !/\.onnx$/.test(p.file || '')) return; got[p.file] = [p.loaded, p.total]; const v = Object.values(got); postMessage({ type: 'progress', value: v.reduce((a, x) => a + x[0], 0) / Math.max(1, v.reduce((a, x) => a + x[1], 0)) }); },
});
const load = () => loading || (loading = mk('onnx-community/whisper-base.en').catch(() => { for (const k in got) delete got[k]; return mk('whisper-tiny.en'); }).then(p => { postMessage({ type: 'ready' }); return p; }).catch(e => { loading = null; throw e; }));

self.onmessage = async e => {
  const m = e.data;
  try {
    const asr = await load();
    if (m.type !== 'run') return;
    const out = await asr(m.audio, m.audio.length > 16000 * 29 ? { chunk_length_s: 30, stride_length_s: 5 } : {});
    postMessage({ type: 'text', id: m.id, text: (out.text || '').trim() });
  } catch (err) { postMessage({ type: m.type === 'run' ? 'fail' : 'error', id: m.id, message: String(err?.message || err) }); }
};
