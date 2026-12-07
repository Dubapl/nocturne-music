import { env } from "@/lib/env";
import { errors, jsonOk, route } from "@/lib/http";
import { SEED_VERSION, ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Manual seed trigger. Idempotent — the app also seeds itself on first read.
 * `curl -X POST localhost:3000/api/dev/seed` (set SEED_TOKEN to require a header).
 */
export const POST = route(async (request) => {
  if (env.seedToken) {
    if (request.headers.get("x-seed-token") !== env.seedToken) throw errors.forbidden();
  } else if (env.isProd && process.env.ALLOW_REMOTE_SEED !== "1") {
    throw errors.forbidden("Seeding is locked. Set SEED_TOKEN or ALLOW_REMOTE_SEED=1.");
  }
  await ensureSeeded();
  return jsonOk({ ok: true, seedVersion: SEED_VERSION });
});
