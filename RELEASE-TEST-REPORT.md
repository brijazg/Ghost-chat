# Ghost Chat alpha 0.0.8 — build and release verification report

Date: 2026-12-17  
Repository: `brijazg/Ghost-chat`  
Verified source commit: `0871c06c36f0dc6b50a6a715a458cd93d06f9d22c00f597f03034ecb13fe76f9`

## Automated build verification

- GitHub Actions workflow: **Android alpha 0.0.8 debug APK**.
- Run: [49999070974](https://github.com/brijazg/Ghost-chat/actions/runs/49999070974).
- Result: **success**.
- The job completed checkout, Node.js setup, Java setup, Android SDK package installation, Gradle setup, dependency installation, debug APK build, and artifact upload successfully.
- Artifact: `GhostChat-alpha-0.0.8-debug` (3,367,356 bytes at time of inspection; retained until 31 December 2026).
- This confirms that the CI runner produced and uploaded the debug APK. It does not confirm that the app was installed or exercised on a physical device.

## Backend deployment check

- Render service: `Ghost-chat`.
- Deployment for the verified commit was reported as **live** on 17 December 2026.
- Render logs show a successful build, the Node server starting, and the service becoming live.
- The Cloudflare TURN credential endpoint is implemented in `src/lib/multiplayer/signaling.server.ts`; it requires the server-side `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` variables.
- No request logs for `/api/rtc` were available in the inspected Render log window, so the TURN endpoint response and live peer signaling were not independently verified in this check.

## Release workflow correction

- Updated `.github/workflows/android-play-aab.yml` to use the current 0.0.8 AAB/APK filenames rather than the obsolete 0.0.6 artifact path.
- The signed release workflow remains manual and requires the publisher's upload-key secrets.
- No signed AAB is claimed as built in this report.

## Not verified yet

- Full automated unit/type/lint suite on the current commit.
- Signed release AAB generation and signature inspection.
- Installation and regression testing on physical Android devices.
- Two-device live message exchange, TURN negotiation, network switching, and reconnect behaviour.
- Offline delivery, push notifications while the app is closed, and delivered/read receipts; these features are not implemented in this alpha.
- Final privacy policy publication, Play Console Data safety declarations, listing assets, and Play review.

## Release decision

**Status: debug build verified; not yet ready for Play submission.**

The next release gate is for the responsible adult publisher to configure the signing secrets and run the manual signed-AAB workflow. Physical-device testing and all Play Console/privacy requirements must also be completed before submission.
