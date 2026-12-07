import { getSessionFromRequest, requireSession } from "@/lib/auth";
import { errors, jsonOk, route } from "@/lib/http";
import { getTrack } from "@/lib/services/tracks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = route(async (request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) throw errors.notFound("Track not found.");
  const session = await getSessionFromRequest(request);
  const track = await getTrack(id, session?.id ?? null);
  if (!track) throw errors.notFound("Track not found.");
  return jsonOk({ track, streamUrl: `/api/stream/${track.id}` });
});

export const POST = route(async (request, context: { params: Promise<{ id: string }> }) => {
  await requireSession(request);
  const { id } = await context.params;
  const track = await getTrack(id, null);
  if (!track) throw errors.notFound("Track not found.");
  return jsonOk({ track });
});
