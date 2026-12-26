# GhostChat — product and developer documentation

> Created by **brijazg-apps** · Copyright © 2026 brijazg-apps. All rights reserved for original project material. See [LICENSE](LICENSE).

![GhostChat app artwork](assets/ghostchat-app-icon.svg)

**Support:** [brijazgapps@gmail.com](mailto:brijazgapps@gmail.com)

**Release status:** 0.1.2 preview candidate. Not approved for public Google Play release.

GhostChat is an Android messenger preview with a local passphrase-protected vault, device-side message encryption, peer-to-peer messaging, and encrypted offline-delivery support that still requires device testing.

## Current Android candidate

| Item | Value |
|---|---|
| Version | 0.1.2 · versionCode 12 |
| Application ID | `chat.ghost.app` |
| Minimum Android | SDK 26 |
| Compile / target SDK | 36 |
| Working branch | `security/hardening-0.1.2` |
| Preview server | [ghost-chat-pr-103.onrender.com](https://ghost-chat-pr-103.onrender.com) |
| Signaling origin configured in Android build | `https://ghost-chat-1-r8bj.onrender.com` |

## Security settings

- New vaults use PBKDF2-HMAC-SHA-256 with 1,000,000 iterations and a random 16-byte salt.
- New vault passphrases must contain at least 12 characters.
- Existing 600,000-iteration vaults remain readable and are upgraded on the next successful unlock. The migration rewraps the private-key bundle and re-encrypts vault metadata while preserving message ciphertext.
- Private-key bundles and local vault records use AES-256-GCM.
- Peer messaging uses P-256 ECDH, HKDF-SHA-256, AES-256-GCM, and ECDSA P-256 signatures.
- The signaling service can still observe metadata such as peer fingerprints, delivery times, message sizes, and device tokens.
- WebRTC may expose participants' public IP addresses to one another.
- This project has not had an independent security audit and does not implement the Signal Double Ratchet. Do not describe it as unhackable or suitable for highly sensitive communications.

## 14-day preview and Google Play purchase

A 14-day preview period starts when a new vault is created. Existing vaults without a trial timestamp start the period on their first successful unlock after this update. At expiry, the preview pauses creating chats, sending messages, and accepting incoming messages; users can still unlock the vault and export an encrypted backup.

**Preview limitation:** trial timing is stored on the device and is not tamper-proof. It is not suitable as production entitlement enforcement.

The planned full version remains a €4.99 one-time purchase. The app currently shows a disabled Google Play purchase placeholder. Google Play Billing Client integration, a Play Console product/SKU, server-side purchase-token verification, acknowledgement, and entitlement restoration are not yet connected. Do not collect payments or advertise the purchase as working until those items are implemented and tested.

## Install and test

See **[INSTALLATION.md](INSTALLATION.md)** for Windows prerequisites, source checkout, APK build, Android installation, first-time vault setup, chats, backups, trial behaviour, and troubleshooting.

Quick build from Windows PowerShell (Node.js 22, JDK 17+, Android SDK 36 and build-tools 36.0.0 required):

```powershell
git clone https://github.com/brijazg/Ghost-chat.git
cd Ghost-chat
git checkout security/hardening-0.1.2
npm ci
$env:VITE_GHOSTCHAT_SIGNALING_URL = "https://ghost-chat-1-r8bj.onrender.com"
npm run apk
```

Expected debug APK path after a successful build:

```text
dist/GhostChat-0.1.2-debug.apk
```

Install on a connected device:

```powershell
adb devices
adb install -r .\\dist\\GhostChat-0.1.2-debug.apk
```

Debug APKs are for testing only, not Google Play release packages. Do not uninstall an existing installation or clear app data unless its vault has been safely exported and the signing-key migration is understood.

## Server configuration

The Render service uses Node.js and PostgreSQL. Server-side variables include:

- `DATABASE_URL`
- `TURN_KEY_ID`
- `TURN_KEY_API_TOKEN`
- `FIREBASE_SERVICE_ACCOUNT_JSON`

Keep TURN credentials and Firebase service-account private keys only in Render's encrypted environment settings. Never commit them, include them in the Android app, or paste them into chat. The Firebase client file `android/app/google-services.json` is separate from the server service-account credential.

## Validation status

A successful Render web deployment does not prove Android packaging, Firebase delivery, encryption migration, or two-device chat works. The current Android GitHub Actions attempt has not produced a verified APK artifact. Fresh CI checks, Android device testing, Firebase/FCM verification, signed AAB inspection, and Play Console declarations remain release gates.

Useful checks:

```powershell
npm run typecheck
npm run check:auth
npm test
npm run lint
npm run build
npm run apk
```

The app has not yet been verified on two physical Android devices for live chat, TURN fallback, offline queue, duplicate handling, FCM notifications, or upgrade migration. Do not mark these checks passed without actual test evidence.

## Google Play release

The repository includes a manual signed AAB workflow at [android-play-aab.yml](.github/workflows/android-play-aab.yml). It requires these GitHub Actions secrets:

- `GHOSTCHAT_UPLOAD_KEY_BASE64`
- `GHOSTCHAT_KEY_PASS`
- `GOOGLE_SERVICES_JSON_BASE64`

Never commit the upload keystore or password. Before submission, the publisher must verify the permanent upload key, complete the Play Console app listing and Data safety declarations, publish a final privacy policy, test the signed AAB, and complete internal testing.

## Project files

- [Installation and usage guide](INSTALLATION.md)
- [Google Play release checklist](PLAY-STORE-RELEASE-CHECKLIST.md)
- [Google Play Billing integration plan](docs/PLAY-BILLING-SETUP.md)
- [Release audit](RELEASE-AUDIT-0.1.1.md)
- [Privacy policy draft](PRIVACY-POLICY-DRAFT.md)
- [Security model](SECURITY.md)
- [Copyright](COPYRIGHT.md)
- [License](LICENSE)

## Copyright

Created by **brijazg-apps**. Copyright © 2026 brijazg-apps. All rights reserved for original project material. Third-party components remain subject to their own licenses.

© 2026 brijazg-apps. All rights reserved.
