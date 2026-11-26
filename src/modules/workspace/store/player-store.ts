import { create } from "zustand";
import { JUMP_STEP_SECONDS, DEFAULT_VIDEO_HEIGHT } from "../constants/player";
import type { YouTubePlayerInstance, PlayerStore } from "../types/player";

export type { YouTubePlayerInstance, PlayerStore };

function clampVolume(volume: number): number {
  return Math.max(0, Math.min(100, volume));
}

function resolvePlayerVolume(
  player: YouTubePlayerInstance | null,
  fallbackVolume: number
): number {
  if (player && typeof player.getVolume === "function") {
    try {
      const liveVolume = player.getVolume();
      if (typeof liveVolume === "number" && Number.isFinite(liveVolume)) {
        return clampVolume(liveVolume);
      }
    } catch {
      return clampVolume(fallbackVolume);
    }
  }
  return clampVolume(fallbackVolume);
}

export function stepPlayerVolume(delta: number): number {
  const { player, volume, setVolume } = usePlayerStore.getState();
  const nextVolume = clampVolume(resolvePlayerVolume(player, volume) + delta);
  setVolume(nextVolume);
  return nextVolume;
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  player: null,
  isPlaying: false,
  isReady: false,
  currentTime: 0,
  duration: 0,
  volume: 100,
  isMuted: false,
  videoHeight: DEFAULT_VIDEO_HEIGHT,

  setPlayer: (player) => {
    if (!player) {
      set({ player: null, isReady: false });
      return;
    }
    const duration = typeof player.getDuration === "function" ? player.getDuration() : 0;
    const volume = resolvePlayerVolume(player, 100);
    const isMuted = typeof player.isMuted === "function" ? player.isMuted() : false;
    set({ player, isReady: true, duration, volume, isMuted });
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setIsReady: (isReady) => set({ isReady }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),

  setVolume: (volume) => {
    const clamped = clampVolume(volume);
    const { player, isMuted } = get();
    if (player && typeof player.setVolume === "function") {
      player.setVolume(clamped);
      const playerMuted = typeof player.isMuted === "function" ? player.isMuted() : isMuted;
      if (clamped > 0 && (isMuted || playerMuted)) {
        if (typeof player.unMute === "function") {
          player.unMute();
        }
        set({ isMuted: false });
      }
    }
    set({ volume: clamped });
  },

  setVideoHeight: (videoHeight) => set({ videoHeight }),

  toggleMute: () => {
    const { player, isMuted } = get();
    if (!player) return;
    if (isMuted) {
      player.unMute();
      set({ isMuted: false });
    } else {
      player.mute();
      set({ isMuted: true });
    }
  },

  play: () => {
    const { player } = get();
    if (player && typeof player.playVideo === "function") {
      player.playVideo();
      set({ isPlaying: true });
    }
  },

  pause: () => {
    const { player } = get();
    if (player && typeof player.pauseVideo === "function") {
      player.pauseVideo();
      set({ isPlaying: false });
    }
  },

  togglePlay: () => {
    if (get().isPlaying) {
      get().pause();
    } else {
      get().play();
    }
  },

  seekTo: (seconds) => {
    const { player, duration } = get();
    const clamped = Math.max(0, duration > 0 ? Math.min(seconds, duration) : seconds);
    if (player && typeof player.seekTo === "function") {
      player.seekTo(clamped, true);
    }
    set({ currentTime: clamped });
  },

  rewind: (seconds = JUMP_STEP_SECONDS) => {
    const { currentTime, seekTo } = get();
    seekTo(Math.max(0, currentTime - seconds));
  },

  forward: (seconds = JUMP_STEP_SECONDS) => {
    const { currentTime, duration, seekTo } = get();
    seekTo(Math.min(duration || currentTime + seconds, currentTime + seconds));
  },

  reset: () => {
    set({
      player: null,
      isPlaying: false,
      isReady: false,
      currentTime: 0,
      duration: 0,
    });
  },
}));
