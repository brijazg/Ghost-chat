# GhostChat — Google Play listing draft

**Status: draft only. Do not publish until the release checklist is complete.**

## English (en-US)

**App name:** Ghost Chat: Private Messenger

**Short description:** On-device encrypted messaging with live peer-to-peer connections.

Ghost Chat is a messenger built around an encrypted vault that stays on your device.

**Features**
- Create a local vault protected by a passphrase.
- Exchange messages encrypted on the sending device.
- Connect directly to another online device using a public Ghost ID.
- Verify a contact's safety code before trusting the connection.
- Share an encrypted Drop when a live connection is not available.
- Remove your local vault from the device when you choose.

**How it works**

Your passphrase is used on your device to derive encryption keys. Private-key material is stored in encrypted form in the local vault. Message contents are encrypted before they are sent. A signaling server exchanges temporary connection information so two online devices can find one another; it is not intended to store chat message bodies.

**Important limitations**

- This release is a beta candidate and must be tested on supported devices before public rollout.
- Both participants need to be online at the same time for live peer-to-peer messaging.
- Encrypted offline mailbox and generic push-notification code are included, but availability depends on server configuration, Android notification permission, and network conditions. Delivery is not guaranteed. There are no read receipts.
- Some networks may prevent a direct connection.
- WebRTC may reveal participants' public IP addresses to one another.
- Ghost Chat is not the Signal app and does not implement the Signal double-ratchet protocol.
- The app has not undergone an independent security audit. Do not rely on it for emergency communications or as a guarantee of absolute security.
- If you forget your passphrase, the developer cannot recover your vault.

Create a strong, unique passphrase and keep your device secure. You can export an encrypted vault backup for migration; the original passphrase is required to unlock it.

## Hrvatski (hr)

**Naziv aplikacije:** Ghost Chat: privatne poruke

**Kratki opis:** Šifrirane poruke na uređaju i razgovori uživo izravno između uređaja.

Ghost Chat je aplikacija za razmjenu poruka s lokalnim šifriranim trezorom koji ostaje na vašem uređaju.

**Što možete raditi**
- Izraditi lokalni trezor zaštićen zaporkom.
- Slati poruke koje se šifriraju na uređaju pošiljatelja.
- Povezati se s drugim uređajem koji je trenutačno na mreži putem javnog Ghost ID-a.
- Provjeriti sigurnosni kod kontakta prije uspostavljanja povjerenja.
- Podijeliti šifrirani Drop kada izravna veza nije dostupna.
- Izbrisati lokalni trezor s uređaja kada to želite.

**Kako radi**

Zaporka se koristi na vašem uređaju za izvođenje ključeva za šifriranje. Privatni kriptografski ključevi pohranjuju se u šifriranom obliku u lokalnom trezoru. Sadržaj poruka šifrira se prije slanja. Poslužitelj za povezivanje razmjenjuje privremene podatke potrebne da se dva uređaja na mreži pronađu; nije namijenjen pohrani sadržaja razgovora.

**Važna ograničenja**

- Ovo je beta-verzija koja se mora testirati na podržanim uređajima prije javnog objavljivanja.
- Oba sudionika moraju istodobno biti na mreži za razgovor uživo.
- Uključeni su šifrirani offline pretinac i generičke push obavijesti, ali ovise o konfiguraciji poslužitelja, dopuštenju Android obavijesti i mrežnim uvjetima. Dostava nije zajamčena. Nema potvrda čitanja.
- Neke mreže mogu onemogućiti izravno povezivanje.
- WebRTC može otkriti javne IP adrese sudionika jedno drugome.
- Ghost Chat nije aplikacija Signal i ne koristi Signalov double-ratchet protokol.
- Aplikacija nije prošla neovisnu sigurnosnu reviziju. Nemojte je koristiti za hitne komunikacije niti smatrati da jamči apsolutnu sigurnost.
- Ako zaboravite zaporku, razvojni tim ne može vratiti vaš trezor.

Odaberite snažnu, jedinstvenu zaporku i zaštitite svoj uređaj. Možete izvesti šifriranu sigurnosnu kopiju trezora za migraciju; za otključavanje je potrebna izvorna zaporka.

## Support contact

**Developer:** brijazg  
**Publisher:** brijazg-apps  
**Developer contact / support email:** brijazgapps@gmail.com

Use this address for app support and user feedback. Do not promise 24/7 coverage or a response time unless a staffed support process is established.

## Publisher notes — not for the public listing

- Do not advertise the planned 7-day trial, 5-minute chat limit, €4.99 purchase, or 24/7 support as active: the existing release record says these are not implemented or verified.
- Do not claim “unhackable”, “military-grade”, Signal protocol, or independent certification.
- The privacy policy is still a draft and must be checked against production data flows before publication.
- Developer: brijazg · Publisher: brijazg-apps. Copyright: © 2026 brijazg-apps. All rights reserved for original project material.
