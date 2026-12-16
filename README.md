# KRYPTON V1

Android-first personal AI assistant.

**Founder:** Stalinvismay  
**Application:** Expo + React Native + TypeScript  
**Text AI primary:** NVIDIA NIM  
**Text AI fallback:** Google Gemini  
**Live voice:** Pipecat + Gemini Live  
**Offline speech candidate:** sherpa-onnx for Android

## Project status

The Android chat scaffold, dual-provider text API (NVIDIA primary with Gemini fallback), Pipecat Gemini Live pipeline, and protected Small WebRTC signaling routes are committed. This is still a development scaffold: dependencies have not been installed, automated tests have not been run, services have not been deployed, and no APK has been built or device-tested.

## Requirements
- Node.js 24+
- Python 3.11+ and uv for the voice service
- Android SDK / native Android build environment for a device build
- NVIDIA and/or Gemini API key stored only as backend secrets

## App setup
```bash
npm install
npx expo start
```
For a native Android development build:
```bash
npx expo prebuild --platform android
npx expo run:android
```

## Node backend setup
```bash
cd backend
npm install
cp .env.example .env
npm start
```
Set `NVIDIA_API_KEY` in the backend environment to enable NVIDIA NIM. The default model is `meta/llama-3.3-70b-instruct` and the default primary provider is NVIDIA. If NVIDIA is unavailable and `GEMINI_API_KEY` is configured, the backend tries Gemini as a fallback. Set `KRYPTON_PRIMARY_PROVIDER=gemini` to reverse the order.

NVIDIA NIM uses an OpenAI-compatible chat completions endpoint at `https://integrate.api.nvidia.com/v1/chat/completions`. Model access and free-tier quotas depend on the NVIDIA account and model availability; do not assume unlimited free usage.

Keep provider keys out of the Android app, GitHub source, and all `EXPO_PUBLIC_*` variables. Store them only in the backend host's private secret manager. Rotate any key that has been pasted into chat or committed publicly.

Set `EXPO_PUBLIC_KRYPTON_API_URL` to the backend's HTTPS URL before building the app.

## Public API integrations

The [public-apis directory](https://github.com/public-apis/public-apis) is a catalogue of third-party APIs, not a hosted API account or a single service. KRYPTON's first adapter is live weather through [OpenWeatherMap](https://openweathermap.org/api). The backend exposes:

- `GET /v1/tools` — lists available tool adapters and configuration status.
- `GET /v1/tools/weather?city=Bengaluru` — fetches current weather in metric units.
- Chat requests such as `What's the weather in Bengaluru?` automatically retrieve weather context when the key is configured.

Set `OPENWEATHER_API_KEY` in the backend host's private secret manager. Never put it in the Android app, an `EXPO_PUBLIC_*` variable, or GitHub source. OpenWeatherMap's standard self-service use is under ODbL and requires attribution; see its [licensing guide](https://openweathermap.org/guide). Free-tier quotas and current account eligibility must be checked in the provider dashboard. Weather responses are live third-party data and are not guaranteed.

Run backend unit tests with `npm test` from the `backend` directory.

## Preview backend deployment (Render)

A Render Blueprint is included at the repository root as `render.yaml`. It defines a free Node web service for development previews. In Render, create a Blueprint Instance from this repository and select the `feature/public-api-weather` branch while reviewing this pull request. Enter provider keys only in Render's private environment-variable settings when prompted.

The Render free web service is for testing, not production: it may spin down after 15 minutes without traffic and take about a minute to wake. Do not use it for a reliability-sensitive public launch. See [Render's free instance limitations](https://render.com/docs/free).

## Pipecat voice service
```bash
cd backend/voice
uv sync
cp .env.example .env
# Set GEMINI_API_KEY and a private KRYPTON_VOICE_ACCESS_TOKEN
uv run uvicorn server:app --host 0.0.0.0 --port 8765
```
The service has protected `POST /api/offer` and `PATCH /api/offer` signaling routes. Its bearer token is for private development only; never place it in the APK. See [backend/voice/README.md](backend/voice/README.md).

## Offline speech
See [android/sherpa-onnx/README.md](android/sherpa-onnx/README.md). The Kotlin bridge and model assets have not been added yet.

## Current scope
- Existing text chat UI and in-session conversation state
- Node API connected to NVIDIA NIM with Gemini fallback
- Pipecat Gemini Live pipeline and protected signaling server
- Offline sherpa-onnx integration plan
- No account system, short-lived voice-token broker, native Android voice bridge, persistent cloud memory, offline speech module, public deployment, or APK release yet

## Security before public launch
The APIs need real user authentication, per-user quotas, usage limits, origin restrictions and monitoring before public exposure. The shared voice bearer token is not production authentication and must never be shipped in the app. Keep all provider credentials in the backend host's secret manager.
