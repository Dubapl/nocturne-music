import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { albums, savedAlbums } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { errors, jsonOk, route } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(async (request, context: { params: Promise<{ id: string }> }) => {
  const session = await requireSession(request);
  const { id } = await context.params;
  const [album] = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, id)).limit(1);
  if (!album) throw errors.notFound("Album not found.");

  const existing = await db
    .select({ albumId: savedAlbums.albumId })
    .from(savedAlbums)
    .where(and(eq(savedAlbums.userId, session.id), eq(savedAlbums.albumId, id)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(savedAlbums).where(and(eq(savedAlbums.userId, session.id), eq(savedAlbums.albumId, id)));
    return jsonOk({ saved: false, albumId: id });
  }
  await db.insert(savedAlbums).values({ userId: session.id, albumId: id }).onConflictDoNothing();
  return jsonOk({ saved: true, albumId: id });
});
