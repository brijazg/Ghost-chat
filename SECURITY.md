# Security

Ghost Chat is a sealed-box messenger. It is not an audited Signal-compatible client.

## What an attacker without the passphrase gets

Storage holds:

- a random salt
- the private keys wrapped with AES-256-GCM
- thread titles wrapped with a second AES-256-GCM key
- message ciphertext (ephemeral P-256 public key, IV, AES-256-GCM body)
- for outgoing chats, a signed drop addressed to the other ghost

Those blobs do not open without the passphrase (or the other person's private key, for a drop sealed to them). PBKDF2-SHA-256 uses 600,000 iterations. There is no recovery key and no vendor backdoor in this codebase.

## What this does not stop

- A person who knows the passphrase, or who uses the phone while it is unlocked.
- Malware that can read process memory after you unseal.
- A modified copy of the app. Install a build you trust. The sample keystore password is public (`ghostchat-release`); make your own before you ship updates to other people.
- Signaling metadata: the server sees temporary peer presence, display names, and WebRTC offer/answer/ICE data. Message bodies do not pass through the signaling server.
- WebRTC network metadata: STUN providers can observe connection information, and a direct peer connection may reveal public IP addresses to the other peer. No TURN relay is configured, so some networks may fail to connect.
- Metadata you choose to share, such as a ghost id (that one is a public key) or the timing of a message.
- Loss of the passphrase. Shredding or forgetting it is permanent.

## Drops

A drop includes the sender's public key and a signature over the ciphertext. Check the safety code (the first 16 bytes of SHA-256 of that key) on a channel you already trust before you rely on the name inside a message. Anyone can generate a new key and claim any codename.

## Firebase Android configuration

The Android Firebase client configuration is not committed to this public repository. Keep
`android/app/google-services.json` on a trusted local machine only, or provide its base64
contents to CI through the repository Actions secret `GOOGLE_SERVICES_JSON_BASE64`.
The Android build restores the file only in the temporary build workspace and removes it
after CI jobs.

The Firebase API key in an Android client configuration is not a server credential. It
must still be restricted in Google Cloud Console to the Android application
(`chat.ghost.app`) and its authorized signing certificate fingerprints, and to only the
APIs the app needs. Because previous versions of this repository exposed Firebase
configuration in Git history, review the two GitHub secret-scanning alerts and rotate or
replace any exposed key that is not already safely restricted. Removing a file from the
current branch does not erase it from Git history or automatically close historical
secret-scanning alerts.

Never commit Firebase Admin SDK service-account JSON, private keys, upload keystores,
or passwords. Those are server/build secrets and must remain outside the repository.


## Security reports and support

For app support, security concerns, or responsible vulnerability reports, contact **brijazg-apps@brijazg.com**. Do not include passwords, private keys, Firebase service-account files, upload keystores, or other secrets in email. Share only the minimum information needed to describe the issue. This contact address does not represent a 24/7 security response service.
