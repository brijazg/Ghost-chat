# GhostChat 0.1.1 — branch recovery and release audit

Audit date: 2026-12-24
Target branch: `release/0.1.1-stable`
Protected branch: `main` (not modified)

## Branch recovery

The branch `release/0.1.1-stable` was absent from the repository branch list. It has been recreated from the preserved `Encrypted_host_Chat` tag at commit `15fa292e6f7bec01b785a797188667c521e60529e03483e07490bc802732ae8d`.

Comparison against `main` shows that `main` contains 96 commits beyond this recovery point. This is not a small, isolated patch set. The newer branch includes application, Android, privacy, CI, migration, and release-document changes. It must not be merged wholesale into the recovered stable branch without reviewing and testing those changes.

## Checks completed during this audit

- Confirmed Android application ID: `chat.ghost.app`.
- Confirmed candidate version: `0.1.1`, versionCode `11`, target SDK `36`.
- Confirmed Android debug APK workflow exists and is configured to run on pushes to this branch.
- Confirmed a separate manual Google Play AAB workflow exists.
- Confirmed the Play AAB workflow requires publisher-managed upload-key secrets.
- Confirmed Firebase client configuration is not committed on the recovered branch; debug build can omit Firebase configuration if its CI secret is absent.
- Confirmed the release record identifies trial expiry, 5-minute chat cap, sign-out data clearing, Play Billing and purchase verification as not implemented or not verified.
- Confirmed the privacy policy is a draft and production service-provider/retention details require verification.
- Confirmed historical CI failures exist on the newer main branch. They are not evidence that this recovered branch passed or failed.

## Automated build status

A push to this branch should start the Android debug workflow. The resulting run must be inspected before reporting a successful build. No successful APK artifact is claimed by this audit.

## Release blockers

1. Obtain a fresh successful debug build and inspect the APK artifact.
2. Run the app on two physical Android devices and verify registration, live signaling, WebRTC, E2E encryption/decryption, reconnect and offline delivery.
3. Diagnose the reported `Failed to fetch` against the configured Render signaling origin and production CORS/network behavior.
4. Configure Firebase client and server credentials securely; verify FCM delivery and notification permission behavior.
5. Confirm the permanent upload keystore and secret configuration; never commit signing material.
6. Implement and verify the advertised trial rules and Google Play Billing entitlement flow, or remove those claims from the listing.
7. Finalize the privacy policy and Play Console Data safety declarations against actual production behavior.
8. Complete store listing assets, app access instructions, content declarations and internal testing.
9. Resolve migration compatibility for users of earlier debug-signed builds before asking them to uninstall or replace existing installations.

## Security statement

The current evidence does not establish an independent security audit or absolute confidentiality. Do not market the app as unbreakable or claim law-enforcement-proof encryption. Security claims must match the implemented protocol and be independently reviewed.

## Decision

**NOT READY for public Google Play release.** Continue controlled testing on `release/0.1.1-stable`. Do not modify `main` or publish a production release until all blockers are closed.
