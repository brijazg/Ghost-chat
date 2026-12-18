import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";
import { requireUserId } from "@/lib/auth/verify.server";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function getReferenceId(request: Request): string | null {
  try {
    const id = decodeURIComponent(new URL(request.url).pathname.split("/").pop() ?? "");
    return /^[a-zA-Z0-9_-]{1,80}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Safe browser/uptime probe. It never reads or writes feedback data.
async function checkFeedbackRoute({ request }: { request: Request }) {
  const referenceId = getReferenceId(request);
  if (!referenceId) return json({ ok: false, error: "Invalid feedback reference" }, 400);
  return json({ ok: true, endpoint: "feedback", referenceId, methods: ["GET", "POST", "OPTIONS"] });
}

async function saveFeedback({ request }: { request: Request }) {
  const referenceId = getReferenceId(request);
  if (!referenceId) return json({ error: "Invalid feedback reference" }, 400);

  if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return json({ error: "Content-Type must be application/json" }, 415);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  if (!payload || typeof payload !== "object" || !("message" in payload)) {
    return json({ error: "A message is required" }, 400);
  }
  const message = (payload as { message?: unknown }).message;
  if (typeof message !== "string" || !message.trim() || message.length > 5000) {
    return json({ error: "Message must contain 1–5000 characters" }, 400);
  }

  try {
    const bearerToken = request.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
    const userId = await requireUserId(bearerToken);
    const sql = await getSql();
    const rows = await sql.query<{ id: number; created_at: string }>(
      `insert into feedback (user_id, reference_id, message)
       values ($1, $2, $3)
       returning id, created_at`,
      [userId, referenceId, message.trim()],
    );
    return json({ ok: true, feedback: rows[0] }, 201);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "Unauthorized" || ("status" in error && error.status === 401))
    ) {
      return json({ error: "Unauthorized" }, 401);
    }
    console.error("[feedback] Failed to save feedback:", error);
    return json({ error: "Unable to save feedback" }, 500);
  }
}

async function optionsFeedback() {
  return new Response(null, {
    status: 204,
    headers: {
      "Allow": "GET, POST, OPTIONS",
      "Cache-Control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/feedback/$id")({
  server: { handlers: { GET: checkFeedbackRoute, POST: saveFeedback, OPTIONS: optionsFeedback } },
});
