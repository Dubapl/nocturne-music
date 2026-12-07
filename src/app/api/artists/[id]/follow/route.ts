import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { artists, followedArtists } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { errors, jsonOk, route } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request, context: { params: Promise<{ id: string }> }) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  const [artist] = await db.select({ id: artists.id }).from(artists).where(eq(artists.id, id)).limit(1);
  if (!artist) throw errors.notFound("Artist not found.");

  const existing = await db
    .select({ artistId: followedArtists.artistId })
    .from(followedArtists)
    .where(and(eq(followedArtists.userId, session.id), eq(followedArtists.artistId, id)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(followedArtists)
      .where(and(eq(followedArtists.userId, session.id), eq(followedArtists.artistId, id)));
    return jsonOk({ followed: false, artistId: id });
  }
  await db.insert(followedArtists).values({ userId: session.id, artistId: id }).onConflictDoNothing();
  return jsonOk({ followed: true, artistId: id });
});
