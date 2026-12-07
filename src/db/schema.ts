import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** ------------------------------------------------------------------
 * Users & auth
 * ------------------------------------------------------------------ */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  bio: text("bio"),
  accent: text("accent").notNull().default("sage"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("users_email_unique").on(table.email)]);

export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  userAgent: text("user_agent"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("refresh_tokens_hash_idx").on(table.tokenHash)]);

/** ------------------------------------------------------------------
 * Catalog
 * ------------------------------------------------------------------ */
export const artists = pgTable("artists", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  bio: text("bio").notNull().default(""),
  accent: text("accent").notNull().default("sage"),
  monthlyListeners: integer("monthly_listeners").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("artists_slug_unique").on(table.slug)]);

export const albums = pgTable("albums", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull(),
  artistId: uuid("artist_id")
    .notNull()
    .references(() => artists.id, { onDelete: "cascade" }),
  kind: text("kind").notNull().default("album"),
  releaseDate: date("release_date").notNull(),
  coverSeed: text("cover_seed").notNull(),
  coverGradient: text("cover_gradient").notNull(),
  accent: text("accent").notNull().default("sage"),
  coverKey: text("cover_key"),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("albums_slug_unique").on(table.slug)]);

export const tracks = pgTable("tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  artistId: uuid("artist_id")
    .notNull()
    .references(() => artists.id, { onDelete: "cascade" }),
  albumId: uuid("album_id").references(() => albums.id, { onDelete: "set null" }),
  trackNumber: integer("track_number").notNull().default(1),
  durationSec: integer("duration_sec").notNull(),
  audioKey: text("audio_key").notNull(),
  audioMime: text("audio_mime").notNull().default("audio/wav"),
  coverKey: text("cover_key"),
  genre: text("genre").notNull().default("Ambient"),
  mood: text("mood").notNull().default("Calm"),
  plays: integer("plays").notNull().default(0),
  explicit: boolean("explicit").notNull().default(false),
  lyrics: text("lyrics"),
  toneSeed: integer("tone_seed").notNull().default(1),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("tracks_artist_idx").on(table.artistId),
  index("tracks_album_idx").on(table.albumId),
  index("tracks_plays_idx").on(table.plays),
]);

/** ------------------------------------------------------------------
 * Collections
 * ------------------------------------------------------------------ */
export const playlists = pgTable("playlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }),
  isPublic: boolean("is_public").notNull().default(true),
  editorial: boolean("editorial").notNull().default(false),
  accent: text("accent").notNull().default("sage"),
  coverSeed: text("cover_seed").notNull().default("playlist"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("playlists_owner_idx").on(table.ownerId)]);

export const playlistTracks = pgTable("playlist_tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  playlistId: uuid("playlist_id")
    .notNull()
    .references(() => playlists.id, { onDelete: "cascade" }),
  trackId: uuid("track_id")
    .notNull()
    .references(() => tracks.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("playlist_track_unique").on(table.playlistId, table.trackId),
  index("playlist_track_position_idx").on(table.playlistId, table.position),
]);

export const likedTracks = pgTable("liked_tracks", {
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  trackId: uuid("track_id")
    .notNull()
    .references(() => tracks.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.userId, table.trackId] })]);

export const savedAlbums = pgTable("saved_albums", {
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  albumId: uuid("album_id")
    .notNull()
    .references(() => albums.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.userId, table.albumId] })]);

export const followedArtists = pgTable("followed_artists", {
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  artistId: uuid("artist_id")
    .notNull()
    .references(() => artists.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.userId, table.artistId] })]);

export const listeningHistory = pgTable("listening_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  trackId: uuid("track_id")
    .notNull()
    .references(() => tracks.id, { onDelete: "cascade" }),
  source: text("source").notNull().default("player"),
  playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("history_user_idx").on(table.userId, table.playedAt)]);

/** ------------------------------------------------------------------
 * Internal bookkeeping (seed guard)
 * ------------------------------------------------------------------ */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type ArtistRow = typeof artists.$inferSelect;
export type AlbumRow = typeof albums.$inferSelect;
export type TrackRow = typeof tracks.$inferSelect;
export type PlaylistRow = typeof playlists.$inferSelect;
