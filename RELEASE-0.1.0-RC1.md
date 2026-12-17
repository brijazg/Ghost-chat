# GhostChat 0.1.0 — release candidate 1

Status: NOT READY FOR GOOGLE PLAY SUBMISSION

This branch updates the Android version metadata and artifact naming from alpha 0.0.8 to 0.1.0 (versionCode 10).

## Release gates still open

- Implement server-side encrypted offline message storage with recipient-bound authorization, expiry, retry and deletion after acknowledgement.
- Register and rotate Firebase Cloud Messaging device tokens safely.
- Deliver a generic push notification when a recipient is offline or the app is closed; do not include message plaintext or sensitive sender data in the push payload.
- Fetch pending ciphertext after reconnect, decrypt only on the recipient device, and acknowledge delivery.
- Add tests for duplicate/replayed messages, expired messages, invalid recipients, token rotation, notification permission denial, process death, and reconnect.
- Verify with two physical Android devices, including app force-stop/background cases and different networks.
- Run the GitHub Actions release workflow with the publisher's private signing secrets and inspect the signed AAB.
- Complete privacy policy, Data safety, store listing and Play Console review.

## Known architecture blocker

The current signaling server accepts WebRTC signaling only when both peers are online. It returns recipient offline otherwise. The Android manifest currently has no POST_NOTIFICATIONS permission or Firebase messaging service declaration. A Firebase Messaging dependency alone does not provide token registration, notification handling, or background delivery.

Do not claim offline delivery or closed-app notifications until the above gates are implemented and tested.
