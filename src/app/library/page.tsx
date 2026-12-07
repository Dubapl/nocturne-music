import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LibraryView } from "@/components/library/library-view";
import { getCurrentUser } from "@/lib/session";
import { getLibraryData } from "@/lib/services/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your library" };

type Tab = "liked" | "playlists" | "albums" | "artists" | "history";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Flibrary");

  const { tab } = await searchParams;
  const data = await getLibraryData(user.id);

  return <LibraryView data={data} userName={user.name} initialTab={(tab as Tab) ?? "liked"} />;
}
