"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SearchIcon,
  UploadIcon,
  UserIcon,
  WaveIcon,
} from "@/components/ui/icons";
import { initials } from "@/lib/format";

export function Topbar({ user }: { user: { name: string; email: string } | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = value.trim();
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
  };

  return (
    <header
      className={`sticky top-0 z-30 flex items-center gap-3 px-4 py-3 transition-colors sm:px-6 lg:px-8 ${
        scrolled ? "glass border-b border-line" : ""
      }`}
    >
      <Link href="/" className="mr-1 flex items-center gap-2 lg:hidden">
        <WaveIcon size={18} className="text-sage" />
        <span className="display text-lg">nocturne</span>
      </Link>

      <div className="hidden items-center gap-1 md:flex">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition-colors hover:text-ink"
        >
          <ChevronLeftIcon size={16} />
        </button>
        <button
          type="button"
          onClick={() => router.forward()}
          aria-label="Go forward"
          className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition-colors hover:text-ink"
        >
          <ChevronRightIcon size={16} />
        </button>
      </div>

      <form onSubmit={submit} className="relative flex-1 md:max-w-md" role="search">
        <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input
          ref={inputRef}
          id="global-search"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search tracks, artists, albums…"
          aria-label="Search Nocturne"
          className="h-10 w-full rounded-full border border-line bg-black/20 pl-9 pr-14 text-[13px] text-ink outline-none transition-colors placeholder:text-faint focus:border-line-strong sm:bg-white/[0.03]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-faint sm:block">
          /
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden sm:block">
          <ThemeSwitcher compact />
        </div>
        <Link
          href="/upload"
          className={`hidden items-center gap-2 rounded-full border border-line px-3 py-2 text-[12px] transition-colors hover:text-ink sm:inline-flex ${
            pathname === "/upload" ? "text-ink" : "text-muted"
          }`}
        >
          <UploadIcon size={14} /> Upload
        </Link>
        {user ? (
          <Link
            href="/library"
            className="grid h-9 w-9 place-items-center rounded-full text-[11px] font-semibold text-black/70"
            style={{ background: "var(--accent)" }}
            aria-label={`${user.name} profile`}
            title={user.name}
          >
            {initials(user.name)}
          </Link>
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[12px] font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <UserIcon size={14} /> Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
