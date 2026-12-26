import { randomId } from "./bytes";
import {
  KDF_ITERATIONS,
  MIN_KDF_ITERATIONS,
  SealError,
  box,
  deriveKeys,
  fingerprintOf,
  formatCapsule,
  formatCard,
  generateIdentity,
  importEcdhPrivate,
  importEcdsaPrivate,
  openCapsule,
  openSeal,
  parseCard,
  parsePayload,
  sealTo,
  signSeal,
  unbox,
  unwrapBundle,
  wrapBundle,
  type Payload,
  type PublicCard,
  type Seal,
  type SealBox,
} from "./crypto";
import { b64ToBytes, bytesToB64, randomBytes } from "./bytes";

const STORAGE_KEY = "ghostchat.v1";
export const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000;

export function trialStatus(record: Persisted, now = Date.now()) {
  const startedAt = record.trialStartedAt ?? now;
  const expiresAt = startedAt + TRIAL_DURATION_MS;
  return {
    startedAt,
    expiresAt,
    expired: now >= expiresAt,
    daysRemaining: Math.max(0, Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000))),
  };
}

export function isTrialExpired(record: Persisted, now = Date.now()): boolean {
  return record.trialStartedAt !== undefined && now >= record.trialStartedAt + TRIAL_DURATION_MS;
}

function assertTrialActive(record: Persisted): void {
  if (isTrialExpired(record)) {
    throw new SealError("Your 14-day trial has ended. Google Play purchase activation is not available in this preview yet.");
  }
}

export type StoredMessage = {
  id: string;
  dir: "in" | "out";
  seal: Seal;
  capsule: string | null;
  /** Stable server mailbox id used to deduplicate retries after reconnect. */
  remoteId?: string;
  /** False means the sender must retry server mailbox upload after reconnect. */
  remoteQueued?: boolean;
  remotePushSent?: boolean;
};

export type PersistedThread = {
  id: string;
  meta: SealBox;
  messages: StoredMessage[];
};

export type Persisted = {
  v: 1;
  iters: number;
  salt: string;
  wrap: SealBox;
  card: string;
  codename: SealBox;
  threads: PersistedThread[];
  /** Local preview trial start; production enforcement requires server verification. */
  trialStartedAt?: number;
};

function hasB64(value: unknown, minBytes: number, maxBytes: number): value is string {
  if (typeof value !== "string" || value.length > Math.ceil(maxBytes * 4 / 3) + 8) return false;
  try {
    const bytes = b64ToBytes(value);
    return bytes.length >= minBytes && bytes.length <= maxBytes;
  } catch {
    return false;
  }
}

function isSealBox(value: unknown): value is SealBox {
  if (!value || typeof value !== "object") return false;
  const box = value as Partial<SealBox>;
  return hasB64(box.iv, 12, 12) && hasB64(box.ct, 16, 65_536);
}

function isMessageSeal(value: unknown): value is Seal {
  if (!value || typeof value !== "object") return false;
  const seal = value as Partial<Seal>;
  return hasB64(seal.epk, 65, 65) && hasB64(seal.iv, 12, 12) && hasB64(seal.ct, 16, 1_048_576);
}

/**
 * Validate persisted input before using attacker-controlled KDF parameters or
 * passing ciphertext to WebCrypto. The v1 encryption format remains unchanged.
 */
export function validatePersistedRecord(value: unknown): Persisted {
  if (!value || typeof value !== "object") throw new SealError("This vault cannot be read.");
  const record = value as Partial<Persisted>;
  if (
    record.v !== 1 ||
    !Number.isInteger(record.iters) ||
    (record.iters as number) < MIN_KDF_ITERATIONS ||
    (record.iters as number) > 2_000_000 ||
    !hasB64(record.salt, 16, 16) ||
    !isSealBox(record.wrap) ||
    !isSealBox(record.codename) ||
    typeof record.card !== "string" ||
    record.card.length > 4096 ||
    !Array.isArray(record.threads) ||
    record.threads.length > 5000 ||
    (record.trialStartedAt !== undefined && (!Number.isSafeInteger(record.trialStartedAt) || (record.trialStartedAt as number) <= 0))
  ) {
    throw new SealError("This vault has invalid or unsupported security parameters.");
  }

  try {
    parseCard(record.card);
  } catch {
    throw new SealError("This vault contains an invalid identity key.");
  }

  for (const thread of record.threads) {
    if (
      !thread ||
      typeof thread.id !== "string" ||
      thread.id.length > 128 ||
      !isSealBox(thread.meta) ||
      !Array.isArray(thread.messages) ||
      thread.messages.length > 100_000
    ) {
      throw new SealError("This vault contains an invalid conversation record.");
    }
    for (const message of thread.messages) {
      if (
        !message ||
        typeof message.id !== "string" ||
        message.id.length > 128 ||
        (message.dir !== "in" && message.dir !== "out") ||
        !isMessageSeal(message.seal) ||
        (message.capsule !== null && typeof message.capsule !== "string") ||
        (typeof message.capsule === "string" && message.capsule.length > 2_000_000) ||
        (message.remoteId !== undefined && (typeof message.remoteId !== "string" || message.remoteId.length > 256))
      ) {
        throw new SealError("This vault contains an invalid message record.");
      }
    }
  }

  return record as Persisted;
}

export type ThreadMeta = {
  title: string;
  burnSec: number | null;
  created: number;
  peerCard: string | null;
  peerFp: string | null;
};

export type ThreadView = ThreadMeta & {
  id: string;
  messages: StoredMessage[];
};

export type Unlocked = {
  record: Persisted;
  codename: string;
  ecdhPrivate: CryptoKey;
  ecdsaPrivate: CryptoKey;
  vaultKey: CryptoKey;
  fingerprint: string;
  card: string;
  threads: ThreadView[];
};

export function loadPersisted(): Persisted | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SealError("This vault cannot be read.");
  }
  return validatePersistedRecord(parsed);
}

export function savePersisted(record: Persisted): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

const BACKUP_FORMAT = "ghostchat-vault-backup";

export function exportVaultBackup(vault: Unlocked): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    record: vault.record,
  });
}

/** Import an encrypted-at-rest vault backup only into an empty app profile. */
export function importVaultBackup(raw: string): Persisted {
  if (loadPersisted()) throw new SealError("A vault already exists on this device. Lock and export it before replacing anything.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SealError("This backup is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") throw new SealError("This is not a Ghost Chat backup.");
  const backup = parsed as { format?: unknown; version?: unknown; record?: unknown };
  if (backup.format !== BACKUP_FORMAT || backup.version !== 1 || !backup.record || typeof backup.record !== "object") {
    throw new SealError("Unsupported or invalid Ghost Chat backup.");
  }
  const record = validatePersistedRecord(backup.record);
  savePersisted(record);
  return record;
}

export function clearPersisted(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/** Clear conversations while preserving the vault identity and private keys. */
export function clearConversationData(vault: Unlocked): Unlocked {
  const record: Persisted = { ...vault.record, threads: [] };
  savePersisted(record);
  return { ...vault, record, threads: [] };
}

function ownCard(record: Persisted): PublicCard {
  return parseCard(record.card);
}

async function hydrate(
  record: Persisted,
  codename: string,
  ecdhPrivate: CryptoKey,
  ecdsaPrivate: CryptoKey,
  vaultKey: CryptoKey,
  fingerprint: string,
): Promise<Unlocked> {
  const threads: ThreadView[] = [];
  for (const thread of record.threads) {
    try {
      const meta = JSON.parse(await unbox(vaultKey, thread.meta)) as ThreadMeta;
      threads.push({
        id: thread.id,
        title: meta.title,
        burnSec: meta.burnSec,
        created: meta.created,
        peerCard: meta.peerCard,
        peerFp: meta.peerFp,
        messages: thread.messages,
      });
    } catch {
      threads.push({
        id: thread.id,
        title: "Damaged ghost",
        burnSec: null,
        created: 0,
        peerCard: null,
        peerFp: null,
        messages: thread.messages,
      });
    }
  }
  return {
    record,
    codename,
    ecdhPrivate,
    ecdsaPrivate,
    vaultKey,
    fingerprint,
    card: record.card,
    threads,
  };
}

export async function createVault(codename: string, passphrase: string): Promise<Unlocked> {
  const salt = randomBytes(16);
  const { wrapKey, vaultKey } = await deriveKeys(passphrase, salt, KDF_ITERATIONS);
  const identity = await generateIdentity();
  const card = formatCard(identity.card);
  const wrap = await wrapBundle(wrapKey, identity.bundle);
  const record: Persisted = {
    v: 1,
    iters: KDF_ITERATIONS,
    salt: bytesToB64(salt),
    wrap,
    card,
    codename: await box(vaultKey, codename),
    threads: [],
    trialStartedAt: Date.now(),
  };
  savePersisted(record);
  const ecdhPrivate = await importEcdhPrivate(identity.bundle.ecdh);
  const ecdsaPrivate = await importEcdsaPrivate(identity.bundle.ecdsa);
  return hydrate(record, codename, ecdhPrivate, ecdsaPrivate, vaultKey, await fingerprintOf(card));
}

export async function unlockVault(passphrase: string): Promise<Unlocked> {
  const record = loadPersisted();
  if (!record) throw new SealError("There is no vault on this device.");
  const { wrapKey, vaultKey } = await deriveKeys(passphrase, b64ToBytes(record.salt), record.iters);
  const bundle = await unwrapBundle(wrapKey, record.wrap);
  const ecdhPrivate = await importEcdhPrivate(bundle.ecdh);
  const ecdsaPrivate = await importEcdsaPrivate(bundle.ecdsa);
  const codename = await unbox(vaultKey, record.codename);
  const trialStartedAt = record.trialStartedAt ?? Date.now();
  let upgradedRecord = record;
  let activeVaultKey = vaultKey;

  // Upgrade old 600k vaults only after the supplied passphrase has successfully opened them.
  // Re-encrypt vault metadata under the new key before atomically saving the migrated record.
  if (record.iters < KDF_ITERATIONS) {
    const metadata = await Promise.all(record.threads.map(async (thread) => {
      try {
        return await unbox(vaultKey, thread.meta);
      } catch {
        return null;
      }
    }));
    const nextSalt = randomBytes(16);
    const nextKeys = await deriveKeys(passphrase, nextSalt, KDF_ITERATIONS);
    const nextThreads = await Promise.all(record.threads.map(async (thread, index) => {
      const plainMeta = metadata[index];
      return plainMeta === null ? thread : { ...thread, meta: await box(nextKeys.vaultKey, plainMeta) };
    }));
    upgradedRecord = {
      ...record,
      iters: KDF_ITERATIONS,
      salt: bytesToB64(nextSalt),
      wrap: await wrapBundle(nextKeys.wrapKey, bundle),
      codename: await box(nextKeys.vaultKey, codename),
      threads: nextThreads,
      trialStartedAt,
    };
    activeVaultKey = nextKeys.vaultKey;
  } else if (record.trialStartedAt === undefined) {
    upgradedRecord = { ...record, trialStartedAt };
  }

  if (upgradedRecord !== record) savePersisted(upgradedRecord);
  return hydrate(
    upgradedRecord,
    codename,
    ecdhPrivate,
    ecdsaPrivate,
    activeVaultKey,
    await fingerprintOf(record.card),
  );
}

function commit(vault: Unlocked, record: Persisted, threads: ThreadView[]): Unlocked {
  savePersisted(record);
  return { ...vault, record, threads };
}

export async function createThread(
  vault: Unlocked,
  input: { title: string; burnSec: number | null; peerCard: string | null },
): Promise<{ vault: Unlocked; id: string }> {
  assertTrialActive(vault.record);
  let peerCard: string | null = null;
  let peerFp: string | null = null;
  if (input.peerCard) {
    peerCard = formatCard(parseCard(input.peerCard));
    peerFp = await fingerprintOf(peerCard);
    if (peerFp === vault.fingerprint) {
      throw new SealError("That ghost id is this device. Start a note instead.");
    }
  }
  const meta: ThreadMeta = {
    title: input.title.trim(),
    burnSec: input.burnSec,
    created: Date.now(),
    peerCard,
    peerFp,
  };
  const id = randomId();
  const persisted: PersistedThread = {
    id,
    meta: await box(vault.vaultKey, JSON.stringify(meta)),
    messages: [],
  };
  const record: Persisted = { ...vault.record, threads: [persisted, ...vault.record.threads] };
  const view: ThreadView = { id, ...meta, messages: [] };
  return { vault: commit(vault, record, [view, ...vault.threads]), id };
}

async function sealPayload(vault: Unlocked, peer: PublicCard | null, payload: Payload) {
  const json = JSON.stringify(payload);
  const selfSeal = await sealTo(ownCard(vault.record).ecdh, json);
  if (!peer) return { selfSeal, capsule: null as string | null };
  const peerSeal = await sealTo(peer.ecdh, json);
  const sig = await signSeal(peerSeal, vault.ecdsaPrivate);
  const capsule = formatCapsule({ v: 1, seal: peerSeal, from: vault.card, sig });
  return { selfSeal, capsule };
}

export async function sendMessage(
  vault: Unlocked,
  threadId: string,
  body: string,
): Promise<{ vault: Unlocked; capsule: string | null; message: StoredMessage; payload: Payload }> {
  assertTrialActive(vault.record);
  const thread = vault.threads.find((item) => item.id === threadId);
  if (!thread) throw new SealError("That ghost is gone.");
  const payload: Payload = {
    body,
    burnSec: thread.burnSec,
    sentAt: Date.now(),
    fromName: vault.codename,
    fromFp: vault.fingerprint,
  };
  const peer = thread.peerCard ? parseCard(thread.peerCard) : null;
  const { selfSeal, capsule } = await sealPayload(vault, peer, payload);
  const message: StoredMessage = {
    id: randomId(),
    dir: "out",
    seal: selfSeal,
    capsule,
    ...(capsule ? { remoteQueued: false } : {}),
  };
  const threads = vault.threads.map((item) =>
    item.id === threadId ? { ...item, messages: [...item.messages, message] } : item,
  );
  const record: Persisted = {
    ...vault.record,
    threads: vault.record.threads.map((item) =>
      item.id === threadId ? { ...item, messages: [...item.messages, message] } : item,
    ),
  };
  return { vault: commit(vault, record, threads), capsule, message, payload };
}

export function markMessageQueued(
  vault: Unlocked,
  threadId: string,
  messageId: string,
  pushSent: boolean,
): Unlocked {
  const record: Persisted = {
    ...vault.record,
    threads: vault.record.threads.map((thread) =>
      thread.id === threadId
        ? {
            ...thread,
            messages: thread.messages.map((message) =>
              message.id === messageId ? { ...message, remoteQueued: true, remotePushSent: pushSent } : message,
            ),
          }
        : thread,
    ),
  };
  const threads = vault.threads.map((thread) =>
    thread.id === threadId
      ? {
          ...thread,
          messages: thread.messages.map((message) =>
            message.id === messageId ? { ...message, remoteQueued: true, remotePushSent: pushSent } : message,
          ),
        }
      : thread,
  );
  return commit(vault, record, threads);
}

export async function acceptDrop(
  vault: Unlocked,
  capsuleText: string,
  persistBurn = false,
  remoteId?: string,
): Promise<{ vault: Unlocked; payload: Payload; threadId: string; kept: boolean }> {
  assertTrialActive(vault.record);
  const opened = await openCapsule(capsuleText, vault.ecdhPrivate);
  if (remoteId) {
    const duplicate = vault.threads.find((item) => item.messages.some((message) => message.remoteId === remoteId));
    if (duplicate) return { vault, payload: opened.payload, threadId: duplicate.id, kept: false };
  }
  const burn = opened.payload.burnSec;
  if (typeof burn === "number" && !persistBurn) {
    const existing = vault.threads.find((item) => item.peerFp === opened.senderFp);
    return { vault, payload: opened.payload, threadId: existing?.id ?? "", kept: false };
  }
  // Live burn messages are stored as ciphertext until opened; the thread's
  // existing burn timer then removes them after the configured interval.
  let thread = vault.threads.find((item) => item.peerFp === opened.senderFp);
  let next = vault;
  if (!thread) {
    const created = await createThread(vault, {
      title: opened.payload.fromName.slice(0, 24) || "Drop",
      burnSec: typeof burn === "number" ? burn : null,
      peerCard: opened.senderCard,
    });
    next = created.vault;
    thread = next.threads.find((item) => item.id === created.id);
  }
  if (!thread) throw new SealError("Could not file this drop.");
  const selfSeal = await sealTo(ownCard(next.record).ecdh, JSON.stringify(opened.payload));
  const message: StoredMessage = {
    id: randomId(),
    dir: "in",
    seal: selfSeal,
    capsule: null,
    ...(remoteId ? { remoteId } : {}),
  };
  const threads = next.threads.map((item) =>
    item.id === thread.id ? { ...item, messages: [...item.messages, message] } : item,
  );
  const record: Persisted = {
    ...next.record,
    threads: next.record.threads.map((item) =>
      item.id === thread.id ? { ...item, messages: [...item.messages, message] } : item,
    ),
  };
  return {
    vault: commit(next, record, threads),
    payload: opened.payload,
    threadId: thread.id,
    kept: true,
  };
}

export async function revealMessage(vault: Unlocked, message: StoredMessage): Promise<Payload> {
  return parsePayload(await openSeal(message.seal, vault.ecdhPrivate));
}

export function removeMessage(vault: Unlocked, threadId: string, messageId: string): Unlocked {
  const threads = vault.threads.map((item) =>
    item.id === threadId
      ? { ...item, messages: item.messages.filter((message) => message.id !== messageId) }
      : item,
  );
  const record: Persisted = {
    ...vault.record,
    threads: vault.record.threads.map((item) =>
      item.id === threadId
        ? { ...item, messages: item.messages.filter((message) => message.id !== messageId) }
        : item,
    ),
  };
  return commit(vault, record, threads);
}

export function removeThread(vault: Unlocked, threadId: string): Unlocked {
  return commit(
    vault,
    { ...vault.record, threads: vault.record.threads.filter((item) => item.id !== threadId) },
    vault.threads.filter((item) => item.id !== threadId),
  );
}

export async function proveSeal(
  vault: Unlocked,
  plaintext: string,
): Promise<{ ciphertext: string; opened: string; tamperRejected: boolean }> {
  const seal = await sealTo(ownCard(vault.record).ecdh, plaintext);
  const opened = await openSeal(seal, vault.ecdhPrivate);
  const flipped = seal.ct.slice(0, -1) + (seal.ct.endsWith("A") ? "B" : "A");
  let tamperRejected = false;
  try {
    await openSeal({ ...seal, ct: flipped }, vault.ecdhPrivate);
  } catch {
    tamperRejected = true;
  }
  return { ciphertext: `${seal.epk}.${seal.iv}.${seal.ct}`, opened, tamperRejected };
}
