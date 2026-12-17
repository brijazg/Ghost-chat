# Ghost Chat alpha 0.0.6

Android messenger with a passphrase-protected local vault and end-to-end encrypted, peer-to-peer live messaging. Message bodies are not stored by the signaling server.

## Alpha 0.0.6 release preparation

- Android versionCode is 6 and versionName is alpha 0.0.6.
- App launcher label is normalized to Ghost Chat.
- Android targets API 36 and uses compileSdk 36.
- GitHub Actions builds a debug APK; a separate manual Play AAB workflow requires the publisher's upload-key and password secrets.
- The release upload key must be generated and controlled by the adult publisher on a trusted computer. Never commit the keystore or password.

## Alpha 0.0.5 changes

- Validates the recipient's public Ghost ID before creating a Drop, rejects the current device's own ID, and prevents accidental device-only Drops when the recipient ID is missing or invalid.
- Clears stale Drop result and error state when the recipient or message is edited.
- Shows the vault's existing public Ghost ID in the Vault tab.
- Adds one-tap Copy ID and Share ID actions.
- The ID is the stable public encryption-key card created when the vault is first created. It is not a password or private key. It remains unchanged for that vault; do not regenerate it casually because existing contacts would no longer recognize the new identity.
- Existing safety-code verification and message encryption formats are unchanged.

## Install for testing

Build a debug APK with `npm run apk`, then install `dist/GhostChat-alpha-0.0.6-debug.apk` on a test device. A debug APK is for testing only, not for Google Play production.

## Play Store release build

The signed release build writes `dist/GhostChat-alpha-0.0.6.aab` (Google Play upload) and `dist/GhostChat-alpha-0.0.6.apk` (direct device testing).

Requirements: JDK 17+, Android SDK 36 (including build-tools 36.0.0), Gradle 8.13, and Node.js 22.

On the adult publisher's trusted computer:

```bash
npm ci
bash scripts/create-upload-key.sh
VITE_GHOSTCHAT_SIGNALING_URL=https://ghost-chat-1-r8bj.onrender.com bash scripts/build-release.sh
```

The upload-key generator prompts for a unique password without echoing it. Back up the `.jks` file and password separately. Never commit either file to GitHub or share them in chat. The release build refuses to produce unsigned release artifacts.

For GitHub Actions AAB builds, configure repository secrets `GHOSTCHAT_UPLOAD_KEY_BASE64` and `GHOSTCHAT_KEY_PASS`. The manual workflow decodes the upload keystore only on its temporary runner and does not commit it to the repository.

## Live messaging setup and known limitations

The Android build uses `VITE_GHOSTCHAT_SIGNALING_URL=https://ghost-chat-1-r8bj.onrender.com`. It allows only that HTTPS host for `/api/rtc`; it will not connect if the build-time host differs.

Both people must add each other's Ghost ID and keep Ghost Chat open to establish the direct WebRTC connection. Alpha 0.0.6 remains online-only: if either person is offline, automatic sending is unavailable. Durable offline message queue, Firebase push delivery, and delivered/read acknowledgements are not implemented. WebRTC may expose the peers' public IP addresses to one another; the default STUN services are Google and Cloudflare. A TURN service is not configured, so some restrictive networks may not connect.

The web preview uses the local PGLite database and is suitable for testing on one server instance. Production must use the provisioned shared PostgreSQL database so signaling works across server instances.

## Before Google Play submission

- Replace the support-email placeholder in `PRIVACY-POLICY-DRAFT.md`.
- Publish a complete privacy policy at a public HTTPS webpage and link it both in the Play listing and inside the app.
- Complete Play Console Data safety, content rating, app access, target audience, ads, pricing, and country availability declarations accurately.
- Confirm all data collection and third-party SDK behaviour against the final release.
- Verify live message exchange on two physical Android devices and test failure/offline/network edge cases.
- Prepare the 512 × 512 icon, 1024 × 500 feature graphic, and real-device screenshots.
- Test the signed AAB through Play internal/closed testing before production.
- New personal developer accounts created after 13 November 2023 may need a closed test with at least 12 opted-in testers continuously for 14 days before applying for production access; check the current Play Console requirements for the account type.

## What “sealed” means

- Passphrase → PBKDF2-SHA-256, 600,000 rounds → two AES-256-GCM keys.
- One key wraps the P-256 private keys. The other seals thread titles.
- Each message uses a fresh P-256 key, HKDF-SHA-256, then AES-256-GCM (ECIES).
- A real-time message is that ciphertext plus an ECDSA P-256 signature, sent over a reliable WebRTC data channel.
- The signaling server stores only short-lived peer presence and WebRTC offer/answer/ICE data. Message bodies do not pass through or get stored by that server.
- This is not the Signal double ratchet. Someone who later learns the passphrase can open what is still stored. Burn timers delete ciphertext after you unseal it.

Do not treat a hosted web copy as private from the host: whoever serves the JavaScript can change it. The APK is the fixed client. See [SECURITY.md](SECURITY.md) for the threat model.

## Deploy to Render

This source package is configured for Render's Node web service (Nitro `node-server` output).

1. Push the complete project contents to the GitHub repository.
2. In Render, provision the shared PostgreSQL database and connect it to the Ohio web service.
3. Set build command `npm ci && npm run build`; start command `npm start`.
4. Add `DATABASE_URL` using the database's internal connection string and set `NODE_VERSION=22`.
5. Add Render environment variables `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` using the Cloudflare TURN key ID and its one-time secret. Keep the secret server-side; never add it to the Android build.
6. Deploy and wait for the service to become live. The signaling and temporary TURN credential endpoint is `/api/rtc` (`?op=ice-servers` for ICE server configuration).
7. Use the deployed HTTPS origin as `VITE_GHOSTCHAT_SIGNALING_URL` when building the Android APK/AAB.

Real-time messaging is not proven until two physical devices are online, have each other's Ghost IDs added, and successfully exchange messages over the deployed service. A TURN server is not configured, so some networks may still prevent direct WebRTC connectivity.

## License

MIT. See [LICENSE](LICENSE).
