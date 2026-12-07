import { requireSession } from "@/lib/auth";
import { clientKey, enforceRateLimit, jsonOk, parseBody, route } from "@/lib/http";
import { listRecentlyPlayed, recordListening } from "@/lib/services/tracks";
import { historySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const session = await requireSession(request);
  const tracks = await listRecentlyPlayed(session.id, 20);
  return jsonOk({ tracks });
});

export const POST = route(async (request) => {
  const session = await requireSession(request);
  enforceRateLimit(clientKey(request, `history:${session.id}`), 240, 60_000);
  const input = await parseBody(request, historySchema);
  await recordListening(session.id, input.trackId, input.source);
  return jsonOk({ ok: true });
});
