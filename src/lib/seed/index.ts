import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  albums,
  appMeta,
  artists,
  followedArtists,
  likedTracks,
  listeningHistory,
  playlistTracks,
  playlists,
  savedAlbums,
  tracks,
  users,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import {
  ALBUMS,
  ARTISTS,
  DEMO_FOLLOWS,
  DEMO_LIKES,
  DEMO_PLAYLIST,
  DEMO_SAVED_ALBUMS,
  DEMO_USER,
  PLAYLISTS,
  gradientFor,
} from "@/lib/seed/catalog";
import { slugify } from "@/lib/format";

export const SEED_VERSION = "nocturne-2026-03-v1";
const SEED_LOCK = 884_219;

/**
 * Schema bootstrap. Mirrors src/db/schema.ts and is safe to run on every boot,
 * which means a fresh Postgres only needs `npm run dev` (no migration step).
 * `npx drizzle-kit push` remains available for schema evolution.
 */
const SCHEMA_SQL = `
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  password_hash text not null,
  bio text,
  accent text not null default 'sage',
  created_at timestamptz not null default now()
);
create unique index if not exists users_email_unique on users (email);

create table if not exists refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null,
  user_agent text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists refresh_tokens_hash_idx on refresh_tokens (token_hash);

create table if not exists artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  bio text not null default '',
  accent text not null default 'sage',
  monthly_listeners integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists artists_slug_unique on artists (slug);

create table if not exists albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  artist_id uuid not null references artists(id) on delete cascade,
  kind text not null default 'album',
  release_date date not null,
  cover_seed text not null,
  cover_gradient text not null,
  accent text not null default 'sage',
  cover_key text,
  description text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists albums_slug_unique on albums (slug);

create table if not exists tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist_id uuid not null references artists(id) on delete cascade,
  album_id uuid references albums(id) on delete set null,
  track_number integer not null default 1,
  duration_sec integer not null,
  audio_key text not null,
  audio_mime text not null default 'audio/wav',
  cover_key text,
  genre text not null default 'Ambient',
  mood text not null default 'Calm',
  plays integer not null default 0,
  explicit boolean not null default false,
  lyrics text,
  tone_seed integer not null default 1,
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists tracks_artist_idx on tracks (artist_id);
create index if not exists tracks_album_idx on tracks (album_id);
create index if not exists tracks_plays_idx on tracks (plays);

create table if not exists playlists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  owner_id uuid references users(id) on delete cascade,
  is_public boolean not null default true,
  editorial boolean not null default false,
  accent text not null default 'sage',
  cover_seed text not null default 'playlist',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists playlists_owner_idx on playlists (owner_id);

create table if not exists playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now()
);
create unique index if not exists playlist_track_unique on playlist_tracks (playlist_id, track_id);
create index if not exists playlist_track_position_idx on playlist_tracks (playlist_id, position);

create table if not exists liked_tracks (
  user_id uuid not null references users(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists saved_albums (
  user_id uuid not null references users(id) on delete cascade,
  album_id uuid not null references albums(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

create table if not exists followed_artists (
  user_id uuid not null references users(id) on delete cascade,
  artist_id uuid not null references artists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table if not exists listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  source text not null default 'player',
  played_at timestamptz not null default now()
);
create index if not exists history_user_idx on listening_history (user_id, played_at);

create table if not exists app_meta (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
`;

const globalForSeed = globalThis as typeof globalThis & {
  __nocturneSeed?: Promise<void>;
};

/** Idempotent: schema bootstrap + catalog seed, executed once per process. */
export function ensureSeeded(): Promise<void> {
  if (!globalForSeed.__nocturneSeed) {
    globalForSeed.__nocturneSeed = runSeed().catch((error) => {
      globalForSeed.__nocturneSeed = undefined;
      throw error;
    });
  }
  return globalForSeed.__nocturneSeed;
}

async function runSeed(): Promise<void> {
  await db.execute(sql.raw(SCHEMA_SQL));

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${SEED_LOCK})`);
    const [meta] = await tx
      .select()
      .from(appMeta)
      .where(eq(appMeta.key, "seed_version"))
      .limit(1);
    if (meta?.value === SEED_VERSION) return;

    await tx.execute(
      sql.raw(`truncate table playlist_tracks, liked_tracks, saved_albums, followed_artists,
        listening_history, playlists, tracks, albums, artists, refresh_tokens, users, app_meta
        restart identity cascade`),
    );

    const artistRows = await tx
      .insert(artists)
      .values(
        ARTISTS.map((artist) => ({
          name: artist.name,
          slug: artist.slug,
          bio: artist.bio,
          accent: artist.accent,
          monthlyListeners: artist.monthlyListeners,
        })),
      )
      .returning();

    const artistBySlug = new Map(artistRows.map((artist) => [artist.slug, artist]));

    const albumRows = await tx
      .insert(albums)
      .values(
        ALBUMS.map((album) => ({
          title: album.title,
          slug: album.slug,
          artistId: artistBySlug.get(album.artistSlug)!.id,
          kind: album.kind,
          releaseDate: album.releaseDate,
          coverSeed: album.coverSeed,
          coverGradient: gradientFor(album.accent),
          accent: album.accent,
          description: album.description,
        })),
      )
      .returning();

    const albumBySlug = new Map(albumRows.map((album) => [album.slug, album]));

    const trackValues = ALBUMS.flatMap((album) =>
      album.tracks.map((track, index) => {
        const albumRow = albumBySlug.get(album.slug)!;
        return {
          title: track.title,
          artistId: albumRow.artistId,
          albumId: albumRow.id,
          trackNumber: index + 1,
          durationSec: track.durationSec,
          audioKey: `audio/${slugify(track.title)}-${slugify(album.slug)}.wav`,
          audioMime: "audio/wav",
          genre: track.genre,
          mood: track.mood,
          plays: track.plays,
          explicit: track.explicit ?? false,
          lyrics: track.lyrics ?? null,
          toneSeed: 17 + index * 31 + album.slug.length * 7,
        };
      }),
    );

    const trackRows = await tx.insert(tracks).values(trackValues).returning();
    const trackByTitle = new Map(trackRows.map((track) => [track.title, track]));

    const demoUser = (
      await tx
        .insert(users)
        .values({
          name: DEMO_USER.name,
          email: DEMO_USER.email,
          passwordHash: await hashPassword(DEMO_USER.password),
          bio: DEMO_USER.bio,
          accent: DEMO_USER.accent,
        })
        .returning()
    )[0];

    const editorialRows = await tx
      .insert(playlists)
      .values(
        PLAYLISTS.map((playlist) => ({
          name: playlist.name,
          description: playlist.description,
          accent: playlist.accent,
          coverSeed: playlist.coverSeed,
          editorial: true,
          ownerId: null,
          isPublic: true,
        })),
      )
      .returning();

    const demoPlaylistRow = (
      await tx
        .insert(playlists)
        .values({
          name: DEMO_PLAYLIST.name,
          description: DEMO_PLAYLIST.description,
          accent: DEMO_PLAYLIST.accent,
          coverSeed: DEMO_PLAYLIST.coverSeed,
          ownerId: demoUser.id,
          isPublic: true,
        })
        .returning()
    )[0];

    const playlistTrackValues = [
      ...PLAYLISTS.flatMap((playlist, playlistIndex) => {
        const playlistRow = editorialRows[playlistIndex];
        return playlist.trackTitles
          .map((title, index) => {
            const track = trackByTitle.get(title);
            if (!track) return null;
            return { playlistId: playlistRow.id, trackId: track.id, position: index };
          })
          .filter((value): value is { playlistId: string; trackId: string; position: number } => Boolean(value));
      }),
      ...DEMO_PLAYLIST.trackTitles
        .map((title, index) => {
          const track = trackByTitle.get(title);
          if (!track) return null;
          return { playlistId: demoPlaylistRow.id, trackId: track.id, position: index };
        })
        .filter((value): value is { playlistId: string; trackId: string; position: number } => Boolean(value)),
    ];

    await tx.insert(playlistTracks).values(playlistTrackValues);

    await tx.insert(likedTracks).values(
      DEMO_LIKES.map((title, index) => ({
        userId: demoUser.id,
        trackId: trackByTitle.get(title)!.id,
        createdAt: new Date(Date.now() - index * 3_600_000),
      })),
    );

    await tx.insert(savedAlbums).values(
      DEMO_SAVED_ALBUMS.map((slug) => ({
        userId: demoUser.id,
        albumId: albumBySlug.get(slug)!.id,
      })),
    );

    await tx.insert(followedArtists).values(
      DEMO_FOLLOWS.map((slug) => ({
        userId: demoUser.id,
        artistId: artistBySlug.get(slug)!.id,
      })),
    );

    const historyTitles = [
      "Glass Harbour",
      "Blue Hour Static",
      "Amber Interlude",
      "Night Ferry",
      "Third Set",
      "Room 2: Steam",
      "Porch Light",
      "Signal Bloom",
    ];
    await tx.insert(listeningHistory).values(
      historyTitles.map((title, index) => ({
        userId: demoUser.id,
        trackId: trackByTitle.get(title)!.id,
        source: index % 2 === 0 ? "home" : "player",
        playedAt: new Date(Date.now() - index * 5_400_000),
      })),
    );

    await tx.insert(appMeta).values({ key: "seed_version", value: SEED_VERSION });
  });
}
