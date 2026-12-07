"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AddToPlaylist } from "@/components/music/add-to-playlist";
import { LikeButton } from "@/components/music/like-button";
import { Cover } from "@/components/ui/cover";
import { ChevronDownIcon, ChevronUpIcon, MoreIcon, PauseIcon, PlayIcon, TrashIcon } from "@/components/ui/icons";
import { classNames, formatCount, formatDuration } from "@/lib/format";
import type { TrackDTO } from "@/lib/types";
import { usePlayerStore } from "@/store/player";

export type TrackRowProps = {
  track: TrackDTO;
  index: number;
  queue: TrackDTO[];
  contextLabel: string;
  showAlbum?: boolean;
  showCover?: boolean;
  showPlays?: boolean;
  allowRemove?: boolean;
  onRemove?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
};

export function TrackRow({
  track,
  index,
  queue,
  contextLabel,
  showAlbum = true,
  showCover = true,
  showPlays = false,
  allowRemove = false,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}: TrackRowProps) {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playQueue = usePlayerStore((state) => state.playQueue);
  const toggle = usePlayerStore((state) => state.toggle);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const playNext = usePlayerStore((state) => state.playNext);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCurrent = currentTrack?.id === track.id;
  const active = isCurrent && isPlaying;

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const play = () => {
    if (isCurrent) {
      toggle();
      return;
    }
    playQueue(queue, index, contextLabel);
  };

  return (
    <div
      className={classNames(
        "group relative grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-2 transition-colors sm:grid-cols-[26px_minmax(0,1.6fr)_minmax(0,1fr)_auto] sm:px-3",
        isCurrent ? "bg-white/[0.055]" : "hover:bg-white/[0.035]",
      )}
    >
      <button
        type="button"
        onClick={play}
        aria-label={`${active ? "Pause" : "Play"} ${track.title}`}
        className="grid h-6 w-6 place-items-center text-[11px] tabular-nums text-faint"
      >
        <span className={active ? "hidden" : "block group-hover:hidden"}>{index + 1}</span>
        <span className="hidden group-hover:block">
          {active ? <PauseIcon size={12} className="text-ink" /> : <PlayIcon size={12} className="text-ink" />}
        </span>
        {active && (
          <span className="flex items-end gap-[2px] group-hover:hidden" aria-hidden>
            {[0, 1, 2].map((bar) => (
              <span
                key={bar}
                className="eq-bar w-[2px] rounded-full"
                style={{ height: 10, animationDelay: `${bar * 140}ms`, backgroundColor: "var(--accent)" }}
              />
            ))}
          </span>
        )}
      </button>

      <button type="button" onClick={play} className="flex min-w-0 items-center gap-3 text-left">
        {showCover && (
          <Cover
            seed={track.album?.coverSeed ?? track.id}
            gradient={track.album?.coverGradient}
            accent={track.album?.accent ?? track.artist.accent}
            coverKey={track.album?.coverKey}
            className="hidden h-10 w-10 shrink-0 sm:block"
            rounded="rounded-md"
            overlay={false}
          />
        )}
        <span className="min-w-0">
          <span className={classNames("block truncate text-[13px] sm:text-sm", isCurrent ? "text-sage" : "text-ink")}>
            {track.title}
            {track.explicit && (
              <span className="ml-2 rounded bg-white/10 px-1 py-[1px] align-middle text-[8px] uppercase tracking-wide text-muted">
                E
              </span>
            )}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted sm:text-xs">
            <Link
              href={`/artist/${track.artist.id}`}
              onClick={(event) => event.stopPropagation()}
              className="truncate hover:text-ink hover:underline"
            >
              {track.artist.name}
            </Link>
            {showCover && track.album && (
              <>
                <span className="text-faint sm:hidden">·</span>
                <span className="truncate text-faint sm:hidden">{track.album.title}</span>
              </>
            )}
          </span>
        </span>
      </button>

      {showAlbum && (
        <Link
          href={track.album ? `/album/${track.album.id}` : `/artist/${track.artist.id}`}
          className="hidden truncate text-[12px] text-muted transition-colors hover:text-ink hover:underline sm:block"
        >
          {track.album?.title ?? "Single"}
        </Link>
      )}

      <div className="flex items-center justify-end gap-1 sm:gap-2">
        {showPlays && (
          <span className="hidden w-14 text-right text-[11px] tabular-nums text-faint xl:block">
            {formatCount(track.plays)}
          </span>
        )}
        <div className="hidden items-center gap-1.5 group-hover:flex sm:flex">
          <LikeButton trackId={track.id} initialLiked={track.liked} title={track.title} size={15} />
          <AddToPlaylist trackId={track.id} trackTitle={track.title} />
        </div>
        <span className="w-9 text-right text-[11px] tabular-nums text-faint">
          {formatDuration(track.durationSec)}
        </span>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={`More options for ${track.title}`}
            aria-expanded={menuOpen}
            className="rounded-full p-1 text-faint transition-colors hover:text-ink"
          >
            <MoreIcon size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden rounded-xl glass-strong py-1 text-left shadow-[var(--shadow-float)]">
              <button
                type="button"
                onClick={() => {
                  playNext(track);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-ink hover:bg-white/5"
              >
                <PlayIcon size={12} /> Play next
              </button>
              <button
                type="button"
                onClick={() => {
                  addToQueue(track);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-ink hover:bg-white/5"
              >
                <ChevronDownIcon size={13} /> Add to queue
              </button>
              <Link
                href={`/artist/${track.artist.id}`}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-ink hover:bg-white/5"
              >
                Go to artist
              </Link>
              {track.album && (
                <Link
                  href={`/album/${track.album.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-[12px] text-ink hover:bg-white/5"
                >
                  Go to album
                </Link>
              )}
              {allowRemove && onRemove && (
                <button
                  type="button"
                  onClick={() => {
                    onRemove();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 border-t border-line px-3 py-2 text-[12px] text-rose hover:bg-white/5"
                >
                  <TrashIcon size={13} /> Remove from playlist
                </button>
              )}
              {allowRemove && (onMoveUp || onMoveDown) && (
                <div className="flex items-center gap-1 border-t border-line px-2 py-1.5">
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => {
                      onMoveUp?.();
                      setMenuOpen(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted hover:bg-white/5 disabled:opacity-30"
                  >
                    <ChevronUpIcon size={12} /> Up
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={() => {
                      onMoveDown?.();
                      setMenuOpen(false);
                    }}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted hover:bg-white/5 disabled:opacity-30"
                  >
                    <ChevronDownIcon size={12} /> Down
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
