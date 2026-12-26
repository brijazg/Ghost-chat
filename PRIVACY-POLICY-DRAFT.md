# Ghost Chat — Privacy Policy draft

**Status: NOT FINAL — do not submit to Google Play until the support email, Render/Firebase configuration, retention behaviour, and service-provider details are verified against production.**

Last updated: 26 December 2026

This policy applies to Ghost Chat for Android and the Ghost Chat website operated at ghost-chat-1-r8bj.onrender.com. Ghost Chat is a peer-to-peer messaging app with an encrypted vault stored locally on the device.

## Information stored on your device
The app stores the vault in the device's local app storage. This includes encrypted conversation records, encrypted private-key material, a public Ghost ID, and locally saved conversation settings. The passphrase is used on the device to derive encryption keys; the app does not send the passphrase to the signaling server. The private keys are stored wrapped by encryption and are used locally after the vault is unlocked.

You can erase the vault using the in-app Shred action or by clearing the app's storage or uninstalling the app. Erasure from a device cannot remove copies that you or another person previously exported or shared outside Ghost Chat.

## Information sent to connect live chats
When you use live messaging, Ghost Chat sends temporary connection information to its signaling server: an opaque room identifier, temporary peer identifiers, the display name you chose, and WebRTC offer, answer, and ICE connection data. The server uses this information to find the other online device and establish a peer-to-peer connection.

The signaling service stores presence records for an intended 30-second expiry and signaling records for an intended 60-second expiry. Expired records are removed during subsequent cleanup requests, so actual deletion may occur later. The service does not store the message body as a chat message.

Message contents are encrypted on the sending device before they are transferred over the WebRTC data channel. The other participant receives the encrypted message and can decrypt it with their device's private key. WebRTC connection setup may reveal network information, including public IP addresses, to the other participant.

## Service providers and network information
The signaling service is hosted by Render. The app uses public STUN services operated by Google and Cloudflare by default to help devices discover a direct network path. These infrastructure and network providers may process connection metadata, such as IP addresses, as part of delivering their services. Their own privacy terms also apply.


## Encrypted offline delivery and notifications

When the offline mailbox feature is enabled, the app may send an encrypted message capsule to the Ghost Chat signaling service for later delivery. The capsule contains ciphertext, not the message text. The service validates a sender signature and checks the recipient's registered contact allowlist before storing it. Pending ciphertext is retained for up to 30 days, subject to cleanup and delivery acknowledgement. The service may process sender and recipient fingerprints, message identifiers, timestamps, message sizes, and delivery status to operate the mailbox and prevent duplicate delivery.

For background notifications, the Android app obtains a Firebase Cloud Messaging (FCM) registration token and registers it with the Ghost Chat service. The service may send a generic notification event through Firebase. The notification does not contain message text, sender name, Ghost ID, or message ciphertext. Firebase/Google may process the FCM token and delivery metadata under Google's terms. Android notification permission is required. Android's explicit Force stop prevents background FCM delivery until the app is launched again.

The Render-hosted service stores the encrypted capsule and necessary delivery metadata. The Firebase service-account credential is held server-side and must never be embedded in the Android app or exposed to users. The publisher must confirm the actual Render, Firebase, database, and retention configuration before publishing this policy.

## Sharing and exports
If you choose to copy or share a Ghost Chat Drop or Ghost ID, Android's system share interface passes the selected text to the app you choose. That app or service processes the information under its own privacy policy. Share only with people and services you trust.

## Retention and deletion
Vault data remains on your device until you erase it or remove the app's local storage. Temporary signaling data is intended to expire as described above. If you send a copy of a Drop or Ghost ID to another app or person, Ghost Chat cannot delete that external copy.

## Security and limitations
Ghost Chat uses client-side encryption, but no software or network can guarantee absolute security. This release candidate is not an independently audited security product. It does not implement the Signal double-ratchet protocol. Offline delivery and notifications depend on server configuration, Android notification permission, and network conditions and are not guaranteed. Some networks may prevent a direct peer-to-peer connection.

## Children's privacy
Ghost Chat is not designed for children under 13. The publisher must set the intended age group accurately in Google Play Console and comply with the applicable child-safety and privacy requirements.

## Google Play purchases and trial records

If you use the paid version, Google Play processes the purchase through your Google account. Ghost Chat's server receives a Google Play purchase token for verification, checks it with the Google Play Android Publisher API, and stores a hash of the token together with your Ghost ID fingerprint and entitlement status. The server does not store the raw purchase token. The trial service stores your Ghost ID fingerprint, trial start time, and per-peer chat start times to enforce the seven-day trial and five-minute chat limit. These records are stored in the configured PostgreSQL database. The publisher must verify the final data retention period, Google Play disclosures, and applicable legal requirements before publishing this policy.

## Contact
For privacy questions or support, contact the publisher at **brijazgapps@gmail.com**.

The publisher must review this draft against the final released app, Play Console Data safety answers, third-party SDK behaviour, and applicable law before publication.
