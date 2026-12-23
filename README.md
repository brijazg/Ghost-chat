# Ghost Chat 0.1.1

> Created by **brijaZG** · Copyright © 2026 brijaZG. All rights reserved for original project material. See [LICENSE](LICENSE) for usage restrictions.

![GhostChat app artwork](assets/ghostchat-app-icon.svg)

> **Current published version:** 0.1.1 (prerelease). This README documents the current 0.1.1 candidate; it does not announce an unverified 0.1.2 release.

Android messenger with a passphrase-protected local vault and end-to-end encrypted, peer-to-peer live messaging.

![GhostChat mobile interface preview](docs/ghostchat-mobile-preview.svg)

*Illustrative UI preview of the 0.1.1 onboarding screen; the live app may differ by device and build.*

**Getting started:** See [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) for setup, Ghost ID exchange, live chats, Drop capsules, backups, and known limitations.

**Project:** [GitHub repository](https://github.com/brijazg/Ghost-chat) · **Web service:** [GhostChat service](https://ghost-chat-1-r8bj.onrender.com)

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

## Latest automated validation (20 December 2026)

The previously recorded 0.1.1 candidate at commit `9f36ff5e6e3d796b74f1ceda6abee0b2dd884a6af170d0a54953c2e1ee6be48d` passed the GitHub Actions checks listed below. A newer accessibility-audit workflow has been added on the `accessibility/axe-wcag-audit` branch; its first GitHub Actions attempts ended before runner steps started, so **no axe results have been produced and WCAG conformance is not yet verified**. Do not treat the accessibility audit as passed.

- [Web/server CI, TypeScript, unit tests, production build and Android debug APK](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872) — both jobs passed.
- [Android debug APK workflow](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665) — build and artifact upload passed.

These results verify automated CI only. They do not verify a signed release AAB, Render production configuration, Firebase/FCM delivery, or two-device physical testing. See [RELEASE-0.1.1.md](RELEASE-0.1.1.md) for the consolidated historical test evidence and remaining release gates.

The latest checks on the current `main` commit (`601de2f`) on 20 December 2026 are **failed**: CodeQL Advanced run [50641849360](https://github.com/brijazg/Ghost-chat/actions/runs/50641849360), Security and test recheck [50641849316](https://github.com/brijazg/Ghost-chat/actions/runs/50641849316), and Android debug APK [50641849321](https://github.com/brijazg/Ghost-chat/actions/runs/50641849321). GitHub returned no job steps or downloadable logs for these attempts, so the failure cause is not yet established. These failures must be resolved and the workflows rerun before treating the current `main` commit as green.


## Project update (20 December 2026)

- The current published candidate remains **0.1.1**; no 0.1.2 release is claimed by this documentation update.
- An axe-core accessibility workflow is under review in [PR #68](https://github.com/brijazg/Ghost-chat/pull/68).
- The Vercel preview deployment for the audit branch is available at [preview URL](https://ghost-chat-a8jc-git-accessibility-axe-wcag-audit-acme-bf3c.vercel.app). This is a preview, not a production release.
- The accessibility workflow must be rerun and produce a real report before merging or claiming WCAG 2.2 AA conformance.
- Repository artwork is provided at [assets/ghostchat-app-icon.svg](assets/ghostchat-app-icon.svg). It is illustrative README artwork, not a Play Store-ready 512 × 512 PNG icon or a real-device screenshot.
