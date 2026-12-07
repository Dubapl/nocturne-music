"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CardPlayButton } from "@/components/music/play-button";
import { Cover } from "@/components/ui/cover";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";
import { classNames, formatCount, formatLongDuration, initials } from "@/lib/format";
import type { AlbumDTO, ArtistDTO, PlaylistDTO, TrackDTO } from "@/lib/types";
import { usePlayerStore } from "@/store/player";

export function Shelf({
  title,
  eyebrow,
  description,
  href,
  hrefLabel = "See all",
  children,
  className,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={classNames("min-w-0", className)}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h2 className="display text-2xl leading-tight sm:text-[26px]">{title}</h2>
          {description && <p className="mt-1 max-w-xl text-[13px] text-muted">{description}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            {hrefLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function HorizontalScroll({ children }: { children: ReactNode }) {
  return (
    <div className="hide-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
      {children}
    </div>
  );
}

export function AlbumCard({ album }: { album: AlbumDTO }) {
  return (
    <Link
      href={`/album/${album.id}`}
      className="card card-hover group relative w-[164px] shrink-0 snap-start overflow-hidden rounded-2xl p-2.5 sm:w-[182px]"
    >
      <div className="relative">
        <Cover
          seed={album.coverSeed}
          gradient={album.coverGradient}
          accent={album.accent}
          coverKey={album.coverKey}
          className="aspect-square w-full"
          rounded="rounded-xl"
          label={`${album.title} cover`}
        />
        <CardPlayButton
          kind="album"
          id={album.id}
          label={album.title}
          className="absolute bottom-2 right-2 translate-y-1 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100"
        />
      </div>
      <div className="mt-3 px-0.5 pb-1">
        <p className="truncate text-[13px] font-medium text-ink">{album.title}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted">{album.artist.name}</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">
          {album.kind} · {album.releaseDate.slice(0, 4)}
        </p>
      </div>
    </Link>
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistDTO }) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="card card-hover group relative w-[164px] shrink-0 snap-start overflow-hidden rounded-2xl p-2.5 sm:w-[182px]"
    >
      <div className="relative">
        <Cover
          seed={playlist.coverSeed}
          accent={playlist.accent}
          className="aspect-square w-full"
          rounded="rounded-xl"
          label={`${playlist.name} cover`}
        />
        <CardPlayButton
          kind="playlist"
          id={playlist.id}
          label={playlist.name}
          className="absolute bottom-2 right-2 translate-y-1 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100"
        />
      </div>
      <div className="mt-3 px-0.5 pb-1">
        <p className="truncate text-[13px] font-medium text-ink">{playlist.name}</p>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">
          {playlist.description || `${playlist.trackCount} tracks`}
        </p>
        <p className="mt-1.5 text-[10px] uppercase tracking-[0.1em] text-faint">
          {playlist.editorial ? "Nocturne edit" : playlist.ownerName ?? "Playlist"} · {playlist.trackCount} tracks
        </p>
      </div>
    </Link>
  );
}

export function TrackCard({ track, queue, label }: { track: TrackDTO; queue: TrackDTO[]; label: string }) {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const playQueue = usePlayerStore((state) => state.playQueue);
  const toggle = usePlayerStore((state) => state.toggle);
  const active = currentTrack?.id === track.id && isPlaying;

  const onClick = () => {
    if (currentTrack?.id === track.id) {
      toggle();
      return;
    }
    const index = queue.findIndex((item) => item.id === track.id);
    playQueue(queue, index >= 0 ? index : 0, label);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-[150px] shrink-0 snap-start text-left sm:w-[166px]"
    >
      <div className="relative overflow-hidden rounded-xl border border-line bg-surface">
        <Cover
          seed={track.album?.coverSeed ?? track.id}
          gradient={track.album?.coverGradient}
          accent={track.album?.accent ?? track.artist.accent}
          coverKey={track.album?.coverKey}
          className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]"
          rounded="rounded-xl"
        />
        <span className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-ink text-canvas opacity-0 shadow-lg transition-all group-hover:opacity-100">
          {active ? <PauseIcon size={15} /> : <PlayIcon size={15} className="translate-x-[1px]" />}
        </span>
      </div>
      <p className="mt-2.5 truncate text-[13px] text-ink">{track.title}</p>
      <p className="truncate text-[11px] text-muted">{track.artist.name}</p>
    </button>
  );
}

export function ArtistCard({ artist }: { artist: ArtistDTO }) {
  const gradient = {
    sage: "linear-gradient(150deg,#9CC4AE,#2C3B34)",
    amber: "linear-gradient(150deg,#E3B37A,#3A2C1D)",
    indigo: "linear-gradient(150deg,#9AA6F2,#232A47)",
    rose: "linear-gradient(150deg,#D89AA6,#382530)",
  }[artist.accent] ?? "linear-gradient(150deg,#9CC4AE,#2C3B34)";

  return (
    <Link
      href={`/artist/${artist.id}`}
      className="group flex w-[136px] shrink-0 snap-start flex-col items-center text-center"
    >
      <div
        className="relative grid h-[122px] w-[122px] place-items-center rounded-full border border-line shadow-[var(--shadow-card)] transition-transform duration-300 group-hover:-translate-y-1"
        style={{ background: gradient }}
      >
        <span className="display text-3xl text-black/60">{initials(artist.name)}</span>
        <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/10" />
      </div>
      <p className="mt-3 truncate text-[13px] font-medium text-ink">{artist.name}</p>
      <p className="text-[10px] uppercase tracking-[0.1em] text-faint">
        {formatCount(artist.monthlyListeners)} listeners
      </p>
    </Link>
  );
}

export function CollectionMeta({
  tracks,
  owner,
}: {
  tracks: TrackDTO[];
  owner?: string | null;
}) {
  const duration = tracks.reduce((total, track) => total + track.durationSec, 0);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
      {owner && <span className="text-ink">{owner}</span>}
      <span>·</span>
      <span>{tracks.length} tracks</span>
      <span>·</span>
      <span>{formatLongDuration(duration)}</span>
    </p>
  );
}
