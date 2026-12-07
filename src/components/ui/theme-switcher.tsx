"use client";

import { MoonIcon, SunIcon, WaveIcon } from "@/components/ui/icons";
import { useUiStore, type ThemeName } from "@/store/ui";
import { classNames } from "@/lib/format";

const OPTIONS: { value: ThemeName; label: string; hint: string; icon: typeof MoonIcon }[] = [
  { value: "midnight", label: "Midnight", hint: "Signature calm night", icon: MoonIcon },
  { value: "dusk", label: "Dusk", hint: "Warm low light", icon: WaveIcon },
  { value: "daylight", label: "Daylight", hint: "Soft paper light", icon: SunIcon },
];

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);

  if (compact) {
    const nextTheme = theme === "midnight" ? "dusk" : theme === "dusk" ? "daylight" : "midnight";
    const current = OPTIONS.find((option) => option.value === theme) ?? OPTIONS[0];
    const Icon = current.icon;
    return (
      <button
        type="button"
        onClick={() => setTheme(nextTheme)}
        aria-label={`Theme: ${current.label}. Switch to ${nextTheme}`}
        title={`${current.label} · ${current.hint}`}
        className="rounded-full border border-line p-2 text-muted transition-colors hover:text-ink"
      >
        <Icon size={16} />
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-black/10 p-1">
      <div className="grid grid-cols-3 gap-1">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const active = option.value === theme;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setTheme(option.value)}
              aria-pressed={active}
              title={option.hint}
              className={classNames(
                "flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] uppercase tracking-[0.08em] transition-colors",
                active ? "bg-white/[0.07] text-ink" : "text-faint hover:text-muted",
              )}
            >
              <Icon size={14} />
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
