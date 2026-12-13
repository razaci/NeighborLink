# NeighborLink

> [!TIP]
> **NeighborLink is public · Open for testing**
>
> **[Open the live community board →](https://neighborlink.uopbaby.workers.dev)** · [Run a local demo](#start-the-demo)
>
> Browse publicly. Create a passkey account to post, report or connect. Keep names, contact details and addresses out of public titles. Use fictional details for testing.

Choose Settings to save a default ZIP, radius, refresh preference and theme. Switch between cards and a list, sort by date or distance, and save posts in your browser. My activity shows incoming requests. Only accept people you want to exchange contact details with.

## Start the demo

Use Node.js 24 or 26. Extract the download first. On Windows, double-click Demo.cmd. The GitHub download installs dependencies on first launch. Alternatively run `npm install` then `npm run demo` in the project folder. Open [NeighborLink on this computer](http://127.0.0.1:8792) and leave the terminal running. Press Ctrl+C to stop.

1. Create a Food need for today in ZIP 98103.
2. Open the same address in a private window. Create a Food offer with the same ZIP and date.
3. Choose Matches and request a connection. In the first window reload and open My activity. Accept and verify both contacts, then mark the need fulfilled.

Sample listings cannot accept requests. The board refreshes every minute. Demo data stays in demo.sqlite. Use `npm start` for an empty local board stored separately in local.sqlite. Browser storage controls ownership. Clearing it loses access. Local data does not transfer to Cloudflare.

## Live operations

Live accounts use discoverable passkeys with required user verification. Turnstile screens registration. Sessions expire after seven days. Back up your passkey through your device provider. There is no email recovery or real-world identity verification. The local demo uses browser storage instead.

The owner can grant or revoke moderators using the account ID shown under Settings. Moderators can review reports, hide or restore listings and dismiss reports. Keep owner invitations private. Do not commit invitation links.

An hourly job archives open or hidden listings after their date plus a UTC grace day. The board filters past dates locally. Archived records retain contact information in D1. The API excludes archived connections. Closing a post manually clears the title, ZIP and contact. Expired login sessions and challenges are removed.

## Deployment

For a separate deployment, run npm install and npx wrangler login. Configure the D1 ID in wrangler.toml, apply schema.sql and accounts.sql, configure a Turnstile widget for your hostname, set SITE_KEY and use npx wrangler secret put TURNSTILE_SECRET. Run npm run deploy. Use a different Worker name for a separate board. The local demo uses node local.mjs --demo. ZIP data comes from the zipcodes package. See ZIP-LICENSE.txt.

