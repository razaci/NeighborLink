# NeighborLink

> [!TIP]
> **Ready for local testing · NeighborLink preview**
>
> [Download the test build](https://github.com/razaci/NeighborLink/archive/refs/heads/main.zip) · [Start the demo](#start-the-demo)
>
> Use fictional information only. This preview runs on your computer.

## Start the demo

Use Node.js 24 or 26. Extract the download first. On Windows, double-click Demo.cmd. The GitHub download installs dependencies on first launch. Alternatively run `npm install` then `npm run demo` in the project folder. Open [NeighborLink on this computer](http://127.0.0.1:8792) and leave the terminal running. Press Ctrl+C to stop.

1. Create a Food need for today in ZIP 98103.
2. Open the same address in a private window. Create a Food offer with the same ZIP and date.
3. Choose Matches and request a connection. In the first window reload and open My activity. Accept and verify both contacts, then mark the need fulfilled.

Sample listings cannot accept requests. The board refreshes every minute. Demo data stays in demo.sqlite. Use `npm start` for an empty local board stored separately in local.sqlite. Browser storage controls ownership. Clearing it loses access. Local data does not transfer to Cloudflare.

## Cloudflare pilot

Run `npm install`, then `npx wrangler login`. Check the intended account with `npx wrangler whoami`. Run `npm run deploy` to create a D1 database, apply schema.sql and publish the Worker with static assets. This makes the board publicly accessible. Use a fresh account namespace or check for name conflicts first. For an existing NeighborLink D1 database replace REPLACE_ID in wrangler.toml with its database ID before deploying. Keep local database files private.

## Pilot limits

Public titles and ZIP codes are visible to everyone. ZIP distances are approximate. Suggestions compare category and date, so review the actual request. Contacts are stored in plaintext in the database. Closing a listing clears its contact. Expired records need manual cleanup. Reports go to the reports table. Review in the D1 console with `SELECT id, count(*) FROM reports GROUP BY id` and hide flagged listings with `UPDATE posts SET state='hidden', contact='' WHERE id='REVIEWED_ID'` after review.

Before opening to real community members add verified accounts, server-side abuse protection, retention controls and a moderation process. No email alerts or emergency response. ZIP data comes from the zipcodes package. See ZIP-LICENSE.txt.

