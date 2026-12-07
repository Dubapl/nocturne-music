"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlayButton } from "@/components/music/play-button";
import { TrackRow } from "@/components/music/track-row";
import { Cover } from "@/components/ui/cover";
import { CheckIcon, PencilIcon, PlusIcon, TrashIcon, XIcon } from "@/components/ui/icons";
import { ApiClientError, api } from "@/lib/client/api";
import { classNames, formatDate, formatLongDuration } from "@/lib/format";
import type { PlaylistDTO, PlaylistDetail, TrackDTO } from "@/lib/types";
import { toast } from "@/store/ui";

type Props = {
  initialPlaylist: PlaylistDTO;
  initialTracks: TrackDTO[];
  suggestions: TrackDTO[];
};

export function PlaylistView({ initialPlaylist, initialTracks, suggestions }: Props) {
  const router = useRouter();
  const [playlist, setPlaylist] = useState(initialPlaylist);
  const [tracks, setTracks] = useState(initialTracks);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialPlaylist.name);
  const [description, setDescription] = useState(initialPlaylist.description);
  const [saving, setSaving] = useState(false);
  const [available, setAvailable] = useState(suggestions);
  const contextLabel = `${playlist.name}${playlist.editorial ? " · Nocturne edit" : ""}`;
  const totalDuration = tracks.reduce((total, track) => total + track.durationSec, 0);

  const saveDetails = async () => {
    if (!name.trim()) {
      toast("Playlists need a name", { tone: "error" });
      return;
    }
    setSaving(true);
    try {
      const data = await api<{ playlist: PlaylistDTO }>(`/api/playlists/${playlist.id}`, {
        method: "PATCH",
        json: { name: name.trim(), description: description.trim() },
      });
      setPlaylist(data.playlist);
      setEditing(false);
      toast("Playlist updated", { tone: "success" });
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiClientError ? error.message : "Could not update the playlist", { tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const removeTrack = async (trackId: string) => {
    const previous = tracks;
    setTracks((current) => current.filter((track) => track.id !== trackId));
    try {
      const data = await api<PlaylistDetail>(`/api/playlists/${playlist.id}/tracks?trackId=${trackId}`, {
        method: "DELETE",
      });
      setTracks(data.tracks);
      setPlaylist(data.playlist);
      setAvailable((current) => {
        const removed = previous.find((track) => track.id === trackId);
        return removed && !current.some((track) => track.id === removed.id) ? [removed, ...current] : current;
      });
      toast("Removed from playlist", { tone: "success" });
      router.refresh();
    } catch {
      setTracks(previous);
      toast("Could not remove that track", { tone: "error" });
    }
  };

  const moveTrack = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tracks.length) return;
    const next = [...tracks];
    [next[index], next[target]] = [next[target], next[index]];
    setTracks(next);
    try {
      await api<PlaylistDetail>(`/api/playlists/${playlist.id}/tracks`, {
        method: "PATCH",
        json: { trackIds: next.map((track) => track.id) },
      });
    } catch {
      setTracks(tracks);
      toast("Could not reorder the playlist", { tone: "error" });
    }
  };

  const addTrack = async (track: TrackDTO) => {
    try {
      const data = await api<PlaylistDetail>(`/api/playlists/${playlist.id}/tracks`, {
        method: "POST",
        json: { trackId: track.id },
      });
      setTracks(data.tracks);
      setPlaylist(data.playlist);
      setAvailable((current) => current.filter((item) => item.id !== track.id));
      toast("Added to playlist", { description: track.title, tone: "success" });
      router.refresh();
    } catch (error) {
      toast(error instanceof ApiClientError ? error.message : "Could not add that track", { tone: "error" });
    }
  };

  const deletePlaylist = async () => {
    if (!window.confirm(`Delete “${playlist.name}”? This cannot be undone.`)) return;
    try {
      await api(`/api/playlists/${playlist.id}`, { method: "DELETE" });
      toast("Playlist deleted", { tone: "success" });
      router.push("/library?tab=playlists");
      router.refresh();
    } catch {
      toast("Could not delete the playlist", { tone: "error" });
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <section className="relative -mx-4 overflow-hidden px-4 pb-8 pt-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-60 hero-gradient" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          <Cover
            seed={playlist.coverSeed}
            accent={playlist.accent}
            className="h-44 w-44 shrink-0 shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:h-52 sm:w-52"
            rounded="rounded-2xl"
            label={`${playlist.name} cover art`}
          />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">
              {playlist.editorial ? "Nocturne editorial" : playlist.isPublic ? "Public playlist" : "Private playlist"}
            </p>
            {editing ? (
              <div className="mt-3 max-w-xl space-y-2">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  aria-label="Playlist name"
                  className="w-full rounded-xl border border-line bg-black/25 px-3 py-2 text-2xl text-ink outline-none focus:border-line-strong"
                />
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={300}
                  rows={2}
                  aria-label="Playlist description"
                  className="w-full resize-none rounded-xl border border-line bg-black/25 px-3 py-2 text-[13px] text-ink outline-none focus:border-line-strong"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void saveDetails()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[12px] font-medium text-canvas disabled:opacity-60"
                  >
                    <CheckIcon size={14} /> {saving ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setName(playlist.name);
                      setDescription(playlist.description);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[12px] text-muted hover:text-ink"
                  >
                    <XIcon size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="display mt-2 text-[clamp(2.1rem,5vw,3.7rem)] leading-[1.02]">{playlist.name}</h1>
                <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted">
                  {playlist.description || "No description yet."}
                </p>
              </>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
              <span className="text-ink">{playlist.ownerName ?? "Nocturne"}</span>
              <span>·</span>
              <span>{tracks.length} tracks</span>
              <span>·</span>
              <span>{formatLongDuration(totalDuration)}</span>
              <span>·</span>
              <span>Updated {formatDate(playlist.updatedAt)}</span>
            </div>
            {!editing && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <PlayButton tracks={tracks} label={contextLabel} />
                <PlayButton tracks={tracks} label={`${contextLabel} (shuffle)`} shuffle />
                {playlist.editable && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[12px] text-muted transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <PencilIcon size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deletePlaylist()}
                      className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[12px] text-muted transition-colors hover:border-rose/40 hover:text-rose"
                    >
                      <TrashIcon size={14} /> Delete
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-10 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section>
          {tracks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
              <p className="display text-2xl">A quiet start</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                This playlist is waiting for its first track. Add something from the suggestions beside it.
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="mb-1 grid grid-cols-[26px_minmax(0,1fr)_auto] gap-3 border-b border-line px-2 pb-2 text-[10px] uppercase tracking-[0.18em] text-faint sm:px-3">
                <span className="text-center">#</span>
                <span>Title</span>
                <span className="pr-1 text-right">Time</span>
              </div>
              {tracks.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={index}
                  queue={tracks}
                  contextLabel={contextLabel}
                  showAlbum={false}
                  showCover
                  allowRemove={playlist.editable}
                  onRemove={() => void removeTrack(track.id)}
                  onMoveUp={() => void moveTrack(index, -1)}
                  onMoveDown={() => void moveTrack(index, 1)}
                  canMoveUp={index > 0}
                  canMoveDown={index < tracks.length - 1}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="min-w-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">From the catalog</p>
              <h2 className="display mt-1 text-xl">Add something</h2>
            </div>
            {available.length > 0 && (
              <span className="rounded-full border border-line px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-faint">
                {available.length} ideas
              </span>
            )}
          </div>
          <div className="mt-3 space-y-1.5">
            {available.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                You have added everything we could suggest. Upload your own track next.
              </p>
            )}
            {available.map((track) => (
              <div key={track.id} className="card flex items-center gap-3 rounded-xl p-2">
                <Cover
                  seed={track.album?.coverSeed ?? track.id}
                  gradient={track.album?.coverGradient}
                  accent={track.album?.accent ?? track.artist.accent}
                  coverKey={track.album?.coverKey}
                  className="h-11 w-11 shrink-0"
                  rounded="rounded-lg"
                  overlay={false}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-ink">{track.title}</p>
                  <p className="truncate text-[11px] text-muted">{track.artist.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void addTrack(track)}
                  aria-label={`Add ${track.title} to ${playlist.name}`}
                  className={classNames(
                    "grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-ink",
                  )}
                >
                  <PlusIcon size={14} />
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
