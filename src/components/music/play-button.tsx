"use client";

import { useState } from "react";
import { PauseIcon, PlayIcon, ShuffleIcon } from "@/components/ui/icons";
import { classNames } from "@/lib/format";
import { ApiClientError } from "@/lib/client/api";
import { playCollection } from "@/lib/client/play-collection";
import type { TrackDTO } from "@/lib/types";
import { usePlayerStore } from "@/store/player";
import { toast } from "@/store/ui";

type PlayButtonProps = {
  tracks: TrackDTO[];
  label: string;
  shuffle?: boolean;
  size?: "md" | "lg";
  className?: string;
};

/** Plays a known tracklist (album, playlist, artist page). */
export function PlayButton({ tracks, label, shuffle = false, size = "md", className }: PlayButtonProps) {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const contextLabel = usePlayerStore((state) => state.contextLabel);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playQueue = usePlayerStore((state) => state.playQueue);
  const toggle = usePlayerStore((state) => state.toggle);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const isContext = contextLabel === label && currentTrack !== null;
  const active = isContext && isPlaying;

  const onClick = () => {
    if (isContext) {
      toggle();
      return;
    }
    if (tracks.length === 0) return;
    playQueue(tracks, 0, label);
    if (shuffle) toggleShuffle();
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${active ? "Pause" : shuffle ? "Shuffle play" : "Play"} ${label}`}
      className={classNames(
        "inline-flex items-center justify-center gap-2 rounded-full bg-ink font-medium text-canvas shadow-[0_16px_40px_rgba(0,0,0,0.35)] transition-transform hover:scale-[1.04] active:scale-95",
        size === "lg" ? "h-14 w-14" : "h-11 w-11",
        className,
      )}
    >
      {active ? (
        <PauseIcon size={size === "lg" ? 22 : 18} />
      ) : shuffle ? (
        <ShuffleIcon size={size === "lg" ? 20 : 17} />
      ) : (
        <PlayIcon size={size === "lg" ? 22 : 18} className="translate-x-[1px]" />
      )}
    </button>
  );
}

type CardPlayButtonProps = {
  kind: "album" | "playlist" | "artist";
  id: string;
  label: string;
  className?: string;
};

/** Plays a collection by fetching its tracklist on demand. */
export function CardPlayButton({ kind, id, label, className }: CardPlayButtonProps) {
  const [loading, setLoading] = useState(false);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const contextLabel = usePlayerStore((state) => state.contextLabel);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const toggle = usePlayerStore((state) => state.toggle);
  const isContext = contextLabel === label && currentTrack !== null;
  const active = isContext && isPlaying;

  const onClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (isContext) {
      toggle();
      return;
    }
    setLoading(true);
    try {
      await playCollection(kind, id, label);
    } catch (error) {
      toast(error instanceof ApiClientError ? error.message : "Could not start that collection", {
        tone: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={(event) => void onClick(event)}
      aria-label={`Play ${label}`}
      className={classNames(
        "grid h-11 w-11 place-items-center rounded-full bg-ink text-canvas shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-105",
        className,
      )}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-canvas/40 border-t-base" />
      ) : active ? (
        <PauseIcon size={17} />
      ) : (
        <PlayIcon size={17} className="translate-x-[1px]" />
      )}
    </button>
  );
}
