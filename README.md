# 👻 Ghost Chat

End-to-end encrypted chat for Android. Messages are encrypted on your device and can only be
decrypted by the recipient's device. The relay server only ever sees ciphertext.

> **Status: early prototype (v0.1.0). Not security-audited.** Don't rely on it for
> life-or-death secrecy until it has had independent review.

## How it works
| Layer | Choice |
|---|---|
| Encryption | HPKE: X25519 + HKDF-SHA256 + ChaCha20-Poly1305 (via [Google Tink](https://github.com/tink-crypto/tink-java)) |
| Authentication | Ed25519 signature on every message |
| Key storage | Tink keysets wrapped by Android Keystore (hardware-backed when available) |
| Transport | WebSocket relay (`relay/`) that forwards opaque blobs by hashed address, no storage, no logs |
| Hardening | `FLAG_SECURE` (no screenshots / recents preview), backups disabled, cleartext traffic disabled |

No custom cryptography: everything is delegated to Tink.

## Honest limitations
"No one can decrypt it" is true only for the message contents, and only if the crypto is used correctly
and your device isn't compromised. Known gaps in v0.1:
- **No forward secrecy / ratcheting.** If a device's private key is ever extracted, past captured
  messages to it can be decrypted. For production, move to the Signal protocol (libsignal).
- **Metadata is visible to the relay operator** (IP addresses, timing, hashed recipient addresses).
  Self-host the relay and put it behind Tor/VPN if that matters.
- **Identity verification is manual.** Compare IDs out-of-band (in person, or via another channel)
  to rule out a man-in-the-middle at first contact.
- No message persistence, no replay protection, no group chats yet.
- A compromised or rooted phone defeats any chat app.

## Download & install (APK)
Grab `GhostChat.apk` from the [Releases](../../releases) page, then on your phone:
1. Open the APK; when prompted, allow your browser or file manager to **install unknown apps**.
2. Tap **Install**. Android 8.0+ is required.
3. Verify the download first: `sha256sum -c GhostChat.apk.sha256`.

## Build the APK yourself
**Easiest (no Android setup): GitHub Actions.** Push this repo, then either run **Actions -> Build APK -> Run workflow**
(APK appears under the run's *Artifacts*) or push a tag (`git tag v0.1.0 && git push --tags`) to publish a Release.

**Locally:** install JDK 17, the Android SDK and Gradle 8.9+, then run `./build-apk.sh` -> `dist/GhostChat.apk`.

## Run the relay
```bash
cd relay && npm install && node index.js   # listens on :8080
```
Put it behind a TLS reverse proxy (e.g. Caddy: `your-domain.com { reverse_proxy localhost:8080 }`)
and enter `wss://your-domain.com` in the app.

## Use
1. Both people install the app and connect to the same relay.
2. Tap **Copy my ID**, send it to your contact over a channel you trust; paste theirs into the app.
3. Chat.

## Signing releases (recommended)
Without secrets, the workflow signs with a throwaway debug key: the APK installs fine, but updates signed with a
different key won't install over it. For real releases, create a key once and add four repo secrets
(Settings -> Secrets and variables -> Actions):
```bash
keytool -genkey -v -keystore ghost.jks -alias ghost -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 ghost.jks   # paste as KEYSTORE_BASE64
```
Also set `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Never commit the `.jks`. Back it up: losing it means users
must uninstall to update.

## License
MIT
