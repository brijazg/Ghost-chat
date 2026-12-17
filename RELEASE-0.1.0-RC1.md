# GhostChat 0.1.1 — stable migration candidate

Status: RELEASE CANDIDATE — NOT READY FOR GOOGLE PLAY SUBMISSION

This branch updates the Android version metadata and artifact naming from alpha 0.0.8 to 0.1.1 (versionCode 11).

## Release gates still open

- [x] Add server-side encrypted offline message storage with sender-signature checks, recipient contact allowlisting, expiry, inbox limits, and deletion after acknowledgement.
- [x] Add signed device registration and FCM data-message sender; notification payload contains only a generic event.
- [x] Add Android FCM token bridge, runtime notification permission, and generic background notification service.
- [x] Add foreground/reconnect inbox sync and message deduplication.
- [ ] Configure Render secret `FIREBASE_SERVICE_ACCOUNT_JSON` and verify the FCM API/service-account permissions.
- [ ] Pass automated TypeScript, unit-test, web-build, and Android debug-build checks.
- [ ] Test duplicate/replayed messages, expired messages, invalid recipients, token rotation, notification permission denial, process death, and reconnect on two physical devices.
- Verify with two physical Android devices, including app force-stop/background cases and different networks.
- Run the GitHub Actions release workflow with the publisher's private signing secrets and inspect the signed AAB.
- Complete privacy policy, Data safety, store listing and Play Console review.

## Known architecture blocker

The current signaling server accepts WebRTC signaling only when both peers are online. It returns recipient offline otherwise. The Android manifest currently has no POST_NOTIFICATIONS permission or Firebase messaging service declaration. A Firebase Messaging dependency alone does not provide token registration, notification handling, or background delivery.

Do not claim offline delivery or closed-app notifications until the above gates are implemented and tested.
