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
