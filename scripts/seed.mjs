#!/usr/bin/env node
/**
 * Manual seed trigger. The app also auto-seeds on first request, so this is a
 * convenience for CI / scripted setups.
 *
 *   node scripts/seed.mjs            # http://127.0.0.1:3000
 *   APP_URL=http://localhost:3100 node scripts/seed.mjs
 */
const baseUrl = (process.env.APP_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const token = process.env.SEED_TOKEN;

const response = await fetch(`${baseUrl}/api/dev/seed`, {
  method: "POST",
  headers: token ? { "x-seed-token": token } : {},
});

const body = await response.text();
console.log(`[seed] ${response.status} ${body}`);
process.exit(response.ok ? 0 : 1);
