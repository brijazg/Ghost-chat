import { bytesToB64, randomBytes } from "../src/lib/ghost/bytes";
import { loadPersisted, savePersisted, trialStatus, unlockVault, validatePersistedRecord } from "../src/lib/ghost/vault";
import {
  box,
  deriveKeys,
  KDF_ITERATIONS,
  MIN_KDF_ITERATIONS,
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
if (KDF_ITERATIONS !== 1_000_000) throw new Error("new vault KDF work factor is not one million");
if (MIN_KDF_ITERATIONS !== 600_000) throw new Error("legacy vault compatibility floor changed unexpectedly");
const salt = randomBytes(16);
const { wrapKey } = await deriveKeys(passphrase, salt, 1_000);
const identity = await generateIdentity();
const wrappedBundle = await wrapBundle(wrapKey, identity.bundle);
const bundle = await unwrapBundle(wrapKey, wrappedBundle);
const priv = await importEcdhPrivate(bundle.ecdh);
const signKey = await importEcdsaPrivate(bundle.ecdsa);
const card = formatCard(identity.card);

// Persisted vault records must reject attacker-controlled KDF downgrades,
// excessive work factors, malformed salts, and malformed authenticated boxes.
const vaultSalt = randomBytes(16);
const { wrapKey: vaultWrapKey, vaultKey } = await deriveKeys(passphrase, vaultSalt);
const validRecord = {
  v: 1 as const,
  iters: MIN_KDF_ITERATIONS,
  trialStartedAt: 1_000,
  salt: bytesToB64(vaultSalt),
  wrap: await wrapBundle(vaultWrapKey, identity.bundle),
  card,
  codename: await box(vaultKey, "test"),
  threads: [],
};
validatePersistedRecord(validRecord);
const trialAtDay13 = trialStatus(validRecord, 1_000 + 13 * 24 * 60 * 60 * 1000);
if (trialAtDay13.expired || trialAtDay13.daysRemaining !== 1) throw new Error("14-day trial should have one day remaining on day 13");
const trialAtDay14 = trialStatus(validRecord, 1_000 + 14 * 24 * 60 * 60 * 1000);
if (!trialAtDay14.expired || trialAtDay14.daysRemaining !== 0) throw new Error("14-day trial should expire after fourteen days");
for (const invalid of [
  { ...validRecord, iters: MIN_KDF_ITERATIONS - 1 },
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
const storage = new Map<string, string>();
if (typeof localStorage === "undefined") {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value); },
      removeItem: (key: string) => { storage.delete(key); },
    },
  });
}

// Simulate an existing 600k vault and verify successful unlock upgrades its
// key wrapping and encrypted thread metadata without losing the vault.
const legacySalt = randomBytes(16);
const legacyKeys = await deriveKeys(passphrase, legacySalt, MIN_KDF_ITERATIONS);
const legacyIdentity = await generateIdentity();
const legacyRecord = {
  v: 1 as const,
  iters: MIN_KDF_ITERATIONS,
  salt: bytesToB64(legacySalt),
  wrap: await wrapBundle(legacyKeys.wrapKey, legacyIdentity.bundle),
  card: formatCard(legacyIdentity.card),
  codename: await box(legacyKeys.vaultKey, "legacy codename"),
  threads: [{
    id: "legacy-thread",
    meta: await box(legacyKeys.vaultKey, JSON.stringify({
      title: "legacy thread", burnSec: null, created: 1, peerCard: null, peerFp: null,
    })),
    messages: [],
  }],
};
savePersisted(legacyRecord);
const migratedVault = await unlockVault(passphrase);
const migratedRecord = loadPersisted();
if (!migratedRecord || migratedRecord.iters !== KDF_ITERATIONS) throw new Error("legacy vault KDF was not upgraded");
if (migratedVault.codename !== "legacy codename" || migratedVault.threads[0]?.title !== "legacy thread") {
  throw new Error("legacy vault migration did not preserve encrypted metadata");
}
if (!migratedRecord.trialStartedAt) throw new Error("legacy vault did not receive a 14-day trial start");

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
  await unwrapBundle(wrong, wrappedBundle);
} catch {
  wrongRejected = true;
}
if (!wrongRejected) throw new Error("wrong passphrase opened the vault");

console.log("crypto self-test ok");
