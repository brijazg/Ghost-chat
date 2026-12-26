import { b64ToBytes, bytesToB64, randomBytes, utf8, utf8dec } from "./bytes";

/** PBKDF2-SHA-256 work factor for newly created or upgraded vaults. */
export const KDF_ITERATIONS = 1_000_000;
/** Minimum accepted legacy work factor; successful unlocks upgrade these vaults. */
export const MIN_KDF_ITERATIONS = 600_000;

const ECIES_INFO = utf8.encode("ghostchat-ecies-v1");

export class SealError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SealError";
  }
}

export type Seal = { epk: string; iv: string; ct: string };

export type PublicCard = {
  v: 1;
  ecdh: JsonWebKey;
  ecdsa: JsonWebKey;
};

export type PrivateBundle = {
  ecdh: JsonWebKey;
  ecdsa: JsonWebKey;
};

export type Capsule = {
  v: 1;
  seal: Seal;
  from: string;
  sig: string;
};

export type Payload = {
  body: string;
  burnSec: number | null;
  sentAt: number;
  fromName: string;
  fromFp: string;
};

export type SealBox = { iv: string; ct: string };

function asBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function canonicalEc(jwk: JsonWebKey): JsonWebKey {
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.x || !jwk.y) {
    throw new SealError("Not a Ghost Chat key.");
  }
  return { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y };
}

export function formatCard(card: PublicCard): string {
  const body = {
    v: 1 as const,
    ecdh: canonicalEc(card.ecdh),
    ecdsa: canonicalEc(card.ecdsa),
  };
  return `ghost1.${bytesToB64(utf8.encode(JSON.stringify(body)))}`;
}

export function parseCard(text: string): PublicCard {
  const trimmed = text.trim().replace(/\s+/g, "");
  const payload = trimmed.startsWith("ghost1.") ? trimmed.slice("ghost1.".length) : trimmed;
  if (!payload || payload.startsWith("drop.")) throw new SealError("Not a Ghost Chat key.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(utf8dec.decode(b64ToBytes(payload)));
  } catch {
    throw new SealError("Not a Ghost Chat key.");
  }
  if (!parsed || typeof parsed !== "object") throw new SealError("Not a Ghost Chat key.");
  const rec = parsed as Partial<PublicCard>;
  if (rec.v !== 1 || !rec.ecdh || !rec.ecdsa) throw new SealError("Not a Ghost Chat key.");
  return { v: 1, ecdh: canonicalEc(rec.ecdh), ecdsa: canonicalEc(rec.ecdsa) };
}

export async function fingerprintOf(cardText: string): Promise<string> {
  const canonical = formatCard(parseCard(cardText));
  const digest = await crypto.subtle.digest("SHA-256", asBuffer(utf8.encode(canonical)));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Derive an opaque rendezvous room from the two peers' ECDH shared secret. */
export async function privateRoomId(peerCardText: string, ownPrivateKey: CryptoKey): Promise<string> {
  const peer = parseCard(peerCardText);
  const peerPublicKey = await importEcdhPublic(peer.ecdh);
  const shared = await crypto.subtle.deriveBits(
    { name: "ECDH", public: peerPublicKey },
    ownPrivateKey,
    256,
  );
  const digest = await crypto.subtle.digest("SHA-256", shared);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `gc-${hex.slice(0, 48)}`;
}

export function formatFingerprint(hex: string): string {
  const groups = hex.slice(0, 32).toUpperCase().match(/.{1,4}/g) ?? [];
  return groups.join(" · ");
}

export async function deriveKeys(
  passphrase: string,
  salt: Uint8Array,
  iterations = KDF_ITERATIONS,
): Promise<{ wrapKey: CryptoKey; vaultKey: CryptoKey }> {
  const base = await crypto.subtle.importKey("raw", asBuffer(utf8.encode(passphrase)), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: asBuffer(salt), iterations },
      base,
      512,
    ),
  );
  const wrapKey = await crypto.subtle.importKey("raw", asBuffer(bits.subarray(0, 32)), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const vaultKey = await crypto.subtle.importKey(
    "raw",
    asBuffer(bits.subarray(32, 64)),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  bits.fill(0);
  return { wrapKey, vaultKey };
}

export async function generateIdentity(): Promise<{
  bundle: PrivateBundle;
  card: PublicCard;
}> {
  const ecdh = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ecdsa = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const [ecdhPriv, ecdhPub, ecdsaPriv, ecdsaPub] = await Promise.all([
    crypto.subtle.exportKey("jwk", ecdh.privateKey),
    crypto.subtle.exportKey("jwk", ecdh.publicKey),
    crypto.subtle.exportKey("jwk", ecdsa.privateKey),
    crypto.subtle.exportKey("jwk", ecdsa.publicKey),
  ]);
  return {
    bundle: { ecdh: ecdhPriv, ecdsa: ecdsaPriv },
    card: { v: 1, ecdh: canonicalEc(ecdhPub), ecdsa: canonicalEc(ecdsaPub) },
  };
}

export async function wrapBundle(wrapKey: CryptoKey, bundle: PrivateBundle): Promise<SealBox> {
  const iv = randomBytes(12);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: asBuffer(iv) }, wrapKey, asBuffer(utf8.encode(JSON.stringify(bundle)))),
  );
  return { iv: bytesToB64(iv), ct: bytesToB64(ct) };
}

export async function unwrapBundle(wrapKey: CryptoKey, box: SealBox): Promise<PrivateBundle> {
  try {
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: asBuffer(b64ToBytes(box.iv)) },
      wrapKey,
      asBuffer(b64ToBytes(box.ct)),
    );
    const parsed = JSON.parse(utf8dec.decode(pt)) as PrivateBundle;
    if (!parsed?.ecdh?.d || !parsed?.ecdsa?.d) throw new Error("bad bundle");
    return parsed;
  } catch (error) {
    if (error instanceof SealError) throw error;
    throw new SealError("The seal held. That passphrase does not open this vault.");
  }
}

export async function importEcdhPrivate(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
}

export async function importEcdsaPrivate(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

async function importEcdhPublic(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", canonicalEc(jwk), { name: "ECDH", namedCurve: "P-256" }, true, []);
}

async function importEcdsaPublic(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", canonicalEc(jwk), { name: "ECDSA", namedCurve: "P-256" }, false, [
    "verify",
  ]);
}

async function messageKey(shared: ArrayBuffer, salt: Uint8Array, usage: "encrypt" | "decrypt") {
  const ikm = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: asBuffer(salt), info: ECIES_INFO },
    ikm,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

export async function sealTo(recipientEcdh: JsonWebKey, plaintext: string): Promise<Seal> {
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const recipient = await importEcdhPublic(recipientEcdh);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: recipient }, eph.privateKey, 256);
  const epkRaw = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const aes = await messageKey(shared, epkRaw, "encrypt");
  const iv = randomBytes(12);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: asBuffer(iv) }, aes, asBuffer(utf8.encode(plaintext))),
  );
  return { epk: bytesToB64(epkRaw), iv: bytesToB64(iv), ct: bytesToB64(ct) };
}

export async function openSeal(seal: Seal, ecdhPrivate: CryptoKey): Promise<string> {
  try {
    const epk = await crypto.subtle.importKey(
      "raw",
      asBuffer(b64ToBytes(seal.epk)),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      [],
    );
    const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: epk }, ecdhPrivate, 256);
    const aes = await messageKey(shared, b64ToBytes(seal.epk), "decrypt");
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: asBuffer(b64ToBytes(seal.iv)) },
      aes,
      asBuffer(b64ToBytes(seal.ct)),
    );
    return utf8dec.decode(pt);
  } catch (error) {
    if (error instanceof SealError) throw error;
    throw new SealError("This message was altered, or it was not sealed to this ghost.");
  }
}

function sealBytes(seal: Seal): Uint8Array {
  return utf8.encode(JSON.stringify({ v: 1, epk: seal.epk, iv: seal.iv, ct: seal.ct }));
}

export async function signSeal(seal: Seal, ecdsaPrivate: CryptoKey): Promise<string> {
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, ecdsaPrivate, asBuffer(sealBytes(seal))),
  );
  return bytesToB64(sig);
}

export async function verifySeal(seal: Seal, sig: string, ecdsaPublic: JsonWebKey): Promise<boolean> {
  const key = await importEcdsaPublic(ecdsaPublic);
  return crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    asBuffer(b64ToBytes(sig)),
    asBuffer(sealBytes(seal)),
  );
}

export function formatCapsule(capsule: Capsule): string {
  return `ghost1.drop.${bytesToB64(utf8.encode(JSON.stringify(capsule)))}`;
}

export function parseCapsule(text: string): Capsule {
  const trimmed = text.trim().replace(/\s+/g, "");
  const prefix = "ghost1.drop.";
  if (!trimmed.startsWith(prefix)) throw new SealError("That is not a Ghost Chat drop.");
  try {
    const parsed = JSON.parse(utf8dec.decode(b64ToBytes(trimmed.slice(prefix.length)))) as Capsule;
    if (parsed?.v !== 1 || !parsed.seal?.ct || !parsed.seal.epk || !parsed.seal.iv || !parsed.sig || !parsed.from) {
      throw new Error("shape");
    }
    return parsed;
  } catch (error) {
    if (error instanceof SealError) throw error;
    throw new SealError("That is not a Ghost Chat drop.");
  }
}

export async function openCapsule(
  text: string,
  ecdhPrivate: CryptoKey,
): Promise<{ payload: Payload; senderCard: string; senderFp: string }> {
  const capsule = parseCapsule(text);
  const sender = parseCard(capsule.from);
  const ok = await verifySeal(capsule.seal, capsule.sig, sender.ecdsa);
  if (!ok) throw new SealError("This drop was altered, or it was not signed by the ghost it names.");
  const json = await openSeal(capsule.seal, ecdhPrivate);
  let payload: Payload;
  try {
    payload = JSON.parse(json) as Payload;
  } catch {
    throw new SealError("This drop opened, but the contents were not a Ghost Chat message.");
  }
  if (typeof payload.body !== "string") throw new SealError("This drop opened, but it has no message.");
  const senderFp = await fingerprintOf(formatCard(sender));
  if (payload.fromFp !== senderFp) {
    throw new SealError("The signature and the sender inside the drop do not match.");
  }
  return { payload, senderCard: formatCard(sender), senderFp };
}

export async function box(key: CryptoKey, plaintext: string): Promise<SealBox> {
  const iv = randomBytes(12);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: asBuffer(iv) }, key, asBuffer(utf8.encode(plaintext))),
  );
  return { iv: bytesToB64(iv), ct: bytesToB64(ct) };
}

export async function unbox(key: CryptoKey, sealed: SealBox): Promise<string> {
  try {
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: asBuffer(b64ToBytes(sealed.iv)) },
      key,
      asBuffer(b64ToBytes(sealed.ct)),
    );
    return utf8dec.decode(pt);
  } catch {
    throw new SealError("A sealed record on this device is damaged.");
  }
}

export function parsePayload(json: string): Payload {
  const payload = JSON.parse(json) as Payload;
  if (!payload || typeof payload.body !== "string") throw new SealError("Damaged message.");
  return payload;
}
