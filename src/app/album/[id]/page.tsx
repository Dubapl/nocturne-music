import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlbumCard, Shelf } from "@/components/music/cards";
import { PlayButton } from "@/components/music/play-button";
import { SaveAlbumButton } from "@/components/music/save-album-button";
import { TrackList } from "@/components/music/track-list";
import { Cover, accentGradient } from "@/components/ui/cover";
import { formatLongDuration, yearOf } from "@/lib/format";
import { getAlbumDetail } from "@/lib/services/catalog";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getAlbumDetail(id, null);
  if (!detail) return { title: "Album not found" };
  return {
    title: `${detail.album.title} — ${detail.album.artist.name}`,
    description: detail.album.description,
  };
}

export default async function AlbumPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  const detail = await getAlbumDetail(id, user?.id ?? null);
  if (!detail) notFound();

  const { album, tracks, more } = detail;
  const totalSeconds = tracks.reduce((total, track) => total + track.durationSec, 0);

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <section className="relative -mx-4 overflow-hidden px-4 pb-8 pt-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{ background: accentGradient(album.accent) }}
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-[var(--surface-0)]/55 to-[var(--surface-0)]" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          <Cover
            seed={album.coverSeed}
            gradient={album.coverGradient}
            accent={album.accent}
            coverKey={album.coverKey}
            className="h-44 w-44 shrink-0 shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:h-52 sm:w-52"
            rounded="rounded-2xl"
            label={`${album.title} cover art`}
          />
          <div className="min-w-0 flex-1">
            <p className="eyebrow uppercase">{album.kind === "single" ? "Single" : album.kind === "ep" ? "EP" : "Album"}</p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.02]">{album.title}</h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted">{album.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
              <Link href={`/artist/${album.artist.id}`} className="font-medium text-ink hover:underline">
                {album.artist.name}
              </Link>
              <span>·</span>
              <span>{yearOf(album.releaseDate)}</span>
              <span>·</span>
              <span>{tracks.length} tracks</span>
              <span>·</span>
              <span>{formatLongDuration(totalSeconds)}</span>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PlayButton tracks={tracks} label={`${album.title} · ${album.artist.name}`} />
              <PlayButton tracks={tracks} label={`${album.title} · ${album.artist.name} (shuffle)`} shuffle />
              <SaveAlbumButton albumId={album.id} initialSaved={album.saved} />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-4">
        <TrackList
          tracks={tracks}
          contextLabel={`${album.title} · ${album.artist.name}`}
          showAlbum={false}
          showCover={false}
          showPlays
        />
      </section>

      {more.length > 0 && (
        <div className="mt-12">
          <Shelf eyebrow="Same weather" title="You may also drift into">
            <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-2">
              {more.map((item) => (
                <AlbumCard key={item.id} album={item} />
              ))}
            </div>
          </Shelf>
        </div>
      )}
    </div>
  );
}
