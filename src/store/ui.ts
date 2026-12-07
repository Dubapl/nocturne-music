"use client";

import { create } from "zustand";

export type ToastTone = "default" | "success" | "error";

export type Toast = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
};

export type ThemeName = "midnight" | "dusk" | "daylight";

type UiState = {
  toasts: Toast[];
  queueOpen: boolean;
  nowPlayingOpen: boolean;
  theme: ThemeName;
  pushToast: (title: string, options?: { description?: string; tone?: ToastTone }) => void;
  dismissToast: (id: string) => void;
  setQueueOpen: (open: boolean) => void;
  setNowPlayingOpen: (open: boolean) => void;
  setTheme: (theme: ThemeName) => void;
};

export const THEME_STORAGE_KEY = "nocturne.theme";

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  queueOpen: false,
  nowPlayingOpen: false,
  theme: "midnight",
  pushToast: (title, options) => {
    const id = Math.random().toString(36).slice(2, 10);
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, title, description: options?.description, tone: options?.tone ?? "default" }],
    }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    }, 4200);
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  setQueueOpen: (open) => set({ queueOpen: open }),
  setNowPlayingOpen: (open) => set({ nowPlayingOpen: open }),
  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = theme;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        /* ignore private-mode storage errors */
      }
    }
  },
}));

export const toast = (title: string, options?: { description?: string; tone?: ToastTone }) =>
  useUiStore.getState().pushToast(title, options);
