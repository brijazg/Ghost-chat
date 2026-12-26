# GhostChat Google Play release checklist

**Current status: NOT READY FOR PUBLIC RELEASE.** This checklist must be completed by the Play Console account owner.

## Build and signing
- [ ] Configure Codemagic environment group `ghostchat-playstore`.
- [ ] Add `GHOSTCHAT_UPLOAD_KEY_BASE64` (base64 of the permanent PKCS12 upload keystore).
- [ ] Add `GHOSTCHAT_KEY_PASS` (upload-key password).
- [ ] Add `GOOGLE_SERVICES_JSON_BASE64` (base64 of the matching Android Firebase client configuration).
- [ ] Keep all secrets only in Codemagic; never commit or paste them into chat.
- [ ] Run the `ghostchat-playstore-aab` workflow using a tag matching `playstore-*`.
- [ ] Verify tests, TypeScript, lint, signed AAB and APK in the Codemagic build logs.
- [ ] Download and inspect `GhostChat-0.1.1.aab`; verify signing certificate and version.
- [ ] Test installation and upgrade on physical Android devices.

## Product and privacy
- [ ] Verify current Render deployment and production database migration.
- [ ] Test two-device live chat, TURN, offline queue, reconnect, duplicate handling, delivery expiry and FCM notifications.
- [ ] Verify Android notification permission states and force-stop limitations.
- [ ] Publish a complete privacy policy at a public HTTPS URL.
- [ ] Confirm every SDK, service provider, data type, retention period and deletion claim in the policy.
- [ ] Complete Play Console Data safety, app access, content rating, target audience, ads declaration, pricing and country availability accurately.
- [ ] Resolve the old 0.1.0 vault migration limitation before advising existing users to update.
- [ ] Do not advertise trial, paid features, 24/7 support or security guarantees until implemented and verified.

## Store assets and listing
- [ ] Review `PLAY-STORE-LISTING.md` and ensure every claim matches the submitted build.
- [ ] Prepare final 512 × 512 PNG app icon.
- [ ] Prepare 1024 × 500 feature graphic.
- [ ] Capture genuine screenshots from the final app on real devices.
- [ ] Add **brijazg-apps@brijazg.com** as the support contact in Google Play Console and verify that the mailbox receives and can answer messages.
- [ ] Complete internal testing and required Play Console testing tracks.
- [ ] Submit for Google Play review only after all blockers are closed.

## Current known blockers
- The repository's privacy policy is a draft, not a published policy.
- No current signed AAB or successful current Codemagic release run has been verified.
- The permanent upload key and Play Console account setup must be controlled by the publisher.
- The current release record says trial and paid entitlement features are not implemented or verified.
- No Google Play approval or public listing is claimed.
