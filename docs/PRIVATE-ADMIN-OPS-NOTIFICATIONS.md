# GhostChat private owner dashboard and notifications

## Privacy requirement

Owner-only operational information must never be embedded in the public landing page, exposed by a public API, or protected only by hiding a UI element. All dashboard reads and notification actions must be authorized on the server for a verified signed-in user whose verified email matches the server-side `GHOSTCHAT_ADMIN_EMAIL` allowlist. Fail closed if auth is disabled, the allowlist is missing, or the email is not verified. Do not hardcode the owner's email in source control.

## Required server-side configuration

Configure these as encrypted environment variables in the production hosting provider, never in Git:
- `GHOSTCHAT_ADMIN_EMAIL` — owner email allowlist (configured privately by the project owner).
- `VITE_AUTH_ENABLED=true` — only after production Better Auth credentials and persistent database are provisioned and tested.
- Existing Better Auth variables: `GROK_AUTH_ISSUER`, `GROK_AUTH_CLIENT_ID`, `GROK_AUTH_CLIENT_SECRET`, `BETTER_AUTH_URL`, `DATABASE_URL`.
- `RESEND_API_KEY` — server-only mail provider key.
- `GHOSTCHAT_NOTIFY_FROM` — verified sender address/domain.
- `GHOSTCHAT_ADMIN_NOTIFY_EMAIL` — private notification destination (same owner email, stored only in provider secrets).
- `GITHUB_WEBHOOK_SECRET` — verify signed GitHub release/download-related webhook events if used.
- `GOOGLE_PLAY_RTDN_TOPIC` and service-account credentials — only after Google Play Billing and Real-time Developer Notifications are configured.
- Revolut business/merchant webhook credentials only if the account type and API access support authenticated transaction webhooks. A personal Revolut.me donation link alone does not provide a reliable server-side payment event feed.

## Metrics and events

Keep metrics aggregated and avoid collecting message content, Ghost IDs, contact fingerprints, device identifiers, or precise visitor IP addresses.
- Website visitors: use Vercel Web Analytics dashboard/API as the source of truth. Do not duplicate raw visitor-level tracking in GhostChat.
- Android downloads: count verified release-asset download events where available; label GitHub release asset downloads separately from Google Play installs. Google Play installs must come from Play Console statistics, not GitHub.
- Purchases: count only verified Google Play purchase/entitlement events after server-side purchase verification and RTDN integration.
- Donations: record only authenticated Revolut merchant webhook transactions, if available. Otherwise show a manual/unknown status and never infer payment from a button click.
- Money flow: separate gross sales, refunds, fees, voluntary donations, and net totals by source and currency. Never add unlike currencies without a dated FX conversion source.

## Notifications

Send email only for verified events:
- New Android release asset download (if the source provides reliable events).
- Google Play purchase verified, refund, or revocation.
- Authenticated Revolut donation received (if merchant webhook is available).
- Operational alerts such as deployment failure, without exposing secrets or user content.

Use idempotency keys, rate limits, retries, and a delivery log. Do not send mail merely because someone clicked a download or payment button. Do not send purchase notifications until Play Billing verifies the purchase.

## Dashboard

Create a private `/admin` page with server-guarded endpoints and no public navigation link. Display:
- Website visitors and sessions (link to Vercel Analytics; no public counter).
- Android downloads split by GitHub release assets and Google Play installs.
- Verified purchases, refunds, voluntary donations, and net flow by currency.
- Recent verified events and notification delivery status.

The client must never supply an admin email, role, totals, or event verification status. All values are read from server-side verified sources.

## Current implementation blockers

This document is an implementation specification, not a claim that the dashboard or notifications are live. The current repository's auth module documents `VITE_AUTH_ENABLED=false` as the shipped default. A verified production auth configuration and owner allowlist must be provisioned before exposing private owner data. Resend credentials, a verified sender domain, Play Billing/RTDN, and supported Revolut merchant webhooks are not confirmed as configured. Vercel Web Analytics being enabled does not automatically grant the app's backend access to private analytics data.

## Security checklist before enabling

1. Enable and verify production authentication with persistent database.
2. Add the owner email allowlist as an encrypted server environment variable.
3. Add a server-side admin authorization helper and tests for signed-out, unverified, non-owner, and owner sessions.
4. Add protected event ingestion with provider signature verification and idempotency.
5. Add Resend with a verified sender and test delivery to the private owner address.
6. Verify Google Play purchase lifecycle and refunds before recording revenue.
7. Confirm Revolut merchant webhook support; do not treat a Revolut.me click as a payment.
8. Test that anonymous users and non-owner users cannot read any admin endpoint or page.
9. Confirm no secrets, email address, financial totals, or event payloads appear in client bundles, logs, or public pages.
