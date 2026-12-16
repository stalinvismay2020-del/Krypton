# KRYPTON offline speech module — sherpa-onnx

This is the planned native Android integration point for sherpa-onnx.

## Intended behaviour

- On-device speech-to-text when a compatible model is installed.
- Optional local voice activity detection.
- Optional offline text-to-speech in a later phase.
- Online Gemini remains responsible for AI reasoning and answers.

## Integration approach

1. Add sherpa-onnx using its maintained Android/Kotlin distribution and documented APIs.
2. Wrap model initialization and recognition in a small native Android module.
3. Expose only the required methods/events to the Expo application.
4. Request microphone permission explicitly and show a clear recording state.
5. Benchmark model download size, memory use, battery impact and transcription latency on the target phone before enabling it by default.

## Current status

Documentation only. No sherpa-onnx binaries, model files, Kotlin bridge, or Expo native module have been added or tested. Model files are intentionally not committed because they can be large and model choice depends on device performance and language requirements.

Upstream: https://github.com/k2-fsa/sherpa-onnx
Android examples: https://github.com/k2-fsa/sherpa-onnx/tree/master/android
