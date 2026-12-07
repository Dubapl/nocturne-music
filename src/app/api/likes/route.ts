import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { likedTracks, tracks } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { clientKey, enforceRateLimit, errors, jsonOk, parseBody, route, searchParams } from "@/lib/http";
import { listLikedTracks } from "@/lib/services/tracks";
import { likeSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const session = await requireSession(request);
  const liked = await listLikedTracks(session.id, 300);
  return jsonOk({ tracks: liked, trackIds: liked.map((track) => track.id) });
});

export const POST = route(async (request) => {
  const session = await requireSession(request);
  enforceRateLimit(clientKey(request, `like:${session.id}`), 120, 60_000);
  const { trackId } = await parseBody(request, likeSchema);
  const [track] = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, trackId)).limit(1);
  if (!track) throw errors.notFound("Track not found.");
  await db.insert(likedTracks).values({ userId: session.id, trackId }).onConflictDoNothing();
  return jsonOk({ liked: true, trackId });
});

export const DELETE = route(async (request) => {
  const session = await requireSession(request);
  const trackId = searchParams(request).get("trackId");
  if (!trackId) throw errors.badRequest("trackId is required.");
  await db
    .delete(likedTracks)
    .where(and(eq(likedTracks.userId, session.id), eq(likedTracks.trackId, trackId)));
  return jsonOk({ liked: false, trackId });
});
