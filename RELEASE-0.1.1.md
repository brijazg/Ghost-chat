# GhostChat 0.1.1 — stable-signing migration candidate

This is a prerelease for controlled migration and device testing. It supersedes the older v0.0.3 prerelease; it is not a declaration of Google Play approval.

## Included
- Android version 0.1.1, versionCode 11.
- WebRTC signaling handling for duplicate/stale SDP and polite-peer rollback.
- Encrypted offline mailbox and generic FCM notification implementation, pending production configuration and device verification.
- Encrypted vault backup export and restore to migrate between installations.
- Signed release APK and Android App Bundle when the publisher's permanent upload-key secrets are configured.

## Migration warning
The earlier CI debug APK was signed with an ephemeral runner-generated debug key. Android cannot install this signed release over that APK. In the old app, export the encrypted vault backup first. Save it securely and keep the original passphrase. Only then uninstall the old debug APK, install this release, import the backup, and unlock with the original passphrase. Do not uninstall if export has not been verified.

## Not yet verified
- Two-device WebRTC and offline delivery on physical devices.
- FCM background notification delivery with production Render/Firebase credentials.
- Google Play internal testing and policy review.
- Independent security audit.

The app has not been independently security-audited and does not implement the Signal double-ratchet protocol.
