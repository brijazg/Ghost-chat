# Ghost Chat 0.1.2 — Installation and usage

This guide covers building and installing the Android test version from Windows, creating a local vault, exchanging Ghost IDs, sending messages, and backing up the vault.

> **Important:** 0.1.2 is a preview candidate. Use non-sensitive test data only. The app has not had an independent security audit. Live two-device messaging, offline delivery, Firebase push notifications, Google Play Billing, and release signing must be verified before production use.

## 1. What you need

On a Windows PC:

- Windows 10 or 11.
- Node.js 22 LTS.
- JDK 17 or newer.
- Android Studio with Android SDK Platform 36 and Android build-tools 36.0.0.
- A USB cable and an Android phone with Developer options / USB debugging enabled (or an Android emulator).

Check the tools in PowerShell:

```powershell
node --version
npm --version
java -version
adb version
```

If `adb` is not found, add the Android SDK `platform-tools` directory to your Windows PATH.

## 2. Get the source

```powershell
git clone https://github.com/brijazg/Ghost-chat.git
cd Ghost-chat
git checkout security/hardening-0.1.2
```

Install dependencies:

```powershell
npm install
```

## 3. Build a test APK

Set the HTTPS signaling-service address for this build:

```powershell
$env:VITE_GHOSTCHAT_SIGNALING_URL = "https://ghost-chat-1-r8bj.onrender.com"
npm run apk
```

When the command completes successfully, the test APK should be at:

```text
dist/GhostChat-0.1.2-debug.apk
```

If the build fails, keep the full terminal output. Do not assume an APK exists unless the file was actually created.

## 4. Install on Android

Connect the phone, enable USB debugging, and approve the computer's debugging prompt. Then run:

```powershell
adb devices
adb install -r .\dist\GhostChat-0.1.2-debug.apk
```

Alternatively, transfer the APK to the phone and open it. Android may ask you to allow installation from that file manager. Only install APKs you built or obtained from a trusted source.

**Upgrade warning:** Do not uninstall an older 0.1.0 CI-debug installation or clear its app storage as a migration method. The old CI APK used a temporary signing key that was not retained, and a lossless migration from that specific installation is not verified. The 0.1.1 encrypted export/restore feature is for future migrations.

## 5. Create or unlock your vault

1. Open Ghost Chat.
2. On first launch, enter a codename.
3. Create a strong passphrase of at least 12 characters and confirm it.
4. Select **Seal this device**.
5. Keep the passphrase private. It is not recoverable by the developer or server.
6. On later launches, enter the same passphrase and select **Unseal**.

The vault is stored locally on the device. New vaults use PBKDF2-SHA-256 with 1,000,000 iterations and AES-256-GCM. Existing 600,000-iteration vaults are upgraded on the next successful unlock while preserving the vault and encrypted conversations. If the local vault is lost and no encrypted backup exists, the data cannot be recovered.

## 6A. 14-day preview trial and full version

The 14-day preview starts when a new vault is created. After it expires, the app pauses creating chats, sending messages, and accepting incoming messages; you can still unlock the vault and export an encrypted backup. Existing vaults from earlier preview builds start their 14-day period on the first successful unlock after this update.

**Important:** this preview trial timestamp is stored locally and is not tamper-proof. It is not a production-grade subscription or entitlement system. The €4.99 one-time full-version button is shown as a disabled placeholder until Google Play Billing, a Play Console product, and server-side purchase verification are connected. Do not treat the disabled button as a working payment flow.

## 6. Start a chat

Each person needs their own Ghost Chat vault.

1. On the first phone, open **Vault** and use **Share ID**, or open **Drop → Your id** and copy/share the Ghost ID.
2. Send that public Ghost ID to the other person through a channel you already trust.
3. The other person should create their own vault and share their Ghost ID back.
4. In **Vault**, compare the safety-code fingerprints through a trusted channel.
5. Open **Chats → New ghost → Chat**.
6. Enter a chat name and paste the other person's complete Ghost ID.
7. Create the chat. The other person must also add your Ghost ID.
8. For live peer-to-peer chat, both devices should be online and the app should remain open.

A local **Note** is sealed to the current device and is not a conversation with another person.

## 8. Use Drop

Open the **Drop** tab:

- **Your id:** view, copy, or share your public Ghost ID and compare the safety code.
- **Seal:** enter the recipient's Ghost ID and a message, choose an optional burn timer, then seal and share the resulting capsule.
- **Open:** paste a received capsule and select **Open**.

A received capsule is encrypted for its recipient. Do not share your passphrase or private vault backup with anyone.

## 9. Back up or move your vault

1. Open **Vault**.
2. Select **Export encrypted vault backup**.
3. Save the complete backup text somewhere secure.
4. Keep the original passphrase separately and privately.
5. On the new installation, use **Restore an encrypted backup** and paste the complete backup.
6. Unlock with the original passphrase.

Treat the backup as sensitive data. Anyone who obtains it and the passphrase may be able to access the vault.

## 10. Troubleshooting

### App says it cannot connect
- Check that the phone has internet access.
- Confirm the deployed Render service is available.
- Confirm the APK was built with the correct `VITE_GHOSTCHAT_SIGNALING_URL`.
- Try both devices on different networks for peer-to-peer testing.

### Notifications do not arrive
- Allow notifications for Ghost Chat in Android settings.
- Confirm `FIREBASE_SERVICE_ACCOUNT_JSON` is configured on the Render server and matches the Firebase project used by the Android client.
- Check Render logs for FCM errors.
- Android's explicit **Force stop** blocks background delivery until the app is opened again.

### Android refuses to install an update
The APK may have a different signing key from the installed copy. Do not uninstall an older installation if its local vault has not been backed up and the migration path is not verified.

### Vault cannot be opened
Check the passphrase carefully. The app does not provide a server-side password reset. Do not erase the vault unless you accept permanent data loss.

## 11. Developer validation commands

From the repository root:

```powershell
npm run typecheck
npm run check:auth
npm test
npm run lint
npm run build
```

For Android packaging:

```powershell
$env:VITE_GHOSTCHAT_SIGNALING_URL = "https://ghost-chat-1-r8bj.onrender.com"
npm run apk
```

A successful local build does not prove that two-device messaging, Firebase push, offline delivery, TURN, or Google Play release signing works. Record each test separately and do not mark it passed unless it was actually performed.

© 2026 brijazg-apps.
