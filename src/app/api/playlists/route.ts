import { db } from "@/db";
import { playlists } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { clientKey, enforceRateLimit, jsonOk, parseBody, route } from "@/lib/http";
import { getPlaylistSummary, listEditorialPlaylists, listPlaylists } from "@/lib/services/catalog";
import { playlistCreateSchema } from "@/lib/validation";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  await ensureSeeded();
  const session = await requireSession(request).catch(() => null);
  const [mine, editorial] = await Promise.all([
    session ? listPlaylists(session.id, 50) : Promise.resolve([]),
    listEditorialPlaylists(session?.id ?? null, 20),
  ]);
  return jsonOk({ playlists: mine, editorial });
});

export const POST = route(async (request) => {
  const session = await requireSession(request);
  enforceRateLimit(clientKey(request, `playlist-create:${session.id}`), 30, 60 * 60_000);
  const input = await parseBody(request, playlistCreateSchema);
  const accents = ["sage", "amber", "indigo", "rose"];
  const [created] = await db
    .insert(playlists)
    .values({
      name: input.name,
      description: input.description ?? "",
      ownerId: session.id,
      accent: accents[input.name.length % accents.length],
      coverSeed: slugify(input.name) || `playlist-${Date.now()}`,
    })
    .returning();
  const dto = await getPlaylistSummary(created.id, session.id);
  return jsonOk({ playlist: dto }, { status: 201 });
});
