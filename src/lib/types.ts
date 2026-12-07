/** Shared, client-safe DTOs used by server queries and client components. */

export type ArtistLite = {
  id: string;
  name: string;
  slug: string;
  accent: string;
};

export type AlbumLite = {
  id: string;
  title: string;
  coverSeed: string;
  coverGradient: string;
  accent: string;
  coverKey: string | null;
};

export type TrackDTO = {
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
  artist: ArtistLite;
  album: AlbumLite | null;
};

export type AlbumDTO = AlbumLite & {
  kind: string;
  releaseDate: string;
  description: string;
  saved: boolean;
  artist: ArtistLite;
  trackCount: number;
  durationSec: number;
};

export type ArtistDTO = ArtistLite & {
  bio: string;
  monthlyListeners: number;
  followers: number;
  followed: boolean;
  trackCount: number;
  albumCount: number;
};

export type PlaylistDTO = {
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
  updatedAt: string;
  editable: boolean;
};

export type UserDTO = {
  id: string;
  email: string;
  name: string;
  bio: string | null;
  accent: string;
  createdAt: string;
};

export type HomeData = {
  greetingName: string;
  recentlyPlayed: TrackDTO[];
  madeForYou: PlaylistDTO[];
  trending: TrackDTO[];
  newReleases: AlbumDTO[];
  featuredArtists: ArtistDTO[];
  genres: GenreCard[];
};

export type GenreCard = {
  slug: string;
  name: string;
  blurb: string;
  image: string;
  accent: string;
};

export type SearchPayload = {
  query: string;
  tracks: TrackDTO[];
  artists: ArtistDTO[];
  albums: AlbumDTO[];
  playlists: PlaylistDTO[];
};

export type PlaylistDetail = {
  playlist: PlaylistDTO;
  tracks: TrackDTO[];
};

export type AlbumDetail = {
  album: AlbumDTO;
  tracks: TrackDTO[];
  more: AlbumDTO[];
};

export type ArtistDetail = {
  artist: ArtistDTO;
  topTracks: TrackDTO[];
  albums: AlbumDTO[];
  appearsOn: AlbumDTO[];
};

export type LibraryData = {
  liked: TrackDTO[];
  playlists: PlaylistDTO[];
  savedAlbums: AlbumDTO[];
  followedArtists: ArtistDTO[];
  history: TrackDTO[];
};

export type ApiErrorPayload = {
  error: string;
  code?: string;
  details?: { path: string; message: string }[] | null;
};
