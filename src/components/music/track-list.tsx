"use client";

import { TrackRow } from "@/components/music/track-row";
import { MusicIcon } from "@/components/ui/icons";
import type { TrackDTO } from "@/lib/types";

type Props = {
  tracks: TrackDTO[];
  contextLabel: string;
  showAlbum?: boolean;
  showCover?: boolean;
  showPlays?: boolean;
  showHeader?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
};

export function TrackList({
  tracks,
  contextLabel,
  showAlbum = true,
  showCover = true,
  showPlays = false,
  showHeader = true,
  emptyTitle = "Nothing here yet",
  emptyDescription = "Once you add music it will show up in this list.",
  emptyAction,
}: Props) {
  if (tracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.04] text-faint">
          <MusicIcon size={20} />
        </span>
        <p className="display mt-4 text-xl">{emptyTitle}</p>
        <p className="mt-1.5 max-w-sm text-sm text-muted">{emptyDescription}</p>
        {emptyAction && <div className="mt-5">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div>
      {showHeader && (
        <div className="mb-1 grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-2 pb-2 text-[10px] uppercase tracking-[0.18em] text-faint sm:grid-cols-[26px_minmax(0,1.6fr)_minmax(0,1fr)_auto] sm:px-3">
          <span className="text-center">#</span>
          <span>Title</span>
          <span className="hidden sm:block">Album</span>
          <span className="pr-1 text-right">Time</span>
        </div>
      )}
      <div className="space-y-0.5">
        {tracks.map((track, index) => (
          <TrackRow
            key={`${track.id}-${index}`}
            track={track}
            index={index}
            queue={tracks}
            contextLabel={contextLabel}
            showAlbum={showAlbum}
            showCover={showCover}
            showPlays={showPlays}
          />
        ))}
      </div>
    </div>
  );
}
