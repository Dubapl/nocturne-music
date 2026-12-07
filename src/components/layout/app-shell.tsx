import type { ReactNode } from "react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { NowPlayingOverlay } from "@/components/player/now-playing";
import { PlayerBar } from "@/components/player/player-bar";
import { QueueDrawer } from "@/components/player/queue-drawer";
import { Toaster } from "@/components/ui/toaster";
import { getCurrentUser } from "@/lib/session";
import { listEditorialPlaylists, listPlaylists } from "@/lib/services/catalog";
import { listLikedTracks } from "@/lib/services/tracks";

export async function AppShell({ children }: { children: ReactNode }) {
  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  const [playlists, liked] = user
    ? await Promise.all([listPlaylists(user.id, 30), listLikedTracks(user.id, 500)])
    : [await listEditorialPlaylists(null, 8), []];

  const sidebarUser = user
    ? { id: user.id, name: user.name, email: user.email, accent: user.accent }
    : null;

  return (
    <div className="relative min-h-screen">
      <Sidebar user={sidebarUser} playlists={playlists} likedCount={liked.length} />
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-[268px]">
        <Topbar user={user ? { name: user.name, email: user.email } : null} />
        <main className="flex-1 px-4 pb-[210px] pt-2 sm:px-6 lg:px-8 lg:pb-[150px]">{children}</main>
      </div>
      <MobileNav />
      <PlayerBar />
      <QueueDrawer />
      <NowPlayingOverlay />
      <Toaster />
    </div>
  );
}
