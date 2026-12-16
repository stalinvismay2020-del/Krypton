# KRYPTON V1

Android-first personal AI assistant.

**Founder:** Stalinvismay  
**Application:** Expo + React Native + TypeScript  
**Backend:** Private server API (provider key stays server-side)

## Project status

This repository was empty when implementation began. This commit establishes the Android app and a minimal OpenAI-compatible backend starter. It is a scaffold, not a tested APK or production deployment.

## Requirements

- Node.js 24+
- Android Studio + Android SDK for local native builds, or an EAS Build account for cloud builds
- An AI provider API key stored only as a backend environment secret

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

## Backend setup

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Set `AI_API_KEY` and, if needed, `AI_BASE_URL` and `AI_MODEL` in the backend environment. Never put provider keys in the Android app or in an `EXPO_PUBLIC_*` variable.

Set `EXPO_PUBLIC_KRYPTON_API_URL` to the backend's HTTPS URL before building the app.

## Current scope

- Chat UI and conversation state for the current app session
- Backend chat endpoint using an OpenAI-compatible provider
- Health endpoint
- No account system, persistent cloud memory, voice recognition, image generation, or APK release yet

## Voice architecture

See [docs/VOICE_STACK.md](docs/VOICE_STACK.md) for the evaluation of all supplied voice repositories and the planned architecture. The first voice engine is planned around Pipecat; sherpa-onnx is the candidate for optional offline Android speech. See [backend/voice/README.md](backend/voice/README.md) for the Pipecat integration setup.

**Voice status:** architecture and integration scaffold committed; no live voice session, offline speech module, deployment, or APK has been tested yet.
