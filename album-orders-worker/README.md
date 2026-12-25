# Bluia Sisters — private album orders dashboard

This is a separate Cloudflare Worker. Do not copy its API into GitHub Pages; the website itself has no access to payment or buyer data. The Worker serves the dashboard at its own root and exposes a signature-verified endpoint at `/stripe/webhook`.

## Deploy

1. In Cloudflare, create a D1 database named `bluia-album-orders`. Run `schema.sql` once in its console, or use `npx wrangler d1 execute bluia-album-orders --remote --file=schema.sql`. Configure the D1 binding as `ORDERS`.
2. Deploy `worker.mjs` as a module Worker named `bluia-album-orders`. The included `wrangler.toml` is a template; substitute the Cloudflare-created D1 database ID before using Wrangler. Set the compatibility date if your account requires a different supported date.
3. Create two independent high-entropy secrets (at least 32 characters each), for example generated using `openssl rand -hex 32`: `ADMIN_TOKEN` (your private owner access key) and `SESSION_SECRET` (never shared). Set them as **encrypted Worker secrets**; never put them in the source or share them in chat. The dashboard asks for ADMIN_TOKEN, then uses a 12-hour Secure/HttpOnly session cookie.
4. In Vee Bluia's live Stripe account, create a webhook endpoint targeting the actual deployed Worker URL plus `/stripe/webhook`. Subscribe only to:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   Add the signing secret as the encrypted Worker secret `STRIPE_WEBHOOK_SECRET`. Do not send refunds or unrelated events here.
5. Verify the Worker root loads and that unauthenticated GET `/api/orders` returns 401. Sign in with the owner token and verify the table works. Send a Stripe webhook test from the appropriate mode, then confirm Stripe receives HTTP 200. No live purchase is needed for mock testing; use a separate test environment/link for a Stripe end-to-end payment test.
6. Only after the live endpoint is receiving events, optionally simplify the album checkout instructions to no longer require a manual email.

## Behavior

- Live Stripe payment link: `plink_1Up2xS1b889EkXVQ1dkHDJJ1` (Bluia Sisters Album Pack).
- The public album page adds `client_reference_id` as `ABCD__vee-POST_ID` or `ABCD__pro-POST_ID`. Existing links with just `ABCD` also work. The dashboard extracts the four-letter code and tries to resolve the cover from the public album post. The reference is not proof of the album's identity; review missing or inconsistent codes before delivery.
- Only validly signed, paid Checkout Sessions from the configured payment link are recorded. An unpaid delayed checkout is ignored until the asynchronous success event. Duplicate deliveries of the same session do not create extra orders or overwrite delivery status.
- The owner can search, copy the buyer email, compose an email, and mark an order pending/delivered. Mark delivered only after actually sending the album.
- Orders created before the webhook was installed are not imported automatically. Existing purchases without a reference or post ID can lack a code/cover. Refunds and disputes are not automatically synced; verify them in Stripe before fulfillment. No automatic photo generation or email sending is implemented.
- Viewer APIs never allow anonymous access. The private key protects the dashboard; no email data is embedded in GitHub or the public album page.
- Changing ADMIN_TOKEN prevents new logins using the old token; rotate SESSION_SECRET as well to invalidate existing sessions. Restrict Worker access further with Cloudflare Access if desired, without blocking the public signature-verified Stripe webhook route.

## Optional test environment

Use a separate D1 database and separate Worker secrets. Set `STRIPE_LIVEMODE=false` and `ALBUM_PAYMENT_LINK_ID` to the actual Stripe test-mode album payment link ID. Never reuse live customer records in tests.
