import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists, likedTracks, listeningHistory, tracks } from "@/db/schema";
import type { TrackDTO } from "@/lib/types";
import { ensureSeeded } from "@/lib/seed";

export type TrackRowJoined = {
  id: string;
  title: string;
  durationSec: number;
  plays: number;
  explicit: boolean;
  genre: string;
  mood: string;
  lyrics: string | null;
  toneSeed: number;
  liked: boolean;
  artistId: string;
  artistName: string;
  artistSlug: string;
  artistAccent: string;
  albumId: string | null;
  albumTitle: string | null;
  albumCoverSeed: string | null;
  albumCoverGradient: string | null;
  albumAccent: string | null;
  albumCoverKey: string | null;
};

const likedExpr = (userId: string | null) =>
  userId
    ? sql<boolean>`exists (select 1 from liked_tracks lt where lt.track_id = ${tracks.id} and lt.user_id = ${userId})`
    : sql<boolean>`false`;

/** Shared column projection for every track read in the app. */
export function trackSelection(userId: string | null) {
  return {
    id: tracks.id,
    title: tracks.title,
    durationSec: tracks.durationSec,
    plays: tracks.plays,
    explicit: tracks.explicit,
    genre: tracks.genre,
    mood: tracks.mood,
    lyrics: tracks.lyrics,
    toneSeed: tracks.toneSeed,
    liked: likedExpr(userId),
    artistId: artists.id,
    artistName: artists.name,
    artistSlug: artists.slug,
    artistAccent: artists.accent,
    albumId: albums.id,
    albumTitle: albums.title,
    albumCoverSeed: albums.coverSeed,
    albumCoverGradient: albums.coverGradient,
    albumAccent: albums.accent,
    albumCoverKey: albums.coverKey,
  };
}

export function toTrack(row: TrackRowJoined): TrackDTO {
  return {
    id: row.id,
    title: row.title,
    durationSec: row.durationSec,
    plays: row.plays,
    explicit: row.explicit,
    genre: row.genre,
    mood: row.mood,
    lyrics: row.lyrics,
    toneSeed: row.toneSeed,
    liked: Boolean(row.liked),
    artist: {
      id: row.artistId,
      name: row.artistName,
      slug: row.artistSlug,
      accent: row.artistAccent,
    },
    album:
      row.albumId && row.albumTitle
        ? {
            id: row.albumId,
            title: row.albumTitle,
            coverSeed: row.albumCoverSeed ?? row.albumId,
            coverGradient: row.albumCoverGradient ?? "",
            accent: row.albumAccent ?? row.artistAccent,
            coverKey: row.albumCoverKey,
          }
        : null,
  };
}

function baseQuery(userId: string | null) {
  return db
    .select(trackSelection(userId))
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId));
}

export async function listTrendingTracks(limit: number, userId: string | null): Promise<TrackDTO[]> {
  await ensureSeeded();
  const rows = await baseQuery(userId).orderBy(desc(tracks.plays)).limit(limit);
  return rows.map(toTrack);
}

export async function listNewestTracks(limit: number, userId: string | null): Promise<TrackDTO[]> {
  await ensureSeeded();
  const rows = await baseQuery(userId).orderBy(desc(tracks.createdAt)).limit(limit);
  return rows.map(toTrack);
}

export async function getTrack(id: string, userId: string | null): Promise<TrackDTO | null> {
  await ensureSeeded();
  const rows = await baseQuery(userId).where(eq(tracks.id, id)).limit(1);
  return rows[0] ? toTrack(rows[0]) : null;
}

export async function listTracksByIds(ids: string[], userId: string | null): Promise<TrackDTO[]> {
  if (ids.length === 0) return [];
  await ensureSeeded();
  const rows = await baseQuery(userId).where(inArray(tracks.id, ids));
  const byId = new Map(rows.map((row) => [row.id, toTrack(row)]));
  return ids.map((id) => byId.get(id)).filter((track): track is TrackDTO => Boolean(track));
}

/** Recently played, de-duplicated, newest first. */
export async function listRecentlyPlayed(userId: string, limit = 10): Promise<TrackDTO[]> {
  await ensureSeeded();
  const rows = await db
    .select({ ...trackSelection(userId), playedAt: listeningHistory.playedAt })
    .from(listeningHistory)
    .innerJoin(tracks, eq(tracks.id, listeningHistory.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(eq(listeningHistory.userId, userId))
    .orderBy(desc(listeningHistory.playedAt))
    .limit(limit * 4);

  const seen = new Set<string>();
  const unique: TrackDTO[] = [];
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    unique.push(toTrack(row));
    if (unique.length >= limit) break;
  }
  return unique;
}

export async function listLikedTracks(userId: string, limit = 200): Promise<TrackDTO[]> {
  await ensureSeeded();
  const rows = await baseQuery(userId)
    .innerJoin(likedTracks, eq(likedTracks.trackId, tracks.id))
    .where(eq(likedTracks.userId, userId))
    .orderBy(desc(likedTracks.createdAt))
    .limit(limit);
  return rows.map(toTrack);
}

export async function recordListening(userId: string, trackId: string, source: string): Promise<void> {
  await db.insert(listeningHistory).values({ userId, trackId, source });
  await db
    .update(tracks)
    .set({ plays: sql`${tracks.plays} + 1` })
    .where(eq(tracks.id, trackId));
}
