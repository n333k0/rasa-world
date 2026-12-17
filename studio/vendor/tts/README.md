# On-device text to speech

The free natural voice: Kokoro (82M parameters), running in the browser.

- `kokoro.web.js`: kokoro-js 1.2.1 (Apache-2.0), from npm. It bundles @huggingface/transformers 3.5.1 and phonemizer.
- The ONNX Runtime files are shared with `../stt/`, because both use the same onnxruntime-web build.
- Model: onnx-community/Kokoro-82M-v1.0-ONNX (Apache-2.0), quantized (q8, about 90 MB). It's downloaded from Hugging Face the first time and then cached by the browser.
