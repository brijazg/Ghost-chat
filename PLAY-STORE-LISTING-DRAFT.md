# Ghost Chat — Google Play Store listing draft

This is copy for the Play Console listing. Review it against the exact release build before publishing.

## App name
Ghost Chat: Private Messenger

## Short description
On-device encrypted messaging with live peer-to-peer connections.

## Full description
Ghost Chat is a messenger built around an encrypted vault that stays on your device.

WHAT YOU CAN DO
- Create a local vault protected by a passphrase.
- Exchange messages encrypted on the sending device.
- Connect directly to another online device using a public Ghost ID.
- Verify a contact's safety code before trusting the connection.
- Share an encrypted Drop when a live connection is not available.
- Remove your local vault from the device when you choose.

HOW IT WORKS
Your passphrase is used on your device to derive encryption keys. Private-key material is stored in encrypted form in the local vault. Message contents are encrypted before they are sent. A signaling server exchanges temporary connection information so two online devices can find one another; it is not intended to store chat message bodies.

IMPORTANT LIMITATIONS
- This is an alpha release and is still being tested.
- Both participants need to be online at the same time for live peer-to-peer messaging.
- Offline message delivery, push notifications, and delivered/read receipts are not available.
- Some networks may prevent a direct connection.
- WebRTC may reveal participants' public IP addresses to one another.
- Ghost Chat is not the Signal app and does not implement the Signal double-ratchet protocol.
- The app has not undergone an independent security audit. Do not rely on it for emergency communications or as a guarantee of absolute security.
- If you forget your passphrase, the developer cannot recover your vault.

Create a strong, unique passphrase and keep your device secure.

## Play Console metadata to complete
- App category: Communication (confirm with publisher).
- Pricing: publisher decision; do not infer from this draft.
- Target audience and age groups: publisher must select accurately.
- Ads declaration: verify against the exact build and SDKs.
- Data safety: complete from actual data flows and third-party SDK behaviour; do not copy assumptions.
- App access: provide reviewer instructions if any part of the app requires credentials or special access.
- Content rating: complete the questionnaire in Play Console.
- Countries and regions: publisher decision.
- Support email and website: add verified publisher contact details.

## Graphics still required
- App icon: 512 × 512 PNG.
- Feature graphic: 1024 × 500.
- At least two current phone screenshots showing the actual release build.
- Optional tablet screenshots only if the app supports and is tested on tablet layouts.

## Do not claim
- "Signal protocol", "military-grade", "unhackable", "100% anonymous", or "zero data collected".
- Guaranteed message delivery, offline messaging, push notifications, or audited security.
- That no data leaves the device: temporary connection metadata is sent to the signaling service and network providers.
