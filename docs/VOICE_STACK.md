# KRYPTON voice and multimodal architecture

## Decision

KRYPTON remains an Android app with its own backend. The first real-time voice engine will be **Pipecat**. The Android app will connect to a server-side Pipecat agent using Pipecat's supported React Native client SDK and RTVI protocol. Provider credentials stay on the server.

Do not install every framework into one runtime. Several repositories are competing orchestration platforms or alternative transports. Combining them would duplicate session management, audio routing, turn detection, and provider adapters.

## Runtime architecture

```text
KRYPTON Android (Expo / React Native)
  ├─ Text chat ───────────────> KRYPTON API
  ├─ Live microphone/audio ───> Pipecat client SDK (RTVI)
  └─ Optional offline speech ─> sherpa-onnx Android/Kotlin module

KRYPTON backend
  ├─ Existing chat API (provider key on server)
  ├─ Pipecat voice-agent service
  │    ├─ VAD / turn detection
  │    ├─ Streaming speech recognition
  │    ├─ LLM reasoning + tool routing
  │    └─ Streaming speech synthesis
  ├─ Auth, rate limits, session authorization (required before public launch)
  └─ Optional web-search MCP adapter
```

## Repository evaluation and intended use

| Repository | KRYPTON decision | Reason |
|---|---|---|
| [Pipecat](https://github.com/pipecat-ai/pipecat) | **Primary voice-agent framework** | Modular real-time audio pipelines, multiple providers, RTVI and React Native client SDKs. |
| [LiveKit Agents](https://github.com/livekit/agents) | Alternative, not installed beside Pipecat initially | Strong WebRTC room infrastructure and native Android support. Reconsider if KRYPTON needs group rooms, video, or LiveKit's managed/self-hosted SFU. |
| [Vocode](https://github.com/vocodedev/vocode-core) | Reference only | Overlaps with Pipecat and is described by the user as lightly maintained. Avoid making it a core dependency. |
| [Bolna](https://github.com/bolna-ai/bolna) | Reference only | Full orchestration platform; overlaps with Pipecat and its repository requests maintainers. |
| [Oxylabs Web API MCP](https://github.com/oxylabs/web-api-mcp) | Optional web-search connector | Requires an Oxylabs key and has usage cost. Never expose its privileged endpoint publicly without authentication and spend limits. |
| [SpeechBrain](https://github.com/speechbrain/speechbrain) | Research / future evaluation | Useful for advanced speech tasks and model experimentation; not needed for the first mobile voice release. |
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | **Offline Android speech module candidate** | Supports Android/Kotlin and local ASR, TTS, VAD and related tasks. Must benchmark model size, memory and latency on target phones before enabling by default. |
| [Dograh](https://github.com/dograh-hq/dograh) | Optional workflow-builder evaluation | A separate self-hostable platform with a visual workflow builder; not a library to embed into the core app. |
| [Whisper Streaming](https://github.com/ufal/whisper_streaming) | Legacy reference only | Its maintainers say it is being superseded by SimulStreaming. |
| [SimulStreaming](https://github.com/ufal/SimulStreaming) | Research / optional server-side transcription | Evaluate only if Pipecat's available STT providers do not meet latency or language needs. |
| [Agora Conversational AI Agent Creator](https://github.com/AgoraIO-Community/Agora-Conversational-AI-Agent-Creator) | Alternative transport/agent platform | Do not combine with LiveKit and Pipecat for the first release. |
| [Agora Agents Python SDK](https://github.com/AgoraIO/agora-agents-python) | Alternative to Pipecat if Agora is selected | Provides a separate agent stack; choose it only if Agora RTC is a deliberate infrastructure decision. |

## Voice pipeline

1. Android requests a short-lived, authorized voice-session connection from the KRYPTON backend.
2. The Pipecat client establishes the real-time audio connection.
3. Voice activity detection detects speech boundaries.
4. Streaming STT produces text.
5. The KRYPTON agent sends the transcript and conversation context to the selected LLM.
6. Tool routing can request approved services such as web search.
7. TTS streams the answer back to Android.
8. The app shows the transcript and plays the response; the user can interrupt or end the session.

## Build sequence

### V1.1 — text and backend hardening
- Keep the existing chat UI and API.
- Add server authentication, per-user quotas and request validation before public deployment.
- Choose the LLM/STT/TTS providers and store their credentials only as server secrets.

### V1.2 — real-time voice
- Generate the official Pipecat quickstart with the Pipecat CLI.
- Add the voice service as a separate Python service.
- Use Pipecat's React Native client SDK and RTVI; do not attempt to run the Python voice server inside Android.
- Add microphone permission, connect/disconnect, mute, interruption, transcript and speaking-state UI.

### V1.3 — offline speech
- Integrate sherpa-onnx through its Android/Kotlin APIs using a native module.
- Download only a suitable model after measuring app size and phone performance.
- Keep online LLM reasoning separate; offline ASR/TTS does not make the full AI work offline.

### V1.4 — web tools and multimodal
- Add authenticated MCP/tool adapters with allowlists, timeouts and usage caps.
- Add image/video inputs and generation as separate, permissioned capabilities.
- Evaluate Dograh, LiveKit or Agora only when a concrete product requirement justifies another platform.

## Important constraints

- Pipecat's official quickstart uses separate STT, LLM and TTS provider credentials. Its hosted deployment guide requires billing setup or a trial code; do not assume voice hosting is free.
- Oxylabs requires a paid/valid API key; web search is not automatically free.
- Offline speech models consume storage, RAM and battery. Test on actual Android hardware.
- Do not ship a public backend without authentication and per-user quotas.
- This document is an architecture and integration plan, not evidence that voice calling, offline recognition, web search or an APK has already been built or tested.
