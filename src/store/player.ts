"use client";

import { create } from "zustand";
import type { TrackDTO } from "@/lib/types";
import { toast } from "@/store/ui";

export type RepeatMode = "off" | "all" | "one";

type PlayerState = {
  queue: TrackDTO[];
  originalQueue: TrackDTO[];
  currentIndex: number;
  currentTrack: TrackDTO | null;
  contextLabel: string;
  isPlaying: boolean;
  isLoading: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  playQueue: (tracks: TrackDTO[], startIndex?: number, contextLabel?: string) => void;
  playTrack: (track: TrackDTO, queue?: TrackDTO[], contextLabel?: string) => void;
  toggle: () => void;
  next: (automatic?: boolean) => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: TrackDTO) => void;
  playNext: (track: TrackDTO) => void;
  removeFromQueue: (index: number) => void;
  jumpTo: (index: number) => void;
  clearQueue: () => void;
  hydratePreferences: () => void;
};

const VOLUME_KEY = "nocturne.volume";
const MUTED_KEY = "nocturne.muted";

let audioEl: HTMLAudioElement | null = null;
let wired = false;
let historyTrackId: string | null = null;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wireEvents(element: HTMLAudioElement) {
  if (wired) return;
  wired = true;
  const store = usePlayerStore;

  element.addEventListener("timeupdate", () => {
    store.setState({ currentTime: element.currentTime });
  });
  element.addEventListener("loadedmetadata", () => {
    store.setState({
      duration: Number.isFinite(element.duration) ? element.duration : store.getState().duration,
      isLoading: false,
    });
  });
  element.addEventListener("durationchange", () => {
    if (Number.isFinite(element.duration) && element.duration > 0) {
      store.setState({ duration: element.duration });
    }
  });
  element.addEventListener("waiting", () => store.setState({ isLoading: true }));
  element.addEventListener("playing", () => store.setState({ isPlaying: true, isLoading: false }));
  element.addEventListener("canplay", () => store.setState({ isLoading: false }));
  element.addEventListener("pause", () => store.setState({ isPlaying: false }));
  element.addEventListener("play", () => store.setState({ isPlaying: true }));
  element.addEventListener("ended", () => store.getState().next(true));
  element.addEventListener("error", () => {
    store.setState({ isPlaying: false, isLoading: false, audioError: "This track could not be loaded." });
    toast("Playback interrupted", { description: "We could not load that audio stream.", tone: "error" });
  });
}

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = "metadata";
    audioEl.crossOrigin = "anonymous";
    const { volume, muted } = usePlayerStore.getState();
    audioEl.volume = volume;
    audioEl.muted = muted;
  }
  wireEvents(audioEl);
  return audioEl;
}

function loadAndPlay(track: TrackDTO, autoplay = true) {
  const element = ensureAudio();
  if (!element) return;
  const src = `/api/stream/${track.id}`;
  if (!element.src.endsWith(src)) {
    element.src = src;
    element.load();
  }
  if (autoplay) {
    void element
      .play()
      .then(() => {
        usePlayerStore.setState({ isPlaying: true, audioError: null });
      })
      .catch(() => {
        usePlayerStore.setState({ isPlaying: false });
      });
  }
}

function recordHistory(track: TrackDTO, source: string) {
  if (historyTrackId === track.id) return;
  historyTrackId = track.id;
  void fetch("/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackId: track.id, source }),
  }).catch(() => undefined);
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  queue: [],
  originalQueue: [],
  currentIndex: -1,
  currentTrack: null,
  contextLabel: "",
  isPlaying: false,
  isLoading: false,
  shuffle: false,
  repeat: "off",
  volume: 0.8,
  muted: false,
  currentTime: 0,
  duration: 0,
  audioError: null,

  hydratePreferences: () => {
    if (typeof window === "undefined") return;
    try {
      const volume = Number(window.localStorage.getItem(VOLUME_KEY) ?? 0.8);
      const muted = window.localStorage.getItem(MUTED_KEY) === "1";
      const safeVolume = Number.isFinite(volume) ? clamp(volume, 0, 1) : 0.8;
      set({ volume: safeVolume, muted });
      const element = ensureAudio();
      if (element) {
        element.volume = safeVolume;
        element.muted = muted;
      }
    } catch {
      /* ignore */
    }
  },

  playQueue: (tracks, startIndex = 0, contextLabel = "") => {
    const list = tracks.filter(Boolean);
    if (list.length === 0) return;
    const index = clamp(startIndex, 0, list.length - 1);
    const track = list[index];
    set({
      queue: list,
      originalQueue: list,
      currentIndex: index,
      currentTrack: track,
      contextLabel,
      currentTime: 0,
      duration: track.durationSec,
      isPlaying: true,
      isLoading: true,
      audioError: null,
      shuffle: false,
    });
    loadAndPlay(track);
    recordHistory(track, "player");
  },

  playTrack: (track, queue, contextLabel = "") => {
    if (queue && queue.length > 0) {
      const index = queue.findIndex((item) => item.id === track.id);
      get().playQueue(queue, index >= 0 ? index : 0, contextLabel);
      return;
    }
    get().playQueue([track], 0, contextLabel);
  },

  toggle: () => {
    const { currentTrack, isPlaying, queue } = get();
    if (!currentTrack) {
      if (queue.length > 0) {
        get().jumpTo(0);
      }
      return;
    }
    const element = ensureAudio();
    if (!element) return;
    if (isPlaying) {
      element.pause();
      set({ isPlaying: false });
    } else {
      void element
        .play()
        .then(() => set({ isPlaying: true }))
        .catch(() => set({ isPlaying: false }));
    }
  },

  next: (automatic = false) => {
    const { queue, currentIndex, repeat } = get();
    if (queue.length === 0) return;
    if (automatic && repeat === "one") {
      const element = ensureAudio();
      if (element) {
        element.currentTime = 0;
        void element.play();
      }
      return;
    }
    const nextIndex = currentIndex + 1;
    if (nextIndex >= queue.length) {
      if (automatic && repeat === "off") {
        const element = ensureAudio();
        element?.pause();
        set({ isPlaying: false, currentTime: 0 });
        return;
      }
      const track = queue[0];
      set({ currentIndex: 0, currentTrack: track, currentTime: 0, duration: track.durationSec });
      loadAndPlay(track);
      recordHistory(track, "player");
      return;
    }
    const track = queue[nextIndex];
    set({
      currentIndex: nextIndex,
      currentTrack: track,
      currentTime: 0,
      duration: track.durationSec,
      isPlaying: true,
      isLoading: true,
    });
    loadAndPlay(track);
    recordHistory(track, "player");
  },

  previous: () => {
    const { queue, currentIndex, currentTime } = get();
    const element = ensureAudio();
    if (element && currentTime > 3) {
      element.currentTime = 0;
      set({ currentTime: 0 });
      return;
    }
    if (queue.length === 0) return;
    const prevIndex = currentIndex - 1 < 0 ? queue.length - 1 : currentIndex - 1;
    const track = queue[prevIndex];
    set({
      currentIndex: prevIndex,
      currentTrack: track,
      currentTime: 0,
      duration: track.durationSec,
      isPlaying: true,
      isLoading: true,
    });
    loadAndPlay(track);
  },

  seek: (seconds) => {
    const element = ensureAudio();
    const duration = get().duration || get().currentTrack?.durationSec || 0;
    const target = clamp(seconds, 0, Math.max(0, duration - 0.15));
    if (element) element.currentTime = target;
    set({ currentTime: target });
  },

  setVolume: (value) => {
    const volume = clamp(value, 0, 1);
    const element = ensureAudio();
    if (element) {
      element.volume = volume;
      element.muted = volume === 0;
    }
    set({ volume, muted: volume === 0 });
    try {
      window.localStorage.setItem(VOLUME_KEY, String(volume));
      window.localStorage.setItem(MUTED_KEY, volume === 0 ? "1" : "0");
    } catch {
      /* ignore */
    }
  },

  toggleMute: () => {
    const { muted } = get();
    const element = ensureAudio();
    const nextMuted = !muted;
    if (element) element.muted = nextMuted;
    set({ muted: nextMuted });
    try {
      window.localStorage.setItem(MUTED_KEY, nextMuted ? "1" : "0");
    } catch {
      /* ignore */
    }
  },

  toggleShuffle: () => {
    const { shuffle, queue, currentTrack, currentIndex, originalQueue } = get();
    if (!currentTrack) {
      set({ shuffle: !shuffle });
      return;
    }
    if (!shuffle) {
      const rest = queue.filter((_, index) => index !== currentIndex);
      for (let i = rest.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      const nextQueue = [currentTrack, ...rest];
      set({ shuffle: true, queue: nextQueue, currentIndex: 0 });
      toast("Shuffle on", { description: "Your queue is now in a random order." });
      return;
    }
    const restored = originalQueue.length > 0 ? originalQueue : queue;
    const restoredIndex = Math.max(
      0,
      restored.findIndex((track) => track.id === currentTrack.id),
    );
    set({ shuffle: false, queue: restored, currentIndex: restoredIndex });
    toast("Shuffle off", { description: "Back to the original order." });
  },

  cycleRepeat: () => {
    const order: RepeatMode[] = ["off", "all", "one"];
    const nextMode = order[(order.indexOf(get().repeat) + 1) % order.length];
    set({ repeat: nextMode });
    toast(
      nextMode === "off" ? "Repeat off" : nextMode === "all" ? "Repeat queue" : "Repeat one track",
    );
  },

  addToQueue: (track) => {
    const { queue } = get();
    if (queue.some((item) => item.id === track.id)) {
      toast("Already in queue", { description: track.title });
      return;
    }
    set({ queue: [...queue, track], originalQueue: [...get().originalQueue, track] });
    toast("Added to queue", { description: `${track.title} — ${track.artist.name}` });
  },

  playNext: (track) => {
    const { queue, currentIndex } = get();
    const filtered = queue.filter((item) => item.id !== track.id);
    const insertAt = Math.max(0, currentIndex) + 1;
    const nextQueue = [
      ...filtered.slice(0, insertAt),
      track,
      ...filtered.slice(insertAt),
    ];
    set({ queue: nextQueue });
    toast("Playing next", { description: `${track.title} — ${track.artist.name}` });
  },

  removeFromQueue: (index) => {
    const { queue, currentIndex } = get();
    if (index === currentIndex) {
      get().next();
      return;
    }
    const nextQueue = queue.filter((_, itemIndex) => itemIndex !== index);
    set({
      queue: nextQueue,
      currentIndex: index < currentIndex ? currentIndex - 1 : currentIndex,
    });
  },

  jumpTo: (index) => {
    const { queue } = get();
    const track = queue[index];
    if (!track) return;
    set({ currentIndex: index, currentTrack: track, currentTime: 0, duration: track.durationSec, isPlaying: true, isLoading: true });
    loadAndPlay(track);
    recordHistory(track, "player");
  },

  clearQueue: () => {
    const element = ensureAudio();
    element?.pause();
    set({ queue: [], originalQueue: [], currentIndex: -1, currentTrack: null, isPlaying: false, currentTime: 0, duration: 0 });
  },
}));

/** True when the given track is the active one (used for row highlighting). */
export function isActiveTrack(state: PlayerState, trackId: string): boolean {
  return state.currentTrack?.id === trackId;
}
