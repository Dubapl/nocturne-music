import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { playlists, playlistTracks, tracks } from "@/db/schema";
import { getSessionFromRequest, requireSession } from "@/lib/auth";
import { errors, jsonOk, parseBody, route, searchParams } from "@/lib/http";
import { getPlaylistDetail } from "@/lib/services/catalog";
import { playlistReorderSchema, playlistTrackSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function assertOwner(id: string, userId: string) {
  const [row] = await db.select({ ownerId: playlists.ownerId }).from(playlists).where(eq(playlists.id, id)).limit(1);
  if (!row) throw errors.notFound("Playlist not found.");
  if (row.ownerId !== userId) throw errors.forbidden("This playlist belongs to someone else.");
}

export const GET = route(async (request, context: Ctx) => {
  const { id } = await context.params;
  const session = await getSessionFromRequest(request);
  const detail = await getPlaylistDetail(id, session?.id ?? null);
  if (!detail) throw errors.notFound("Playlist not found.");
  return jsonOk(detail);
});

export const POST = route(async (request, context: Ctx) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  await assertOwner(id, session.id);
  const input = await parseBody(request, playlistTrackSchema);

  const [track] = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, input.trackId)).limit(1);
  if (!track) throw errors.notFound("Track not found.");

  const nextPosition =
    input.position ??
    (
      await db
        .select({ next: sql<number>`coalesce(max(${playlistTracks.position}), -1)::int + 1` })
        .from(playlistTracks)
        .where(eq(playlistTracks.playlistId, id))
    )[0].next;

  await db
    .insert(playlistTracks)
    .values({ playlistId: id, trackId: input.trackId, position: Number(nextPosition) })
    .onConflictDoNothing();
  await db.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));

  const detail = await getPlaylistDetail(id, session.id);
  return jsonOk({ ...detail, message: "Added to playlist." }, { status: 201 });
});

export const PATCH = route(async (request, context: Ctx) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  await assertOwner(id, session.id);
  const { trackIds } = await parseBody(request, playlistReorderSchema);

  await db.transaction(async (tx) => {
    for (let index = 0; index < trackIds.length; index += 1) {
      await tx
        .update(playlistTracks)
        .set({ position: index })
        .where(and(eq(playlistTracks.playlistId, id), eq(playlistTracks.trackId, trackIds[index])));
    }
    await tx.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));
  });

  const detail = await getPlaylistDetail(id, session.id);
  return jsonOk(detail);
});

export const DELETE = route(async (request, context: Ctx) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  await assertOwner(id, session.id);
  const trackId = searchParams(request).get("trackId");
  if (!trackId) throw errors.badRequest("trackId is required.");
  await db
    .delete(playlistTracks)
    .where(and(eq(playlistTracks.playlistId, id), eq(playlistTracks.trackId, trackId)));
  await db.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));
  const detail = await getPlaylistDetail(id, session.id);
  return jsonOk(detail);
});
