"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, LibraryIcon, SearchIcon, UploadIcon } from "@/components/ui/icons";

const ITEMS = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/library", label: "Library", icon: LibraryIcon },
  { href: "/upload", label: "Upload", icon: UploadIcon },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 h-[62px] border-t border-line bg-[var(--surface-glass-strong)] backdrop-blur-2xl lg:hidden"
    >
      <div className="mx-auto grid h-full max-w-md grid-cols-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="flex flex-col items-center justify-center gap-1"
            >
              <Icon size={19} className={active ? "text-ink" : "text-faint"} />
              <span className={`text-[10px] ${active ? "text-ink" : "text-faint"}`}>{item.label}</span>
              <span className={`h-[2px] w-5 rounded-full ${active ? "bg-sage" : "bg-transparent"}`} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
