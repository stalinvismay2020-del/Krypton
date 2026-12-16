# KRYPTON Pipecat voice service

This directory contains the Python voice pipeline and a protected Small WebRTC signaling API. It is separate from the Node chat API and Android app.

## Stack
- Pipecat for real-time audio pipeline orchestration.
- Gemini Live for streaming speech-to-speech conversation.
- Small WebRTC for audio transport and signaling.
- Pipecat's native Android Kotlin client SDK is the intended mobile transport.

## Local Python setup
Use Python 3.11+ and uv:
```bash
cd backend/voice
uv sync
cp .env.example .env
```
Set `GEMINI_API_KEY` and a random `KRYPTON_VOICE_ACCESS_TOKEN` (at least 32 characters) in the private `.env`. Never commit the real file or put either secret in an APK.

## Start the service
```bash
uv run uvicorn server:app --host 0.0.0.0 --port 8765
```
- `GET /health` reports whether required secrets are configured (it never returns them).
- `POST /api/offer` accepts a Small WebRTC offer and requires `Authorization: Bearer <token>`.
- `PATCH /api/offer` accepts ICE candidate updates and requires the same authorization header.

The signaling routes delegate to Pipecat's `SmallWebRTCRequestHandler`; the offer callback starts the existing `run_bot(connection)` pipeline in a background task. Active sessions are cancelled and peer connections are closed during service shutdown.

## Security boundary — important
The bearer token is a **private-development gate**, not a production user-authentication system. Do not expose this service publicly with one shared token, and never embed the token in the Android app: APK contents can be inspected. Before mobile/public release, implement account authentication in the app and a backend token broker that issues short-lived, per-user voice-session credentials; enforce quotas and session limits. The current app has no account-authentication/token-broker flow, so the native client cannot safely call these protected routes yet.

## Android client integration
The intended client is Pipecat's native Android SDK using Small WebRTC. The Android Gradle dependency documented by Pipecat is:
```kotlin
implementation("ai.pipecat:small-webrtc-transport:1.2.0")
```
The Android manifest must request `android.permission.RECORD_AUDIO`. The existing Expo app needs a custom native module exposing connect, disconnect, mute and voice-state events. That module, permission flow and safe short-lived token handoff are not implemented.

Official Android transport guide:
https://docs.pipecat.ai/api-reference/client/android/transports/small-webrtc

## Model settings
- Default live model: `models/gemini-4-live`
- Default voice: `Puck`
- Default language: `en-US`
Confirm model access for the Google AI Studio project before deployment. Provider usage may incur charges.

## Current status
The Python pipeline and protected signaling routes are committed but have not been installed, run, deployed or tested. There is no working phone voice session or APK yet.
