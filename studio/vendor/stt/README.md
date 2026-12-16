# On-device speech to text

Served with Studio so the microphone works in browsers without a speech service (Brave, Firefox, Safari without Siri).

- `transformers.min.js`: @huggingface/transformers 3.8.1 (Apache-2.0), from npm.
- `ort-wasm-simd-threaded.jsep.*`: ONNX Runtime Web (MIT), shipped with that package.
- `models/whisper-tiny.en/`: onnx-community/whisper-tiny.en from Hugging Face, quantized; OpenAI Whisper (MIT).
