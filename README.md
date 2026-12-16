# Ghost Chat alpha 0.0.5

Android messenger with a passphrase-protected local vault and end-to-end encrypted, peer-to-peer live messaging. Message bodies are not stored by the signaling server.

## Alpha 0.0.5 changes

- Validates the recipient's public Ghost ID before creating a Drop, rejects the current device's own ID, and prevents accidental device-only Drops when the recipient ID is missing or invalid.
- Clears stale Drop result and error state when the recipient or message is edited.

- Shows the vault's existing public Ghost ID in the Vault tab.
- Adds one-tap Copy ID and Share ID actions.
- The ID is the stable public encryption-key card created when the vault is first created. It is not a password or private key. It remains unchanged for that vault; do not regenerate it casually because existing contacts would no longer recognize the new identity.
- Existing safety-code verification and message encryption formats are unchanged.

## Install for testing

Build a debug APK with `npm run apk`, then install `dist/GhostChat-alpha-0.0.5-debug.apk` on a test device. For a signed Play release, use `bash scripts/build-release.sh` on the publisher's trusted computer.

The activity loads the app from inside the package over a local `https` origin so Web Crypto is available. It allows only the configured HTTPS signaling host at `/api/rtc`; other external web requests remain blocked. Messages are encrypted on the sender's device and sent directly to the recipient over WebRTC.

## What “sealed” means

- Passphrase → PBKDF2-SHA-256, 600,000 rounds → two AES-256-GCM keys.
- One key wraps the P-256 private keys. The other seals thread titles.
- Each message uses a fresh P-256 key, HKDF-SHA-256, then AES-256-GCM (ECIES).
- A real-time message is that ciphertext plus an ECDSA P-256 signature, sent over a reliable WebRTC data channel. One flipped byte fails the authentication tag.
- The signaling server stores only short-lived peer presence and WebRTC offer/answer/ICE data. Message bodies do not pass through or get stored by that server.
- The room rendezvous id is derived from the two peers' ECDH shared secret, not from their public ghost ids.
- This is not the Signal double ratchet. Someone who later learns the passphrase can open what is still stored. Burn timers delete ciphertext after you unseal it.

Do not treat a hosted web copy as private from the host: whoever serves the JavaScript can change it. The APK is the fixed client. For Play Store releases, create a new private upload key using `scripts/create-upload-key.sh` on the publisher’s trusted computer. Never reuse the sample signing key or publish the private keystore/password.

## Build

Requires JDK 17+, Android SDK 36 (including Android build-tools 36.0.0), Gradle 8.13, and Node.js 22.

```bash
npm ci
bash scripts/create-upload-key.sh
VITE_GHOSTCHAT_SIGNALING_URL=https://your-deployed-host.example bash scripts/build-release.sh
```

Replace the example host with the public HTTPS origin where this app is deployed. The default debug build writes `dist/GhostChat-alpha-0.0.5-debug.apk`. The signed release build writes `dist/GhostChat-alpha-0.0.5.aab` (for Google Play) and `dist/GhostChat-alpha-0.0.5.apk` (for direct testing). Create the upload key on the publisher's trusted computer. The build wrapper prompts for the password without echoing it or storing it in the Gradle properties file. Back up the `.jks` file and password separately.

## Live messaging setup

Deploy the web app to a public HTTPS origin with the provisioned shared PostgreSQL database. Browser clients use the same-origin `/api/rtc` endpoint. For Android builds, set `VITE_GHOSTCHAT_SIGNALING_URL` to that exact HTTPS origin (for example `https://your-deployed-host.example`) in the build environment. The APK allowlists only that host for `/api/rtc`; it will not connect if this value is missing or points to a different host.

Both people must add each other's Ghost ID and keep Ghost Chat open to establish the direct WebRTC connection. Alpha 0.0.5 remains online-only: if either person is offline, automatic sending is unavailable. Durable offline message queue, Firebase push delivery, and delivered/read acknowledgements are not implemented in this build. WebRTC may expose the peers' public IP addresses to one another; the default STUN services are Google and Cloudflare. A TURN service is not configured, so some restrictive networks may not connect.

The web preview uses the local PGLite database and is suitable for testing on one server instance. Production must use the provisioned shared PostgreSQL database so signaling works across server instances.

## License

MIT. See [LICENSE](LICENSE). Threat model: [SECURITY.md](SECURITY.md).

## Deploy to Render

This source package is configured for Render's Node web service (Nitro `node-server` output).

1. Push the complete project contents to the GitHub repository.
2. In Render, create a PostgreSQL database and a Web Service connected to that repository.
3. Set the web service commands: Build `npm ci && npm run build`; Start `npm start`.
4. Add `DATABASE_URL` to the web service using the database's internal connection string.
5. Set `NODE_VERSION` to `22`.
6. Deploy and wait for the service to become live. The signaling endpoint is `/api/rtc`.
7. Use the deployed HTTPS origin (without `/api/rtc`) as `VITE_GHOSTCHAT_SIGNALING_URL` when building the Android APK/AAB.

Real-time messaging is not proven until two physical devices are online, have each other's Ghost IDs added, and successfully exchange messages over the deployed service. A TURN server is not configured, so some networks may still prevent direct WebRTC connectivity.
