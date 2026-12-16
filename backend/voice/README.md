# KRYPTON Pipecat voice service

This directory is reserved for the separate Python voice-agent service. It is intentionally not bundled into the Node chat API or Android runtime.

## Why a separate service?

Pipecat is a Python real-time voice pipeline. Android captures and plays audio through a client SDK; the Python service performs streaming STT, LLM processing, TTS and turn management.

## Generate the maintained starter

Use Python 3.11–3.14 and the official Pipecat CLI:

```bash
uv tool install "pipecat-ai[cli]"
pipecat init quickstart
```

Use the generated project as the starting point, then move/adapt its files into this directory after selecting the transport and providers. The official quickstart currently demonstrates a WebRTC pipeline with VAD, streaming STT, an LLM, TTS, and audio output.

Official docs: https://docs.pipecat.ai/pipecat/get-started/quickstart

## Environment

Copy `.env.example` to a private local `.env` or configure these values in the backend host's secret manager. Never commit real keys.

## Mobile connection

Use the official Pipecat React Native client SDK and RTVI protocol. The Android app needs a server-issued, short-lived session authorization flow. Do not put provider keys or permanent transport credentials in the APK.

## Current status

Planning scaffold only. The Python agent has not yet been generated, installed, deployed or tested. The next implementation step is to select providers and a hosting target, then generate and adapt the official CLI starter.
