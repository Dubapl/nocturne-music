import { eq } from "drizzle-orm";
import { db } from "@/db";
import { playlists } from "@/db/schema";
import { getSessionFromRequest, requireSession } from "@/lib/auth";
import { errors, jsonOk, parseBody, route } from "@/lib/http";
import { getPlaylistDetail, getPlaylistSummary } from "@/lib/services/catalog";
import { playlistUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function loadOwned(id: string, userId: string) {
  const playlist = await getPlaylistSummary(id, userId);
  if (!playlist) throw errors.notFound("Playlist not found.");
  if (playlist.ownerId !== userId) throw errors.forbidden("This playlist belongs to someone else.");
  return playlist;
}

export const GET = route(async (request, context: Ctx) => {
  const { id } = await context.params;
  const session = await getSessionFromRequest(request);
  const detail = await getPlaylistDetail(id, session?.id ?? null);
  if (!detail) throw errors.notFound("Playlist not found.");
  return jsonOk(detail);
});

export const PATCH = route(async (request, context: Ctx) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  await loadOwned(id, session.id);
  const input = await parseBody(request, playlistUpdateSchema);
  const [updated] = await db
    .update(playlists)
    .set({
      ...(input.name ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
      updatedAt: new Date(),
    })
    .where(eq(playlists.id, id))
    .returning();
  return jsonOk({ playlist: await getPlaylistSummary(updated.id, session.id) });
});

export const DELETE = route(async (request, context: Ctx) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  await loadOwned(id, session.id);
  await db.delete(playlists).where(eq(playlists.id, id));
  return jsonOk({ ok: true, id });
});
