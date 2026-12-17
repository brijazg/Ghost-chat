import { z } from "zod";
import { getSql, type Sql } from "@/lib/db";
import type { PeerRow, RtcPollResponse, SignalRow } from "./p2p";
import { handleOfflinePost } from "./offline.server";

const ID = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const signalSchema = z.object({
  op: z.literal("signal"),
  room: ID,
  from: ID,
  to: ID,
  kind: z.enum(["offer", "answer", "ice"]),
  payload: z.unknown().refine(
    (value) => value !== undefined && JSON.stringify(value).length <= 32_768,
    { message: "payload too large" },
  ),
});
const leaveSchema = z.object({ op: z.literal("leave"), room: ID, peer: ID });
const postSchema = z.discriminatedUnion("op", [signalSchema, leaveSchema]);

const PEER_TTL_SECONDS = 30;
const SIGNAL_TTL_SECONDS = 60;
const TURN_TTL_SECONDS = 86_400;
const TURN_CACHE_MS = 12 * 60 * 60 * 1000;
const TURN_RETRY_MS = 60_000;
type TurnCacheEntry = { expiresAt: number; iceServers: unknown[] };
const globalRef = globalThis as typeof globalThis & {
  __rtcSchemaPromise__?: Promise<void>;
  __turnCredentialsCache__?: Map<string, TurnCacheEntry>;
  __turnCredentialsLastIssued__?: Map<string, number>;
};

function ensureSchema(sql: Sql): Promise<void> {
  globalRef.__rtcSchemaPromise__ ??= (async () => {
    await sql.query(`CREATE TABLE IF NOT EXISTS webrtc_peers (
      room TEXT NOT NULL, peer_id TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
      last_seen TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (room, peer_id)
    )`);
    await sql.query(`CREATE TABLE IF NOT EXISTS webrtc_signals (
      id BIGSERIAL PRIMARY KEY, room TEXT NOT NULL, to_peer TEXT NOT NULL,
      from_peer TEXT NOT NULL, kind TEXT NOT NULL, payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await sql.query(`CREATE INDEX IF NOT EXISTS webrtc_signals_inbox ON webrtc_signals (room, to_peer, id)`);
  })().catch((error) => {
    globalRef.__rtcSchemaPromise__ = undefined;
    throw error;
  });
  return globalRef.__rtcSchemaPromise__;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * Return short-lived Cloudflare TURN credentials to the app. The long-lived
 * TURN key never leaves this server. Because Ghost Chat alpha has no user
 * accounts, credentials are cached per client IP and issuance is throttled.
 */
async function handleTurnCredentials(request: Request): Promise<Response> {
  const keyId = process.env.TURN_KEY_ID?.trim();
  const keySecret = process.env.TURN_KEY_API_TOKEN?.trim();
  if (!keyId || !keySecret) return json({ error: "TURN is not configured" }, 503);

  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;
  const allowedOrigins = new Set([
    requestOrigin,
    "https://appassets.androidplatform.net",
    "https://localhost",
    "http://localhost",
    "https://127.0.0.1",
    "http://127.0.0.1",
  ]);
  if (origin && !allowedOrigins.has(origin)) {
    return json({ error: "origin not allowed" }, 403);
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp =
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwardedFor?.split(",")[0]?.trim() ||
    "unknown";
  const now = Date.now();
  const cache = (globalRef.__turnCredentialsCache__ ??= new Map());
  const cached = cache.get(clientIp);
  if (cached && cached.expiresAt > now) return json({ iceServers: cached.iceServers });

  const lastIssued = (globalRef.__turnCredentialsLastIssued__ ??= new Map());
  const last = lastIssued.get(clientIp) ?? 0;
  if (now - last < TURN_RETRY_MS) {
    return json({ error: "TURN credentials are being refreshed; retry shortly" }, 429);
  }
  lastIssued.set(clientIp, now);

  try {
    const response = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${keySecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: TURN_TTL_SECONDS }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) {
      console.error("[rtc] Cloudflare TURN credential request failed:", response.status);
      return json({ error: "TURN credential generation failed" }, 502);
    }
    const data = (await response.json()) as { iceServers?: unknown };
    if (!Array.isArray(data.iceServers) || data.iceServers.length === 0) {
      console.error("[rtc] Cloudflare returned an invalid TURN response");
      return json({ error: "Invalid TURN response" }, 502);
    }
    const iceServers = data.iceServers as unknown[];
    cache.set(clientIp, { expiresAt: now + TURN_CACHE_MS, iceServers });
    // Keep the in-memory maps bounded on long-lived instances.
    if (cache.size > 2_000) {
      for (const [ip, entry] of cache) if (entry.expiresAt <= now) cache.delete(ip);
      while (cache.size > 2_000) cache.delete(cache.keys().next().value as string);
    }
    if (lastIssued.size > 2_000) {
      for (const [ip, issuedAt] of lastIssued) if (now - issuedAt > TURN_RETRY_MS) lastIssued.delete(ip);
    }
    return json({ iceServers });
  } catch (error) {
    console.error("[rtc] TURN credential request error:", error);
    return json({ error: "TURN credential service unavailable" }, 502);
  }
}

async function handleGet(url: URL): Promise<Response> {
  const parsed = z.object({
    room: ID,
    peer: ID,
    name: z.string().max(64).default(""),
    since: z.coerce.number().int().min(0).default(0),
  }).safeParse({
    room: url.searchParams.get("room"),
    peer: url.searchParams.get("peer"),
    name: url.searchParams.get("name") ?? "",
    since: url.searchParams.get("since") ?? 0,
  });
  if (!parsed.success) return json({ error: "invalid query" }, 400);
  const { room, peer, name, since } = parsed.data;
  const sql = await getSql();
  await ensureSchema(sql);
  if (since === 0 || Math.random() < 0.02) {
    await Promise.all([
      sql.query(`DELETE FROM webrtc_signals WHERE created_at < now() - make_interval(secs => $1)`, [SIGNAL_TTL_SECONDS]),
      sql.query(`DELETE FROM webrtc_peers WHERE last_seen < now() - make_interval(secs => $1)`, [PEER_TTL_SECONDS]),
    ]);
  }
  await sql.query(`INSERT INTO webrtc_peers (room, peer_id, name, last_seen)
    VALUES ($1, $2, $3, now()) ON CONFLICT (room, peer_id)
    DO UPDATE SET last_seen = now(), name = EXCLUDED.name`, [room, peer, name]);
  const rows = await sql.query<{ id: number; from_peer: string; kind: SignalRow["kind"]; payload: unknown }>(
    `SELECT id, from_peer, kind, payload FROM webrtc_signals
     WHERE room = $1 AND to_peer = $2 AND id > $3 ORDER BY id LIMIT 200`,
    [room, peer, since],
  );
  const peers = await sql.query<{ peer_id: string; name: string }>(
    `SELECT peer_id, name FROM webrtc_peers
     WHERE room = $1 AND last_seen > now() - make_interval(secs => $2)
     ORDER BY peer_id LIMIT 32`, [room, PEER_TTL_SECONDS],
  );
  const body: RtcPollResponse = {
    peers: peers.map((row): PeerRow => ({ id: row.peer_id, name: row.name })),
    signals: rows.map((row) => ({ id: row.id, from: row.from_peer, kind: row.kind, payload: row.payload })),
  };
  return json(body);
}

async function handlePost(request: Request): Promise<Response> {
  let body: unknown;
  try { body = await request.json(); } catch { return json({ error: "invalid JSON" }, 400); }
  const offlineResponse = await handleOfflinePost(body);
  if (offlineResponse) return addCors(offlineResponse, request);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid request" }, 400);
  const message = parsed.data;
  const sql = await getSql();
  await ensureSchema(sql);
  if (message.op === "signal") {
    if (message.from === message.to) return json({ error: "invalid peer pair" }, 400);
    // Both endpoints must have joined this room recently before it relays SDP/ICE.
    const sender = await sql.query<{ peer_id: string }>(
      `SELECT peer_id FROM webrtc_peers WHERE room = $1 AND peer_id = $2
       AND last_seen > now() - make_interval(secs => $3)`,
      [message.room, message.from, PEER_TTL_SECONDS],
    );
    if (!sender.length) return json({ error: "sender not registered" }, 403);
    const recipient = await sql.query<{ peer_id: string }>(
      `SELECT peer_id FROM webrtc_peers WHERE room = $1 AND peer_id = $2
       AND last_seen > now() - make_interval(secs => $3)`,
      [message.room, message.to, PEER_TTL_SECONDS],
    );
    if (!recipient.length) return json({ error: "recipient offline" }, 404);
    await sql.query(`INSERT INTO webrtc_signals (room, to_peer, from_peer, kind, payload)
      VALUES ($1, $2, $3, $4, $5)`,
    [message.room, message.to, message.from, message.kind, JSON.stringify(message.payload)]);
  } else {
    await sql.query(`DELETE FROM webrtc_peers WHERE room = $1 AND peer_id = $2`, [message.room, message.peer]);
  }
  return json({ ok: true });
}

function addCors(response: Response, request: Request): Response {
  const origin = request.headers.get("origin");
  // Android WebView origins: the asset-loader origin is preferred; localhost
  // variants are used by some WebView shells. Never use wildcard CORS.
  const allowedOrigins = new Set([
    "https://appassets.androidplatform.net",
    "https://localhost",
    "http://localhost",
    "https://127.0.0.1",
    "http://127.0.0.1",
  ]);
  if (origin && allowedOrigins.has(origin)) {
    response.headers.set("access-control-allow-origin", origin);
    response.headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
    response.headers.set("access-control-allow-headers", "content-type");
    response.headers.set("access-control-max-age", "600");
    response.headers.append("vary", "Origin");
  }
  return response;
}

export async function handleSignaling(request: Request): Promise<Response> {
  try {
    if (request.method === "OPTIONS") {
      return addCors(new Response(null, { status: 204 }), request);
    }
    if (request.method === "GET") {
      const url = new URL(request.url);
      if (url.searchParams.get("op") === "ice-servers") {
        return addCors(await handleTurnCredentials(request), request);
      }
      return addCors(await handleGet(url), request);
    }
    if (request.method === "POST") return addCors(await handlePost(request), request);
    return addCors(json({ error: "method not allowed" }, 405), request);
  } catch (error) {
    console.error("[rtc] signaling error:", error);
    return addCors(json({ error: "signaling failed" }, 500), request);
  }
}
