// node gen.mjs <part> <of>: records the tour lines (lines.json) as mp3 in studio/vendor/tts/tour/<hash>.mp3
import { KokoroTTS } from 'kokoro-js';
import { env } from '@huggingface/transformers';
import fs from 'fs'; import { execFileSync } from 'child_process';
env.allowRemoteModels = false; env.localModelPath = '/home/user/rasa-world/studio/vendor/tts/models/';
const OUT = '/home/user/rasa-world/studio/vendor/tts/tour/'; fs.mkdirSync(OUT, { recursive: true });
const [part, of] = [+(process.argv[2] || 0), +(process.argv[3] || 1)];
// the same hash the browser uses (FNV-1a over UTF-16 code units)
export const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
// how it should sound (the words on screen stay as they are)
const spoken = s => s.replace(/⌘\s*\+\s*scroll/g, 'command and scroll').replace(/⌘K/g, 'Command K').replace(/⌘J/g, 'Command J').replace(/RASA/g, 'Rasa')
  .replace(/×/g, 'the cross').replace(/\bv2\b/g, 'version two').replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+·\s+/g, ', ');
const lines = JSON.parse(fs.readFileSync(process.env.LINES || 'tools/studio/lines.json', 'utf8'));
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
let n = 0;
for (let i = part; i < lines.length; i += of) {
  const L = lines[i], h = hash(L), mp3 = OUT + h + '.mp3'; if (fs.existsSync(mp3)) continue;
  const a = await tts.generate(spoken(L), { voice: 'af_bella', speed: 1.05 });
  const wav = `/tmp/${h}.wav`; await a.save(wav);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', '24000', '-b:a', '40k', mp3]); fs.unlinkSync(wav);
  fs.writeFileSync(OUT + h + '.json', JSON.stringify({ d: +(a.audio.length / a.sampling_rate).toFixed(2), t: L })); n++;
  if (n % 10 === 0) console.log(part, n);
}
console.log('done', part, n);
