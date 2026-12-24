# Ghost Chat 0.1.1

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
- A hosted web client is not equivalent to a fixed APK: the host can change the JavaScript it serves.

## Validation status

Automated CI is currently **not confirmed green**. The latest workflow attempt on 24 December 2026 failed before any job steps ran (GitHub reported no runner assignment), so it did not test the source code. Previous successful CI results are historical and do not validate the current commit.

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

## License

MIT. See [LICENSE](LICENSE).

© 2026 brijazg-apps.
