import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists, tracks } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { slugify } from "@/lib/format";
import {
  ApiError,
  clientKey,
  enforceRateLimit,
  errors,
  jsonOk,
  route,
  searchParams,
} from "@/lib/http";
import { ensureSeeded } from "@/lib/seed";
import { GRADIENTS } from "@/lib/seed/catalog";
import { getTrack } from "@/lib/services/tracks";
import { listAllTracks } from "@/lib/services/catalog";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  flac: "audio/flac",
  webm: "audio/webm",
};

function wavDuration(buffer: Buffer): number | null {
  if (buffer.length < 44) return null;
  if (buffer.toString("ascii", 0, 4) !== "RIFF") return null;
  const byteRate = buffer.readUInt32LE(28);
  const dataSize = buffer.readUInt32LE(40);
  if (!byteRate) return null;
  return dataSize / byteRate;
}

async function findOrCreateArtist(name: string) {
  const [existing] = await db
    .select()
    .from(artists)
    .where(sql`lower(${artists.name}) = ${name.toLowerCase()}`)
    .limit(1);
  if (existing) return existing;

  const base = slugify(name) || "artist";
  let slug = base;
  let suffix = 2;
  for (;;) {
    const [clash] = await db
      .select({ id: artists.id })
      .from(artists)
      .where(eq(artists.slug, slug))
      .limit(1);
    if (!clash) break;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  const accentPool = Object.keys(GRADIENTS);
  const accent = accentPool[name.length % accentPool.length];
  const [created] = await db
    .insert(artists)
    .values({
      name,
      slug,
      bio: `${name} joined Nocturne through the artist upload portal.`,
      accent,
      monthlyListeners: 0,
    })
    .returning();
  return created;
}

export const GET = route(async (request) => {
  const session = await requireSession(request).catch(() => null);
  const params = searchParams(request);
  const genre = params.get("genre");
  const limit = Math.min(Number(params.get("limit") ?? 60), 200);
  let results: Awaited<ReturnType<typeof listAllTracks>> = await listAllTracks(session?.id ?? null, limit);
  if (genre) results = results.filter((track) => track.genre.toLowerCase() === genre.toLowerCase());
  return jsonOk({ tracks: results });
});

/**
 * Multipart upload with metadata extraction (music-metadata) for MP3 / AAC /
 * M4A / OGG / WAV / FLAC, optional embedded cover art, and local storage.
 */
export const POST = route(async (request) => {
  const session = await requireSession(request);
  enforceRateLimit(clientKey(request, `upload:${session.id}`), 12, 60 * 60_000);
  await ensureSeeded();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw errors.badRequest("Send the audio file as multipart/form-data.");
  }

  const field = (name: string): string => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };

  const file = form.get("audio");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    throw errors.badRequest("Attach an audio file in the `audio` field.");
  }
  if (file.size === 0) throw errors.badRequest("That audio file is empty.");
  if (file.size > MAX_BYTES) throw errors.badRequest("Audio files must be 25 MB or smaller.");

  const originalName = file.name || "upload";
  const ext = (originalName.split(".").pop() ?? "").toLowerCase();
  const mime = ALLOWED_MIME[ext] ?? (file.type.startsWith("audio/") ? file.type : null);
  if (!mime) {
    throw errors.badRequest("Unsupported format. Use MP3, AAC/M4A, OGG, WAV, or FLAC.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());

  let duration = 0;
  let metaTitle = "";
  let metaArtist = "";
  let metaAlbum = "";
  let metaGenre = "";
  let picture: { format: string; data: Uint8Array } | null = null;

  try {
    const { parseBuffer } = await import("music-metadata");
    const parsed = await parseBuffer(
      new Uint8Array(bytes),
      { mimeType: mime, size: bytes.length },
      { duration: true },
    );
    duration = parsed.format.duration ?? 0;
    metaTitle = parsed.common.title ?? "";
    metaArtist = parsed.common.artist ?? parsed.common.albumArtist ?? "";
    metaAlbum = parsed.common.album ?? "";
    metaGenre = parsed.common.genres?.[0] ?? "";
    const pic = parsed.common.picture?.[0];
    if (pic) picture = { format: pic.format, data: pic.data };
  } catch (error) {
    console.warn("[upload] metadata extraction failed", error);
  }

  if (!Number.isFinite(duration) || duration <= 0) {
    duration = wavDuration(bytes) ?? 0;
  }
  if (!Number.isFinite(duration) || duration <= 0) {
    throw errors.badRequest("We could not read the duration of that audio file.");
  }

  const title = (field("title") || metaTitle || originalName.replace(/\.[^.]+$/, "")).slice(0, 120);
  const artistName = (field("artistName") || metaArtist || session.name).slice(0, 120);
  const albumTitle = (field("albumTitle") || metaAlbum).slice(0, 120);
  const genre = (field("genre") || metaGenre || "Electronic").slice(0, 40);
  const mood = (field("mood") || "Calm").slice(0, 40);
  const lyrics = field("lyrics").slice(0, 8000) || null;

  const artist = await findOrCreateArtist(artistName);

  // Optional cover art (uploaded field or embedded tag).
  let storedCoverKey: string | null = null;
  const coverFile = form.get("cover");
  let coverBytes: Buffer | null = null;
  let coverExt = "jpg";
  if (coverFile && typeof coverFile !== "string" && typeof coverFile.arrayBuffer === "function" && coverFile.size > 0) {
    if (coverFile.size > 5 * 1024 * 1024) throw errors.badRequest("Cover art must be 5 MB or smaller.");
    coverBytes = Buffer.from(await coverFile.arrayBuffer());
    const coverExtRaw = (coverFile.name.split(".").pop() ?? "jpg").toLowerCase();
    coverExt = ["jpg", "jpeg", "png", "webp"].includes(coverExtRaw) ? coverExtRaw : "jpg";
  } else if (picture) {
    coverBytes = Buffer.from(picture.data);
    const formatExt = picture.format.split("/").pop()?.toLowerCase() ?? "jpg";
    coverExt = ["jpg", "jpeg", "png", "webp"].includes(formatExt) ? formatExt : "jpg";
  }
  if (coverBytes) {
    const coverName = `uploads/${randomUUID()}.${coverExt}`;
    await storage.save(`covers/${coverName}`, coverBytes, `image/${coverExt === "jpg" ? "jpeg" : coverExt}`);
    storedCoverKey = coverName;
  }

  let albumId: string | null = null;
  if (albumTitle) {
    const [existingAlbum] = await db
      .select()
      .from(albums)
      .where(and(eq(albums.artistId, artist.id), sql`lower(${albums.title}) = ${albumTitle.toLowerCase()}`))
      .limit(1);
    if (existingAlbum) {
      albumId = existingAlbum.id;
      if (storedCoverKey && !existingAlbum.coverKey) {
        await db.update(albums).set({ coverKey: storedCoverKey }).where(eq(albums.id, existingAlbum.id));
      }
    } else {
      let slug = slugify(albumTitle) || "album";
      const [clash] = await db.select({ id: albums.id }).from(albums).where(eq(albums.slug, slug)).limit(1);
      if (clash) slug = `${slug}-${randomUUID().slice(0, 6)}`;
      const [created] = await db
        .insert(albums)
        .values({
          title: albumTitle,
          slug,
          artistId: artist.id,
          kind: "single",
          releaseDate: new Date().toISOString().slice(0, 10),
          coverSeed: slug,
          coverGradient: GRADIENTS[artist.accent] ?? GRADIENTS.sage,
          accent: artist.accent,
          coverKey: storedCoverKey,
          description: `Uploaded by ${session.name}.`,
        })
        .returning();
      albumId = created.id;
    }
  }

  const trackNumber = albumId
    ? (
        await db
          .select({ next: sql<number>`coalesce(max(${tracks.trackNumber}), 0)::int + 1` })
          .from(tracks)
          .where(eq(tracks.albumId, albumId))
      )[0].next
    : 1;

  const audioName = `uploads/${randomUUID()}.${ext || "bin"}`;
  await storage.save(`audio/${audioName}`, bytes, mime);

  const [createdTrack] = await db
    .insert(tracks)
    .values({
      title,
      artistId: artist.id,
      albumId,
      trackNumber: Number(trackNumber) || 1,
      durationSec: Math.max(1, Math.round(duration)),
      audioKey: `audio/${audioName}`,
      audioMime: mime,
      coverKey: storedCoverKey,
      genre,
      mood,
      lyrics,
      toneSeed: Math.floor(Math.random() * 100_000) + 1,
      uploadedBy: session.id,
    })
    .returning();

  const dto = await getTrack(createdTrack.id, session.id);
  return jsonOk({ track: dto, message: `“${title}” is in your library.` }, { status: 201 });
});
