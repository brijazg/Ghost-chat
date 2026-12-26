# GhostChat

> **Founder & Developer:** brijaZG  
> **Copyright:** © 2026 brijaZG. All rights reserved for original GhostChat project material.  
> **Contact:** [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com)

![GhostChat blue app logo](assets/ghostchat-app-icon.svg)

GhostChat is a privacy-focused Android messenger with a passphrase-protected local vault, device-side message encryption, peer-to-peer messaging, and encrypted backup export and restore.

## Project status

- **Development branch:** `ui/blue-vault-onboarding`
- **Version:** 0.1.1 development candidate
- **Application ID:** `chat.ghost.app`
- **Minimum Android SDK:** 26
- **Compile / target SDK:** 36
- **Signaling service:** [ghost-chat-1-r8bj.onrender.com](https://ghost-chat-1-r8bj.onrender.com)

This branch contains the dark navy / blue interface, cyan-blue accents, refreshed Ghost logo and app icon, updated onboarding and backup styling, and founder attribution. It is a development branch, not a signed production release or Google Play publication.

## Free edition

GhostChat's current release direction is a fully free app:

- No trial countdown or trial expiry.
- No paid tier, subscription, or in-app purchase.
- No advertising.
- Local vault, Ghost ID, chat, encrypted backup, disappearing-message controls, and supported Android biometric lock are intended to be available without payment.

Hosting and push-notification providers may still apply their own free-tier limits.

## Features

- Local vault protected by a passphrase.
- Ghost ID and public-key fingerprint sharing.
- Encrypted notes and message drops.
- Peer-to-peer live chat when both people are online.
- Encrypted offline mailbox and generic FCM notifications, subject to server configuration and device testing.
- Optional disappearing-message timer.
- Encrypted vault backup export and restore.
- Android biometric/device-credential lock on supported devices.

## Download and installation

- [GitHub Releases](https://github.com/brijazg/Ghost-chat/releases)
- [Android installation and testing guide](INSTALL-ANDROID.md)
- [Installation and usage guide](INSTALLATION.md)
- [Privacy policy draft](PRIVACY-POLICY-DRAFT.md)

**APK status:** No successful APK build or physical-device installation is confirmed for this branch yet. Download only a package published through the official GitHub Releases page after a successful build.

## Build locally

Requirements: Node.js 22, JDK 17+, Android SDK 36, Android build-tools 36.0.0, and Gradle 8.14.9.

```bash
pnpm install
export VITE_GHOSTCHAT_SIGNALING_URL="https://ghost-chat-1-r8bj.onrender.com"
pnpm test
pnpm run typecheck
pnpm run lint
pnpm run apk
```

The expected debug package is:

```text
dist/GhostChat-0.1.1-debug.apk
```

A debug APK is for testing only and is not a Google Play release package.

## Server configuration

The Render service uses Node.js and PostgreSQL. Configure server-side values in Render only:

- `DATABASE_URL`
- `TURN_KEY_ID`
- `TURN_KEY_API_TOKEN`
- `FIREBASE_SERVICE_ACCOUNT_JSON`

Keep TURN credentials and Firebase service-account private keys on the server. Never commit them, include them in the Android app, or share them in chat. The Android client file `android/app/google-services.json` is separate from the server service-account credential.

Apply the offline mailbox migration `migrations/202612170001_offline_delivery.sql` before testing offline delivery.

## Security and privacy

- The passphrase is processed with PBKDF2-SHA-256.
- Private keys are wrapped locally with AES-256-GCM.
- Messages use P-256, HKDF-SHA-256, and AES-256-GCM; signed drops use ECDSA P-256.
- The signaling service handles connection metadata and encrypted offline capsules; it does not need message plaintext.
- FCM notifications should remain generic and must not contain message content.
- The service may observe metadata such as sender/recipient fingerprints, delivery times, message sizes, and device tokens.
- WebRTC may expose participants' public IP addresses to one another.
- GhostChat does not implement the Signal Double Ratchet protocol and has not had an independent security audit. Do not describe it as unhackable or suitable for highly sensitive communications.

## Validation status

The latest GitHub Actions Android debug run for this branch's head commit failed before any job steps started: GitHub did not assign a runner. Therefore, that run did **not** execute tests, typecheck, lint, or the APK build. No APK, signed AAB, physical-device test, two-device messaging test, or Play Store readiness is claimed as passed.

Before release, obtain a fresh successful CI/build run, install the APK on physical Android devices, test chat and offline delivery/FCM, build and verify a signed AAB, and complete the Play Console privacy and Data safety declarations.

## Copyright and license

Created by **brijaZG**. Copyright © 2026 **brijaZG**. All rights reserved for original GhostChat project material created by the author. Third-party libraries and components remain subject to their own licenses and notices. The source-code license is in [LICENSE](LICENSE); this copyright notice does not override third-party licenses.

For permissions, support, or privacy questions: [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com).

See [COPYRIGHT.md](COPYRIGHT.md) for the full attribution notice.
