# Ghost Chat — Google Play release checklist

Current candidate: **0.1.1**  
Application ID: `chat.ghost.app`  
Version code: `11`  
Target SDK: `36` (Android 16)  
Expected Play bundle: `dist/GhostChat-0.1.1.aab`

## Verified in repository / CI

- [x] Android versionName and versionCode are set to 0.1.1 / 11 on the release candidate branch.
- [x] Application ID and launcher label are set.
- [x] compileSdk and targetSdk are 36.
- [x] Signing material is excluded from the repository.
- [x] Manual GitHub Actions workflows are configured for signed AAB generation and GitHub prerelease publishing; signed outputs still require the publisher's secrets.
- [x] Run and verify a new GitHub Actions build for this 0.1.1 migration candidate (run 50165362872; both jobs passed).
- [ ] Verify the current Render production deployment and confirm the offline-mailbox migration is applied.

## Still required before Play submission

- [ ] Resolve the 0.1.0 CI-debug vault migration blocker; the old installed build has no backup export control and its signing key was not retained. Do not uninstall it before a recovery path is verified. 
- [ ] Adult publisher creates and securely backs up the permanent upload key.
- [ ] Adult publisher configures GitHub repository secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`.
- [ ] Run the manual **Google Play release AAB** workflow and confirm the signed AAB artifact exists.
- [ ] Inspect the signed AAB and app details in Play Console.
- [ ] Install the release candidate on physical Android devices and complete functional/regression testing.
- [ ] Verify peer registration, WebRTC signaling, TURN credentials, message encryption/decryption, reconnects, and network failure cases on two physical devices.
- [x] Add encrypted offline mailbox, signed sender verification, recipient contact allowlisting, FCM token registration, generic notification handling, reconnect sync, and acknowledgement code.
- [ ] Confirm the configured Render Firebase service-account variable (`FIREBASE_SERVICE_ACCOUNT_JSON` or legacy `FIREBASE_SERVICE_ACCOUNT`) contains valid JSON; confirm Firebase Cloud Messaging API is enabled and service-account permission is correct. The server now accepts either key name.
- [x] Pass the 0.1.1 TypeScript, unit-test, web-build, and Android debug-build CI checks (run 50165362872; Android artifact workflow 50165362665 also passed).
- [ ] Verify on two physical devices: offline queue, app swiped away, screen locked, notification permission denied, token rotation, reconnect, deduplication, and acknowledgement.
- [ ] Verify app behavior after Android Settings → Force stop; document that FCM is not delivered until the user launches the app again.
- [ ] Review `PRIVACY-POLICY-DRAFT.md` against the exact release and all service-provider / SDK behaviour.
- [ ] Publish the final privacy policy at a public HTTPS URL and link it in Play Console and inside the app.
- [ ] Complete the Play Console Data safety form accurately.
- [ ] Complete app access instructions, content rating, target audience, ads declaration, pricing, and country availability.
- [ ] Prepare the 512 × 512 PNG app icon, 1024 × 500 feature graphic, and real-device screenshots. The repository's SVG files are illustrative artwork, not final Play Store assets.
- [x] Add an illustrative mobile onboarding preview to `docs/ghostchat-mobile-preview.svg` and link it from the README.
- [x] Add step-by-step usage instructions in `docs/HOW-IT-WORKS.md`.
- [ ] Verify the redesigned homepage at mobile, tablet, and desktop viewport sizes and run the axe accessibility workflow.
- [ ] Complete any testing-track or production-access requirements shown in the publisher's Play Console.

## Product limitations to disclose

- Both users need to be online and have each other's Ghost ID added for live messaging.
- Encrypted offline mailbox and generic FCM notification code are present; do not claim dependable delivery until Render setup and two-device tests pass.
- WebRTC may expose peers' public IP addresses to each other.
- Cloudflare TURN credential generation is implemented, but real-device TURN connectivity still needs verification.
- This is not the Signal double ratchet and has not been independently security-audited.

Google Play requires new apps and app updates submitted from 31 August 2026 to target Android 16 / API 36 or higher. Check the [current target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878) again in Play Console before submission.

Do not describe the app as production-ready or claim Google Play approval until the outstanding items above are complete. A successful debug APK build does not prove a signed AAB or a successful Play review.
