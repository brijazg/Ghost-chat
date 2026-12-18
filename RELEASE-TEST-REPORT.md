# GhostChat 0.1.1 — automated build and release verification report

Date: 2026-12-17  
Repository: `brijazg/Ghost-chat`  
Candidate branch: `release/0.1.1-stable`  
Verified source commit: `9f36ff5e6e3d796b74f1ceda6abee0b2dd884a6af170d0a54953c2e1ee6be48d`

## Automated CI results

### Web and server workflow

- Run: [50165362872](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- Job: `web-and-server` — **success**.
- Dependency installation and lockfile reconciliation — passed.
- TanStack route-tree generation — passed.
- TypeScript (`npm run typecheck`) — passed.
- Unit tests (`npm test`) — passed.
- Production web build and database-migration check (`npm run build`) — passed.

### Android workflow

- Run: [50165362872](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- Job: `android-debug` — **success**.
- Node.js 22, Java 21, Android SDK 36 and Gradle 8.14.9 setup — passed.
- Android debug APK build — passed.
- Artifact upload — passed.

A second Android artifact workflow also passed:
- Run: [50165362665](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665).
- Debug APK build and artifact upload — **success**.

## Configuration reviewed

- Android application ID: `chat.ghost.app`.
- Android version: `0.1.1`, versionCode `11`.
- compileSdk / targetSdk: `36`; minSdk: `26`.
- Gradle wrapper: `8.14.9`; Android Gradle Plugin: `8.13.2`.
- Android build validates the signaling URL as an HTTPS origin.
- Release tasks fail when the permanent upload key or signing password is missing.
- Vercel uses the TanStack Start framework; Nitro selects its Vercel preset when the Vercel environment is detected and uses node-server elsewhere.
- Render production configuration and live service behavior were not independently inspected in these CI runs.

## Not verified by these CI runs

- Signed AAB generation and signature inspection. The manual release workflow requires `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`.
- Current Render environment secrets, database migration state in production, TURN endpoint response, and live deployment health.
- Firebase service-account configuration and actual FCM delivery.
- Installation, upgrade, vault migration, WebRTC, TURN, offline delivery, notifications, and reconnect behavior on two physical Android devices.
- Final privacy-policy publication, Play Console declarations, store assets, and Google Play review.
- Independent security audit.

## Release decision

**Automated web/server tests and Android debug builds pass. The 0.1.1 candidate is not yet verified for Google Play submission.**

Do not uninstall the existing 0.1.0 CI-debug installation until its local vault recovery/migration path is resolved. Its original ephemeral signing key was not retained, and the old app did not include the new export control.

The remaining release gates are listed in [PLAY-STORE-RELEASE-CHECKLIST.md](PLAY-STORE-RELEASE-CHECKLIST.md). A successful debug build is not evidence of a signed AAB, successful production deployment, reliable push delivery, or Play approval.
