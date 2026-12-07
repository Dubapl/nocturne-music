import { getSessionFromRequest } from "@/lib/auth";
import { errors, jsonOk, route } from "@/lib/http";
import { getArtistDetail } from "@/lib/services/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = route(async (request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) throw errors.notFound("Artist not found.");
  const session = await getSessionFromRequest(request);
  const detail = await getArtistDetail(id, session?.id ?? null);
  if (!detail) throw errors.notFound("Artist not found.");
  return jsonOk(detail);
});
