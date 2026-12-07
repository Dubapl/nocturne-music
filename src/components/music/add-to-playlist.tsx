"use client";

import { useEffect, useRef, useState } from "react";
import { ApiClientError, api } from "@/lib/client/api";
import { ACCENT_SOLID } from "@/components/ui/cover";
import { CheckIcon, PlusIcon } from "@/components/ui/icons";
import { classNames } from "@/lib/format";
import type { PlaylistDTO } from "@/lib/types";
import { toast } from "@/store/ui";

type Props = {
  trackId: string;
  trackTitle: string;
  className?: string;
  trigger?: "icon" | "button";
};

export function AddToPlaylist({ trackId, trackTitle, className, trigger = "icon" }: Props) {
  const [open, setOpen] = useState(false);
  const [playlists, setPlaylists] = useState<PlaylistDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api<{ playlists: PlaylistDTO[]; editorial: PlaylistDTO[] }>("/api/playlists")
      .then((data) => setPlaylists(data.playlists))
      .catch((error) => {
        if (error instanceof ApiClientError && error.status === 401) {
          toast("Sign in to build playlists", { tone: "error" });
        } else {
          toast("Could not load your playlists", { tone: "error" });
        }
        setOpen(false);
      })
      .finally(() => setLoading(false));
  }, [open]);

  const addTo = async (playlistId: string) => {
    try {
      await api(`/api/playlists/${playlistId}/tracks`, { method: "POST", json: { trackId } });
      setAddedTo(playlistId);
      toast("Added to playlist", { description: trackTitle, tone: "success" });
      setTimeout(() => setOpen(false), 600);
    } catch {
      toast("That track may already be in the playlist", { tone: "error" });
    }
  };

  const createAndAdd = async () => {
    if (!name.trim()) return;
    try {
      const { playlist } = await api<{ playlist: PlaylistDTO }>("/api/playlists", {
        method: "POST",
        json: { name: name.trim() },
      });
      setPlaylists((current) => [playlist, ...current]);
      setName("");
      setCreating(false);
      await addTo(playlist.id);
    } catch {
      toast("Could not create that playlist", { tone: "error" });
    }
  };

  return (
    <div ref={containerRef} className={classNames("relative", className)}>
      <button
        type="button"
        aria-label="Add to playlist"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className={classNames(
          "text-muted transition-colors hover:text-ink",
          trigger === "button" &&
            "inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm hover:border-line-strong",
        )}
      >
        <PlusIcon size={trigger === "icon" ? 17 : 16} />
        {trigger === "button" && <span>Add to playlist</span>}
      </button>

      {open && (
        <div className="absolute bottom-full right-0 z-50 mb-2 w-72 overflow-hidden rounded-2xl glass-strong p-2 shadow-[var(--shadow-float)]">
          <p className="px-2 pb-2 pt-1 text-[11px] uppercase tracking-[0.18em] text-faint">Add to playlist</p>
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {loading && <p className="px-2 py-3 text-xs text-muted">Loading your playlists…</p>}
            {!loading && playlists.length === 0 && (
              <p className="px-2 py-3 text-xs text-muted">No playlists yet — create your first one below.</p>
            )}
            {playlists.map((playlist) => (
              <button
                key={playlist.id}
                type="button"
                onClick={() => void addTo(playlist.id)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/5"
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-semibold text-black/70"
                  style={{ backgroundColor: ACCENT_SOLID[playlist.accent] ?? ACCENT_SOLID.sage }}
                >
                  {playlist.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{playlist.name}</span>
                  <span className="block text-[11px] text-faint">{playlist.trackCount} tracks</span>
                </span>
                {addedTo === playlist.id && <CheckIcon size={15} className="text-sage" />}
              </button>
            ))}
          </div>

          <div className="mt-2 border-t border-line pt-2">
            {creating ? (
              <div className="flex items-center gap-2 px-1">
                <input
                  ref={inputRef}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void createAndAdd();
                  }}
                  placeholder="Playlist name"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-black/20 px-2 py-1.5 text-xs text-ink outline-none placeholder:text-faint focus:border-line-strong"
                />
                <button
                  type="button"
                  onClick={() => void createAndAdd()}
                  className="rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-canvas"
                >
                  Create
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCreating(true);
                  setTimeout(() => inputRef.current?.focus(), 30);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-ink"
              >
                <PlusIcon size={16} /> New playlist
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
