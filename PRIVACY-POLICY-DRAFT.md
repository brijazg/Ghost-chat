# GhostChat Privacy Policy

**Last updated: December 15, 2026**

GhostChat is designed to store its message vault locally on the device.

## Information stored on your device
GhostChat stores the encrypted vault, including encrypted conversation content and cryptographic material needed to unlock it, in the app's local web storage. The vault is protected using a passphrase-derived encryption key.

## Information used to connect live chats
GhostChat does not require a chat account. To establish a live peer-to-peer connection, the app sends temporary connection metadata to the configured signaling server: an opaque room identifier, a temporary random peer identifier, the chosen display name, and WebRTC offer/answer/ICE connection data. The server uses this information to find the other online device. Presence records expire after about 30 seconds and signaling records are eligible for cleanup after about 60 seconds; cleanup occurs during later requests.

Message contents are encrypted on the sender's device and sent directly to the recipient over a WebRTC data channel. The signaling server does not receive or store the message body. The app also uses public STUN services (Google and Cloudflare by default) to help devices discover a network path. Those services may receive network connection information, including IP addresses. A direct WebRTC connection may reveal each peer's public IP address to the other peer.

## Sharing
If automatic peer-to-peer connection is unavailable, you may choose to copy or share an encrypted message drop. Android's system share interface passes the text you selected to the app you choose. That receiving app or service handles the information under its own privacy policy. Do not share a message drop with a person or service you do not trust.

## Data deletion and passphrase loss
You can remove app data or uninstall GhostChat to remove locally stored app data. If you forget your passphrase, the encrypted vault cannot be recovered by the developer.

## Children's privacy
GhostChat is not directed to children under 13. Parents or guardians should supervise use by younger users.

## Security
No software can guarantee absolute security. Keep your device updated, use a strong unique passphrase, and protect access to your device.

## Contact
Replace this section with the developer's monitored support email before publication: **[ADD SUPPORT EMAIL]**.

This draft must be reviewed against the final released app, SDK behaviour, Play Console Data safety answers, and applicable law before publication.
