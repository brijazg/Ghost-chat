-- Repair offline-delivery schema when the migration ledger says the
-- original migration ran but one or more objects are absent.
-- Every statement is additive and safe to re-run.
CREATE TABLE IF NOT EXISTS ghostchat_push_challenges (
  nonce TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register', 'sync', 'ack', 'unregister')),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS ghostchat_push_challenges_expiry
  ON ghostchat_push_challenges (expires_at);

CREATE TABLE IF NOT EXISTS ghostchat_push_devices (
  fingerprint TEXT PRIMARY KEY,
  public_card TEXT NOT NULL,
  fcm_token TEXT,
  allowed_senders JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ghostchat_push_devices_token
  ON ghostchat_push_devices (fcm_token) WHERE fcm_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS ghostchat_offline_messages (
  id TEXT PRIMARY KEY,
  recipient_fp TEXT NOT NULL,
  sender_fp TEXT NOT NULL,
  capsule TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days')
);

CREATE INDEX IF NOT EXISTS ghostchat_offline_inbox
  ON ghostchat_offline_messages (recipient_fp, created_at);

CREATE TABLE IF NOT EXISTS ghostchat_offline_send_log (
  message_id TEXT PRIMARY KEY,
  sender_fp TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ghostchat_offline_send_log_rate
  ON ghostchat_offline_send_log (sender_fp, sent_at);

ALTER TABLE ghostchat_offline_send_log ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;
