# GhostChat 0.1.1 — stable-signing migration candidate

This is a prerelease for controlled migration and device testing. It supersedes the older v0.0.3 prerelease; it is not a declaration of Google Play approval.

## Included
- Android version 0.1.1, versionCode 11.
- WebRTC signaling handling for duplicate/stale SDP and polite-peer rollback.
- Encrypted offline mailbox and generic FCM notification implementation, pending production configuration and device verification.
- Encrypted vault backup export and restore to migrate between installations.
- Signed release APK and Android App Bundle when the publisher's permanent upload-key secrets are configured.

## Migration warning
The earlier CI debug APK was signed with an ephemeral runner-generated debug key. Android cannot install this signed release over that APK. The existing 0.1.0 CI-debug app does not contain the new backup-export control, and its temporary signing key was not retained. Do not uninstall that installation. A recovery path for its local vault is still required. The 0.1.1 export/restore controls are intended for future migrations after this build is installed.

## Not yet verified
- Two-device WebRTC and offline delivery on physical devices.
- FCM background notification delivery with production Render/Firebase credentials.
- Google Play internal testing and policy review.
- Independent security audit.

The app has not been independently security-audited and does not implement the Signal double-ratchet protocol.
