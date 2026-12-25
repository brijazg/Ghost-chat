import { bytesToB64, randomBytes } from "../src/lib/ghost/bytes";
import { box } from "../src/lib/ghost/crypto";
import { validatePersistedRecord } from "../src/lib/ghost/vault";
import {
  deriveKeys,
  fingerprintOf,
  formatCapsule,
  formatCard,
  generateIdentity,
  importEcdhPrivate,
  importEcdsaPrivate,
  openCapsule,
  openSeal,
  sealTo,
  signSeal,
  unwrapBundle,
  wrapBundle,
} from "../src/lib/ghost/crypto";

const passphrase = "correct horse battery staple";
const salt = randomBytes(16);
const { wrapKey } = await deriveKeys(passphrase, salt, 1_000);
const identity = await generateIdentity();
const box = await wrapBundle(wrapKey, identity.bundle);
const bundle = await unwrapBundle(wrapKey, box);
const priv = await importEcdhPrivate(bundle.ecdh);
const signKey = await importEcdsaPrivate(bundle.ecdsa);
const card = formatCard(identity.card);

// Persisted vault records must reject attacker-controlled KDF downgrades,
// excessive work factors, malformed salts, and malformed authenticated boxes.
const vaultSalt = randomBytes(16);
const { wrapKey: vaultWrapKey, vaultKey } = await deriveKeys(passphrase, vaultSalt);
const validRecord = {
  v: 1 as const,
  iters: 600_000,
  salt: bytesToB64(vaultSalt),
  wrap: await wrapBundle(vaultWrapKey, identity.bundle),
  card,
  codename: await box(vaultKey, "test"),
  threads: [],
};
validatePersistedRecord(validRecord);
for (const invalid of [
  { ...validRecord, iters: 599_999 },
  { ...validRecord, iters: 2_000_001 },
  { ...validRecord, salt: bytesToB64(randomBytes(8)) },
  { ...validRecord, wrap: { ...validRecord.wrap, iv: bytesToB64(randomBytes(8)) } },
]) {
  let invalidRejected = false;
  try {
    validatePersistedRecord(invalid);
  } catch {
    invalidRejected = true;
  }
  if (!invalidRejected) throw new Error("invalid persisted vault record was accepted");
}
const fromFp = await fingerprintOf(card);
const payload = JSON.stringify({
  body: "hello ghost",
  burnSec: null,
  sentAt: 1,
  fromName: "ada",
  fromFp,
});
const seal = await sealTo(identity.card.ecdh, payload);
if ((await openSeal(seal, priv)) !== payload) throw new Error("roundtrip failed");

const flipped = seal.ct.slice(0, -1) + (seal.ct.endsWith("A") ? "B" : "A");
let rejected = false;
try {
  await openSeal({ ...seal, ct: flipped }, priv);
} catch {
  rejected = true;
}
if (!rejected) throw new Error("tamper was accepted");

const capsule = formatCapsule({ v: 1, seal, from: card, sig: await signSeal(seal, signKey) });
const opened = await openCapsule(capsule, priv);
if (opened.payload.body !== "hello ghost") throw new Error("capsule body mismatch");

const { wrapKey: wrong } = await deriveKeys("not the passphrase", salt, 1_000);
let wrongRejected = false;
try {
  await unwrapBundle(wrong, box);
} catch {
  wrongRejected = true;
}
if (!wrongRejected) throw new Error("wrong passphrase opened the vault");

console.log("crypto self-test ok");
