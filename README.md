# GhostChat — product and developer documentation

> Created by **brijaZG** · Copyright © 2026 brijaZG. All rights reserved for original project material. See [LICENSE](LICENSE) for usage restrictions.

![GhostChat app artwork](assets/ghostchat-app-icon.svg)

**Release status:** development update in progress. This page does not announce a final release.

Android messenger with a passphrase-protected local vault and end-to-end encrypted, peer-to-peer live messaging.

## Versions, pricing, and payment status

- **Trial:** planned 7-day trial with a 5-minute maximum per chat session. Clearing trial chats and local data on sign-out is a requested behavior, not implemented or verified yet.
- **Full version:** planned one-time price **$4.99 USD** for lifetime access. The purchase flow and entitlement verification are not active in this build.
- **Enhanced encryption:** the current code uses PBKDF2-SHA-256 (600,000 rounds), P-256, HKDF-SHA-256, and AES-256-GCM. A separate enhanced-encryption upgrade has not been implemented or independently audited.
- **Support:** 24/7 and live-chat support are not currently staffed or available; do not promise these services in store copy until a real support operation exists.
- **Donations:** the Revolut link is for voluntary development donations only. A donation does not unlock paid features or extend a trial.

[Donate to support GhostChat development via Revolut](https://revolut.me/krunos70u8) (voluntary donations only; no feature unlock)

For a Play-distributed app, purchases that unlock digital app features generally must use Google Play Billing unless the app is eligible for and enrolled in an applicable exception/program. A Revolut donation link must remain a genuine optional contribution and must not act as an alternate checkout for digital features. See [Google Play Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738).

![GhostChat mobile interface preview](docs/ghostchat-mobile-preview.svg)

*Illustrative UI preview of the 0.1.1 onboarding screen; the live app may differ by device and build.*

**Getting started:** See [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) for setup, Ghost ID exchange, live chats, Drop capsules, backups, and known limitations.

**Project:** [GitHub repository](https://github.com/brijazg/Ghost-chat) · **Web app:** [Open GhostChat](https://ghost-chat-wheat.vercel.app) · **Android builds:** [GitHub Releases](https://github.com/brijazg/Ghost-chat/releases) (no current APK/AAB asset is attached to the latest prerelease) · **Signaling service:** [GhostChat service](https://ghost-chat-1-r8bj.onrender.com)

## Open Collective and project support

GhostChat is an independently developed project by brijaZG. Open Collective support is being prepared; the public collective URL has not yet been confirmed, so no unverified donation link is published here. The Revolut link above is a separate voluntary donation option and does not unlock paid features. See [Open Collective launch and registration guide](docs/OPENCOLLECTIVE-LAUNCH.md).

![GhostChat launch artwork](docs/ghostchat-launch-banner.svg)

## Current build

- Android version: **0.1.1** (`versionCode` 11).
- Application ID: `chat.ghost.app`.
- Android compile/target SDK: 36 (Android 16); minimum SDK: 26.
- 0.1.1 is the stable-signing migration candidate on `release/0.1.1-stable`; physical-device validation and signed release build are still required.
- Debug APKs are test-only and are not suitable for Play Store submission.
- The previously distributed CI debug APK was signed with an ephemeral runner key. It cannot be updated in place by a newly signed APK unless that original private key is recovered; it was not retained.

## Build locally

Requirements: Node.js 22, JDK 17+, Android SDK 36 (including build-tools 36.0.0), and Gradle 8.13.

Set the deployed HTTPS signaling origin, then build:

```bash
npm install
VITE_GHOSTCHAT_SIGNALING_URL=https://ghost-chat-1-r8bj.onrender.com npm run apk
```

The debug APK is written to `dist/GhostChat-0.1.1-debug.apk`.

## Migration from the earlier CI debug APK

**Important: do not uninstall the existing 0.1.0 CI-debug installation yet.** The previous CI APK was signed with an automatically generated debug key on a temporary GitHub runner. Its private key was not retained, so Android cannot install a differently signed APK over it.

Version 0.1.0 does not contain the encrypted vault export control. The export/restore controls added in 0.1.1 support future migrations, but they cannot be used from the already-installed 0.1.0 app. Therefore, a lossless migration from that specific installation is not yet verified or available through the app UI.

- Keep the existing app installed and its data intact.
- Do not install a differently signed APK over it; Android will reject the package signature.
- Do not uninstall or clear app storage: the local vault is not stored on the server.
- A separate, carefully tested recovery path for the existing 0.1.0 local WebView vault must be completed before replacing that installation.
- The 0.1.1 export/restore feature requires the original vault passphrase and should be used for future upgrades once the 0.1.1 build is installed.

## Google Play signed build

The repository includes a manual GitHub Actions workflow named **Google Play release AAB** and a **Publish GhostChat 0.1.1 GitHub prerelease** workflow. The signed release workflow requires the permanent upload-key secrets. It builds:

- `dist/GhostChat-0.1.1.aab` — Google Play upload bundle.
- `dist/GhostChat-0.1.1.apk` — signed APK for controlled testing.

The adult publisher must create and securely back up the upload key, then configure the repository secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`. The manual workflow will fail clearly if either secret is missing. The upload key and password must never be committed to Git or shared in chat. Google Play submission and account declarations must be completed by the responsible adult publisher.

For a local signed build, create the upload key on a trusted computer and run `npm run release`; the script prompts for the password without echoing it.


## Encrypted offline delivery and push notifications (0.1.1 candidate)

The release-candidate branch adds an offline mailbox to the existing signaling API:

- Messages are encrypted to the recipient's ECDH public key before upload. The server validates the sender's ECDSA signature and stores only the encrypted Ghost Chat capsule.
- A signed challenge binds device registration, inbox sync, and delivery acknowledgements to the device's existing ECDSA identity.
- The receiver registers its FCM token and the fingerprints of contacts it has added. The server accepts queued messages only from those registered contacts.
- FCM carries only a generic event. It never includes message text, sender name, Ghost ID, or ciphertext.
- Android displays a generic notification while the app is in the background. After the user opens and unlocks the vault, the app downloads pending ciphertext, verifies and decrypts it locally, then acknowledges it.
- Pending ciphertext expires after 30 days. The receiver syncs on unlock, when connectivity returns, when the app becomes visible, and periodically while foregrounded. Messages saved locally while the sender is offline are retried to the server after connectivity returns; push delivery is retried until FCM accepts it or the receiver acknowledges delivery.
- The service necessarily sees sender/recipient fingerprints, delivery timestamps, message sizes, and FCM device tokens. It does not receive message plaintext.
- The server limits queued sends to 200 per sender per 24 hours. Inbox batches contain up to 100 messages.

### Required Render configuration

Set the Render environment variable `FIREBASE_SERVICE_ACCOUNT_JSON` to the complete Firebase service-account JSON (one-line JSON is fine). The server also accepts the existing legacy key name `FIREBASE_SERVICE_ACCOUNT`; if that key is already configured, the updated server can use it without exposing or copying its secret value. Create the service account in Firebase / Google Cloud with permission to send Firebase Cloud Messaging messages. Keep this private key only in Render's encrypted environment settings; never commit it, put it in the Android app, or paste it into chat.

The Android Firebase client configuration is `android/app/google-services.json` and is already configured for application ID `chat.ghost.app`. The service-account JSON is separate and server-only.

The database migration `migrations/202612170001_offline_delivery.sql` is applied by the existing Render build command through `npm run build`. Confirm the Render deployment completes the migration before testing the inbox.

### Release validation still required

- Confirm `FIREBASE_SERVICE_ACCOUNT_JSON` is present in Render and its project ID matches `android/app/google-services.json`.
- Test on two physical Android devices: receiver online, offline, app swiped away, screen locked, notification permission denied, and reconnect.
- Verify a notification appears without message content, then unlock and confirm exactly one copy of the message appears.
- Android's explicit Force stop blocks FCM delivery until the user launches the app again; do not claim delivery while force-stopped.
- Verify expiry, duplicate retry, invalid sender, untrusted sender, token rotation, and delivery acknowledgement.
- Review database retention and privacy disclosures before Play submission.

## Live messaging and server

The Render web service is configured at [https://ghost-chat-1-r8bj.onrender.com](https://ghost-chat-1-r8bj.onrender.com). The deployed service must be checked in Render before publishing; the source branch build does not itself deploy or verify the production service.

The Android client uses `VITE_GHOSTCHAT_SIGNALING_URL` at build time and permits only the configured HTTPS host for `/api/rtc`.

Cloudflare TURN credential generation is implemented at `/api/rtc?op=ice-servers`. The long-lived credentials must remain server-side in Render as `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`; the server returns short-lived ICE credentials. If either variable is missing, the endpoint responds that TURN is not configured. A successful build or live web-service deployment does not prove that TURN or peer-to-peer messaging works on every network.

The signaling server exchanges temporary peer presence and WebRTC offer/answer/ICE data. Message bodies are encrypted on the sender's device and sent over the peer-to-peer data channel, not stored as chat messages by the signaling server.

## Current limitations — disclose these accurately

- Live peer-to-peer messaging requires both participants to be online and have each other's public Ghost ID added. The encrypted offline mailbox is a separate best-effort path that depends on the configured production service.
- The 0.1.1 candidate now contains an encrypted server-side offline mailbox, signed device registration, FCM token handling, generic background notifications, reconnect sync, and delivery acknowledgements. These features still require the Render service-account secret and real-device verification before release.
- Notifications require Android notification permission and a valid Firebase Cloud Messaging configuration. Android force-stop (Settings → Force stop) prevents background delivery until the app is launched again; ordinary app closure/swiping away is the intended test case.
- A restrictive network may still prevent a peer-to-peer connection; test with two physical devices and different networks.
- WebRTC may expose participants' public IP addresses to one another.
- This is not the Signal app and does not implement the Signal double-ratchet protocol.
- The app has not had an independent security audit. Do not describe it as unhackable or as a substitute for an audited secure-messaging service.

## Play Store readiness

Android 16 / API 36 is the target level required for new apps and app updates submitted from 31 August 2026. See [Google Play's target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878).

A successful debug build is only one release gate. Before submission, the publisher still needs to build and inspect the signed AAB, test it on physical devices, publish a complete privacy policy, complete the Data safety and other Play Console declarations, and prepare the store graphics and screenshots. See the consolidated [RELEASE-0.1.1.md](RELEASE-0.1.1.md) for the release notes, test history, Play listing copy, and remaining release checklist.

The privacy policy in [PRIVACY-POLICY-DRAFT.md](PRIVACY-POLICY-DRAFT.md) is a draft and must not be presented as a published policy until it has been reviewed and hosted at a public HTTPS URL.

## Security model

- Passphrase → PBKDF2-SHA-256, 600,000 rounds → two AES-256-GCM keys.
- One key wraps the P-256 private keys. The other seals thread titles.
- Each message uses a fresh P-256 key, HKDF-SHA-256, then AES-256-GCM (ECIES).
- A real-time message is ciphertext plus an ECDSA P-256 signature, sent over a reliable WebRTC data channel.
- The signaling server stores temporary peer presence and WebRTC signaling data, not message bodies.
- This is not the Signal double ratchet. Someone who later learns the passphrase may be able to open ciphertext that remains stored.

Do not treat a hosted web copy as private from the host: whoever serves the JavaScript can change it. The APK is the fixed client. See [SECURITY.md](SECURITY.md) for the threat model.

## Deploy to Render

The source package is configured for Render's Node web service (Nitro `node-server` output).

1. Provision and connect the shared PostgreSQL database.
2. Use build command `npm install && npm run build` and start command `npm run start`.
3. Set `DATABASE_URL` and `NODE_VERSION=22`.
4. Keep `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` server-side in Render; never add the TURN API token to the Android build.
5. Deploy and wait for the service to become live.
6. Build Android with the exact deployed HTTPS origin in `VITE_GHOSTCHAT_SIGNALING_URL`.

The service being live does not replace two-device verification of registration, signaling, TURN negotiation, message encryption/decryption, and reconnect behaviour.

## Copyright and license

Created by **brijaZG**. Copyright © 2026 brijaZG. All rights reserved for original project material. Unauthorized copying, modification, or redistribution of original GhostChat material is prohibited without prior written permission. Third-party components remain subject to their own licenses. See [LICENSE](LICENSE).

## Validation status

Historical baseline checks on the earlier 0.1.1 candidate passed:
- [Web/server CI and Android debug build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- [Additional Android debug APK build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665).

These are historical results and do not certify the current branch. CI corrections from [PR #79](https://github.com/brijazg/Ghost-chat/pull/79) were merged into `main` on 23 December 2026 in commit [`0e7cedf`](https://github.com/brijazg/Ghost-chat/commit/0e7cedfd8050d20f6674606d51b6260e9448dcb8e4bb1fdf26b2053e35be6b8f). Current GitHub Actions attempts on that commit are **not green**: the Android debug, Security/test, and CodeQL workflows report failures; the first axe and E2E attempts also report failures, while later axe/E2E runs were skipped. The available job records contain no executed steps and downloadable logs were unavailable, so these results do not establish that the source tests themselves ran or passed. The PR record reports a GitHub billing-authorization lock; restore Actions access and obtain fresh runs before claiming validation. Vercel commit statuses are mixed (some successful and some failed). Do not treat Actions, accessibility, signed AAB, Render production configuration, Firebase/FCM delivery, or two-device testing as passed until fresh evidence is available.

## Release documentation

All version 0.1.1 release information, historical test evidence, bilingual Play listing copy, known limitations, and the remaining release checklist are consolidated in [RELEASE-0.1.1.md](RELEASE-0.1.1.md). The privacy policy remains a separate draft in [PRIVACY-POLICY-DRAFT.md](PRIVACY-POLICY-DRAFT.md).

