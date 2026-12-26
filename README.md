# GhostChat — product and developer documentation

> **Developer:** brijazg · **Publisher / copyright holder:** brijazg-apps  
> **Copyright © 2026 brijazg-apps. All rights reserved.** Original GhostChat project material is owned by brijazg. See [LICENSE](LICENSE) for license terms.

![GhostChat app artwork](assets/ghostchat-app-icon.svg)

**Developer contact / support:** [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com) · Official contact for app support, setup questions, and feedback.

**Release status:** 0.1.1 release candidate. Google Play publication and signed release artifact are not yet verified.

**Downloads:** [Open the GhostChat downloads page](https://ghost-chat-1-r8bj.onrender.com/downloads) for web access and current Android/iOS package availability.

Ghost Chat is an Android messenger with a passphrase-protected local vault, device-side message encryption, peer-to-peer live messaging, and an encrypted offline-delivery candidate.

> **Testing status:** 0.1.1 is a release candidate, not a security-audited production release. Test with non-sensitive data only. Two-device delivery, Firebase push delivery, signed release packaging, and Play Store readiness still require verification.

## Features

- Local vault protected by a passphrase.
- Ghost ID and public-key fingerprint sharing.
- Encrypted notes and encrypted message drops.
- Live peer-to-peer chat when both people are online.
- Encrypted offline mailbox and generic FCM notification support, subject to server configuration and device testing.
- Optional disappearing-message timer.
- Encrypted vault export and restore.

## Current Android build

The Android vault setup and unlock screens are localized in Croatian. The APK now explicitly pins the WebView theme tokens and key controls to a deep-blue palette (navy backgrounds, blue surfaces, cyan-blue accent) so stale mint/black defaults cannot override the Android appearance.

| Item | Value |
|---|---|
| Version | 0.1.1 (versionCode 11) |
| Application ID | `chat.ghost.app` |
| Minimum Android SDK | 26 |
| Compile / target SDK | 36 |
| Release branch | `release/0.1.1-stable` |
| Signaling service | [ghost-chat-1-r8bj.onrender.com](https://ghost-chat-1-r8bj.onrender.com) |

## Install and use

See **[INSTALLATION.md](INSTALLATION.md)** for Android APK build and installation, first-time vault creation, Ghost ID exchange, messaging, backup/restore, and troubleshooting. For help, contact [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com).

## Quick build (Windows PowerShell)

Requirements: Node.js 22, JDK 17+, Android SDK 36, and Android build-tools 36.0.0.

```powershell
npm install
$env:VITE_GHOSTCHAT_SIGNALING_URL = "https://ghost-chat-1-r8bj.onrender.com"
npm run apk
```

The debug APK is written to:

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

## Google Play release

Codemagic now has a dedicated `ghostchat-playstore-aab` workflow for a signed Android App Bundle. It is not a public release or automatic Play Store publication. Configure the `ghostchat-playstore` environment group with `GHOSTCHAT_UPLOAD_KEY_BASE64`, `GHOSTCHAT_KEY_PASS`, and `GOOGLE_SERVICES_JSON_BASE64` before running a `playstore-*` tag build.

- [Google Play listing draft](PLAY-STORE-LISTING.md)
- [Google Play release checklist](PLAY-STORE-RELEASE-CHECKLIST.md)
- [Consolidated release record](RELEASE-0.1.1.md)
- [Privacy policy draft](PRIVACY-POLICY-DRAFT.md)

The planned trial and paid entitlement flow is not implemented or verified in this release candidate. Do not advertise paid features or a working trial until Google Play Billing and server-side entitlement verification are implemented and tested.

## iPhone / iOS

There is no verified native iOS build or App Store / TestFlight download link yet. The repository has an iOS PWA installation-help route, but it requires the actual public GhostChat web-app URL to be confirmed and deployed. See [iPhone installation status](IOS-INSTALLATION.md). Do not use the Render signaling-server URL as an app download link.

## Validation status

Automated CI is currently **not confirmed green**. The latest workflow attempt on 24 December 2026 failed before any job steps ran (GitHub reported no runner assignment), so it did not test the source code. Previous successful CI results are historical and do not validate the current commit. A successful debug build is only one release gate. Before submission, the publisher still needs to build and inspect the signed AAB, test it on physical devices, publish a complete privacy policy, complete the Data safety and other Play Console declarations, and prepare the store graphics and screenshots.

Historical baseline checks on the earlier 0.1.1 candidate passed:
- [Web/server CI and Android debug build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- [Additional Android debug APK build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665).

These are historical results and do not certify the current branch. Current GitHub Actions attempts on the later commit were not green; available job records did not establish that the source tests themselves ran or passed. Do not treat Actions, accessibility, signed AAB, Render production configuration, Firebase/FCM delivery, or two-device testing as passed until fresh evidence is available.

## Copyright and license

**Developer:** brijazg · **Publisher / copyright holder:** brijazg-apps.  
**Copyright © 2026 brijazg-apps. All rights reserved.** This notice applies to original GhostChat source code, branding, artwork, documentation, and other original project material created for this project. Unauthorized copying, modification, or redistribution of that original material is prohibited without prior written permission from the copyright owner. Third-party components remain subject to their own licenses. For permissions and support, contact [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com). See [LICENSE](LICENSE).
