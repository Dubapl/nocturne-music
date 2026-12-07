"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { accentSolid } from "@/components/ui/cover";
import { usePlayerStore } from "@/store/player";
import { THEME_STORAGE_KEY, useUiStore, type ThemeName } from "@/store/ui";

const THEMES: ThemeName[] = ["midnight", "dusk", "daylight"];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Owns the single HTMLAudioElement (inside the player store), restores theme +
 * volume preferences, drives the ambient glow, and wires keyboard shortcuts.
 * Mounted once in the root layout so playback survives every route change.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const setTheme = useUiStore((state) => state.setTheme);
  const hydratePreferences = usePlayerStore((state) => state.hydratePreferences);
  const currentTrack = usePlayerStore((state) => state.currentTrack);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeName | null;
      setTheme(stored && THEMES.includes(stored) ? stored : "midnight");
    } catch {
      setTheme("midnight");
    }
    hydratePreferences();
  }, [hydratePreferences, setTheme]);

  useEffect(() => {
    const accent = accentSolid(currentTrack?.album?.accent ?? currentTrack?.artist.accent);
    const root = document.documentElement;
    root.style.setProperty("--ambient", accent);
    root.style.setProperty("--ambient-soft", hexToRgba(accent, 0.14));
    root.style.setProperty("--accent", accent);
    root.style.setProperty("--accent-soft", hexToRgba(accent, 0.16));
  }, [currentTrack?.id, currentTrack?.album?.accent, currentTrack?.artist.accent]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (typing) {
        if (event.key === "Escape") target?.blur();
        return;
      }

      const player = usePlayerStore.getState();
      const ui = useUiStore.getState();

      switch (event.key.toLowerCase()) {
        case " ":
          event.preventDefault();
          player.toggle();
          break;
        case "arrowright":
          if (event.shiftKey) return;
          event.preventDefault();
          player.seek(player.currentTime + 10);
          break;
        case "arrowleft":
          if (event.shiftKey) return;
          event.preventDefault();
          player.seek(player.currentTime - 10);
          break;
        case "m":
          player.toggleMute();
          break;
        case "s":
          player.toggleShuffle();
          break;
        case "r":
          player.cycleRepeat();
          break;
        case "q":
          ui.setQueueOpen(!ui.queueOpen);
          break;
        case "/":
          event.preventDefault();
          document.getElementById("global-search")?.focus();
          break;
        case "escape":
          ui.setNowPlayingOpen(false);
          ui.setQueueOpen(false);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return <>{children}</>;
}
