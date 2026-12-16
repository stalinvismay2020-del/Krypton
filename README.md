# KRYPTON V1

Android-first personal AI assistant.

**Founder:** Stalinvismay  
**Application:** Expo + React Native + TypeScript  
**Text AI primary:** NVIDIA NIM  
**Text AI fallback:** Google Gemini  
**Authentication and cloud history:** Supabase Auth + Postgres with Row Level Security  
**Live voice:** Pipecat + Gemini Live (server scaffold; native Android client still pending)

## Current implementation status

The app now includes:
- Email/password sign-in and account creation using Supabase Auth.
- Persisted Supabase auth sessions on Android using AsyncStorage.
- Chat requests authenticated with the user's Supabase access token.
- Local per-user chat history on the device.
- Optional cross-device conversation history using Supabase Postgres tables and RLS.
- NVIDIA NIM primary and Gemini fallback provider routing.
- Current-weather adapter through OpenWeatherMap.
- Backend origin allow-list, authenticated API routes, per-user rate limiting, bounded JSON requests, and provider timeouts.
- GitHub Actions checks for backend tests and Android TypeScript.

Still not implemented or verified: native live voice, web research beyond the weather adapter, image/video generation, file upload/understanding, Android system actions, a production deployment, and an installable APK. A scaffold or passing type check is not proof that a feature works on a real device.

## Requirements
- Node.js 24+
- Supabase project selected specifically for KRYPTON
- NVIDIA and/or Gemini API key stored only in backend host secrets
- Optional OpenWeatherMap key stored only in backend host secrets
- Cloud Android build service for an APK

## Android app setup

Configure app/.env from app/.env.example:
- EXPO_PUBLIC_SUPABASE_URL
- EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- EXPO_PUBLIC_KRYPTON_API_URL

Only the Supabase URL and publishable key belong in the Android app. Never put model-provider keys, weather keys, service-role keys, or voice bearer tokens in app environment variables.

Install and type-check:
  
    npm install
    npm run typecheck

## Supabase setup

1. Select or create a Supabase project for KRYPTON. Do not reuse another app's database without reviewing its data and ownership.
2. Copy the project URL and publishable key into the app environment.
3. Set the same project URL and publishable key as SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in the backend host's private environment variables.
4. Run supabase/schema.sql in that project's SQL Editor to create the KRYPTON conversation tables and owner-only RLS policies.
5. Configure email/password sign-up in Supabase Auth. If email confirmation is enabled, the app asks the user to confirm their email and then sign in manually.

The SQL file is supplied for review and manual application. It has not been applied to any Supabase project.

## Node backend setup

    cd backend
    npm install
    cp .env.example .env
    npm start

Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY for authenticated API use. The backend validates each access token with Supabase Auth before allowing any /v1 request. It does not trust a user ID supplied by the app.

Set at least one AI provider key:
- NVIDIA_API_KEY for NVIDIA NIM.
- GEMINI_API_KEY for Gemini fallback.

The default primary model is meta/llama-3.3-70b-instruct; the default Gemini fallback is gemini-4-hydrogen. Provider access, quotas and model availability depend on each provider account. Unlimited free usage is not guaranteed.

Optional weather integration:
- OPENWEATHER_API_KEY
- GET /v1/tools/weather?city=Bengaluru
- Chat requests such as "What's the weather in Bengaluru?" automatically retrieve weather context when configured.

The public-apis repository is a catalogue, not one API account. Each third-party API needs its own integration and may need its own key, terms review and attribution.

## CORS and API protection

The backend accepts native mobile requests without an Origin header. Browser clients must be explicitly listed in comma-separated APP_ORIGINS. All /v1 endpoints require a valid Supabase access token and are rate-limited per authenticated user. The health endpoint exposes configuration booleans only, not secrets.

Before a public production launch, add monitoring, abuse controls, privacy disclosures, data deletion/export workflows, and tighter operational quotas. Never expose the Supabase service-role key.

## Preview backend deployment (Render)

A Render Blueprint is included at render.yaml. It defines a free Node service for development previews. The service requires the private environment variables listed in backend/.env.example.

Render free services may spin down when idle and are not suitable for reliability-sensitive production. Do not add payment details or upgrade plans to complete this preview.

## Pipecat voice service

The current voice code is a server-side Gemini Live/WebRTC scaffold. It is not yet connected to the Android app. A native Android WebRTC client, short-lived user-bound token broker, microphone permission flow, disconnect handling and device tests are still required. Never ship a shared voice bearer token in the APK.

## Testing

Backend tests:

    cd backend
    npm test

The GitHub Actions workflow also runs the app TypeScript check. These checks do not verify live provider credentials, Supabase configuration, live API quotas, real-time voice, or a physical Android APK.

## Android APK cloud build

An EAS preview APK workflow is included at **Actions → Android APK build → Run workflow**.

Before starting it:
1. Create or sign in to an Expo account and link this repository/project to the Expo project using EAS project setup.
2. Add an Expo access token as a GitHub Actions repository secret named `EXPO_TOKEN`.
3. Add the app's three `EXPO_PUBLIC_*` variables to the EAS build environment for the selected preview profile.
4. Add the backend secrets to the backend host separately; never add provider secrets to the Android build environment.
5. Start the manual workflow and wait for EAS to finish. The workflow submits a cloud build; it does not create an APK until the Expo project is linked and the required configuration is present.

The first EAS project linking step needs an Expo account and a project ID. The repository does not contain a fabricated project ID or token. A free EAS quota may be limited and can change; no paid plan is required by this workflow configuration.
