import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  albums,
  artists,
  followedArtists,
  likedTracks,
  playlists,
  playlistTracks,
  savedAlbums,
  tracks,
  users,
} from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";
import { GENRES } from "@/lib/seed/catalog";
import type {
  AlbumDTO,
  AlbumDetail,
  ArtistDTO,
  ArtistDetail,
  HomeData,
  LibraryData,
  PlaylistDTO,
  PlaylistDetail,
  SearchPayload,
} from "@/lib/types";
import {
  listLikedTracks,
  listNewestTracks,
  listRecentlyPlayed,
  listTrendingTracks,
  toTrack,
  trackSelection,
  type TrackRowJoined,
} from "@/lib/services/tracks";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AlbumJoined = {
  id: string;
  title: string;
  coverSeed: string;
  coverGradient: string;
  accent: string;
  coverKey: string | null;
  kind: string;
  releaseDate: string;
  description: string;
  saved: boolean;
  artistId: string;
  artistName: string;
  artistSlug: string;
  artistAccent: string;
};

const savedExpr = (userId: string | null) =>
  userId
    ? sql<boolean>`exists (select 1 from saved_albums sa where sa.album_id = ${albums.id} and sa.user_id = ${userId})`
    : sql<boolean>`false`;

const followedExpr = (userId: string | null) =>
  userId
    ? sql<boolean>`exists (select 1 from followed_artists fa where fa.artist_id = ${artists.id} and fa.user_id = ${userId})`
    : sql<boolean>`false`;

const followersExpr = sql<number>`(select count(*)::int from followed_artists fa2 where fa2.artist_id = ${artists.id})`;

function albumSelection(userId: string | null) {
  return {
    id: albums.id,
    title: albums.title,
    coverSeed: albums.coverSeed,
    coverGradient: albums.coverGradient,
    accent: albums.accent,
    coverKey: albums.coverKey,
    kind: albums.kind,
    releaseDate: albums.releaseDate,
    description: albums.description,
    saved: savedExpr(userId),
    artistId: artists.id,
    artistName: artists.name,
    artistSlug: artists.slug,
    artistAccent: artists.accent,
  };
}

async function hydrateAlbums(rows: AlbumJoined[]): Promise<AlbumDTO[]> {
  if (rows.length === 0) return [];
  const stats = await db
    .select({
      albumId: tracks.albumId,
      trackCount: count(tracks.id),
      durationSec: sql<number>`coalesce(sum(${tracks.durationSec}), 0)::int`,
    })
    .from(tracks)
    .where(inArray(tracks.albumId, rows.map((row) => row.id)))
    .groupBy(tracks.albumId);

  const statsById = new Map(
    stats.map((row) => [row.albumId, { trackCount: Number(row.trackCount), durationSec: row.durationSec }]),
  );

  return rows.map((row) => {
    const stat = statsById.get(row.id);
    return {
      id: row.id,
      title: row.title,
      coverSeed: row.coverSeed,
      coverGradient: row.coverGradient,
      accent: row.accent,
      coverKey: row.coverKey,
      kind: row.kind,
      releaseDate: row.releaseDate,
      description: row.description,
      saved: Boolean(row.saved),
      artist: {
        id: row.artistId,
        name: row.artistName,
        slug: row.artistSlug,
        accent: row.artistAccent,
      },
      trackCount: stat?.trackCount ?? 0,
      durationSec: stat?.durationSec ?? 0,
    };
  });
}

type ArtistJoined = {
  id: string;
  name: string;
  slug: string;
  bio: string;
  accent: string;
  monthlyListeners: number;
  followed: boolean;
  followers: number;
};

async function hydrateArtists(rows: ArtistJoined[]): Promise<ArtistDTO[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [trackStats, albumStats] = await Promise.all([
    db
      .select({ artistId: tracks.artistId, total: count(tracks.id) })
      .from(tracks)
      .where(inArray(tracks.artistId, ids))
      .groupBy(tracks.artistId),
    db
      .select({ artistId: albums.artistId, total: count(albums.id) })
      .from(albums)
      .where(inArray(albums.artistId, ids))
      .groupBy(albums.artistId),
  ]);
  const tracksById = new Map(trackStats.map((row) => [row.artistId, Number(row.total)]));
  const albumsById = new Map(albumStats.map((row) => [row.artistId, Number(row.total)]));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    accent: row.accent,
    bio: row.bio,
    monthlyListeners: row.monthlyListeners,
    followers: Number(row.followers ?? 0),
    followed: Boolean(row.followed),
    trackCount: tracksById.get(row.id) ?? 0,
    albumCount: albumsById.get(row.id) ?? 0,
  }));
}

function artistSelection(userId: string | null) {
  return {
    id: artists.id,
    name: artists.name,
    slug: artists.slug,
    bio: artists.bio,
    accent: artists.accent,
    monthlyListeners: artists.monthlyListeners,
    followed: followedExpr(userId),
    followers: followersExpr,
  };
}

type PlaylistJoined = {
  id: string;
  name: string;
  description: string;
  accent: string;
  coverSeed: string;
  editorial: boolean;
  isPublic: boolean;
  ownerId: string | null;
  ownerName: string | null;
  trackCount: number;
  durationSec: number;
  updatedAt: Date;
};

function playlistSelection() {
  return {
    id: playlists.id,
    name: playlists.name,
    description: playlists.description,
    accent: playlists.accent,
    coverSeed: playlists.coverSeed,
    editorial: playlists.editorial,
    isPublic: playlists.isPublic,
    ownerId: playlists.ownerId,
    ownerName: users.name,
    trackCount: sql<number>`count(distinct ${playlistTracks.id})::int`,
    durationSec: sql<number>`coalesce(sum(${tracks.durationSec}), 0)::int`,
    updatedAt: playlists.updatedAt,
  };
}

function toPlaylist(row: PlaylistJoined, userId: string | null): PlaylistDTO {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    accent: row.accent,
    coverSeed: row.coverSeed,
    editorial: row.editorial,
    isPublic: row.isPublic,
    ownerId: row.ownerId,
    ownerName: row.ownerName,
    trackCount: Number(row.trackCount ?? 0),
    durationSec: Number(row.durationSec ?? 0),
    updatedAt: row.updatedAt.toISOString(),
    editable: Boolean(userId && row.ownerId === userId),
  };
}

function playlistQuery() {
  return db
    .select(playlistSelection())
    .from(playlists)
    .leftJoin(playlistTracks, eq(playlistTracks.playlistId, playlists.id))
    .leftJoin(tracks, eq(tracks.id, playlistTracks.trackId))
    .leftJoin(users, eq(users.id, playlists.ownerId));
}

export async function listEditorialPlaylists(userId: string | null, limit = 6): Promise<PlaylistDTO[]> {
  await ensureSeeded();
  const rows = await playlistQuery()
    .where(eq(playlists.editorial, true))
    .groupBy(playlists.id, users.name)
    .orderBy(desc(playlists.createdAt))
    .limit(limit);
  return rows.map((row) => toPlaylist(row, userId));
}

export async function listPlaylists(userId: string | null, limit = 50): Promise<PlaylistDTO[]> {
  await ensureSeeded();
  const rows = await playlistQuery()
    .where(
      userId
        ? or(eq(playlists.isPublic, true), eq(playlists.ownerId, userId))
        : eq(playlists.isPublic, true),
    )
    .groupBy(playlists.id, users.name)
    .orderBy(desc(playlists.updatedAt))
    .limit(limit);
  return rows.map((row) => toPlaylist(row, userId));
}

export async function getPlaylistSummary(id: string, userId: string | null): Promise<PlaylistDTO | null> {
  await ensureSeeded();
  const rows = await playlistQuery()
    .where(eq(playlists.id, id))
    .groupBy(playlists.id, users.name)
    .limit(1);
  return rows[0] ? toPlaylist(rows[0], userId) : null;
}

export async function getPlaylistDetail(id: string, userId: string | null): Promise<PlaylistDetail | null> {
  const playlist = await getPlaylistSummary(id, userId);
  if (!playlist) return null;
  if (!playlist.isPublic && !playlist.editable) return null;

  const rows = await db
    .select({ ...trackSelection(userId), position: playlistTracks.position })
    .from(playlistTracks)
    .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(eq(playlistTracks.playlistId, id))
    .orderBy(playlistTracks.position);

  return { playlist, tracks: rows.map((row) => toTrack(row as TrackRowJoined)) };
}

export async function listNewReleases(userId: string | null, limit = 6): Promise<AlbumDTO[]> {
  await ensureSeeded();
  const rows = await db
    .select(albumSelection(userId))
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .orderBy(desc(albums.releaseDate))
    .limit(limit);
  return hydrateAlbums(rows);
}

export async function listAlbumsByArtist(artistId: string, userId: string | null): Promise<AlbumDTO[]> {
  const rows = await db
    .select(albumSelection(userId))
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(eq(albums.artistId, artistId))
    .orderBy(desc(albums.releaseDate));
  return hydrateAlbums(rows);
}

export async function listAlbumsByIds(ids: string[], userId: string | null): Promise<AlbumDTO[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select(albumSelection(userId))
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(inArray(albums.id, ids));
  const hydrated = await hydrateAlbums(rows);
  const byId = new Map(hydrated.map((album) => [album.id, album]));
  return ids.map((id) => byId.get(id)).filter((album): album is AlbumDTO => Boolean(album));
}

export async function getAlbumByParam(param: string, userId: string | null): Promise<AlbumDTO | null> {
  await ensureSeeded();
  const rows = await db
    .select(albumSelection(userId))
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(UUID_RE.test(param) ? eq(albums.id, param) : eq(albums.slug, param))
    .limit(1);
  const hydrated = await hydrateAlbums(rows);
  return hydrated[0] ?? null;
}

export async function getAlbumDetail(param: string, userId: string | null): Promise<AlbumDetail | null> {
  const album = await getAlbumByParam(param, userId);
  if (!album) return null;
  const [trackRows, more] = await Promise.all([
    db
      .select(trackSelection(userId))
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .leftJoin(albums, eq(albums.id, tracks.albumId))
      .where(eq(tracks.albumId, album.id))
      .orderBy(tracks.trackNumber),
    db
      .select(albumSelection(userId))
      .from(albums)
      .innerJoin(artists, eq(artists.id, albums.artistId))
      .where(and(eq(albums.accent, album.accent), sql`${albums.id} <> ${album.id}`))
      .orderBy(desc(albums.releaseDate))
      .limit(4),
  ]);
  return {
    album,
    tracks: trackRows.map(toTrack),
    more: await hydrateAlbums(more),
  };
}

export async function listArtists(userId: string | null, limit = 12): Promise<ArtistDTO[]> {
  await ensureSeeded();
  const rows = await db
    .select(artistSelection(userId))
    .from(artists)
    .orderBy(desc(artists.monthlyListeners))
    .limit(limit);
  return hydrateArtists(rows);
}

export async function getArtistByParam(param: string, userId: string | null): Promise<ArtistDTO | null> {
  await ensureSeeded();
  const rows = await db
    .select(artistSelection(userId))
    .from(artists)
    .where(UUID_RE.test(param) ? eq(artists.id, param) : eq(artists.slug, param))
    .limit(1);
  const hydrated = await hydrateArtists(rows);
  return hydrated[0] ?? null;
}

export async function getArtistDetail(param: string, userId: string | null): Promise<ArtistDetail | null> {
  const artist = await getArtistByParam(param, userId);
  if (!artist) return null;
  const [topRows, albumsForArtist, appearsOnRows] = await Promise.all([
    db
      .select(trackSelection(userId))
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .leftJoin(albums, eq(albums.id, tracks.albumId))
      .where(eq(tracks.artistId, artist.id))
      .orderBy(desc(tracks.plays))
      .limit(10),
    listAlbumsByArtist(artist.id, userId),
    db
      .select(albumSelection(userId))
      .from(albums)
      .innerJoin(artists, eq(artists.id, albums.artistId))
      .where(and(eq(albums.accent, artist.accent), sql`${albums.artistId} <> ${artist.id}`))
      .orderBy(desc(albums.releaseDate))
      .limit(4),
  ]);
  return {
    artist,
    topTracks: topRows.map(toTrack),
    albums: albumsForArtist,
    appearsOn: await hydrateAlbums(appearsOnRows),
  };
}

export async function getHomeData(userId: string | null): Promise<HomeData> {
  await ensureSeeded();
  const [recentlyPlayed, madeForYou, trending, newReleases, featuredArtists] = await Promise.all([
    userId ? listRecentlyPlayed(userId, 8) : listNewestTracks(8, null),
    listEditorialPlaylists(userId, 6),
    listTrendingTracks(8, userId),
    listNewReleases(userId, 5),
    listArtists(userId, 6),
  ]);

  return {
    greetingName: "",
    recentlyPlayed,
    madeForYou,
    trending,
    newReleases,
    featuredArtists,
    genres: GENRES,
  };
}

export async function getLibraryData(userId: string): Promise<LibraryData> {
  await ensureSeeded();
  const playlistRows = await playlistQuery()
    .where(eq(playlists.ownerId, userId))
    .groupBy(playlists.id, users.name)
    .orderBy(desc(playlists.updatedAt));

  const savedRows = await db
    .select({ albumId: savedAlbums.albumId })
    .from(savedAlbums)
    .where(eq(savedAlbums.userId, userId))
    .orderBy(desc(savedAlbums.createdAt));

  const followedRows = await db
    .select(artistSelection(userId))
    .from(artists)
    .innerJoin(followedArtists, eq(followedArtists.artistId, artists.id))
    .where(eq(followedArtists.userId, userId))
    .orderBy(desc(followedArtists.createdAt));

  const [liked, saved, followed, history] = await Promise.all([
    listLikedTracks(userId, 200),
    listAlbumsByIds(savedRows.map((row) => row.albumId), userId),
    hydrateArtists(followedRows),
    listRecentlyPlayed(userId, 12),
  ]);

  return {
    liked,
    playlists: playlistRows.map((row) => toPlaylist(row, userId)),
    savedAlbums: saved,
    followedArtists: followed,
    history,
  };
}

function bigramScore(haystack: string, needle: string): number {
  if (!needle) return 0;
  const a = haystack.toLowerCase();
  const b = needle.toLowerCase();
  if (a.includes(b)) return 1;
  const bigrams = (value: string) => {
    const set = new Set<string>();
    for (let i = 0; i < value.length - 1; i += 1) set.add(value.slice(i, i + 2));
    return set;
  };
  const setB = bigrams(b);
  if (setB.size === 0) return 0;
  const setA = bigrams(a);
  let hits = 0;
  for (const gram of setB) if (setA.has(gram)) hits += 1;
  return hits / setB.size;
}

export async function searchEverything(
  rawQuery: string,
  userId: string | null,
  limit = 12,
): Promise<SearchPayload> {
  await ensureSeeded();
  const query = rawQuery.trim().slice(0, 120);
  if (!query) {
    const [tracksSample, albumsSample, artistsSample, playlistSample] = await Promise.all([
      listTrendingTracks(limit, userId),
      listNewReleases(userId, 6),
      listArtists(userId, 6),
      listEditorialPlaylists(userId, 6),
    ]);
    return {
      query: "",
      tracks: tracksSample,
      albums: albumsSample,
      artists: artistsSample,
      playlists: playlistSample,
    };
  }

  const term = `%${query}%`;
  const [trackRows, albumRows, artistRows, playlistRows] = await Promise.all([
    db
      .select(trackSelection(userId))
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .leftJoin(albums, eq(albums.id, tracks.albumId))
      .where(
        or(
          ilike(tracks.title, term),
          ilike(tracks.genre, term),
          ilike(tracks.mood, term),
          ilike(artists.name, term),
          ilike(albums.title, term),
        ),
      )
      .orderBy(desc(tracks.plays))
      .limit(limit),
    db
      .select(albumSelection(userId))
      .from(albums)
      .innerJoin(artists, eq(artists.id, albums.artistId))
      .where(or(ilike(albums.title, term), ilike(artists.name, term), ilike(albums.description, term)))
      .orderBy(desc(albums.releaseDate))
      .limit(limit),
    db
      .select(artistSelection(userId))
      .from(artists)
      .where(or(ilike(artists.name, term), ilike(artists.bio, term)))
      .orderBy(desc(artists.monthlyListeners))
      .limit(limit),
    playlistQuery()
      .where(
        and(
          or(eq(playlists.isPublic, true), userId ? eq(playlists.ownerId, userId) : sql`false`),
          or(ilike(playlists.name, term), ilike(playlists.description, term)),
        ),
      )
      .groupBy(playlists.id, users.name)
      .limit(limit),
  ]);

  let trackResults = trackRows.map(toTrack);
  let albumResults = await hydrateAlbums(albumRows);
  const artistResults = await hydrateArtists(artistRows);
  const playlistResults = playlistRows.map((row) => toPlaylist(row, userId));

  // Fuzzy fallback: typo-tolerant bigram scoring over the catalog.
  if (trackResults.length === 0 && albumResults.length === 0 && artistResults.length === 0) {
    const allTracks = await db
      .select(trackSelection(userId))
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .leftJoin(albums, eq(albums.id, tracks.albumId))
      .limit(200);
    trackResults = allTracks
      .map((row) => ({
        score: Math.max(
          bigramScore(row.title, query),
          bigramScore(row.artistName, query) * 0.85,
          bigramScore(row.albumTitle ?? "", query) * 0.7,
        ),
        track: toTrack(row),
      }))
      .filter((entry) => entry.score > 0.34)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.track);

    const allAlbums = await listNewReleases(userId, 50);
    albumResults = allAlbums
      .map((album) => ({ score: Math.max(bigramScore(album.title, query), bigramScore(album.artist.name, query) * 0.8), album }))
      .filter((entry) => entry.score > 0.34)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.album);
  }

  return {
    query,
    tracks: trackResults,
    albums: albumResults,
    artists: artistResults,
    playlists: playlistResults,
  };
}

export async function listAllTracks(userId: string | null, limit = 100) {
  await ensureSeeded();
  const rows = await db
    .select(trackSelection(userId))
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .orderBy(desc(tracks.plays))
    .limit(limit);
  return rows.map(toTrack);
}

export async function getTrackArtistName(trackId: string): Promise<string | null> {
  const rows = await db
    .select({ name: artists.name })
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .where(eq(tracks.id, trackId))
    .limit(1);
  return rows[0]?.name ?? null;
}

export async function countLikes(trackId: string): Promise<number> {
  const rows = await db
    .select({ total: count() })
    .from(likedTracks)
    .where(eq(likedTracks.trackId, trackId));
  return Number(rows[0]?.total ?? 0);
}
