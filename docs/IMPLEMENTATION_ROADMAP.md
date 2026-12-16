# KRYPTON Completion Roadmap

This roadmap distinguishes implemented code from planned capabilities. A feature is not complete until it is implemented, tested, deployed where required, and verified on a physical Android device.

## Current verified repository state

- Expo / React Native Android app scaffold.
- Text chat screen with in-session messages.
- Backend text provider routing: NVIDIA NIM primary, Gemini fallback.
- Expo Speech text-to-speech for assistant replies.
- Pipecat + Gemini Live server pipeline and protected Small WebRTC signaling endpoints.
- Provider credentials are read from backend environment variables, not from the Android app.
- No dependency install, automated test run, backend deployment, native APK build, or device test has yet been verified.

## Milestone 1 — Make text chat reliable

1. Add automated backend tests for input validation, missing secrets, provider success, provider fallback, upstream errors, and rate limiting.
2. Add request timeouts and consistent safe error responses.
3. Add chat cancellation, retry, clear conversation, and persistent local chat history.
4. Add a visible provider/model indicator based on actual backend response metadata.
5. Verify the NVIDIA model is enabled for the account before treating it as the production default.

**Acceptance:** successful real NVIDIA response; forced NVIDIA failure correctly falls back to Gemini; no secret appears in app bundles, logs, or responses; Android UI handles loading, errors, and retries.

## Milestone 2 — Deploy a secure backend

1. Select a hosting provider and deploy the Node API over HTTPS.
2. Add private NVIDIA and Gemini secrets through the host's secret manager.
3. Replace wildcard CORS with the actual app/web origins where applicable.
4. Add user authentication, per-user quotas, abuse protection, and usage monitoring before public release.
5. Add health checks and deployment documentation.

**Acceptance:** production HTTPS health check and authenticated chat call succeed; quota enforcement and secret handling are verified.

## Milestone 3 — Accounts and cloud memory

1. Select and configure a dedicated KRYPTON database/auth project; do not assume an unrelated project is reusable.
2. Implement sign-up, sign-in, sign-out, session refresh, and account deletion.
3. Store conversations and user-approved memories with row-level access controls.
4. Add memory review, edit, and delete controls.
5. Keep private data isolated per account.

**Acceptance:** two test accounts cannot read each other's chats or memories; user deletion removes associated stored data according to the published retention policy.

## Milestone 4 — Live voice

1. Verify the exact Pipecat Android SDK and Small WebRTC client APIs against current upstream documentation.
2. Implement a native Android bridge and microphone permission flow.
3. Replace the development shared bearer token with short-lived, authenticated per-user voice credentials.
4. Connect the app voice controls to the deployed voice service.
5. Test interruptions, reconnects, permission denial, network loss, and session cleanup.

**Acceptance:** real two-way voice works on a physical Android device; no shared secret is embedded in the APK.

## Milestone 5 — Web research and tools

1. Choose a web search provider with known pricing and a verified free allowance, or implement a clearly limited public-source search mode.
2. Add source links and citations to research answers.
3. Add a permissioned tool router for supported actions.
4. Require user confirmation before consequential external actions.
5. Never report an action as successful until the connected service confirms it.

**Acceptance:** search results are current, source-linked, and clearly separated from model-generated interpretation; unsupported actions are reported honestly.

## Milestone 6 — Image, file, and coding tools

1. Add image generation through a selected provider with verified account access and cost limits.
2. Add safe image/file upload, type/size validation, and storage controls.
3. Add coding assistance and optional isolated execution only after sandbox limits are implemented.
4. Show provider availability and usage limits in the UI.

**Acceptance:** each tool has a real provider integration, clear error handling, quota controls, and verified outputs.

## Milestone 7 — Android release

1. Install dependencies and run TypeScript and backend tests.
2. Add Android native modules and permissions only for features actually implemented.
3. Configure app icon, splash screen, signing, privacy disclosures, and network security.
4. Build an APK/AAB in a cloud build environment.
5. Install and test on the target Android device; fix crashes and layout issues.

**Acceptance:** installable signed build passes smoke tests on a physical Android device and the release notes accurately list working and unavailable features.

## Cost and safety constraints

- Do not promise unlimited free API usage. Free quotas and model availability can change.
- Keep provider keys exclusively in server-side secret storage.
- Do not deploy public endpoints without authentication, quotas, and abuse controls.
- Because provider billing can incur charges, obtain parent/guardian review before enabling paid services.
- Do not label a planned or scaffolded feature as complete.
