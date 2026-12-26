# GhostChat 0.1.2 — Google Play release checklist

**Current status: NOT READY for public Google Play submission.**  
**Preview:** https://ghost-chat-pr-103.onrender.com  
**Android application ID:** `chat.ghost.app`  
**Candidate version:** 0.1.2 · versionCode 12  
**Support:** brijazgapps@gmail.com

## Confirmed

- [x] Blue 0.1.2 preview is deployed on the Render Free service.
- [x] Render reports a successful web build and live service.
- [x] Database migration command completed with `[migrate] up to date.`.
- [x] Play AAB workflow output names now match the 0.1.2 build script.
- [x] Privacy-policy draft support email matches the published support contact.

## Required before release

- [ ] Obtain a fresh successful Android debug build and inspect the APK. The latest GitHub Actions attempt failed before producing a verified artifact; no successful build is claimed.
- [ ] Run crypto self-tests for the 1,000,000-iteration KDF and verify 600,000-iteration legacy vault migration on a real backup copy.
- [ ] Restore reliable CI runner execution and get green unit tests, typecheck, lint, and security checks.
- [ ] Run browser E2E and accessibility audits against the actual deployed preview URL.
- [ ] Test vault creation, unlock, wrong-passphrase handling, lock, export, restore, and deletion on physical Android devices.
- [ ] Test two physical devices on different networks: Ghost ID exchange, fingerprint verification, live WebRTC, TURN fallback, message encryption/decryption, reconnect, offline queue, duplicate prevention, expiry, and invalid sender rejection.
- [ ] Verify Firebase client project configuration and server-side FCM credentials. Keep service-account credentials only in Render secrets.
- [ ] Verify notification permission, token refresh, app backgrounding, app-swiped-away behavior, and Android Force stop behavior.
- [ ] Confirm the Render production signaling service and PostgreSQL migration state. The PR preview being live does not by itself prove production configuration.
- [ ] Confirm the permanent Play upload key is held by the Play Console account owner and backed up securely. Do not commit or share the keystore or password.
- [ ] Add the required repository secrets for the manual signed AAB workflow: `GHOSTCHAT_UPLOAD_KEY_BASE64`, `GHOSTCHAT_KEY_PASS`, and `GOOGLE_SERVICES_JSON_BASE64`.
- [ ] Complete the steps in [Google Play Billing integration plan](docs/PLAY-BILLING-SETUP.md); keep the in-app purchase button disabled until native BillingClient and server verification pass.
- [ ] Run the manual signed AAB workflow, inspect the AAB signature, package ID, versionCode, target SDK, and APK install/update behavior.
- [ ] Resolve compatibility and vault migration for existing 0.1.0 / 0.1.1 installations before asking users to uninstall or update.
- [ ] Finalize and publish the privacy policy at a stable public HTTPS URL after verifying actual production data flows, providers, and retention.
- [ ] Complete Play Console Data safety, app access, content rating, target audience, ads, pricing, countries, and declarations accurately.
- [ ] Prepare final 512×512 app icon, 1024×500 feature graphic, and genuine device screenshots.
- [ ] Complete Google Play internal testing and review before production rollout.

## Features that must not be advertised as available until implemented and tested

- The 14-day local preview timer is not tamper-proof and must not be represented as production-grade trial enforcement.
- The €4.99 one-time Google Play purchase button is a disabled placeholder; native BillingClient integration, Play Console product setup, server-side purchase-token verification, acknowledgement and restore are still required.
- No automatic deletion of vault or chat data on trial expiry is performed; users retain access to unlock and export their encrypted vault.
- 24/7 or live human support.
- Independent security audit or Signal Double Ratchet compatibility.

A debug APK is for testing only. A successful web deployment is not proof of a signed Android release. Do not publish or describe GhostChat as ready until all required checks are completed.
