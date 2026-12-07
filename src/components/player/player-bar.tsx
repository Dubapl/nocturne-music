"use client";

import Link from "next/link";
import { Cover } from "@/components/ui/cover";
import { ChevronUpIcon, QueueIcon } from "@/components/ui/icons";
import { AddToPlaylist } from "@/components/music/add-to-playlist";
import { LikeButton } from "@/components/music/like-button";
import { TransportControls, VolumeControl } from "@/components/player/controls";
import { SeekBar } from "@/components/player/seek-bar";
import { formatDuration } from "@/lib/format";
import { usePlayerStore } from "@/store/player";
import { useUiStore } from "@/store/ui";

export function PlayerBar() {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isLoading = usePlayerStore((state) => state.isLoading);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const setQueueOpen = useUiStore((state) => state.setQueueOpen);
  const queueOpen = useUiStore((state) => state.queueOpen);
  const setNowPlayingOpen = useUiStore((state) => state.setNowPlayingOpen);

  if (!currentTrack) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[64px] z-40 hidden px-4 pb-3 lg:bottom-0 lg:block">
        <div className="glass pointer-events-auto mx-auto flex max-w-[1400px] items-center justify-between rounded-2xl px-5 py-3">
          <p className="text-xs text-faint">
            Nothing playing — press <span className="rounded border border-line px-1.5 py-0.5 text-ink">Space</span> or pick a
            track to begin.
          </p>
          <p className="text-[11px] text-faint">Midnight Calm · lossless-inspired ambience</p>
        </div>
      </div>
    );
  }

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed inset-x-0 bottom-[62px] z-40 px-2 pb-1 lg:bottom-0 lg:px-4 lg:pb-4">
      <div className="glass-strong mx-auto w-full max-w-[1500px] overflow-hidden rounded-2xl shadow-[var(--shadow-float)]">
        {/* Mobile slim progress */}
        <div className="relative h-[3px] w-full bg-[var(--line)] lg:hidden">
          <div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex items-center gap-4 px-3 py-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,520px)_minmax(0,1fr)] lg:items-center lg:gap-6 lg:px-5 lg:py-3">
          {/* Track */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setNowPlayingOpen(true)}
              className="group relative shrink-0"
              aria-label="Open now playing"
            >
              <Cover
                seed={currentTrack.album?.coverSeed ?? currentTrack.id}
                gradient={currentTrack.album?.coverGradient}
                accent={currentTrack.album?.accent ?? currentTrack.artist.accent}
                coverKey={currentTrack.album?.coverKey}
                className="h-11 w-11 lg:h-14 lg:w-14"
                rounded="rounded-lg"
              />
              <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <ChevronUpIcon size={18} className="text-white" />
              </span>
              {isLoading && (
                <span className="absolute inset-x-1 bottom-1 h-0.5 overflow-hidden rounded-full bg-black/40">
                  <span className="block h-full w-1/2 animate-pulse rounded-full bg-white/90" />
                </span>
              )}
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setNowPlayingOpen(true)}
                className="block max-w-[190px] truncate text-left text-[13px] font-medium text-ink hover:underline lg:max-w-[240px] lg:text-sm"
              >
                {currentTrack.title}
              </button>
              <Link
                href={`/artist/${currentTrack.artist.id}`}
                className="block max-w-[190px] truncate text-[11px] text-muted hover:text-ink lg:max-w-[240px] lg:text-xs"
              >
                {currentTrack.artist.name}
              </Link>
            </div>
            <div className="ml-1 hidden items-center gap-3 sm:flex">
              <LikeButton trackId={currentTrack.id} initialLiked={currentTrack.liked} title={currentTrack.title} />
              <AddToPlaylist trackId={currentTrack.id} trackTitle={currentTrack.title} />
            </div>
          </div>

          {/* Desktop transport + seek */}
          <div className="hidden flex-col items-center gap-0.5 lg:flex">
            <TransportControls />
            <div className="w-full">
              <SeekBar toneSeed={currentTrack.toneSeed} bars={88} />
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center justify-end gap-1.5">
            <span className="mr-1 hidden text-[11px] tabular-nums text-faint lg:inline">
              {formatDuration(currentTime)} / {formatDuration(duration || currentTrack.durationSec)}
            </span>
            <button
              type="button"
              onClick={() => setNowPlayingOpen(true)}
              aria-label="Expand now playing"
              className="rounded-full p-2 text-faint transition-colors hover:text-ink lg:hidden"
            >
              <ChevronUpIcon size={18} />
            </button>
            <button
              type="button"
              onClick={() => setQueueOpen(!queueOpen)}
              aria-label="Queue and up next"
              aria-pressed={queueOpen}
              className={`rounded-full p-2 transition-colors ${queueOpen ? "text-sage" : "text-faint hover:text-ink"}`}
            >
              <QueueIcon size={18} />
            </button>
            <div className="lg:flex lg:items-center lg:gap-3">
              <VolumeControl className="hidden lg:flex" />
            </div>
            <button
              type="button"
              onClick={() => setNowPlayingOpen(true)}
              className="hidden rounded-full border border-line px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-ink lg:inline-flex"
            >
              Expand
            </button>
          </div>
        </div>

        {/* Mobile transport row */}
        <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-1.5 lg:hidden">
          <div className="min-w-0 flex-1">
            <div className="relative h-1 w-full rounded-full bg-[var(--line-strong)]">
              <div className="h-full rounded-full bg-ink" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <TransportControls size="sm" />
        </div>
      </div>
    </div>
  );
}
