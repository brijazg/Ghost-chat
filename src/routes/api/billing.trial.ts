import { createFileRoute } from "@tanstack/react-router";
import { dbSource, getSql } from "@/lib/db";

const TRIAL_MS = 7 * 24 * 60 * 60 * 1000;
const CHAT_MS = 5 * 60 * 1000;
const FP = /^[a-f0-9]{32,128}$/i;
const CHAT = /^[a-zA-Z0-9_-]{1,64}$/;

async function handleTrial(request: Request): Promise<Response> {
  try {
    if (dbSource !== "neon") {
      return Response.json({ allowed: false, error: "Trial service requires the configured persistent PostgreSQL database." }, { status: 503 });
    }
    const body = await request.json() as { op?: unknown; fingerprint?: unknown; chatId?: unknown };
    if (!["start", "check"].includes(String(body.op)) || typeof body.fingerprint !== "string" || !FP.test(body.fingerprint)) {
      return Response.json({ allowed: false, error: "Invalid trial request." }, { status: 400 });
    }
    if (body.op === "check" && (typeof body.chatId !== "string" || !CHAT.test(body.chatId))) {
      return Response.json({ allowed: false, error: "Invalid chat session." }, { status: 400 });
    }
    const sql = await getSql();
    await sql.query("CREATE TABLE IF NOT EXISTS ghostchat_entitlements (fingerprint TEXT PRIMARY KEY, product_id TEXT NOT NULL, purchase_token_hash TEXT NOT NULL, verified_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    await sql.query(`CREATE TABLE IF NOT EXISTS ghostchat_trials (
      fingerprint TEXT PRIMARY KEY,
      started_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await sql.query(`CREATE TABLE IF NOT EXISTS ghostchat_trial_chats (
      fingerprint TEXT NOT NULL,
      chat_id TEXT NOT NULL,
      started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (fingerprint, chat_id)
    )`);
    await sql.query("INSERT INTO ghostchat_trials (fingerprint) VALUES ($1) ON CONFLICT (fingerprint) DO NOTHING", [body.fingerprint]);
    const paid = await sql.query<{ product_id: string }>(
      "SELECT product_id FROM ghostchat_entitlements WHERE fingerprint = $1 LIMIT 1",
      [body.fingerprint],
    );
    if (paid.length) return Response.json({ allowed: true, premium: true, entitlement: "lifetime" });
    const rows = await sql.query<{ started_at: string }>(
      "SELECT started_at FROM ghostchat_trials WHERE fingerprint = $1",
      [body.fingerprint],
    );
    if (!rows.length) return Response.json({ allowed: false, error: "Could not start trial." }, { status: 503 });
    const trialStarted = new Date(rows[0].started_at).getTime();
    const trialRemaining = trialStarted + TRIAL_MS - Date.now();
    if (trialRemaining <= 0) return Response.json({ allowed: false, trialExpired: true, error: "Your 7-day trial has ended. Purchase the full version to continue." }, { status: 403 });
    if (body.op === "start") return Response.json({ allowed: true, premium: false, trialRemainingMs: trialRemaining });
    await sql.query(
      "INSERT INTO ghostchat_trial_chats (fingerprint, chat_id) VALUES ($1, $2) ON CONFLICT (fingerprint, chat_id) DO NOTHING",
      [body.fingerprint, body.chatId],
    );
    const chatRows = await sql.query<{ started_at: string }>(
      "SELECT started_at FROM ghostchat_trial_chats WHERE fingerprint = $1 AND chat_id = $2",
      [body.fingerprint, body.chatId],
    );
    const chatRemaining = new Date(chatRows[0].started_at).getTime() + CHAT_MS - Date.now();
    if (chatRemaining <= 0) return Response.json({ allowed: false, chatExpired: true, premium: false, error: "This 5-minute trial chat has ended. Purchase the full version to continue." }, { status: 403 });
    return Response.json({ allowed: true, premium: false, trialRemainingMs: trialRemaining, chatRemainingMs: chatRemaining });
  } catch (error) {
    return Response.json({ allowed: false, error: error instanceof Error ? error.message : "Trial check failed." }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/billing/trial")({
  server: { handlers: { POST: ({ request }) => handleTrial(request) } },
});
