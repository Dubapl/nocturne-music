"use client";

import { api } from "@/lib/client/api";
import type { AlbumDetail, ArtistDetail, PlaylistDetail, TrackDTO } from "@/lib/types";
import { usePlayerStore } from "@/store/player";

type CollectionKind = "album" | "playlist" | "artist";

export async function fetchCollectionTracks(
  kind: CollectionKind,
  id: string,
): Promise<TrackDTO[]> {
  if (kind === "album") {
    const data = await api<AlbumDetail>(`/api/albums/${id}`);
    return data.tracks;
  }
  if (kind === "playlist") {
    const data = await api<PlaylistDetail>(`/api/playlists/${id}/tracks`);
    return data.tracks;
  }
  const data = await api<ArtistDetail>(`/api/artists/${id}`);
  return data.topTracks;
}

/** Fetch a collection's tracklist then start playback from the top. */
export async function playCollection(
  kind: CollectionKind,
  id: string,
  label: string,
  shuffle = false,
): Promise<void> {
  const tracks = await fetchCollectionTracks(kind, id);
  if (tracks.length === 0) return;
  const player = usePlayerStore.getState();
  player.playQueue(tracks, 0, label);
  if (shuffle) usePlayerStore.getState().toggleShuffle();
}
