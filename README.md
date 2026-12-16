# KRYPTON V1

Android-first personal AI assistant.

**Founder:** Stalinvismay  
**Application:** Expo + React Native + TypeScript  
**Main AI:** Google Gemini 4 Hydrogen  
**Live voice:** Pipecat + Gemini Live  
**Offline speech candidate:** sherpa-onnx for Android

## Project status

The Android chat scaffold, Gemini chat-provider integration, Pipecat Gemini Live pipeline, and protected Small WebRTC signaling routes are committed. This is still a development scaffold: dependencies have not been installed, automated tests have not been run, services have not been deployed, and no APK has been built or device-tested.

## Requirements
- Node.js 24+
- Python 3.11+ and uv for the voice service
- Android SDK / native Android build environment for a device build
- Gemini API key stored only as a backend secret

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
Set GEMINI_API_KEY in the backend environment. The default text model is gemini-4-hydrogen. Keep provider keys out of the Android app and all EXPO_PUBLIC_* variables.

Set EXPO_PUBLIC_KRYPTON_API_URL to the backend's HTTPS URL before building the app.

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
- Node API connected to Gemini using the Google GenAI SDK
- Pipecat Gemini Live pipeline and protected signaling server
- Offline sherpa-onnx integration plan
- No account system, short-lived voice-token broker, native Android voice bridge, persistent cloud memory, offline speech module, public deployment, or APK release yet

## Security before public launch
The APIs need real user authentication, per-user quotas, usage limits, origin restrictions and monitoring before public exposure. The shared voice bearer token is not production authentication and must never be shipped in the app. Keep all provider credentials in the backend host's secret manager.
