import { randomBytes } from "node:crypto";
import { importPKCS8, SignJWT } from "jose";
import { z } from "zod";
import { getSql } from "@/lib/db";

const ID = z.string().regex(/^[A-Za-z0-9_-]{16,80}$/);
const FP = z.string().regex(/^[a-f0-9]{64}$/);
const MAX_CAPSULE_LENGTH = 24_000;
const CHALLENGE_TTL_SECONDS = 300;
const MESSAGE_TTL_DAYS = 30;
const globalRef = globalThis as typeof globalThis & {
  __ghostchatFcmToken__?: { value: string; expiresAt: number };
};

type PublicCard = { v: 1; ecdh: JsonWebKey; ecdsa: JsonWebKey };
type Capsule = { v: 1; seal: { epk: string; iv: string; ct: string }; from: string; sig: string };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function decodeB64(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid base64");
  return new Uint8Array(Buffer.from(value, "base64url"));
}

function parseCard(text: string): PublicCard {
  if (typeof text !== "string" || text.length > 4096 || !text.startsWith("ghost1.")) {
    throw new Error("invalid Ghost ID");
  }
  const parsed = JSON.parse(new TextDecoder().decode(decodeB64(text.slice(7)))) as Partial<PublicCard>;
  const canonicalKey = (key: JsonWebKey) => {
    if (key?.kty !== "EC" || key.crv !== "P-256" || !key.x || !key.y) throw new Error("invalid public key");
    return { kty: "EC", crv: "P-256", x: key.x, y: key.y };
  };
  if (parsed.v !== 1 || !parsed.ecdh || !parsed.ecdsa) throw new Error("invalid Ghost ID");
  return { v: 1, ecdh: canonicalKey(parsed.ecdh), ecdsa: canonicalKey(parsed.ecdsa) };
}

function formatCard(card: PublicCard): string {
  return "ghost1." + Buffer.from(JSON.stringify(card)).toString("base64url");
}

async function fingerprint(card: PublicCard): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", asArrayBuffer(new TextEncoder().encode(formatCard(card))));
  return Buffer.from(digest).toString("hex");
}

async function verifySignature(card: PublicCard, message: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "jwk",
    card.ecdsa,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    asArrayBuffer(decodeB64(signature)),
    asArrayBuffer(new TextEncoder().encode(message)),
  );
}

function parseCapsule(text: string): Capsule {
  const prefix = "ghost1.drop.";
  if (typeof text !== "string" || text.length > MAX_CAPSULE_LENGTH || !text.startsWith(prefix)) {
    throw new Error("invalid encrypted message");
  }
  const value = JSON.parse(new TextDecoder().decode(decodeB64(text.slice(prefix.length)))) as Capsule;
  if (
    value?.v !== 1 ||
    typeof value.from !== "string" ||
    typeof value.sig !== "string" ||
    typeof value.seal?.epk !== "string" ||
    typeof value.seal?.iv !== "string" ||
    typeof value.seal?.ct !== "string"
  ) throw new Error("invalid encrypted message");
  return value;
}

async function verifyCapsule(text: string): Promise<{ capsule: Capsule; senderFp: string }> {
  const capsule = parseCapsule(text);
  const card = parseCard(capsule.from);
  const senderFp = await fingerprint(card);
  const signedBytes = JSON.stringify({
    v: 1,
    epk: capsule.seal.epk,
    iv: capsule.seal.iv,
    ct: capsule.seal.ct,
  });
  if (!(await verifySignature(card, signedBytes, capsule.sig))) {
    throw new Error("message signature is invalid");
  }
  return { capsule, senderFp };
}

const challengeSchema = z.object({
  op: z.literal("offline-challenge"),
  card: z.string().min(1).max(4096),
  purpose: z.enum(["register", "sync", "ack", "unregister"]),
});

async function issueChallenge(body: z.infer<typeof challengeSchema>): Promise<Response> {
  let card: PublicCard;
  try { card = parseCard(body.card); } catch { return json({ error: "invalid Ghost ID" }, 400); }
  const fp = await fingerprint(card);
  const nonce = randomBytes(32).toString("base64url");
  const sql = await getSql();
  const activeChallenges = await sql.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM ghostchat_push_challenges WHERE fingerprint = $1 AND expires_at > now()",
    [fp],
  );
  if ((activeChallenges[0]?.count ?? 0) >= 10) return json({ error: "too many active device challenges; retry shortly" }, 429);
  await sql.query(
    "DELETE FROM ghostchat_push_challenges WHERE expires_at < now()",
  );
  await sql.query(
    "INSERT INTO ghostchat_push_challenges (nonce, fingerprint, purpose, expires_at) VALUES ($1, $2, $3, now() + make_interval(secs => $4))",
    [nonce, fp, body.purpose, CHALLENGE_TTL_SECONDS],
  );
  return json({ challenge: nonce, fingerprint: fp, expiresIn: CHALLENGE_TTL_SECONDS });
}

async function consumeProof(
  sql: Awaited<ReturnType<typeof getSql>>,
  body: unknown,
  purpose: "register" | "sync" | "ack" | "unregister",
): Promise<{ card: PublicCard; fp: string } | Response> {
  const schema = z.object({
    card: z.string().min(1).max(4096),
    challenge: z.string().min(20).max(128),
    signature: z.string().min(40).max(256),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid proof" }, 400);
  let card: PublicCard;
  try { card = parseCard(parsed.data.card); } catch { return json({ error: "invalid Ghost ID" }, 400); }
  const fp = await fingerprint(card);
  const rows = await sql.query<{ fingerprint: string; purpose: string }>(
    "SELECT fingerprint, purpose FROM ghostchat_push_challenges WHERE nonce = $1 AND expires_at > now()",
    [parsed.data.challenge],
  );
  if (!rows.length || rows[0].fingerprint !== fp || rows[0].purpose !== purpose) {
    return json({ error: "challenge expired or invalid" }, 401);
  }
  const signed = purpose + ":" + parsed.data.challenge + ":" + fp;
  if (!(await verifySignature(card, signed, parsed.data.signature))) {
    return json({ error: "signature verification failed" }, 401);
  }
  const consumed = await sql.query<{ nonce: string }>(
    "DELETE FROM ghostchat_push_challenges WHERE nonce = $1 AND fingerprint = $2 AND purpose = $3 AND expires_at > now() RETURNING nonce",
    [parsed.data.challenge, fp, purpose],
  );
  if (!consumed.length) return json({ error: "challenge already used" }, 409);
  return { card, fp };
}

async function firebaseAccessToken(): Promise<string> {
  const cached = globalRef.__ghostchatFcmToken__;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.value;
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? process.env.FIREBASE_SERVICE_ACCOUNT);
  if (!raw) throw new Error("FCM service account is not configured");
  const account = JSON.parse(raw) as { project_id?: string; client_email?: string; private_key?: string };
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error("FCM service account JSON is incomplete");
  }
  const key = await importPKCS8(account.private_key.replace(/\\n/g, "\n"), "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/firebase.messaging" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(account.client_email)
    .setSubject(account.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Google OAuth token request failed: " + response.status);
  const data = await response.json() as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error("Google OAuth response had no access token");
  globalRef.__ghostchatFcmToken__ = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

async function sendPush(projectId: string, token: string): Promise<boolean> {
  const accessToken = await firebaseAccessToken();
  const response = await fetch(
    "https://fcm.googleapis.com/v1/projects/" + encodeURIComponent(projectId) + "/messages:send",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + accessToken,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token,
          data: { type: "ghostchat_new_message" },
          android: { priority: "HIGH", ttl: "86400s" },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("FCM send failed: " + response.status);
  return true;
}

async function handleRegister(body: unknown): Promise<Response> {
  const sql = await getSql();
  const proof = await consumeProof(sql, body, "register");
  if (proof instanceof Response) return proof;
  const parsed = z.object({
    card: z.string(),
    challenge: z.string(),
    signature: z.string(),
    fcmToken: z.string().max(4096).nullable().optional(),
    allowedSenders: z.array(FP).max(128),
  }).safeParse(body);
  if (!parsed.success) return json({ error: "invalid device registration" }, 400);
  if (parsed.data.fcmToken) {
    await sql.query(
      "DELETE FROM ghostchat_push_devices WHERE fcm_token = $1 AND fingerprint <> $2",
      [parsed.data.fcmToken, proof.fp],
    );
  }
  await sql.query(
    `INSERT INTO ghostchat_push_devices (fingerprint, public_card, fcm_token, allowed_senders, updated_at)
     VALUES ($1, $2, $3, $4::jsonb, now())
     ON CONFLICT (fingerprint) DO UPDATE SET
       public_card = EXCLUDED.public_card,
       fcm_token = EXCLUDED.fcm_token,
       allowed_senders = EXCLUDED.allowed_senders,
       updated_at = now()`,
    [proof.fp, formatCard(proof.card), parsed.data.fcmToken || null, JSON.stringify([...new Set(parsed.data.allowedSenders)])],
  );
  return json({ ok: true });
}

async function handleEnqueue(body: unknown): Promise<Response> {
  const parsed = z.object({
    op: z.literal("offline-enqueue"),
    recipientFp: FP,
    messageId: ID,
    capsule: z.string().min(1).max(MAX_CAPSULE_LENGTH),
  }).safeParse(body);
  if (!parsed.success) return json({ error: "invalid offline message" }, 400);
  let verified: { capsule: Capsule; senderFp: string };
  try { verified = await verifyCapsule(parsed.data.capsule); } catch { return json({ error: "message signature invalid" }, 400); }
  if (verified.senderFp === parsed.data.recipientFp) return json({ error: "cannot message yourself" }, 400);
  const sql = await getSql();
  const recipient = await sql.query<{ fcm_token: string | null; allowed_senders: string[] }>(
    "SELECT fcm_token, allowed_senders FROM ghostchat_push_devices WHERE fingerprint = $1",
    [parsed.data.recipientFp],
  );
  if (!recipient.length) return json({ error: "recipient has not enabled offline delivery on a device yet" }, 409);
  const allowed = Array.isArray(recipient[0].allowed_senders) ? recipient[0].allowed_senders : [];
  if (!allowed.includes(verified.senderFp)) return json({ error: "recipient has not added this Ghost ID" }, 403);
  await sql.query("DELETE FROM ghostchat_offline_send_log WHERE sent_at < now() - interval '30 days'");
  const priorSend = await sql.query<{ message_id: string; delivered_at: string | null }>(
    "SELECT message_id, delivered_at FROM ghostchat_offline_send_log WHERE message_id = $1 AND sender_fp = $2",
    [parsed.data.messageId, verified.senderFp],
  );
  if (priorSend[0]?.delivered_at) return json({ ok: true, queued: false, delivered: true, pushSent: false });
  const count = await sql.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM ghostchat_offline_send_log WHERE sender_fp = $1 AND sent_at > now() - interval '24 hours'",
    [verified.senderFp],
  );
  if (!priorSend.length && (count[0]?.count ?? 0) >= 200) return json({ error: "daily offline delivery limit reached" }, 429);
  const inboxCount = await sql.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM ghostchat_offline_messages WHERE recipient_fp = $1",
    [parsed.data.recipientFp],
  );
  if ((inboxCount[0]?.count ?? 0) >= 5000) return json({ error: "recipient offline inbox is full" }, 429);
  const existingMessage = await sql.query<{ id: string; sender_fp: string; recipient_fp: string }>(
    "SELECT id, sender_fp, recipient_fp FROM ghostchat_offline_messages WHERE id = $1",
    [parsed.data.messageId],
  );
  if (existingMessage.length && (existingMessage[0].sender_fp !== verified.senderFp || existingMessage[0].recipient_fp !== parsed.data.recipientFp)) {
    return json({ error: "message identifier conflict" }, 409);
  }
  await sql.query(
    `INSERT INTO ghostchat_offline_messages (id, recipient_fp, sender_fp, capsule, expires_at)
     VALUES ($1, $2, $3, $4, now() + make_interval(days => $5))
     ON CONFLICT (id) DO NOTHING`,
    [parsed.data.messageId, parsed.data.recipientFp, verified.senderFp, parsed.data.capsule, MESSAGE_TTL_DAYS],
  );
  if (!priorSend.length) {
    await sql.query(
      "INSERT INTO ghostchat_offline_send_log (message_id, sender_fp) VALUES ($1, $2) ON CONFLICT (message_id) DO NOTHING",
      [parsed.data.messageId, verified.senderFp],
    );
  }
  let pushSent = false;
  const token = recipient[0].fcm_token;
  if (token) {
    try {
      const account = JSON.parse((process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? process.env.FIREBASE_SERVICE_ACCOUNT) ?? "{}") as { project_id?: string };
      const attempted = Boolean(account.project_id);
      if (account.project_id) pushSent = await sendPush(account.project_id, token);
      if (attempted && !pushSent) {
        await sql.query("UPDATE ghostchat_push_devices SET fcm_token = NULL, updated_at = now() WHERE fingerprint = $1 AND fcm_token = $2", [parsed.data.recipientFp, token]);
      }
    } catch (error) {
      console.error("[offline] push notification could not be sent:", error instanceof Error ? error.message : "unknown error");
    }
  }
  return json({ ok: true, queued: true, pushSent });
}

async function handleSync(body: unknown): Promise<Response> {
  const sql = await getSql();
  const proof = await consumeProof(sql, body, "sync");
  if (proof instanceof Response) return proof;
  await sql.query("DELETE FROM ghostchat_offline_messages WHERE expires_at < now()");
  const rows = await sql.query<{ id: string; capsule: string; created_at: string }>(
    `SELECT id, capsule, created_at FROM ghostchat_offline_messages
     WHERE recipient_fp = $1 AND expires_at > now()
     ORDER BY created_at ASC LIMIT 100`,
    [proof.fp],
  );
  return json({ messages: rows });
}

async function handleAck(body: unknown): Promise<Response> {
  const parsed = z.object({
    card: z.string(),
    challenge: z.string(),
    signature: z.string(),
    ids: z.array(ID).min(1).max(100),
  }).safeParse(body);
  if (!parsed.success) return json({ error: "invalid acknowledgement" }, 400);
  const sql = await getSql();
  const proof = await consumeProof(sql, parsed.data, "ack");
  if (proof instanceof Response) return proof;
  const result = await sql.query<{ id: string }>(
    "DELETE FROM ghostchat_offline_messages WHERE recipient_fp = $1 AND id = ANY($2::text[]) RETURNING id",
    [proof.fp, parsed.data.ids],
  );
  if (result.length) {
    await sql.query(
      "UPDATE ghostchat_offline_send_log SET delivered_at = now() WHERE message_id = ANY($1::text[])",
      [result.map((row) => row.id)],
    );
  }
  return json({ ok: true, acknowledged: result.length });
}

async function handleUnregister(body: unknown): Promise<Response> {
  const sql = await getSql();
  const proof = await consumeProof(sql, body, "unregister");
  if (proof instanceof Response) return proof;
  await sql.query("DELETE FROM ghostchat_offline_messages WHERE recipient_fp = $1 OR sender_fp = $1", [proof.fp]);
  await sql.query("DELETE FROM ghostchat_offline_send_log WHERE sender_fp = $1", [proof.fp]);
  await sql.query("DELETE FROM ghostchat_push_devices WHERE fingerprint = $1", [proof.fp]);
  return json({ ok: true });
}

/** Handles the encrypted offline mailbox and FCM registration operations. */
export async function handleOfflinePost(body: unknown): Promise<Response | null> {
  if (!body || typeof body !== "object" || !("op" in body)) return null;
  const op = (body as { op?: unknown }).op;
  if (op === "offline-challenge") {
    const parsed = challengeSchema.safeParse(body);
    return parsed.success ? issueChallenge(parsed.data) : json({ error: "invalid challenge request" }, 400);
  }
  if (op === "offline-register") return handleRegister(body);
  if (op === "offline-enqueue") return handleEnqueue(body);
  if (op === "offline-sync") return handleSync(body);
  if (op === "offline-ack") return handleAck(body);
  if (op === "offline-unregister") return handleUnregister(body);
  return null;
}
