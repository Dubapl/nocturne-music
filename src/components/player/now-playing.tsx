"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { AddToPlaylist } from "@/components/music/add-to-playlist";
import { LikeButton } from "@/components/music/like-button";
import { TransportControls, VolumeControl } from "@/components/player/controls";
import { SeekBar } from "@/components/player/seek-bar";
import { Cover } from "@/components/ui/cover";
import { ChevronDownIcon, MicIcon, PlusIcon, QueueIcon } from "@/components/ui/icons";
import { formatCount, formatDuration } from "@/lib/format";
import { usePlayerStore } from "@/store/player";
import { useUiStore } from "@/store/ui";

type LyricLine = { time: number; text: string };

function parseLyrics(raw: string | null): LyricLine[] {
  if (!raw) return [];
  const lines: LyricLine[] = [];
  for (const line of raw.split("\n")) {
    const match = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s?(.*)$/.exec(line.trim());
    if (!match) continue;
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    const fraction = Number((match[3] ?? "0").padEnd(3, "0").slice(0, 3)) / 1000;
    lines.push({ time: minutes * 60 + seconds + fraction, text: match[4] ?? "" });
  }
  return lines;
}

export function NowPlayingOverlay() {
  const open = useUiStore((state) => state.nowPlayingOpen);
  const setOpen = useUiStore((state) => state.setNowPlayingOpen);
  const setQueueOpen = useUiStore((state) => state.setQueueOpen);
  const track = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const contextLabel = usePlayerStore((state) => state.contextLabel);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const lyrics = useMemo(() => parseLyrics(track?.lyrics ?? null), [track?.lyrics]);
  const activeIndex = useMemo(() => {
    let index = -1;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (lyrics[i].time <= currentTime + 0.2) index = i;
      else break;
    }
    return index;
  }, [lyrics, currentTime]);
  const lineRefs = useRef<Array<HTMLParagraphElement | null>>([]);

  useEffect(() => {
    if (!open) return;
    const element = lineRefs.current[activeIndex];
    if (element) element.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!open || !track) return null;

  const accent = track.album?.accent ?? track.artist.accent;

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-canvas/95 backdrop-blur-2xl">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(70% 60% at 20% 0%, var(--accent-soft), transparent 60%), radial-gradient(50% 50% at 90% 20%, rgba(154,166,242,0.12), transparent 70%)",
        }}
      />
      <div className="relative mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 pb-12 pt-4 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-2 text-xs text-muted transition-colors hover:text-ink"
          >
            <ChevronDownIcon size={16} /> Close
          </button>
          <div className="text-center">
            <p className="eyebrow">Now playing</p>
            <p className="mt-1 max-w-[240px] truncate text-xs text-muted sm:max-w-sm">
              {contextLabel ? `From ${contextLabel}` : "Your listening session"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setQueueOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-2 text-xs text-muted transition-colors hover:text-ink"
          >
            <QueueIcon size={16} /> Queue
          </button>
        </header>

        <div className="mt-6 grid flex-1 items-start gap-8 lg:mt-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-14">
          <section className="rise-in">
            <div className="relative">
              <div className="ambient-orb absolute -inset-8 -z-10" aria-hidden />
              <Cover
                seed={track.album?.coverSeed ?? track.id}
                gradient={track.album?.coverGradient}
                accent={accent}
                coverKey={track.album?.coverKey}
                className="aspect-square w-full shadow-[0_40px_120px_rgba(0,0,0,0.55)]"
                rounded="rounded-3xl"
                label={`${track.title} cover art`}
              />
            </div>

            <div className="mt-6 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="display text-3xl leading-tight sm:text-4xl">{track.title}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  <Link href={`/artist/${track.artist.id}`} className="hover:text-ink hover:underline">
                    {track.artist.name}
                  </Link>
                  {track.album && (
                    <>
                      <span className="text-faint">·</span>
                      <Link href={`/album/${track.album.id}`} className="truncate hover:text-ink hover:underline">
                        {track.album.title}
                      </Link>
                    </>
                  )}
                </div>
                <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                  {track.genre} · {track.mood} · {formatCount(track.plays)} plays
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 pt-1">
                <LikeButton trackId={track.id} initialLiked={track.liked} title={track.title} size={20} />
                <AddToPlaylist trackId={track.id} trackTitle={track.title} />
                <button
                  type="button"
                  onClick={() => addToQueue({ ...track })}
                  aria-label="Add to queue"
                  className="rounded-full border border-line p-2 text-muted transition-colors hover:text-ink"
                >
                  <PlusIcon size={16} />
                </button>
              </div>
            </div>

            <div className="mt-5">
              <SeekBar toneSeed={track.toneSeed} bars={64} />
            </div>

            <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
              <TransportControls size="lg" />
              <VolumeControl />
            </div>
          </section>

          <section className="rise-in flex h-full min-h-[420px] flex-col overflow-hidden rounded-3xl border border-line bg-white/[0.02]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2 text-sm text-muted">
                <MicIcon size={16} />
                <span>Lyrics</span>
              </div>
              <div className={`flex items-end gap-[3px] ${isPlaying ? "" : "eq-paused"}`} aria-hidden>
                {Array.from({ length: 22 }).map((_, index) => (
                  <span
                    key={index}
                    className="eq-bar w-[3px] rounded-full"
                    style={{
                      height: `${8 + ((index * 7) % 22)}px`,
                      animationDelay: `${(index % 7) * 90}ms`,
                      animationDuration: `${900 + (index % 5) * 120}ms`,
                      backgroundColor: "var(--accent)",
                      opacity: 0.75,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
              {lyrics.length > 0 ? (
                <div className="space-y-4 pb-24">
                  {lyrics.map((line, index) => {
                    const active = index === activeIndex;
                    return (
                      <p
                        key={`${line.time}-${index}`}
                        ref={(element) => {
                          lineRefs.current[index] = element;
                        }}
                        className={`display text-xl leading-snug transition-all duration-500 sm:text-2xl ${
                          active
                            ? "text-ink opacity-100"
                            : index < activeIndex
                              ? "text-muted/60 opacity-70"
                              : "text-muted/70"
                        }`}
                      >
                        {line.text || "·"}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                  <div
                    className="grid h-20 w-20 place-items-center rounded-full border border-line"
                    style={{ background: "radial-gradient(circle at 30% 30%, var(--accent-soft), transparent)" }}
                  >
                    <span className="flex items-end gap-1">
                      {[0, 1, 2, 3, 4].map((bar) => (
                        <span
                          key={bar}
                          className={`w-1 rounded-full ${isPlaying ? "eq-bar" : ""}`}
                          style={{
                            height: `${10 + bar * 4}px`,
                            backgroundColor: "var(--accent)",
                            animationDelay: `${bar * 110}ms`,
                          }}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="display mt-5 text-2xl">Instrumental</p>
                  <p className="mt-2 max-w-xs text-sm text-muted">
                    No lyrics for this track. Let the pads do the talking — press Space to drift.
                  </p>
                  <p className="mt-6 text-[11px] uppercase tracking-[0.18em] text-faint">
                    {formatDuration(currentTime)} · {track.mood}
                  </p>
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[10px] uppercase tracking-[0.16em] text-faint">
              <span>Space play · ← → seek · M mute</span>
              <span className="hidden sm:inline">S shuffle · R repeat · Q queue</span>
            </footer>
          </section>
        </div>
      </div>
    </div>
  );
}
