# GhostChat — product and developer documentation

> Created by **brijazg-apps** · Copyright © 2026 brijazg-apps. All rights reserved for original project material. See [LICENSE](LICENSE) for usage restrictions.

![GhostChat app artwork](assets/ghostchat-app-icon.svg)

**Release status:** development update in progress. This page does not announce a final release.

Ghost Chat is an Android messenger with a passphrase-protected local vault, device-side message encryption, peer-to-peer live messaging, and an encrypted offline-delivery candidate.

> **Testing status:** 0.1.1 is a release candidate, not a security-audited production release. Test with non-sensitive data only. Two-device delivery, Firebase push delivery, signed release packaging, and Play Store readiness still require verification.

- **Trial:** planned 7-day trial with a 5-minute maximum per chat session. Clearing trial chats and local data on sign-out is a requested behavior, not implemented or verified yet.
- **Full version:** planned one-time price **$4.99 USD** for lifetime access. The purchase flow and entitlement verification are not active in this build.
- **Enhanced encryption:** the current code uses PBKDF2-SHA-256 (600,000 rounds), P-256, HKDF-SHA-256, and AES-256-GCM. A separate enhanced-encryption upgrade has not been implemented or independently audited.
- **Support:** 24/7 and live-chat support are not currently staffed or available; do not promise these services in store copy until a real support operation exists.
- **Donations:** the Revolut link is for voluntary development donations only. A donation does not unlock paid features or extend a trial.

[Donate to support GhostChat development via Revolut](https://revolut.me/krunos70u8) (voluntary donations only; no feature unlock)

## Current Android build

| Item | Value |
|---|---|
| Version | 0.1.1 (versionCode 11) |
| Application ID | `chat.ghost.app` |
| Minimum Android SDK | 26 |
| Compile / target SDK | 36 |
| Release branch | `release/0.1.1-stable` |
| Signaling service | [ghost-chat-1-r8bj.onrender.com](https://ghost-chat-1-r8bj.onrender.com) |

## Install and use

See **[INSTALLATION.md](INSTALLATION.md)** for Windows setup, Android APK build and installation, first-time vault creation, Ghost ID exchange, messaging, backup/restore, and troubleshooting.

**Project:** [GitHub repository](https://github.com/brijazg/Ghost-chat) · **Web app:** [Open GhostChat](https://ghost-chat-wheat.vercel.app) · **Android builds:** [GitHub Releases](https://github.com/brijazg/Ghost-chat/releases) (no current APK/AAB asset is attached to the latest prerelease) · **Signaling service:** [GhostChat service](https://ghost-chat-1-r8bj.onrender.com)

## Open Collective and project support

GhostChat is an independently developed project by brijaZG. Open Collective support is being prepared; the public collective URL has not yet been confirmed, so no unverified donation link is published here. The Revolut link above is a separate voluntary donation option and does not unlock paid features. See [Open Collective launch and registration guide](docs/OPENCOLLECTIVE-LAUNCH.md).

![GhostChat launch artwork](docs/ghostchat-launch-banner.svg)

Requirements: Node.js 22, JDK 17+, Android SDK 36, and Android build-tools 36.0.0.

```powershell
npm install
$env:VITE_GHOSTCHAT_SIGNALING_URL = "https://ghost-chat-1-r8bj.onrender.com"
npm run apk
```

The debug APK is written to:
Set the Render environment variable `FIREBASE_SERVICE_ACCOUNT_JSON` to the complete Firebase service-account JSON (one-line JSON is fine). The server also accepts the existing legacy key name `FIREBASE_SERVICE_ACCOUNT`; if that key is already configured, the updated server can use it without exposing or copying its secret value. Create the service account in Firebase / Google Cloud with permission to send Firebase Cloud Messaging messages. Keep this private key only in Render's encrypted environment settings; never commit it, put it in the Android app, or paste it into chat.

```text
dist/GhostChat-0.1.1-debug.apk
```

Install it on a connected Android device with:

```powershell
adb install -r .\dist\GhostChat-0.1.1-debug.apk
```

Debug APKs are for testing only and are not Google Play release packages.

## Server configuration

The Render service uses Node.js 22 and PostgreSQL. Configure the following server-side variables in Render:

- `DATABASE_URL`
- `TURN_KEY_ID`
- `TURN_KEY_API_TOKEN`
- `FIREBASE_SERVICE_ACCOUNT_JSON`

Keep TURN credentials and the Firebase service-account private key on the server only. Never commit them, include them in the Android app, or share them in chat. The Firebase client file `android/app/google-services.json` is separate from the server service-account credential.

The offline mailbox migration is `migrations/202612170001_offline_delivery.sql`. Confirm that the deployment applies it successfully before testing offline delivery.

## Security and privacy notes

- The passphrase is processed with PBKDF2-SHA-256 (600,000 rounds).
- Private keys are wrapped locally with AES-256-GCM.
- Messages use P-256, HKDF-SHA-256, and AES-256-GCM; signed drops use ECDSA P-256.
- The signaling service handles temporary connection metadata and encrypted offline capsules. It does not need message plaintext.
- FCM notifications are generic and should not contain message content.
- The service can still observe metadata such as sender/recipient fingerprints, delivery times, message sizes, and device tokens.
- WebRTC may expose participants' public IP addresses to one another.
- This app does not implement the Signal Double Ratchet protocol and has not had an independent security audit. Do not describe it as unhackable or suitable for highly sensitive communications.
- A hosted web client is not equivalent to a fixed APK: the host can change the JavaScript it serves.

## Validation status

Automated CI is currently **not confirmed green**. The latest workflow attempt on 24 December 2026 failed before any job steps ran (GitHub reported no runner assignment), so it did not test the source code. Previous successful CI results are historical and do not validate the current commit.
A successful debug build is only one release gate. Before submission, the publisher still needs to build and inspect the signed AAB, test it on physical devices, publish a complete privacy policy, complete the Data safety and other Play Console declarations, and prepare the store graphics and screenshots. See the consolidated [RELEASE-0.1.1.md](RELEASE-0.1.1.md) for the release notes, test history, Play listing copy, and remaining release checklist.

The following still need explicit verification:

1. Re-run GitHub Actions on a functioning runner and confirm tests, typecheck, lint, production build, and Android debug build.
2. Install the APK on two physical Android devices and test live chat on different networks.
3. Test offline queue, reconnect, duplicate handling, FCM notifications, permission denial, token refresh, and Android force-stop behavior.
4. Build and inspect a signed AAB using the permanent upload key.
5. Publish and review a complete privacy policy and finish Google Play Data safety and other declarations.

Android force-stop prevents background FCM delivery until the app is launched again. Ordinary app swiping-away is a different test case.

## Google Play release

The repository includes a manual signed AAB workflow. It requires the GitHub Actions secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`. Never commit the keystore or password. A responsible publisher must also complete the Play Console declarations and review the privacy policy.

The planned trial and paid entitlement flow is not implemented or verified in this release candidate. Do not advertise paid features or a working trial until Google Play Billing and server-side entitlement verification are implemented and tested.

## Project files

- [Installation and usage guide](INSTALLATION.md)
- [Release audit](RELEASE-AUDIT-0.1.1.md)
- [Release checklist](PLAY-STORE-RELEASE-CHECKLIST.md)
- [Privacy policy draft](PRIVACY-POLICY-DRAFT.md)
- [Security model](SECURITY.md)
- [Copyright](COPYRIGHT.md)
- [License](LICENSE)

## Copyright and license

Created by **brijazg-apps**. Copyright © 2026 brijazg-apps. All rights reserved for original project material. Unauthorized copying, modification, or redistribution of original GhostChat material is prohibited without prior written permission. Third-party components remain subject to their own licenses. See [LICENSE](LICENSE).

## Validation status

Historical baseline checks on the earlier 0.1.1 candidate passed:
- [Web/server CI and Android debug build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- [Additional Android debug APK build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665).

© 2026 brijazg-apps. All rights reserved.
These are historical results and do not certify the current branch. CI corrections from [PR #79](https://github.com/brijazg/Ghost-chat/pull/79) were merged into `main` on 23 December 2026 in commit [`0e7cedf`](https://github.com/brijazg/Ghost-chat/commit/0e7cedfd8050d20f6674606d51b6260e9448dcb8e4bb1fdf26b2053e35be6b8f). Current GitHub Actions attempts on that commit are **not green**: the Android debug, Security/test, and CodeQL workflows report failures; the first axe and E2E attempts also report failures, while later axe/E2E runs were skipped. The available job records contain no executed steps and downloadable logs were unavailable, so these results do not establish that the source tests themselves ran or passed. The PR record reports a GitHub billing-authorization lock; restore Actions access and obtain fresh runs before claiming validation. Vercel commit statuses are mixed (some successful and some failed). Do not treat Actions, accessibility, signed AAB, Render production configuration, Firebase/FCM delivery, or two-device testing as passed until fresh evidence is available.

## Release documentation

All version 0.1.1 release information, historical test evidence, bilingual Play listing copy, known limitations, and the remaining release checklist are consolidated in [RELEASE-0.1.1.md](RELEASE-0.1.1.md). The privacy policy remains a separate draft in [PRIVACY-POLICY-DRAFT.md](PRIVACY-POLICY-DRAFT.md).

