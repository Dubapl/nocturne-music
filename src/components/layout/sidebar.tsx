"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Cover } from "@/components/ui/cover";
import {
  HeartIcon,
  HomeIcon,
  LibraryIcon,
  LogOutIcon,
  MusicIcon,
  PlusIcon,
  SearchIcon,
  UploadIcon,
  UserIcon,
  WaveIcon,
} from "@/components/ui/icons";
import type { PlaylistDTO } from "@/lib/types";
import { classNames, initials } from "@/lib/format";
import { api } from "@/lib/client/api";
import { toast } from "@/store/ui";

type Props = {
  user: { id: string; name: string; email: string; accent: string } | null;
  playlists: PlaylistDTO[];
  likedCount: number;
};

const NAV = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/library", label: "Library", icon: LibraryIcon },
  { href: "/upload", label: "Upload", icon: UploadIcon },
];

export function Sidebar({ user, playlists, likedCount }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      toast("Signed out", { description: "Your session is safely closed." });
      router.push("/");
      router.refresh();
    } catch {
      toast("Could not sign out", { tone: "error" });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col border-r border-line bg-[var(--surface-glass-strong)] px-3 pb-4 pt-5 backdrop-blur-2xl lg:flex">
      <Link href="/" className="group flex items-center gap-3 px-3">
        <span className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white/[0.03]">
          <WaveIcon size={17} className="text-sage transition-colors group-hover:text-ink" />
          <span className="absolute inset-0 -z-10 rounded-full opacity-40 blur-md" style={{ background: "var(--accent)" }} />
        </span>
        <span>
          <span className="display block text-[19px] leading-none tracking-wide">nocturne</span>
          <span className="mt-1 block text-[9px] uppercase tracking-[0.3em] text-faint">midnight calm</span>
        </span>
      </Link>

      <nav className="mt-7 space-y-1" aria-label="Primary">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={classNames(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-colors",
                active ? "bg-white/[0.06] text-ink" : "text-muted hover:bg-white/[0.03] hover:text-ink",
              )}
            >
              <Icon size={18} className={active ? "text-sage" : "text-faint group-hover:text-muted"} />
              <span className="flex-1">{item.label}</span>
              {active && <span className="h-1 w-1 rounded-full bg-sage" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 px-1">
        <Link
          href="/library?tab=liked"
          className="group flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-line-strong"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-rose/30 to-indigo/20">
            <HeartIcon size={16} filled className="text-rose" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-ink">Liked Songs</span>
            <span className="block text-[10px] text-faint">{likedCount} tracks collected</span>
          </span>
        </Link>
      </div>

      <div className="mt-6 flex items-center justify-between px-3">
        <p className="eyebrow">Your playlists</p>
        <Link href="/library?tab=playlists" aria-label="Create a playlist" className="text-faint hover:text-ink">
          <PlusIcon size={14} />
        </Link>
      </div>

      <div className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1">
        {playlists.length === 0 && (
          <p className="px-2 py-3 text-[11px] leading-relaxed text-faint">
            Playlists you create will live here. Sign in to start one.
          </p>
        )}
        {playlists.map((playlist) => {
          const active = pathname === `/playlist/${playlist.id}`;
          return (
            <Link
              key={playlist.id}
              href={`/playlist/${playlist.id}`}
              className={classNames(
                "flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors",
                active ? "bg-white/[0.06]" : "hover:bg-white/[0.03]",
              )}
            >
              <Cover
                seed={playlist.coverSeed}
                accent={playlist.accent}
                className="h-8 w-8"
                rounded="rounded-md"
                overlay={false}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] text-ink">{playlist.name}</span>
                <span className="block text-[10px] text-faint">
                  {playlist.editorial ? "Nocturne" : `${playlist.trackCount} tracks`}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-3 space-y-3 border-t border-line px-1 pt-3">
        <ThemeSwitcher />
        {user ? (
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-black/70"
              style={{ background: "var(--accent)" }}
            >
              {initials(user.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] text-ink">{user.name}</span>
              <span className="block truncate text-[10px] text-faint">{user.email}</span>
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              aria-label="Sign out"
              className="rounded-full p-1.5 text-faint transition-colors hover:text-rose"
            >
              <LogOutIcon size={15} />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 rounded-xl bg-ink px-3 py-2 text-[12px] font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <UserIcon size={14} /> Sign in
          </Link>
        )}
        <p className="flex items-center gap-1.5 px-2 text-[9px] uppercase tracking-[0.18em] text-faint">
          <MusicIcon size={11} /> lossless-inspired · local studio
        </p>
      </div>
    </aside>
  );
}
