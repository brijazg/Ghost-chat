import { createFileRoute } from "@tanstack/react-router";
import { importPKCS8, SignJWT } from "jose";
import { dbSource, getSql } from "@/lib/db";

const PRODUCT_ID = "ghostchat_full_lifetime";
const PACKAGE_NAME = "chat.ghost.app";
const FP = /^[a-f0-9]{32,128}$/i;
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const PUBLISHER_SCOPE = "https://www.googleapis.com/auth/androidpublisher";

type ServiceAccount = { client_email?: string; private_key?: string; token_uri?: string };
type ProductPurchase = {
  purchaseState?: number;
  acknowledgementState?: number;
  consumptionState?: number;
  productId?: string;
  orderId?: string;
};

async function accessToken(account: ServiceAccount): Promise<string> {
  if (!account.client_email || !account.private_key) throw new Error("Google Play service account is incomplete.");
  const key = await importPKCS8(account.private_key, "RS256");
  const assertion = await new SignJWT({ scope: PUBLISHER_SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(account.client_email)
    .setAudience(account.token_uri || GOOGLE_TOKEN_URL)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);
  const response = await fetch(account.token_uri || GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const body = await response.json() as { access_token?: string; error_description?: string };
  if (!response.ok || !body.access_token) throw new Error(body.error_description || "Google OAuth token request failed.");
  return body.access_token;
}

async function verifyPurchase(request: Request): Promise<Response> {
  try {
    const body = await request.json() as { productId?: unknown; purchaseToken?: unknown; fingerprint?: unknown };
    if (body.productId !== PRODUCT_ID || typeof body.purchaseToken !== "string" || body.purchaseToken.length < 20 || body.purchaseToken.length > 4096 || typeof body.fingerprint !== "string" || !FP.test(body.fingerprint)) {
      return Response.json({ verified: false, error: "Invalid product or purchase token." }, { status: 400 });
    }
    const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    if (!raw) return Response.json({ verified: false, error: "Google Play verification is not configured on the server." }, { status: 503 });
    const account = JSON.parse(raw) as ServiceAccount;
    const token = await accessToken(account);
    const purchaseUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/products/${PRODUCT_ID}/tokens/${encodeURIComponent(body.purchaseToken)}`;
    const result = await fetch(purchaseUrl, { headers: { authorization: `Bearer ${token}` } });
    const purchase = await result.json() as ProductPurchase & { error?: { message?: string } };
    if (!result.ok) return Response.json({ verified: false, error: "Google Play could not verify this purchase.", detail: purchase.error?.message }, { status: 409 });
    if (purchase.purchaseState !== 0 || purchase.productId && purchase.productId !== PRODUCT_ID) {
      return Response.json({ verified: false, error: "Purchase is not in the completed state." }, { status: 409 });
    }
    if (purchase.acknowledgementState !== 1) {
      const ackUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}/purchases/products/${PRODUCT_ID}/tokens/${encodeURIComponent(body.purchaseToken)}:acknowledge`;
      const ack = await fetch(ackUrl, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ developerPayload: "GhostChat lifetime entitlement" }),
      });
      if (!ack.ok) return Response.json({ verified: false, error: "Purchase verified but acknowledgement failed. Restore purchase after server setup is checked." }, { status: 502 });
    }
    if (dbSource !== "neon") {
      return Response.json({ verified: false, error: "Purchase verification requires the configured persistent PostgreSQL database." }, { status: 503 });
    }
    const sql = await getSql();
    await sql.query("CREATE TABLE IF NOT EXISTS ghostchat_entitlements (fingerprint TEXT PRIMARY KEY, product_id TEXT NOT NULL, purchase_token_hash TEXT NOT NULL, verified_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    const tokenHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.purchaseToken));
    const tokenHashHex = Array.from(new Uint8Array(tokenHash)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    await sql.query("INSERT INTO ghostchat_entitlements (fingerprint, product_id, purchase_token_hash) VALUES ($1, $2, $3) ON CONFLICT (fingerprint) DO UPDATE SET product_id = EXCLUDED.product_id, purchase_token_hash = EXCLUDED.purchase_token_hash, verified_at = now()", [body.fingerprint, PRODUCT_ID, tokenHashHex]);
    return Response.json({ verified: true, productId: PRODUCT_ID, entitlement: "lifetime", orderId: purchase.orderId ?? null });
  } catch (error) {
    return Response.json({ verified: false, error: error instanceof Error ? error.message : "Purchase verification failed." }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/billing/verify")({
  server: { handlers: { POST: ({ request }) => verifyPurchase(request) } },
});
