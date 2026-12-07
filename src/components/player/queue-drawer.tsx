"use client";

import { useEffect } from "react";
import { Cover } from "@/components/ui/cover";
import { PlayIcon, TrashIcon, WaveIcon, XIcon } from "@/components/ui/icons";
import { formatDuration } from "@/lib/format";
import { usePlayerStore } from "@/store/player";
import { useUiStore } from "@/store/ui";

export function QueueDrawer() {
  const open = useUiStore((state) => state.queueOpen);
  const setOpen = useUiStore((state) => state.setQueueOpen);
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const contextLabel = usePlayerStore((state) => state.contextLabel);
  const jumpTo = usePlayerStore((state) => state.jumpTo);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const clearQueue = usePlayerStore((state) => state.clearQueue);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const upNext = queue.map((track, index) => ({ track, index })).filter(({ index }) => index > currentIndex);

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close queue"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />
      <aside className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-[400px] flex-col border-l border-line bg-[var(--surface-glass-strong)] backdrop-blur-2xl">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="eyebrow">Queue</p>
            <h2 className="display text-xl">Up next</h2>
            {contextLabel && <p className="mt-0.5 text-[11px] text-faint">Playing from {contextLabel}</p>}
          </div>
          <div className="flex items-center gap-1">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={clearQueue}
                className="rounded-full p-2 text-faint transition-colors hover:text-rose"
                aria-label="Clear queue"
              >
                <TrashIcon size={17} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-2 text-muted transition-colors hover:text-ink"
              aria-label="Close"
            >
              <XIcon size={18} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {currentTrack && (
            <section className="mb-4">
              <p className="px-2 pb-2 text-[10px] uppercase tracking-[0.2em] text-faint">Now playing</p>
              <div className="flex items-center gap-3 rounded-xl border border-line bg-white/[0.04] p-2">
                <Cover
                  seed={currentTrack.album?.coverSeed ?? currentTrack.id}
                  gradient={currentTrack.album?.coverGradient}
                  accent={currentTrack.album?.accent ?? currentTrack.artist.accent}
                  coverKey={currentTrack.album?.coverKey}
                  className="h-11 w-11"
                  rounded="rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{currentTrack.title}</p>
                  <p className="truncate text-[11px] text-muted">{currentTrack.artist.name}</p>
                </div>
                <div className={`flex items-end gap-[2px] pr-1 ${isPlaying ? "" : "eq-paused"}`} aria-hidden>
                  {[0, 1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      className="eq-bar w-[2px] rounded-full bg-sage"
                      style={{ height: 14, animationDelay: `${bar * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {queue.length === 0 && (
            <div className="grid place-items-center px-4 py-16 text-center">
              <WaveIcon size={28} className="text-faint" />
              <p className="mt-3 text-sm text-muted">Your queue is empty.</p>
              <p className="mt-1 text-xs text-faint">Play a playlist or add a track from any list.</p>
            </div>
          )}

          {upNext.length > 0 && (
            <section>
              <p className="px-2 pb-2 text-[10px] uppercase tracking-[0.2em] text-faint">
                Next up · {upNext.length} {upNext.length === 1 ? "track" : "tracks"}
              </p>
              <ul className="space-y-0.5">
                {upNext.map(({ track, index }) => (
                  <li key={`${track.id}-${index}`} className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
                    <button
                      type="button"
                      onClick={() => jumpTo(index)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="w-4 text-center text-[11px] tabular-nums text-faint group-hover:hidden">
                        {index + 1}
                      </span>
                      <span className="hidden w-4 place-items-center text-ink group-hover:grid">
                        <PlayIcon size={11} />
                      </span>
                      <Cover
                        seed={track.album?.coverSeed ?? track.id}
                        gradient={track.album?.coverGradient}
                        accent={track.album?.accent ?? track.artist.accent}
                        coverKey={track.album?.coverKey}
                        className="h-10 w-10"
                        rounded="rounded-md"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-ink">{track.title}</span>
                        <span className="block truncate text-[11px] text-faint">{track.artist.name}</span>
                      </span>
                    </button>
                    <span className="text-[11px] tabular-nums text-faint">{formatDuration(track.durationSec)}</span>
                    <button
                      type="button"
                      onClick={() => removeFromQueue(index)}
                      aria-label={`Remove ${track.title} from queue`}
                      className="rounded-full p-1 text-faint opacity-0 transition-opacity hover:text-rose group-hover:opacity-100"
                    >
                      <XIcon size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {queue.length > 0 && upNext.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-faint">
              That is the end of the queue. Repeat, shuffle, or add more music.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
