import { randomBytes } from "../src/lib/ghost/bytes";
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
