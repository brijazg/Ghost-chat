# Ghost Chat alpha 0.0.1 — release preparation test report

Date: 2026-12-15

## Changes made
- Updated Android Gradle Plugin to 8.13.2.
- Updated Android compileSdk and targetSdk to 36.
- Pinned Gradle distribution to 8.13.
- Reworked release build script to create both `GhostChat.aab` and `GhostChat.apk`.
- Removed the sample release keystore and its published password from the project package.
- Added a local upload-key generator and secure build wrapper. The password is prompted without echo and is not written to `keystore.properties`.
- Added a privacy policy draft and a Google Play listing draft.
- Corrected Open Graph/PWA title resolution and isolated tests from the workspace's actual `site.json`/custom card.
- Added a database-backed `/api/rtc` WebRTC signaling endpoint and temporary peer/signal cleanup.
- Connected chat threads to private WebRTC rooms derived from the peers' ECDH shared secret; message capsules travel over the reliable data channel.
- Added visible signaling-server errors so a backend failure is not shown only as an offline contact.
- Clarified that both people must add each other and keep the app open simultaneously.
- Set Android versionName and app branding to alpha 0.0.1; added a debug APK build path that does not require the private Play upload key.
- Incoming messages are verified/decrypted by the recipient and stored locally as ciphertext; burn timers start when a message is opened.
- Added an HTTPS signaling-origin setting for Android, an exact host/path allowlist in WebView, and CORS support for the packaged app origin.
- Enabled database provisioning for deployment and updated privacy/security/store-listing drafts to describe signaling metadata and peer-to-peer IP exposure.

## Tests completed
- JavaScript syntax checks: passed.
- Shell syntax checks: passed.
- `node --test scripts/**/*.test.mjs`: 197 passed, 0 failed.
- TypeScript/TSX syntax transpilation for all changed source files: passed.
- ECDH shared-room derivation agreement between two independently generated peer keys: passed.
- Upload-key generation tested in a disposable temporary project: passed.
- Generated test keystore verified with `keytool`: passed.
- Confirmed the test password is not stored in `keystore.properties`: passed.
- Confirmed no demo signing password remains in the release build configuration: passed.

## Tests blocked by this environment
- Full `npm test` could not complete its TypeScript test phase because npm dependencies could not be fully installed; `@tanstack/react-start` and `jose` are missing.
- `tsc --noEmit` is blocked because `@types/node` and `vite/client` type definitions are missing.
- Real-time message exchange has not yet been verified between two physical devices; it requires deployment to a public HTTPS origin with the shared PostgreSQL database provisioned, plus `VITE_GHOSTCHAT_SIGNALING_URL` for the APK.
- TypeScript typecheck and ESLint could not run because their dependencies are missing.
- Android APK/AAB compilation and emulator/device testing could not run because Android SDK 36 and Gradle are not installed in this environment. A debug APK can be built by GitHub Actions on a configured runner; no APK is claimed as built here.

## Not ready for Play submission until
1. Deploy the app with its shared PostgreSQL database enabled; confirm the public HTTPS `/api/rtc` endpoint works.
2. Set `VITE_GHOSTCHAT_SIGNALING_URL` to that exact deployed HTTPS origin for Android builds.
3. Install dependencies successfully with `npm install`.
4. Build on a machine with JDK 17+, Android SDK 36/build-tools 36.0.0, and Gradle 8.13.
5. Generate the publisher's real upload key on their trusted computer and back it up.
6. Review the privacy policy against the final app, replace the support-email placeholder, and publish it at a public HTTPS URL.
7. Capture real screenshots and prepare the 512 × 512 icon and 1024 × 500 feature graphic.
8. Complete Play Console Data safety, content rating, paid-app, payments, tax, and testing requirements.
9. Test the final signed AAB on real Android devices before production rollout.

This report does not claim that a Play-ready AAB has been built or that Google Play has approved the app.
