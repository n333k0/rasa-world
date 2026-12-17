# Free voice (Kokoro)

- `kokoro.web.js`: kokoro-js 1.2.1 (Apache-2.0), patched so the voice files and the model load from this folder first.
- `models/onnx-community/Kokoro-82M-v1.0-ONNX/`: Kokoro-82M v1.0, 8-bit ONNX (Apache-2.0), from Hugging Face.
- `voices/`: the six voices Studio offers (Bella, Nicole, Heart, Sky, Emma, Michael).

Served from the same site so a browser shield or network filter can't block the download. Hugging Face is the fallback.
