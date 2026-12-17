# Ghost Chat — Google Play release checklist

Current candidate: alpha 0.0.6  
Application ID: `chat.ghost.app`  
Version code: `6`  
Target SDK: `36` (Android 16)  
Release artifact: `dist/GhostChat-alpha-0.0.6.aab`

## Build preparation

- [x] Set a new Android version code and version name.
- [x] Set the launcher label to Ghost Chat.
- [x] Target API 36, the current Google Play target requirement for new apps and updates.
- [x] Keep the signing key out of the repository.
- [x] Add a manual GitHub Actions workflow for a signed AAB.
- [ ] Adult publisher creates and securely backs up the upload key.
- [ ] Adult publisher configures GitHub repository secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`, or builds locally on a trusted computer.
- [ ] Run the manual workflow and inspect the resulting AAB in Play Console.

## Required before Play review

- [ ] Replace the support email placeholder in `PRIVACY-POLICY-DRAFT.md`.
- [ ] Review the privacy policy against the final app and all SDK/network behaviour.
- [ ] Publish the privacy policy as a public HTTPS webpage.
- [ ] Link the privacy policy in the Play Store listing and inside the app.
- [ ] Complete the Play Console Data safety form accurately.
- [ ] Complete app access instructions, content rating, target audience, ads declaration, pricing, and country availability.
- [ ] Prepare a 512 × 512 PNG app icon, a 1024 × 500 feature graphic, and real-device screenshots.
- [ ] Verify live messaging between two physical Android devices, including connection failure and offline cases.
- [ ] Test the signed AAB through Play internal/closed testing.

## Account-specific testing

For personal developer accounts created after 13 November 2023, Google Play currently requires a closed test with at least 12 testers opted in continuously for at least 14 days before applying for production access. This requirement may not apply to other account types; verify it in the adult publisher's Play Console.

## Known product limitations to disclose

- Both users need to be online and have each other's Ghost ID added for live messaging.
- No durable offline queue, push delivery, or delivered/read acknowledgements in this alpha.
- WebRTC may expose peers' public IP addresses to each other.
- No TURN service is configured, so some networks may prevent direct peer connections.
- This is not the Signal double ratchet and has not been independently security-audited.

Do not submit the app as production-ready until the outstanding items above are complete. Google Play approval is not guaranteed by a successful build.
