import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PlaylistView } from "@/components/playlist/playlist-view";
import { getPlaylistDetail } from "@/lib/services/catalog";
import { listTrendingTracks } from "@/lib/services/tracks";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPlaylistDetail(id, null);
  if (!detail) return { title: "Playlist not found" };
  return { title: detail.playlist.name, description: detail.playlist.description };
}

export default async function PlaylistPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  const detail = await getPlaylistDetail(id, user?.id ?? null);
  if (!detail) notFound();

  const trending = await listTrendingTracks(20, user?.id ?? null);
  const owned = new Set(detail.tracks.map((track) => track.id));
  const suggestions = trending.filter((track) => !owned.has(track.id)).slice(0, 8);

  return (
    <PlaylistView
      initialPlaylist={detail.playlist}
      initialTracks={detail.tracks}
      suggestions={suggestions}
    />
  );
}
