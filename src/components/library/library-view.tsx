"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlbumCard, ArtistCard, PlaylistCard } from "@/components/music/cards";
import { PlayButton } from "@/components/music/play-button";
import { TrackList } from "@/components/music/track-list";
import { Cover } from "@/components/ui/cover";
import { HeartIcon, PlusIcon, SparkleIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { classNames, formatCount } from "@/lib/format";
import type { LibraryData, PlaylistDTO } from "@/lib/types";
import { toast } from "@/store/ui";

type Tab = "liked" | "playlists" | "albums" | "artists" | "history";

const TABS: { id: Tab; label: string }[] = [
  { id: "liked", label: "Liked songs" },
  { id: "playlists", label: "Playlists" },
  { id: "albums", label: "Saved albums" },
  { id: "artists", label: "Following" },
  { id: "history", label: "History" },
];

export function LibraryView({
  data,
  userName,
  initialTab = "liked",
}: {
  data: LibraryData;
  userName: string;
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(TABS.some((item) => item.id === initialTab) ? initialTab : "liked");
  const [playlists, setPlaylists] = useState<PlaylistDTO[]>(data.playlists);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const counts = useMemo(
    () => ({
      liked: data.liked.length,
      playlists: playlists.length,
      albums: data.savedAlbums.length,
      artists: data.followedArtists.length,
      history: data.history.length,
    }),
    [data, playlists.length],
  );

  const createPlaylist = async () => {
    if (!newName.trim()) return;
    try {
      const { playlist } = await api<{ playlist: PlaylistDTO }>("/api/playlists", {
        method: "POST",
        json: { name: newName.trim(), description: "A new room for the hours ahead." },
      });
      setPlaylists((current) => [playlist, ...current]);
      setNewName("");
      setCreating(false);
      toast("Playlist created", { description: playlist.name, tone: "success" });
      router.push(`/playlist/${playlist.id}`);
    } catch (error) {
      toast(error instanceof ApiClientError ? error.message : "Could not create that playlist", { tone: "error" });
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] py-4 lg:py-6">
      <header className="relative overflow-hidden rounded-3xl border border-line hero-gradient p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-sage/10 blur-3xl" />
        <p className="eyebrow">Your collection</p>
        <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-tight">{userName}&rsquo;s library</h1>
        <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-muted">
          <span className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5">
            {counts.liked} liked tracks
          </span>
          <span className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5">
            {counts.playlists} playlists
          </span>
          <span className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5">
            {counts.albums} saved albums
          </span>
          <span className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5">
            {counts.artists} artists followed
          </span>
        </div>
      </header>

      <div className="hide-scrollbar mt-6 flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={classNames(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
              tab === item.id ? "bg-white/[0.08] text-ink" : "text-muted hover:text-ink",
            )}
          >
            {item.label}
            <span className="ml-1.5 text-[10px] text-faint">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "liked" && (
          <section>
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-rose/40 to-indigo/20">
                <HeartIcon size={22} filled className="text-rose" />
              </div>
              <div className="flex-1">
                <h2 className="display text-2xl">Liked songs</h2>
                <p className="text-[12px] text-muted">
                  {counts.liked} tracks · everything you have hearted, newest first
                </p>
              </div>
              <PlayButton tracks={data.liked} label="Liked songs" />
            </div>
            <TrackList
              tracks={data.liked}
              contextLabel="Liked songs"
              emptyTitle="No liked songs yet"
              emptyDescription="Tap the heart on any track and it will be waiting here."
            />
          </section>
        )}

        {tab === "playlists" && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="display text-2xl">Playlists</h2>
                <p className="text-[12px] text-muted">Rooms you built. Rename, reorder, or add more inside.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreating((value) => !value)}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[12px] font-medium text-canvas"
              >
                <PlusIcon size={14} /> New playlist
              </button>
            </div>
            {creating && (
              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white/[0.03] p-3">
                <input
                  autoFocus
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void createPlaylist();
                    if (event.key === "Escape") setCreating(false);
                  }}
                  maxLength={80}
                  placeholder="Name your playlist…"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
                />
                <button
                  type="button"
                  onClick={() => void createPlaylist()}
                  className="rounded-xl bg-ink px-4 py-2 text-[12px] font-medium text-canvas"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-xl border border-line px-4 py-2 text-[12px] text-muted hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            )}
            {playlists.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
                <p className="display text-2xl">No playlists yet</p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Start with one room. Give it a name, then add tracks from anywhere in the catalog.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {playlists.map((playlist) => (
                  <PlaylistCard key={playlist.id} playlist={playlist} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "albums" && (
          <section>
            <h2 className="display mb-1 text-2xl">Saved albums</h2>
            <p className="mb-4 text-[12px] text-muted">Records you kept for later.</p>
            {data.savedAlbums.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
                <p className="display text-2xl">No saved albums</p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Open any album and choose “Save album” to keep it in your collection.
                </p>
                <Link
                  href="/search"
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[12px] text-ink hover:border-line-strong"
                >
                  <SparkleIcon size={13} /> Browse releases
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {data.savedAlbums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "artists" && (
          <section>
            <h2 className="display mb-1 text-2xl">Following</h2>
            <p className="mb-4 text-[12px] text-muted">Artists you keep an ear on.</p>
            {data.followedArtists.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
                <p className="display text-2xl">Not following anyone yet</p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  Follow an artist from their page and their releases will surface here.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-5">
                {data.followedArtists.map((artist) => (
                  <ArtistCard key={artist.id} artist={artist} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "history" && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="display text-2xl">Listening history</h2>
                <p className="text-[12px] text-muted">The last rooms you passed through.</p>
              </div>
              <span className="text-[11px] text-faint">{counts.history} recent · {formatCount(data.history.length)}</span>
            </div>
            <TrackList
              tracks={data.history}
              contextLabel="Listening history"
              emptyTitle="No listening history yet"
              emptyDescription="Play something and your recent trail will appear here."
            />
          </section>
        )}
      </div>

      <div className="mt-12 grid gap-3 sm:grid-cols-2">
        <Link href="/upload" className="card card-hover flex items-center gap-4 rounded-2xl p-4">
          <Cover seed="upload-room" accent="indigo" className="h-14 w-14" rounded="rounded-xl" />
          <span>
            <span className="block text-[13px] font-medium text-ink">Upload your own recording</span>
            <span className="mt-0.5 block text-[11px] text-muted">
              MP3, AAC, OGG, WAV or FLAC. Metadata is read automatically.
            </span>
          </span>
        </Link>
        <Link href="/search" className="card card-hover flex items-center gap-4 rounded-2xl p-4">
          <Cover seed="search-room" accent="amber" className="h-14 w-14" rounded="rounded-xl" />
          <span>
            <span className="block text-[13px] font-medium text-ink">Find something new</span>
            <span className="mt-0.5 block text-[11px] text-muted">
              Instant search across tracks, artists, albums and playlists.
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
