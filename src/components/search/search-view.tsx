"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlbumCard, ArtistCard, HorizontalScroll, PlaylistCard, TrackCard } from "@/components/music/cards";
import { CardPlayButton } from "@/components/music/play-button";
import { TrackList } from "@/components/music/track-list";
import { Cover } from "@/components/ui/cover";
import { PlayIcon, SearchIcon, SparkleIcon, XIcon } from "@/components/ui/icons";
import { api } from "@/lib/client/api";
import { classNames, formatCount } from "@/lib/format";
import type { GenreCard, SearchPayload, TrackDTO } from "@/lib/types";
import { usePlayerStore } from "@/store/player";
import { ShelfSkeleton } from "@/components/ui/skeleton";

type Props = {
  initialQuery: string;
  initialResults: SearchPayload;
  genres: GenreCard[];
  genreName?: string;
  genreTracks?: TrackDTO[];
};

export function SearchView({ initialQuery, initialResults, genres, genreName, genreTracks = [] }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchPayload | null>(initialQuery ? initialResults : null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const playTrack = usePlayerStore((state) => state.playTrack);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === initialQuery.trim()) {
      setResults(trimmed ? initialResults : null);
      return;
    }
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      if (typeof window !== "undefined") window.history.replaceState(null, "", "/search");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const data = await api<SearchPayload>(`/api/search?q=${encodeURIComponent(trimmed)}&limit=12`, {
          signal: controller.signal,
        });
        setResults(data);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `/search?q=${encodeURIComponent(trimmed)}`);
        }
      } catch {
        /* aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query, initialQuery, initialResults]);

  const topResult = results?.tracks[0];
  const hasResults =
    results &&
    (results.tracks.length > 0 ||
      results.artists.length > 0 ||
      results.albums.length > 0 ||
      results.playlists.length > 0);

  return (
    <div className="mx-auto w-full max-w-[1440px] py-4 lg:py-6">
      <header>
        <p className="eyebrow">Search &amp; browse</p>
        <h1 className="display mt-2 text-[clamp(1.9rem,3.6vw,2.8rem)]">What are we listening to?</h1>
        <div className="relative mt-4 max-w-2xl">
          <SearchIcon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tracks, artists, albums, playlists…"
            aria-label="Search the catalog"
            autoFocus
            className="h-12 w-full rounded-2xl border border-line bg-white/[0.04] pl-11 pr-12 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-line-strong"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-faint hover:text-ink"
            >
              <XIcon size={16} />
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-faint sm:block">
              /
            </kbd>
          )}
        </div>
      </header>

      {!query && genreName && genreTracks.length > 0 && (
        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="eyebrow">Browse</p>
              <h2 className="display mt-1 text-2xl">{genreName}</h2>
            </div>
            <Link href="/search" className="text-[11px] text-muted hover:text-ink">
              Clear filter
            </Link>
          </div>
          <TrackList tracks={genreTracks} contextLabel={genreName} showAlbum showPlays />
        </section>
      )}

      {!query && !genreName && (
        <div className="mt-8 space-y-10">
          <section>
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="eyebrow">Browse by mood</p>
                <h2 className="display mt-1 text-2xl">Rooms to wander into</h2>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {genres.map((genre) => (
                <Link
                  key={genre.slug}
                  href={`/search?genre=${genre.slug}`}
                  className="group relative min-h-[118px] overflow-hidden rounded-2xl border border-line p-4 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <span
                    className="absolute inset-0 bg-cover bg-center opacity-45 transition-transform duration-700 group-hover:scale-105"
                    style={{ backgroundImage: `url(${genre.image})` }}
                    aria-hidden
                  />
                  <span
                    className="absolute inset-0 bg-gradient-to-t from-[var(--surface-0)] via-[var(--surface-0)]/55 to-transparent"
                    aria-hidden
                  />
                  <span className="relative flex h-full flex-col justify-end">
                    <span className="text-[13px] font-medium text-ink">{genre.name}</span>
                    <span className="mt-0.5 text-[11px] text-muted">{genre.blurb}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="eyebrow">Everyone is playing</p>
                <h2 className="display mt-1 text-2xl">Trending tonight</h2>
              </div>
            </div>
            <HorizontalScroll>
              {initialResults.tracks.map((track) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  queue={initialResults.tracks}
                  label="Trending tonight"
                />
              ))}
            </HorizontalScroll>
          </section>

          <section>
            <h2 className="display mb-4 text-2xl">Editorial playlists</h2>
            <HorizontalScroll>
              {initialResults.playlists.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} />
              ))}
            </HorizontalScroll>
          </section>
        </div>
      )}

      {query && loading && (
        <div className="mt-8 space-y-4">
          <ShelfSkeleton count={4} />
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      )}

      {query && !loading && !hasResults && (
        <div className="mt-12 rounded-3xl border border-dashed border-line px-6 py-14 text-center">
          <SparkleIcon size={22} className="mx-auto text-faint" />
          <p className="display mt-3 text-2xl">No matches for “{query}”</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Try a shorter phrase, an artist name, a genre (ambient, jazz, neo-soul) or a mood like
            “sleepy”.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {["ambient", "neo-soul", "piano", "sleepy", "jazz"].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuery(suggestion)}
                className="rounded-full border border-line px-3 py-1.5 text-[11px] text-muted hover:text-ink"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {query && !loading && hasResults && results && (
        <div className="mt-8 space-y-10">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {topResult && (
              <section className="card card-hover relative overflow-hidden rounded-3xl p-5">
                <p className="eyebrow">Top result</p>
                <div className="mt-3 flex items-center gap-4">
                  <Cover
                    seed={topResult.album?.coverSeed ?? topResult.id}
                    gradient={topResult.album?.coverGradient}
                    accent={topResult.album?.accent ?? topResult.artist.accent}
                    coverKey={topResult.album?.coverKey}
                    className="h-24 w-24 shrink-0"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="display truncate text-2xl">{topResult.title}</p>
                    <p className="truncate text-[13px] text-muted">
                      {topResult.artist.name} · {topResult.genre}
                    </p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-faint">
                      {formatCount(topResult.plays)} plays · {topResult.mood}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        currentTrack?.id === topResult.id && isPlaying
                          ? usePlayerStore.getState().toggle()
                          : playTrack(topResult, results.tracks, `Search: ${query}`)
                      }
                      className="mt-3 inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[11px] font-medium text-canvas"
                    >
                      <PlayIcon size={12} /> {currentTrack?.id === topResult.id && isPlaying ? "Pause" : "Play"}
                    </button>
                  </div>
                </div>
              </section>
            )}
            {results.artists.length > 0 && (
              <section className="card rounded-3xl p-5">
                <p className="eyebrow">Artists</p>
                <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
                  {results.artists.slice(0, 3).map((artist) => (
                    <ArtistCard key={artist.id} artist={artist} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {results.tracks.length > 0 && (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <h2 className="display text-2xl">Tracks</h2>
                <span className="text-[11px] text-faint">{results.tracks.length} results</span>
              </div>
              <TrackList
                tracks={results.tracks}
                contextLabel={`Search: ${query}`}
                showAlbum
                showPlays
              />
            </section>
          )}

          {results.albums.length > 0 && (
            <section>
              <h2 className="display mb-3 text-2xl">Albums</h2>
              <HorizontalScroll>
                {results.albums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </HorizontalScroll>
            </section>
          )}

          {results.playlists.length > 0 && (
            <section>
              <h2 className="display mb-3 text-2xl">Playlists</h2>
              <HorizontalScroll>
                {results.playlists.map((playlist) => (
                  <div key={playlist.id} className="relative">
                    <PlaylistCard playlist={playlist} />
                    <CardPlayButton
                      kind="playlist"
                      id={playlist.id}
                      label={playlist.name}
                      className="absolute bottom-16 right-4 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>
                ))}
              </HorizontalScroll>
            </section>
          )}

          <section>
            <h2 className="display mb-3 text-2xl">Keep browsing</h2>
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <Link
                  key={genre.slug}
                  href={`/search?genre=${genre.slug}`}
                  className={classNames(
                    "rounded-full border border-line px-3 py-1.5 text-[11px] text-muted transition-colors hover:text-ink",
                  )}
                >
                  {genre.name}
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
