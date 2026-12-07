import type { Metadata } from "next";
import { SearchView } from "@/components/search/search-view";
import { getCurrentUser } from "@/lib/session";
import { searchEverything, listAllTracks } from "@/lib/services/catalog";
import { GENRES } from "@/lib/seed/catalog";
import type { TrackDTO } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search" };

const GENRE_TERMS: Record<string, string[]> = {
  ambient: ["ambient"],
  "neo-soul": ["neo-soul"],
  piano: ["piano", "modern classical"],
  focus: ["ambient", "slow techno", "modern classical"],
  "dream-pop": ["dream pop"],
  "night-jazz": ["jazz"],
  "slow-techno": ["slow techno"],
  "bedroom-folk": ["bedroom folk"],
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; genre?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").slice(0, 120);
  const genreSlug = params.genre ?? "";
  const user = await getCurrentUser();
  const initialResults = await searchEverything(query, user?.id ?? null, 12);

  let genreTracks: TrackDTO[] = [];
  const genreMeta = GENRES.find((genre) => genre.slug === genreSlug);
  if (genreMeta) {
    const terms = GENRE_TERMS[genreSlug] ?? [genreMeta.name.toLowerCase()];
    const all = await listAllTracks(user?.id ?? null, 200);
    genreTracks = all.filter((track) => terms.includes(track.genre.toLowerCase()));
  }

  return (
    <SearchView
      initialQuery={query}
      initialResults={initialResults}
      genres={GENRES}
      genreName={genreMeta?.name}
      genreTracks={genreTracks}
    />
  );
}
