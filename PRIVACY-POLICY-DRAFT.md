# Ghost Chat — Privacy Policy draft

**Status: NOT FINAL — do not submit to Google Play until the support email and service-provider details are verified.**

Last updated: 17 December 2026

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

## Sharing and exports
If you choose to copy or share a Ghost Chat Drop or Ghost ID, Android's system share interface passes the selected text to the app you choose. That app or service processes the information under its own privacy policy. Share only with people and services you trust.

## Retention and deletion
Vault data remains on your device until you erase it or remove the app's local storage. Temporary signaling data is intended to expire as described above. If you send a copy of a Drop or Ghost ID to another app or person, Ghost Chat cannot delete that external copy.

## Security and limitations
Ghost Chat uses client-side encryption, but no software or network can guarantee absolute security. This alpha release is not an independently audited security product. It does not implement the Signal double-ratchet protocol, durable offline delivery, push notifications, or delivered/read receipts. Some networks may prevent a direct peer-to-peer connection because a TURN relay is not configured.

## Children's privacy
Ghost Chat is not designed for children under 13. The publisher must set the intended age group accurately in Google Play Console and comply with the applicable child-safety and privacy requirements.

## Contact
Publisher support email: **[ADD A MONITORED SUPPORT EMAIL BEFORE PUBLICATION]**. This placeholder must be replaced before this page is submitted as the app's official privacy policy.

The publisher must review this draft against the final released app, Play Console Data safety answers, third-party SDK behaviour, and applicable law before publication.

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Who this policy covers</h2>
          <p className="leading-7">
            This policy applies to Ghost Chat for Android and the Ghost Chat website operated at
            ghost-chat-1-r8bj.onrender.com. Ghost Chat is a peer-to-peer messaging app with an
            encrypted vault stored locally on the device.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Information stored on your device</h2>
          <p className="leading-7">
            The app stores the vault in the device's local app storage. This includes encrypted
            conversation records, encrypted private-key material, a public Ghost ID, and locally
            saved conversation settings. The passphrase is used on the device to derive encryption
            keys; the app does not send the passphrase to the signaling server. The private keys are
            stored wrapped by encryption and are used locally after the vault is unlocked.
          </p>
          <p className="leading-7">
            You can erase the vault using the in-app Shred action or by clearing the app's storage
            or uninstalling the app. Erasure from a device cannot remove copies that you or another
            person previously exported or shared outside Ghost Chat.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Information sent to connect live chats</h2>
          <p className="leading-7">
            When you use live messaging, Ghost Chat sends temporary connection information to its
            signaling server: an opaque room identifier, temporary peer identifiers, the display
            name you chose, and WebRTC offer, answer, and ICE connection data. The server uses this
            information to find the other online device and establish a peer-to-peer connection.
          </p>
          <p className="leading-7">
            The signaling service stores presence records for an intended 30-second expiry and
            signaling records for an intended 60-second expiry. Expired records are removed during
            subsequent cleanup requests, so actual deletion may occur later. The service does not
            store the message body as a chat message.
          </p>
          <p className="leading-7">
            Message contents are encrypted on the sending device before they are transferred over
            the WebRTC data channel. The other participant receives the encrypted message and can
            decrypt it with their device's private key. WebRTC connection setup may reveal network
            information, including public IP addresses, to the other participant.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Service providers and network information</h2>
          <p className="leading-7">
            The signaling service is hosted by Render. The app uses public STUN services operated
            by Google and Cloudflare by default to help devices discover a direct network path.
            These infrastructure and network providers may process connection metadata, such as IP
            addresses, as part of delivering their services. Their own privacy terms also apply.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Sharing and exports</h2>
          <p className="leading-7">
            If you choose to copy or share a Ghost Chat Drop or Ghost ID, Android's system share
            interface passes the selected text to the app you choose. That app or service processes
            the information under its own privacy policy. Share only with people and services you
            trust.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Retention and deletion</h2>
          <p className="leading-7">
            Vault data remains on your device until you erase it or remove the app's local storage.
            Temporary signaling data is intended to expire as described above. If you send a copy
            of a Drop or Ghost ID to another app or person, Ghost Chat cannot delete that external
            copy.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Security and limitations</h2>
          <p className="leading-7">
            Ghost Chat uses client-side encryption, but no software or network can guarantee
            absolute security. This alpha release is not an independently audited security product.
            It does not implement the Signal double-ratchet protocol, durable offline delivery,
            push notifications, or delivered/read receipts. Some networks may prevent a direct
            peer-to-peer connection because a TURN relay is not configured.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Children's privacy</h2>
          <p className="leading-7">
            Ghost Chat is not designed for children under 13. The publisher must set the intended
            age group accurately in Google Play Console and comply with the applicable child-safety
            and privacy requirements.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="leading-7">
            Publisher support email: <strong>[ADD A MONITORED SUPPORT EMAIL BEFORE PUBLICATION]</strong>.
            This placeholder must be replaced before this page is submitted as the app's official
            privacy policy.
          </p>
        </section>
      </article>
    </main>
  );
}
