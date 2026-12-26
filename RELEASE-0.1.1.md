# GhostChat 0.1.1 — consolidated release record

**Status: prerelease / migration candidate. Not approved for Google Play.**  
**Created by:** brijaZG · **Contact:** brijazgapps@gmail.com  
**Copyright:** © 2026 brijaZG. All rights reserved for original project material.  
**Android version:** 0.1.1 · **versionCode:** 11 · **Application ID:** `chat.ghost.app`  
**SDK:** compile/target 36 · minimum 26

This file is the single release record for version 0.1.1. It consolidates the former release note, release test report, Play listing draft/status, and Play release checklist.

## Product and pricing update — 23 December 2026

The requested model is a **7-day trial** with a planned **5-minute per-chat session limit**, plus a **€4.99 one-time full version**. Automatic deletion of trial chat data on sign-out, trial enforcement, paid entitlements, and purchase verification are **not implemented or verified**. The Revolut link is reserved for voluntary development donations only and must not unlock app features. Digital-feature purchases for a Play-distributed app generally require Google Play Billing unless an applicable exception/program is approved and enrolled. Do not publish paid access until the billing and entitlement flow passes testing.

### Short public update (draft — not a release announcement)

GhostChat 0.1.1 remains in prerelease testing. The development branch now contains server-backed 7-day trial and 5-minute per-peer-chat checks plus Google Play Billing client and server-verification code. The Play Console product, service-account configuration, and physical-device purchase tests are still outstanding. Revolut remains a voluntary donation option only. Security, device, billing, and store-release checks remain in progress.

## Blue interface update — development branch

The branch `ui/blue-vault-onboarding` contains a visual refresh of the onboarding screen: dark navy and blue palette, cyan-blue accent, updated wallpaper, improved input and backup card styling, and corrected codename prompt. The change intentionally leaves vault creation, passphrase handling, encrypted backup import, and cryptographic modules unchanged.

This is source-level work only. The Android APK/AAB has not yet been built or tested from this branch. Do not treat the interface update as a signed release.

## Google Play Billing and trial implementation

The development branch now includes:
- Native Google Play Billing 6.2.1 purchase-sheet integration for the one-time product ID `ghostchat_full_lifetime`.
- Restore-purchases query through the same Google Play account.
- Server verification against the Google Play Android Publisher API using `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
- A persistent PostgreSQL lifetime-entitlement record tied to the active Ghost ID fingerprint.
- A server-backed 7-day trial and a 5-minute elapsed-time limit per peer chat. Trial records are stored in PostgreSQL and duplicate chat threads with the same peer share the same trial timer.

**Not yet production-ready:** the Play Console product and €4.99 localized price must be created by the publisher; the service account must be linked to the Play Console app and configured in Render; persistent PostgreSQL must be enabled; and a Play internal-testing build must be installed and exercised by license testers. The branch has not yet passed a fresh Android build or runtime billing test. Refund/revocation notifications, billing edge cases, trial abuse controls, and independent review remain release gates. Do not claim that a real purchase has been completed until a test purchase is verified by Google Play.
## Release contents

- WebRTC signaling handling for duplicate/stale SDP and polite-peer rollback.
- Encrypted offline mailbox implementation, signed sender verification, recipient contact allowlisting, FCM token registration, generic notification handling, reconnect sync, and delivery acknowledgements. Production configuration and device tests remain required.
- Encrypted vault backup export and restore for future migrations.
- Signed release APK and Android App Bundle can be built only after the publisher configures the permanent upload key and required Firebase client configuration.
- Android debug APKs are for testing only and are not suitable for Play Store submission.

## Important migration warning

The earlier 0.1.0 CI debug APK was signed with an ephemeral runner-generated debug key. That private key was not retained. The 0.1.0 app also lacks the vault export control. Therefore:

- Do not uninstall the existing 0.1.0 CI-debug installation or clear its app storage until a recovery path is verified.
- A differently signed APK cannot update that installation in place.
- The 0.1.1 export/restore feature supports future migrations after 0.1.1 is installed; it cannot export the vault from the old 0.1.0 installation.
- Lossless recovery from that specific old installation remains unresolved.

## Historical automated test evidence

The earlier candidate commit `9f36ff5e6e3d796b74f1ceda6abee0b2dd884a6af170d0a54953c2e1ee6be48d` had successful recorded checks:

- [Web/server CI, TypeScript, unit tests, production build and Android debug APK](https://github.com/brijazg/Ghost-chat/actions/runs/50165362872) — both jobs passed at that time.
- [Android debug APK workflow](https://github.com/brijazg/Ghost-chat/actions/runs/50165362665) — build and artifact upload passed at that time.

These are historical results, not proof that the current branch is green. CI fixes from [PR #79](https://github.com/brijazg/Ghost-chat/pull/79) were merged into `main` on 23 December 2026 in commit [`0e7cedf`](https://github.com/brijazg/Ghost-chat/commit/0e7cedfd8050d20f6674606d51b6260e9448dcb8e4bb1fdf26b2053e35be6b8f). Current GitHub Actions attempts on that commit are **not green**: Android debug, Security/test, and CodeQL report failures; the first axe and E2E attempts also report failures, while later axe/E2E runs were skipped. The available job records contain no executed steps and downloadable logs were unavailable, so the failures cannot be attributed to application test assertions and no successful test/build result can be claimed. The PR record reports a GitHub billing-authorization lock; restore Actions access and obtain fresh runs before claiming validation. Vercel commit statuses are mixed, with both successful and failed checks.

## Required before public release

- [ ] Restore GitHub Actions access; resolve the failed billing authorization with GitHub Support/bank. Do not retry an unexplained charge.
- [x] Merge PR #79 into `main` (commit `0e7cedf`). Fresh Actions validation is still blocked; see the current validation record above.
- [ ] Verify Render production deployment and confirm database migration `migrations/202612170001_offline_delivery.sql` is applied.
- [ ] Confirm server-side Render variable `FIREBASE_SERVICE_ACCOUNT_JSON` (or supported legacy `FIREBASE_SERVICE_ACCOUNT`) contains valid service-account JSON with FCM send permission. Keep it server-side only.
- [ ] Confirm Firebase project matches the Android client configuration.
- [ ] Configure the permanent upload key and GitHub secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`. Never commit or share the key/password.
- [ ] Run the manual **Google Play release AAB** workflow and inspect the signed AAB and APK.
- [ ] Test two physical Android devices: peer registration, WebRTC, TURN, message encryption/decryption, offline queue, reconnect, deduplication, expiry, untrusted sender rejection, token rotation, acknowledgements, and notification permission states.
- [ ] Verify app-swiped-away and Android Force stop behavior. Force stop prevents FCM delivery until the user launches the app again.
- [ ] Resolve the old 0.1.0 local-vault migration blocker before advising existing users to replace the app.
- [ ] Review and publish a complete privacy policy at a public HTTPS URL.
- [ ] Implement and test the 7-day trial expiry, 5-minute per-chat limit, and trial data clearing on sign-out; do not advertise any control as active until verified.
- [ ] Configure Google Play Billing for the one-time €4.99 lifetime purchase and verify purchases and entitlements securely; the responsible publisher must complete store-account setup.
- [ ] Do not promise 24/7 or live-chat support until an actual support team and coverage process exist.
- [ ] Do not advertise enhanced encryption until the implementation is complete, independently reviewed, and documented.
- [ ] Keep the Revolut link strictly as an optional voluntary donation that unlocks no digital features.
- [ ] Complete Play Console Data safety, app access, content rating, target audience, ads declaration, pricing, and country availability accurately.
- [ ] Prepare final 512 × 512 PNG app icon, 1024 × 500 feature graphic, and real-device screenshots. Repository SVGs are illustrative only.
- [ ] Run accessibility checks and review their actual report. WCAG 2.2 AA conformance is not currently verified.
- [ ] Complete Google Play review; no approval is claimed.

## Store listing copy

### English (en-US)

**App name:** Ghost Chat: Private Messenger  
**Short description:** On-device encrypted messaging with live peer-to-peer connections.

Ghost Chat is a messenger built around an encrypted vault that stays on your device.

**Features**
- Create a local vault protected by a passphrase.
- Exchange messages encrypted on the sending device.
- Connect directly to another online device using a public Ghost ID.
- Verify a contact's safety code before trusting the connection.
- Share an encrypted Drop when a live connection is not available.
- Remove your local vault from the device when you choose.

**How it works**  
Your passphrase is used on your device to derive encryption keys. Private-key material is stored in encrypted form in the local vault. Message contents are encrypted before they are sent. A signaling server exchanges temporary connection information so two online devices can find one another; it is not intended to store chat message bodies.

**Important limitations**
- This release is a beta candidate and must be tested on supported devices before public rollout.
- Both participants need to be online at the same time for live peer-to-peer messaging.
- Encrypted offline mailbox and generic push-notification code are included, but availability depends on server configuration, Android notification permission, and network conditions. Delivery is not guaranteed. There are no read receipts.
- Some networks may prevent a direct connection.
- WebRTC may reveal participants' public IP addresses to one another.
- Ghost Chat is not the Signal app and does not implement the Signal double-ratchet protocol.
- The app has not undergone an independent security audit. Do not rely on it for emergency communications or as a guarantee of absolute security.
- If you forget your passphrase, the developer cannot recover your vault.

Create a strong, unique passphrase and keep your device secure. You can export an encrypted vault backup for migration; the original passphrase is required to unlock it.

### Croatian (hr)

**Naziv aplikacije:** Ghost Chat: privatne poruke  
**Kratki opis:** Šifrirane poruke na uređaju i razgovori uživo izravno između uređaja.

Ghost Chat je aplikacija za razmjenu poruka s lokalnim šifriranim trezorom koji ostaje na vašem uređaju.

**Što možete raditi**
- Izraditi lokalni trezor zaštićen zaporkom.
- Slati poruke koje se šifriraju na uređaju pošiljatelja.
- Povezati se s drugim uređajem koji je trenutačno na mreži putem javnog Ghost ID-a.
- Provjeriti sigurnosni kod kontakta prije uspostavljanja povjerenja.
- Podijeliti šifrirani Drop kada izravna veza nije dostupna.
- Izbrisati lokalni trezor s uređaja kada to želite.

**Kako radi**  
Zaporka se koristi na vašem uređaju za izvođenje ključeva za šifriranje. Privatni kriptografski ključevi pohranjuju se u šifriranom obliku u lokalnom trezoru. Sadržaj poruka šifrira se prije slanja. Poslužitelj za povezivanje razmjenjuje privremene podatke potrebne da se dva uređaja na mreži pronađu; nije namijenjen pohrani sadržaja razgovora.

**Važna ograničenja**
- Ovo je beta-verzija koja se mora testirati na podržanim uređajima prije javnog objavljivanja.
- Oba sudionika moraju istodobno biti na mreži za razgovor uživo.
- Uključeni su šifrirani offline pretinac i generičke push obavijesti, ali ovise o konfiguraciji poslužitelja, dopuštenju Android obavijesti i mrežnim uvjetima. Dostava nije zajamčena. Nema potvrda čitanja.
- Neke mreže mogu onemogućiti izravno povezivanje.
- WebRTC može otkriti javne IP adrese sudionika jedno drugome.
- Ghost Chat nije aplikacija Signal i ne koristi Signalov double-ratchet protokol.
- Aplikacija nije prošla neovisnu sigurnosnu reviziju. Nemojte je koristiti za hitne komunikacije niti smatrati da jamči apsolutnu sigurnost.
- Ako zaboravite zaporku, razvojni tim ne može vratiti vaš trezor.

Odaberite snažnu, jedinstvenu zaporku i zaštitite svoj uređaj. Možete izvesti šifriranu sigurnosnu kopiju trezora za migraciju; za otključavanje je potrebna izvorna zaporka.

## Technical configuration

- Android application ID: `chat.ghost.app`
- Android version: `0.1.1`, versionCode `11`
- compileSdk/targetSdk: `36`; minSdk: `26`
- Gradle wrapper: `8.14.9`; Android Gradle Plugin: `8.13.2`
- Client signaling origin is supplied through `VITE_GHOSTCHAT_SIGNALING_URL` and must be HTTPS.
- Render server secrets: `DATABASE_URL`, `TURN_KEY_ID`, `TURN_KEY_API_TOKEN`, and Firebase service-account JSON. Keep all private credentials on the server.
- Expected Play bundle: `dist/GhostChat-0.1.1.aab`; signed test APK: `dist/GhostChat-0.1.1.apk`.

## Security and product limitations

- Passphrase-derived keys use PBKDF2-SHA-256; message encryption uses P-256, HKDF-SHA-256, and AES-256-GCM as implemented by the app.
- This is not the Signal double-ratchet protocol.
- WebRTC may expose peers' public IP addresses to each other.
- The signaling service may see peer presence, connection metadata, sender/recipient fingerprints, delivery timestamps, message sizes, and FCM device tokens. It is not intended to receive message plaintext.
- Offline delivery and notifications are best-effort until production setup and two-device testing pass.
- The app has not had an independent security audit. Do not describe it as unhackable, certified, or guaranteed secure.
- The privacy policy remains a draft until reviewed and published.

## Copyright and third-party notices

GhostChat was created by **brijaZG**. Copyright © 2026 brijaZG. All rights reserved for original GhostChat code, documentation, branding, and assets owned by the copyright holder. See the repository `LICENSE` for the restrictions and permission process.

Third-party libraries, tools, fonts, assets, and other components remain subject to their respective owners' licenses and notices. This project copyright notice does not claim ownership of third-party material.
