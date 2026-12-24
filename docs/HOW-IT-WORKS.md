# How Ghost Chat works

Ghost Chat 0.1.1 is a prerelease candidate. This guide explains the current app flow and the limits that matter before using it.

## 1. Create your local vault

1. Open Ghost Chat.
2. Enter a codename (at least two characters).
3. Choose a strong passphrase of at least eight characters and enter it again.
4. Select **Seal this device**.

The passphrase is used locally to derive encryption keys. It is not sent to the signaling server and is not recoverable if lost. Keep it private. Do not reuse a password from another account.

When you return to the app, enter the passphrase and choose **Unseal** to open the vault.

## 2. Share and verify your Ghost ID

1. Open the **Drop** tab.
2. Choose **Your id**.
3. Copy or share the public Ghost ID with the person you want to contact.
4. Ask them to share their Ghost ID with you.
5. Compare the displayed fingerprints through a separate channel you already trust (for example, in person).

A Ghost ID is public key material, not a password. Never share your passphrase or private backup material.

## 3. Start a live chat

1. Open **Chats** and select **New ghost**.
2. Choose **Chat**.
3. Give the conversation a name.
4. Paste the other person's Ghost ID and select **Create**.
5. Ask the other person to add your Ghost ID as well.
6. Keep both devices online and Ghost Chat open to establish the live peer-to-peer connection.

If the other person is offline, live peer-to-peer messaging cannot connect at that moment. The encrypted offline mailbox and push notification implementation is a best-effort feature that still needs production Firebase/Render verification and testing on two physical devices. Do not assume a message was delivered just because it was created or queued.

## 4. Use Drop to seal and open a message capsule

- **Your id** shows your public Ghost ID and fingerprint.
- **Seal** encrypts a message for the recipient's Ghost ID and creates a capsule you can copy or share.
- **Open** lets the intended recipient open a capsule locally with their vault keys.

Share a capsule only with its intended recipient. A recipient needs the matching private key in their local vault to decrypt it.

## 5. Local notes and expiry

Choose **New ghost → Note** to create a note that stays on the current device. It is not a shared chat.

The optional **After it is opened** setting controls the configured expiry behaviour for supported messages. Read the selected setting carefully before sending.

## 6. Back up and restore your vault

Use the backup export control in the **Vault** tab to export an encrypted backup. Store the file somewhere private and safe. Restoring requires the original passphrase.

**Important migration warning:** the earlier 0.1.0 CI-debug APK was signed with a temporary runner key that was not retained, and that build did not include the in-app backup export control. Do not uninstall that older installation or clear its app storage until a recovery path for its local vault has been completed.

## Security and delivery limitations

- The app has not had an independent security audit.
- It does not implement the Signal double-ratchet protocol.
- WebRTC may expose participants' public IP addresses to one another.
- A hosted web version is not private from the host that serves its JavaScript; the host could change the delivered client.
- Offline delivery depends on the Render database and Firebase Cloud Messaging configuration. Push notifications carry only a generic event, not message content.
- Android's explicit **Force stop** blocks background FCM delivery until the app is launched again.
- Do not use this prerelease as the only channel for urgent or highly sensitive communication.

See [SECURITY.md](../SECURITY.md), [PRIVACY-POLICY-DRAFT.md](../PRIVACY-POLICY-DRAFT.md), and [PLAY-STORE-RELEASE-CHECKLIST.md](../PLAY-STORE-RELEASE-CHECKLIST.md) for additional details.
