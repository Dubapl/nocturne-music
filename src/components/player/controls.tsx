"use client";

import { MuteIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, RepeatIcon, RepeatOneIcon, ShuffleIcon, VolumeIcon } from "@/components/ui/icons";
import { classNames } from "@/lib/format";
import { usePlayerStore } from "@/store/player";

export function TransportControls({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const toggle = usePlayerStore((state) => state.toggle);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const shuffle = usePlayerStore((state) => state.shuffle);
  const repeat = usePlayerStore((state) => state.repeat);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat);

  const big = size === "lg";
  const small = size === "sm";
  const mainButton = big ? "h-16 w-16" : small ? "h-9 w-9" : "h-11 w-11";
  const mainIcon = big ? 24 : small ? 15 : 18;

  return (
    <div className={classNames("flex items-center", big ? "gap-5" : "gap-2 sm:gap-4")}>
      <button
        type="button"
        onClick={toggleShuffle}
        aria-label="Toggle shuffle"
        aria-pressed={shuffle}
        className={classNames(
          "rounded-full p-1.5 transition-colors",
          shuffle ? "text-sage" : "text-faint hover:text-ink",
        )}
      >
        <ShuffleIcon size={big ? 20 : 16} />
      </button>

      <button
        type="button"
        onClick={previous}
        aria-label="Previous track"
        className="rounded-full p-1.5 text-muted transition-colors hover:text-ink"
      >
        <PrevIcon size={big ? 24 : 18} />
      </button>

      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? "Pause" : "Play"}
        className={classNames(
          "grid place-items-center rounded-full bg-ink text-canvas shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition-transform hover:scale-105 active:scale-95",
          mainButton,
        )}
      >
        {isPlaying ? <PauseIcon size={mainIcon} /> : <PlayIcon size={mainIcon} className="translate-x-[1px]" />}
      </button>

      <button
        type="button"
        onClick={() => next()}
        aria-label="Next track"
        className="rounded-full p-1.5 text-muted transition-colors hover:text-ink"
      >
        <NextIcon size={big ? 24 : 18} />
      </button>

      <button
        type="button"
        onClick={cycleRepeat}
        aria-label={`Repeat ${repeat}`}
        aria-pressed={repeat !== "off"}
        className={classNames(
          "rounded-full p-1.5 transition-colors",
          repeat !== "off" ? "text-sage" : "text-faint hover:text-ink",
        )}
      >
        {repeat === "one" ? <RepeatOneIcon size={big ? 20 : 16} /> : <RepeatIcon size={big ? 20 : 16} />}
      </button>
    </div>
  );
}

export function VolumeControl({ className }: { className?: string }) {
  const volume = usePlayerStore((state) => state.volume);
  const muted = usePlayerStore((state) => state.muted);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const toggleMute = usePlayerStore((state) => state.toggleMute);
  const effective = muted ? 0 : volume;

  return (
    <div className={classNames("group flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        className="rounded-full p-1.5 text-faint transition-colors hover:text-ink"
      >
        {muted || volume === 0 ? <MuteIcon size={17} /> : <VolumeIcon size={17} />}
      </button>
      <div className="relative w-16 sm:w-24">
        <div className="pointer-events-none absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 rounded-full bg-[var(--line-strong)]" />
        <div
          className="pointer-events-none absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-ink"
          style={{ width: `${effective * 100}%` }}
        />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={effective}
          aria-label="Volume"
          onChange={(event) => setVolume(Number(event.target.value))}
          className="seek relative z-10 h-4 w-full opacity-0 group-hover:opacity-100"
        />
      </div>
    </div>
  );
}
