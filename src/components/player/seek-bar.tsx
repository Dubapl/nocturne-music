"use client";

import { useMemo, useRef } from "react";
import { formatDuration } from "@/lib/format";
import { waveformPeaks } from "@/lib/waveform";
import { usePlayerStore } from "@/store/player";

type Props = {
  toneSeed: number;
  bars?: number;
  compact?: boolean;
  showTimes?: boolean;
  className?: string;
};

/** Waveform progress bar — click, drag, or keyboard to scrub. */
export function SeekBar({ toneSeed, bars = 72, compact = false, showTimes = true, className }: Props) {
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const seek = usePlayerStore((state) => state.seek);
  const draggingRef = useRef(false);
  const peaks = useMemo(() => waveformPeaks(toneSeed, bars), [toneSeed, bars]);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const seekFromEvent = (clientX: number, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    seek(ratio * (duration || 0));
  };

  return (
    <div className={className}>
      <div
        role="slider"
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        tabIndex={0}
        className="group relative flex h-9 w-full cursor-pointer items-center gap-[2px] outline-none"
        onPointerDown={(event) => {
          draggingRef.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          seekFromEvent(event.clientX, event.currentTarget);
        }}
        onPointerMove={(event) => {
          if (!draggingRef.current) return;
          seekFromEvent(event.clientX, event.currentTarget);
        }}
        onPointerUp={(event) => {
          draggingRef.current = false;
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") seek(currentTime + 5);
          if (event.key === "ArrowLeft") seek(currentTime - 5);
        }}
      >
        {peaks.map((peak, index) => {
          const played = index / peaks.length <= progress;
          return (
            <span
              key={index}
              className="flex-1 rounded-full transition-[background-color,opacity] duration-150"
              style={{
                height: `${Math.max(compact ? 3 : 5, peak * (compact ? 12 : 22))}px`,
                backgroundColor: played ? "var(--text-strong)" : "var(--line-strong)",
                opacity: played ? 0.95 : 0.75,
              }}
            />
          );
        })}
        <span
          className="pointer-events-none absolute top-1/2 h-[3px] w-[3px] -translate-y-1/2 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
          style={{ left: `${progress * 100}%`, backgroundColor: "var(--accent)" }}
        />
      </div>
      {showTimes && (
        <div className="flex justify-between text-[11px] tabular-nums text-faint">
          <span>{formatDuration(currentTime)}</span>
          <span>{duration > 0 ? `-${formatDuration(Math.max(0, duration - currentTime))}` : formatDuration(0)}</span>
        </div>
      )}
    </div>
  );
}
