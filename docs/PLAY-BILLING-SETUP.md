# Google Play Billing integration plan

**Status: preparation only — purchases are not active.**

The app currently displays a disabled full-version button. Do not enable it until the native Android and server-side purchase flow is complete.

## Proposed one-time product

- Display name: GhostChat Full Version
- Product type: one-time in-app product (non-consumable)
- Proposed Product ID: `ghostchat_full_unlock`
- Intended price: €4.99 (the final regional prices must be configured in Play Console)
- Trial: 14 days from vault creation in this preview. The current local trial timer is not tamper-proof and must be replaced or backed by a server-verified trial/entitlement before public release.

The Product ID above is a proposal only. It has not been created in Google Play Console.

## Required implementation

1. Add the supported Google Play Billing Library to the Android Gradle project and implement a BillingClient connection.
2. Query ProductDetails for `ghostchat_full_unlock`; display the price returned by Google Play, not a hard-coded price.
3. Launch the Play purchase sheet only from the user's explicit tap.
4. Handle pending, purchased, cancelled, failed, refunded and revoked states.
5. Send the purchase token to a server endpoint over HTTPS. Do not trust a client-side "paid" flag or the WebView bridge result as proof of purchase.
6. Verify the purchase token server-side with the Google Play Developer API using a restricted service account kept only in Render secrets.
7. Bind the verified entitlement to a stable app account or a cryptographically authenticated GhostChat vault identity. Do not use a raw client-supplied fingerprint as proof of ownership.
8. Acknowledge a verified purchase within Google's required period. Do not consume a non-consumable lifetime product.
9. Restore entitlements after reinstall, device replacement, or app data loss by querying the user's verified purchases.
10. Add tests for invalid tokens, duplicate tokens, pending purchases, cancellations, refunds/revocations, network failures, acknowledgement failures and restore.

## Secrets and Play Console setup

The publisher must create the product in Play Console, configure the final price and countries, enable the Google Play Developer API for the correct app, grant the service account only the required permissions, and add its server credential to Render's encrypted environment settings. Never commit service-account JSON, purchase tokens, upload keystores or signing passwords.

## Release gate

Keep the button disabled until native BillingClient, server verification, acknowledgement, restore and end-to-end sandbox purchase tests all pass. The preview's local 14-day timer must not be presented as tamper-proof trial enforcement.
