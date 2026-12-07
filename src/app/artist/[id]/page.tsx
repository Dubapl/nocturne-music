import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlbumCard, Shelf } from "@/components/music/cards";
import { FollowButton } from "@/components/music/follow-button";
import { PlayButton } from "@/components/music/play-button";
import { TrackList } from "@/components/music/track-list";
import { ACCENT_SOLID, Cover } from "@/components/ui/cover";
import { formatCount, initials } from "@/lib/format";
import { getArtistDetail } from "@/lib/services/catalog";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getArtistDetail(id, null);
  if (!detail) return { title: "Artist not found" };
  return { title: detail.artist.name, description: detail.artist.bio.slice(0, 160) };
}

export default async function ArtistPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  const detail = await getArtistDetail(id, user?.id ?? null);
  if (!detail) notFound();

  const { artist, topTracks, albums, appearsOn } = detail;
  const accent = ACCENT_SOLID[artist.accent] ?? ACCENT_SOLID.sage;

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <section className="relative -mx-4 overflow-hidden px-4 pb-8 pt-8 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background: `radial-gradient(80% 120% at 15% 0%, ${accent}44 0%, transparent 55%), linear-gradient(180deg, rgba(0,0,0,0.12), transparent 70%)`,
          }}
        />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          <div
            className="grid h-40 w-40 shrink-0 place-items-center rounded-full border border-line shadow-[var(--shadow-float)] sm:h-52 sm:w-52"
            style={{ background: `linear-gradient(150deg, ${accent}, #12161f)` }}
          >
            <span className="display text-5xl text-black/55 sm:text-6xl">{initials(artist.name)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Artist · {artist.albumCount} releases</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.02]">{artist.name}</h1>
            <p className="mt-2 text-[12px] uppercase tracking-[0.14em] text-faint">
              {formatCount(artist.monthlyListeners)} monthly listeners · {artist.trackCount} tracks
            </p>
            <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">{artist.bio}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PlayButton tracks={topTracks} label={`${artist.name} · top tracks`} />
              <PlayButton
                tracks={topTracks}
                label={`${artist.name} · top tracks (shuffle)`}
                shuffle
              />
              <FollowButton artistId={artist.id} initialFollowed={artist.followed} followers={artist.followers} />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-4">
        <Shelf eyebrow="Most played" title="Popular">
          <TrackList
            tracks={topTracks.slice(0, 5)}
            contextLabel={`${artist.name} · popular`}
            showAlbum
            showCover
            showPlays
          />
        </Shelf>
      </section>

      <div className="mt-12 grid gap-10 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Shelf eyebrow="Discography" title="Releases">
          {albums.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {albums.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
              No releases yet.
            </p>
          )}
        </Shelf>

        <Shelf eyebrow="Adjacent" title="Appears on">
          <div className="space-y-2">
            {appearsOn.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                Nothing adjacent yet.
              </p>
            )}
            {appearsOn.map((album) => (
              <Link
                key={album.id}
                href={`/album/${album.id}`}
                className="card card-hover flex items-center gap-3 rounded-xl p-2.5"
              >
                <Cover
                  seed={album.coverSeed}
                  gradient={album.coverGradient}
                  accent={album.accent}
                  coverKey={album.coverKey}
                  className="h-12 w-12 shrink-0"
                  rounded="rounded-lg"
                  overlay={false}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-ink">{album.title}</span>
                  <span className="block truncate text-[11px] text-muted">{album.artist.name}</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-faint">{album.kind}</span>
              </Link>
            ))}
          </div>
        </Shelf>
      </div>
    </div>
  );
}
