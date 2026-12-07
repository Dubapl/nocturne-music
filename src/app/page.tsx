import Link from "next/link";
import { AlbumCard, ArtistCard, HorizontalScroll, PlaylistCard, Shelf, TrackCard } from "@/components/music/cards";
import { CardPlayButton } from "@/components/music/play-button";
import { TrackList } from "@/components/music/track-list";
import { Cover } from "@/components/ui/cover";
import { Greeting, TodayLabel } from "@/components/ui/greeting";
import { SparkleIcon, WaveIcon } from "@/components/ui/icons";
import { getHomeData } from "@/lib/services/catalog";
import { getCurrentUser } from "@/lib/session";
import { formatLongDuration } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const data = await getHomeData(user?.id ?? null);
  const featured = data.madeForYou[0] ?? null;
  const recently = data.recentlyPlayed;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-12 py-4 lg:space-y-14 lg:py-6">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">
            <TodayLabel /> · midnight calm
          </p>
          <h1 className="display mt-2 text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.05]">
            <Greeting name={user?.name ?? ""} />
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted sm:text-sm">
            The room is warm, the volume is low. Here is music for the hours that ask for patience.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted">
            <WaveIcon size={13} className="text-sage" /> Adaptive night palette
          </span>
          {!user && (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-canvas transition-opacity hover:opacity-90"
            >
              <SparkleIcon size={13} /> Sign in to sync
            </Link>
          )}
        </div>
      </header>

      {featured && (
        <section className="relative overflow-hidden rounded-3xl border border-line hero-gradient">
          <div className="pointer-events-none absolute -left-16 top-0 h-64 w-64 rounded-full bg-sage/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 bottom-0 h-72 w-72 rounded-full bg-indigo/10 blur-3xl" />
          <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center lg:p-10">
            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-2">
                <SparkleIcon size={12} /> Featured tonight
              </p>
              <h2 className="display mt-3 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.06]">{featured.name}</h2>
              <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-muted sm:text-sm">
                {featured.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-faint">
                <span>Nocturne edit</span>
                <span>·</span>
                <span>{featured.trackCount} tracks</span>
                <span>·</span>
                <span>{formatLongDuration(featured.durationSec)}</span>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <CardPlayButton
                  kind="playlist"
                  id={featured.id}
                  label={featured.name}
                  className="h-12 w-12"
                />
                <Link
                  href={`/playlist/${featured.id}`}
                  className="rounded-full border border-line px-4 py-2.5 text-[12px] text-ink transition-colors hover:border-line-strong"
                >
                  Open playlist
                </Link>
                <span className="text-[11px] text-faint">
                  Press <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">Space</kbd> to stop
                  or start
                </span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[330px]">
              <Cover
                seed={featured.coverSeed}
                accent={featured.accent}
                className="aspect-square w-full shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
                rounded="rounded-2xl"
                label={`${featured.name} cover`}
              />
              {data.madeForYou[1] && (
                <Cover
                  seed={data.madeForYou[1].coverSeed}
                  accent={data.madeForYou[1].accent}
                  className="absolute -bottom-6 -left-8 hidden h-24 w-24 rotate-[-8deg] shadow-xl sm:block"
                  rounded="rounded-xl"
                  overlay={false}
                />
              )}
              {data.trending[0] && (
                <Cover
                  seed={data.trending[0].album?.coverSeed ?? data.trending[0].id}
                  gradient={data.trending[0].album?.coverGradient}
                  accent={data.trending[0].album?.accent ?? data.trending[0].artist.accent}
                  className="absolute -right-6 -top-6 hidden h-20 w-20 rotate-[9deg] shadow-xl sm:block"
                  rounded="rounded-lg"
                  overlay={false}
                />
              )}
            </div>
          </div>
        </section>
      )}

      {recently.length > 0 && (
        <Shelf
          eyebrow={user ? "Your listening" : "Fresh from the studio"}
          title={user ? "Pick up where you left off" : "Start with a slow room"}
          description={
            user
              ? "The last rooms you walked through, ready to resume."
              : "A few places to begin. Sign in to build your own history."
          }
        >
          <HorizontalScroll>
            {recently.map((track) => (
              <TrackCard key={track.id} track={track} queue={recently} label="Recently played" />
            ))}
          </HorizontalScroll>
        </Shelf>
      )}

      <Shelf
        eyebrow="Curated by Nocturne"
        title="Made for you"
        description="Editorial playlists built for long listening — no abrupt turns."
        href="/search"
        hrefLabel="Browse all"
      >
        <HorizontalScroll>
          {data.madeForYou.map((playlist) => (
            <PlaylistCard key={playlist.id} playlist={playlist} />
          ))}
        </HorizontalScroll>
      </Shelf>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Shelf eyebrow="Most played" title="Trending after dark">
          <TrackList tracks={data.trending} contextLabel="Trending after dark" showPlays />
        </Shelf>
        <Shelf eyebrow="Out now" title="New releases" href="/search" hrefLabel="Explore">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-2">
            {data.newReleases.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </Shelf>
      </div>

      <Shelf
        eyebrow="Browse"
        title="Find your frequency"
        description="Eight rooms, each with its own weather."
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.genres.map((genre) => (
            <Link
              key={genre.slug}
              href={`/search?genre=${genre.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-line p-4 transition-transform duration-300 hover:-translate-y-0.5"
              style={{ minHeight: 120 }}
            >
              <span
                className="absolute inset-0 bg-cover bg-center opacity-40 transition-transform duration-700 group-hover:scale-105"
                style={{ backgroundImage: `url(${genre.image})` }}
                aria-hidden
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[var(--surface-0)] via-[var(--surface-0)]/60 to-transparent" aria-hidden />
              <span className="relative flex h-full flex-col justify-end">
                <span className="text-[13px] font-medium text-ink">{genre.name}</span>
                <span className="mt-0.5 text-[11px] text-muted">{genre.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </Shelf>

      <Shelf eyebrow="In rotation" title="Artists for the late shift" href="/search" hrefLabel="All artists">
        <HorizontalScroll>
          {data.featuredArtists.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </HorizontalScroll>
      </Shelf>

      <footer className="flex flex-col gap-3 border-t border-line pt-6 text-[11px] text-faint sm:flex-row sm:items-center sm:justify-between">
        <p>Nocturne · a quiet place to listen. Built with Next.js, Drizzle, PostgreSQL.</p>
        <p className="flex flex-wrap items-center gap-2">
          <kbd className="rounded border border-line px-1.5 py-0.5">Space</kbd> play
          <kbd className="rounded border border-line px-1.5 py-0.5">← →</kbd> seek
          <kbd className="rounded border border-line px-1.5 py-0.5">M</kbd> mute
          <kbd className="rounded border border-line px-1.5 py-0.5">Q</kbd> queue
        </p>
      </footer>
    </div>
  );
}
