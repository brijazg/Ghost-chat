# GhostChat 0.1.1 — consolidated release record

**Status: prerelease / migration candidate. Not approved for Google Play.**  
**Created by:** brijazg-apps
**Support contact:** brijazg-apps@brijazg.com  
**Copyright:** © 2026 brijazg-apps. All rights reserved for original project material.  
**Android version:** 0.1.1 · **versionCode:** 11 · **Application ID:** `chat.ghost.app`  
**SDK:** compile/target 36 · minimum 26

This file is the release record for version 0.1.1. See the separate [Google Play listing draft](PLAY-STORE-LISTING.md), [release checklist](PLAY-STORE-RELEASE-CHECKLIST.md), and [iPhone installation status](IOS-INSTALLATION.md).

## Product and pricing update — 23 December 2026

The requested model is a **7-day trial** with a planned **5-minute per-chat session limit**, plus a **€4.99 one-time full version**. Automatic deletion of trial chat data on sign-out, trial enforcement, paid entitlements, and purchase verification are **not implemented or verified**. The Revolut link is reserved for voluntary development donations only and must not unlock app features. Do not publish paid access until the billing and entitlement flow passes testing.

## Release contents

- WebRTC signaling handling for duplicate/stale SDP and polite-peer rollback.
- Encrypted offline mailbox implementation, signed sender verification, recipient contact allowlisting, FCM token registration, generic notification handling, reconnect sync, and delivery acknowledgements. Production configuration and device tests remain required.
- Encrypted vault backup export and restore for future migrations.
- The Codemagic `ghostchat-playstore-aab` workflow is prepared to build a signed release AAB once the publisher configures its signing and Firebase secrets.
- Android debug APKs are for testing only and are not Google Play release packages.

## Important migration warning

The earlier 0.1.0 CI debug APK was signed with an ephemeral runner-generated debug key. That private key was not retained. The 0.1.0 app also lacks the vault export control. Therefore:
- Do not uninstall the existing 0.1.0 CI-debug installation or clear its app storage until a recovery path is verified.
- A differently signed APK cannot update that installation in place.
- The 0.1.1 export/restore feature supports future migrations after 0.1.1 is installed; it cannot export the vault from the old 0.1.0 installation.
- Lossless recovery from that specific old installation remains unresolved.

## Historical automated test evidence

The earlier candidate commit had successful recorded checks:
- [Web/server CI and Android debug build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872).
- [Additional Android debug APK build](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665).

These are historical results, not proof that the current branch is green. Later GitHub Actions attempts were not green and available job records did not establish that source test steps ran. No successful current Codemagic build or signed AAB is claimed.

## Required before public release

- [ ] Configure Codemagic environment group `ghostchat-playstore` with `GHOSTCHAT_UPLOAD_KEY_BASE64`, `GHOSTCHAT_KEY_PASS`, and `GOOGLE_SERVICES_JSON_BASE64`. Keep secrets out of Git and chat.
- [ ] Run the `ghostchat-playstore-aab` workflow using a tag matching `playstore-*`.
- [ ] Inspect the signed AAB and APK and verify the signing certificate and version.
- [ ] Verify Render production deployment and confirm database migration `migrations/202612170001_offline_delivery.sql` is applied.
- [ ] Confirm server-side Firebase service-account configuration and matching Firebase Android client configuration.
- [ ] Test two physical Android devices: peer registration, WebRTC, TURN, message encryption/decryption, offline queue, reconnect, deduplication, expiry, untrusted sender rejection, token rotation, acknowledgements, and notification permission states.
- [ ] Verify app-swiped-away and Android Force stop behavior. Force stop prevents FCM delivery until the user launches the app again.
- [ ] Resolve the old 0.1.0 local-vault migration blocker before advising existing users to replace the app.
- [ ] Review and publish a complete privacy policy at a public HTTPS URL.
- [ ] Implement and test the 7-day trial expiry, 5-minute per-chat limit, and trial data clearing on sign-out; do not advertise any control as active until verified.
- [ ] Configure Google Play Billing for the one-time €4.99 lifetime purchase and verify purchases and entitlements securely.
- [ ] Do not promise 24/7 or live-chat support until an actual support team and coverage process exist.
- [ ] Complete Play Console Data safety, app access, content rating, target audience, ads declaration, pricing, and country availability accurately.
- [ ] Prepare final 512 × 512 PNG app icon, 1024 × 500 feature graphic, and real-device screenshots. Repository SVGs are illustrative only.
- [ ] Complete internal testing and Google Play review. No approval is claimed.

## Technical configuration

- Android application ID: `chat.ghost.app`
- Android version: `0.1.1`, versionCode `11`
- compileSdk/targetSdk: `36`; minSdk: `26`
- Gradle wrapper: `8.14.9`; Android Gradle Plugin: `8.13.2`
- Client signaling origin is supplied through `VITE_GHOSTCHAT_SIGNALING_URL` and must be HTTPS.
- Expected Play bundle: `dist/GhostChat-0.1.1.aab`; signed test APK: `dist/GhostChat-0.1.1.apk`.

## Security and product limitations

- Passphrase-derived keys use PBKDF2-SHA-256; message encryption uses P-256, HKDF-SHA-256, and AES-256-GCM as implemented by the app.
- This is not the Signal double-ratchet protocol.
- WebRTC may expose peers' public IP addresses to each other.
- The signaling service may see peer presence, connection metadata, sender/recipient fingerprints, delivery timestamps, message sizes, and FCM device tokens. It is not intended to receive message plaintext.
- Offline delivery and notifications are best-effort until production setup and two-device testing pass.
- The app has not had an independent security audit. Do not describe it as unhackable, certified, or guaranteed secure.
- The privacy policy remains a draft until reviewed and published.

## Copyright and third-party notices

GhostChat was created by **brijazg-apps**. Copyright © 2026 brijazg-apps. All rights reserved for original GhostChat code, documentation, branding, and assets owned by the copyright holder. Third-party libraries, tools, fonts, assets, and other components remain subject to their respective owners' licenses and notices.
