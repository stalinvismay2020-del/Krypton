# KRYPTON Pipecat voice service

This directory contains the Python voice-pipeline core. It is separate from the Node chat API and Android app.

## Stack
- Pipecat for real-time audio pipeline orchestration.
- Gemini Live for streaming speech-to-speech conversation.
- Small WebRTC for peer-to-peer audio transport.
- Pipecat's native Android Kotlin client SDK on the mobile side.

## Local Python setup
Use Python 3.11+ and uv:
```bash
cd backend/voice
uv sync
cp .env.example .env
# Set GEMINI_API_KEY in the private .env file
```
The dependency manifest is pyproject.toml. Never commit the real .env.

## Pipeline core
bot.py defines run_bot(webrtc_connection). It creates a Small WebRTC transport, connects Pipecat to Gemini Live, maintains conversational context, and streams audio both ways.

The hosting/signaling layer must provide a valid authorized webrtc_connection and call run_bot(connection). The public /start endpoint, WebRTC offer/signaling adapter, session authentication and mobile connection have not been implemented yet.

## Model settings
- Default live model: models/gemini-4-live
- Default voice: Puck
- Default language: en-US
Override these using the environment variables in .env.example. Confirm model access for the Google AI Studio project before deployment.

## Android client integration
The official Pipecat Android SDK supports Small WebRTC. Add the upstream dependency to the native Android Gradle project:
```kotlin
implementation("ai.pipecat:small-webrtc-transport:1.2.0")
```
The Android manifest must request android.permission.RECORD_AUDIO. The existing Expo app needs a custom native module to expose connect, disconnect, mute and voice-state events to JavaScript. That bridge is not implemented yet.

Official Android transport guide:
https://docs.pipecat.ai/api-reference/client/android/transports/small-webrtc

## Current status
The Python pipeline core is committed but has not been installed, run, deployed or tested. There is no working voice session or APK yet.