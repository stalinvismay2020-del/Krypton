# KRYPTON voice and multimodal architecture

## Decisions

- **Main AI:** Google Gemini 4 Hydrogen (`gemini-4-hydrogen`) for text chat and general reasoning.
- **Live voice:** Pipecat with Gemini Live (`models/gemini-4-live`) for real-time audio conversations.
- **Android client:** Pipecat's native Android Kotlin SDK with Small WebRTC transport, wrapped for the existing Expo app in a custom native module.
- **Offline speech:** sherpa-onnx is the candidate for local Android speech-to-text. It does not run Gemini locally; AI reasoning still needs internet.

Do not install every framework into one runtime. Several repositories are competing orchestration platforms or alternative transports. Combining them would duplicate session management, audio routing, turn detection, and provider adapters.

## Runtime architecture

```text
KRYPTON Android (Expo / React Native)
  ├─ Text chat ───────────────> KRYPTON Node API ──> Gemini 4 Hydrogen
  ├─ Live microphone/audio ───> Native Pipecat Android SDK
  │                             └─ Small WebRTC ──> Pipecat Python agent ──> Gemini Live
  └─ Optional offline speech ─> sherpa-onnx Kotlin module

KRYPTON backend
  ├─ Node chat API (Gemini API key on server)
  ├─ Python Pipecat voice agent (Gemini Live key on server)
  ├─ Protected /api/offer signaling routes (private bearer token for development only)
  ├─ Production account auth + short-lived voice-token broker (not implemented)
  └─ Optional authenticated web-search/tool adapters (future)
```

## Repository evaluation and intended use

| Repository | KRYPTON decision | Reason |
|---|---|---|
| [Pipecat](https://github.com/pipecat-ai/pipecat) | **Primary voice-agent framework** | Modular real-time audio pipelines, Gemini Live integration, and native Android client SDK. |
| [LiveKit Agents](https://github.com/livekit/agents) | Alternative, not installed beside Pipecat initially | Strong WebRTC room infrastructure; reconsider if group rooms, video, or LiveKit's SFU become a real requirement. |
| [Vocode](https://github.com/vocodedev/vocode-core) | Reference only | Overlaps with Pipecat. |
| [Bolna](https://github.com/bolna-ai/bolna) | Reference only | Full orchestration platform; overlaps with Pipecat. |
| [Oxylabs Web API MCP](https://github.com/oxylabs/web-api-mcp) | Optional web-search connector | Requires a valid Oxylabs API key and may incur usage costs. |
| [SpeechBrain](https://github.com/speechbrain/speechbrain) | Research / future evaluation | Useful for advanced speech tasks and model experimentation; not needed for the first voice release. |
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | **Offline Android speech candidate** | Supports local ASR, TTS, VAD and Android/Kotlin. Must benchmark model size, memory and latency on the actual phone. |
| [Dograh](https://github.com/dograh-hq/dograh) | Optional workflow-builder evaluation | A separate self-hostable platform, not a library to embed into the core app. |
| [Whisper Streaming](https://github.com/ufal/whisper_streaming) | Legacy reference only | The project maintainers point to SimulStreaming as its successor. |
| [SimulStreaming](https://github.com/ufal/SimulStreaming) | Research / optional server-side transcription | Evaluate only if the chosen live speech path needs a separate streaming transcription service. |
| [Agora Conversational AI Agent Creator](https://github.com/AgoraIO-Community/Agora-Conversational-AI-Agent-Creator) | Alternative RTC/agent platform | Do not combine with LiveKit and Pipecat for the first release. |
| [Agora Agents Python SDK](https://github.com/AgoraIO/agora-agents-python) | Alternative to Pipecat if Agora is selected | Separate agent stack; choose only if Agora RTC is a deliberate infrastructure decision. |

## Live voice pipeline

1. The Android app must obtain a short-lived, per-user voice token from an authenticated KRYPTON backend.
2. The native Pipecat Android client connects using Small WebRTC and sends the token as an authorization header.
3. Pipecat's Python service runs Gemini Live with streaming audio input and output.
4. Gemini Live handles speech understanding, turn-taking and spoken responses.
5. The app can show transcript/events and provide connect, disconnect and mute controls.

The current Python service now contains protected `POST /api/offer` and `PATCH /api/offer` routes using Pipecat's `SmallWebRTCRequestHandler`. For private development these routes require a server-side bearer token of at least 32 characters. This is not production authentication and must not be embedded in the APK. The app's account-authentication and short-lived token-broker flow is still missing.

This first voice path uses Gemini Live's integrated speech-to-speech service; separate Deepgram STT and Cartesia TTS keys are not required for this specific path.

## Offline speech pipeline

1. The user downloads a compatible sherpa-onnx model from the app's trusted model-delivery source.
2. Android Kotlin runs local speech recognition on-device.
3. The app can use the transcript as text input to the existing online Gemini chat API.
4. If there is no internet, local transcription may still work, but Gemini cannot generate an online answer.

## Implementation sequence

### Committed
- Gemini text-provider integration in the Node backend.
- Pipecat Gemini Live pipeline function in Python.
- Protected Small WebRTC offer and ICE signaling routes.
- Private environment templates without real credentials.
- sherpa-onnx Android integration notes.

### Remaining
- Install dependencies and run automated checks.
- Add account authentication and a short-lived per-user voice-token broker.
- Add the Pipecat Android SDK to the Expo native Android project through a custom native module.
- Add mic permission, voice controls, connection lifecycle and error handling.
- Integrate sherpa-onnx Kotlin APIs and benchmark a model on the target phone.
- Add per-user quotas, session limits and monitoring before public deployment.
- Deploy the Node and Python services and test on a real Android device.

## Important constraints

- A Gemini API key is required for both chat and live voice. Keep it in backend/voice-host secrets, never in the APK.
- Pipecat's self-hosted Small WebRTC transport avoids a third-party RTC account, but the voice server still needs compute, network reachability and a signaling endpoint.
- Hosted voice is not guaranteed to be free; Gemini API usage and server hosting may incur charges.
- Offline speech models consume storage, RAM and battery. Test on actual Android hardware before choosing a default model.
- This architecture is not yet a production deployment or tested APK. The Android voice bridge, token broker, sherpa-onnx module and device testing remain unfinished.
