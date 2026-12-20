# Ghost Chat — Google Play listing status

**Status: release candidate / draft only.** This document is aligned with the repository's current 0.1.1 candidate. It is not a claim of Google Play approval or production readiness.

## Current technical candidate

- Android version: **0.1.1**
- Version code: **11**
- Application ID: `chat.ghost.app`
- Target SDK: **36** (Android 16)
- Minimum SDK: **26**
- Candidate branch: `release/0.1.1-stable`
- Current README: [README.md](README.md)
- Artwork currently in the repository: [GhostChat SVG app artwork](assets/ghostchat-app-icon.svg) — illustrative only, not a Play Store-ready PNG icon.
- [Mobile app interface preview](docs/ghostchat-mobile-preview.svg) — illustrative onboarding screen, not a captured screenshot from a signed APK.
- [How the app works](docs/HOW-IT-WORKS.md) — setup, Ghost ID exchange, chats, Drop, backup/restore, and limitations.

## Listing copy

The current bilingual store-listing copy is maintained in [PLAY-STORE-LISTING-DRAFT.md](PLAY-STORE-LISTING-DRAFT.md). Check every feature claim against the exact signed release build before publishing.

The listing must accurately disclose:

- Live peer-to-peer messaging requires both participants to be online and have each other's public Ghost ID added.
- Encrypted offline mailbox and generic FCM notification code are present in the 0.1.1 candidate, but dependable delivery is not verified until production configuration and two-device tests pass.
- Android force-stop prevents background FCM delivery until the user launches the app again.
- WebRTC may expose participants' public IP addresses to one another.
- The app has not had an independent security audit and does not implement the Signal double-ratchet protocol.

Do not claim guaranteed delivery, Signal protocol compatibility, independent security certification, zero data sharing, or Google Play approval.

## Required store assets

- 512 × 512 PNG app icon.
- 1024 × 500 feature graphic.
- Current screenshots captured from the final signed release candidate on physical devices.

The repository SVG artwork is not a substitute for these assets.

## Remaining release gates

- Resolve the earlier 0.1.0 CI-debug vault migration blocker before advising existing users to uninstall or replace that installation.
- Configure the permanent upload key securely and run the signed AAB workflow.
- Verify Render database migration, TURN, Firebase service-account configuration, and FCM delivery.
- Complete two-device functional and regression testing.
- Publish a reviewed privacy policy and complete Play Console Data safety and other declarations.
- Resolve the GitHub account billing lock that prevented Actions runners from starting, then rerun the latest Security, CodeQL, and Android APK workflows successfully.
- Complete accessibility testing; WCAG 2.2 AA conformance is not currently verified.

See [PLAY-STORE-RELEASE-CHECKLIST.md](PLAY-STORE-RELEASE-CHECKLIST.md) and [RELEASE-TEST-REPORT.md](RELEASE-TEST-REPORT.md) for details.
