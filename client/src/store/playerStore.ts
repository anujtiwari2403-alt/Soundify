import { create } from 'zustand';
import { Song } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuthStore } from './authStore';
import { useLibraryStore } from './libraryStore';

export type RepeatMode = 'off' | 'all' | 'one';

const PLAYER_STORAGE_KEY = 'soundify_player_state';

function loadPersistedPlayer() {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function savePersistedPlayer(state: {
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
}) {
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const persisted = loadPersistedPlayer();

// Singleton HTML5 Audio element
const audio = typeof window !== 'undefined' ? new Audio() : (null as unknown as HTMLAudioElement);
if (audio) {
  audio.preload = 'metadata';
  audio.volume = typeof persisted.volume === 'number' ? persisted.volume : 0.78;
  audio.muted = Boolean(persisted.isMuted);
}

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  showRightSidebar: boolean;
  rightTab: 'now-playing' | 'queue';
  accentColor: string;
  playSong: (song: Song, newQueue?: Song[]) => Promise<void>;
  togglePlay: () => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  next: () => Promise<void>;
  prev: () => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  clearUpcomingQueue: () => void;
  setRightSidebar: (open: boolean, tab?: 'now-playing' | 'queue') => void;
  toggleQueuePanel: () => void;
}

let lastRecordedSongId: string | null = null;

async function recordPlayback(song: Song) {
  if (lastRecordedSongId === song._id) return;
  lastRecordedSongId = song._id;

  const token = useAuthStore.getState().token;
  try {
    if (token) {
      await apiRequest('/api/history', {
        method: 'POST',
        body: JSON.stringify({ songId: song._id, durationPlayed: song.duration }),
      });
      useLibraryStore.getState().fetchHistory();
    } else {
      await apiRequest(`/api/songs/${song._id}/play`, { method: 'POST' });
    }
  } catch {
    // non-blocking telemetry
  }
}

function applyAccentColor(song: Song | null) {
  const color = song?.accentColor || song?.album?.accentColor || '#1DB954';
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--accent-color', color);
  }
  return color;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  if (audio) {
    if (persisted.currentSong?.audioUrl) {
      audio.src = resolveMediaUrl(persisted.currentSong.audioUrl);
      applyAccentColor(persisted.currentSong);
    }

    audio.addEventListener('timeupdate', () => {
      set({ currentTime: audio.currentTime || 0 });
    });

    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        set({ duration: audio.duration });
      }
    });

    audio.addEventListener('play', () => set({ isPlaying: true }));
    audio.addEventListener('pause', () => set({ isPlaying: false }));

    audio.addEventListener('ended', () => {
      const { repeatMode } = get();
      if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      get().next();
    });
  }

  const persist = () => {
    const s = get();
    savePersistedPlayer({
      currentSong: s.currentSong,
      queue: s.queue,
      currentIndex: s.currentIndex,
      volume: s.volume,
      isMuted: s.isMuted,
      isShuffle: s.isShuffle,
      repeatMode: s.repeatMode,
    });
  };

  return {
    currentSong: persisted.currentSong || null,
    queue: Array.isArray(persisted.queue) ? persisted.queue : [],
    currentIndex: typeof persisted.currentIndex === 'number' ? persisted.currentIndex : -1,
    isPlaying: false,
    currentTime: 0,
    duration: persisted.currentSong?.duration || 0,
    volume: typeof persisted.volume === 'number' ? persisted.volume : 0.78,
    isMuted: Boolean(persisted.isMuted),
    isShuffle: Boolean(persisted.isShuffle),
    repeatMode: persisted.repeatMode || 'off',
    showRightSidebar: true,
    rightTab: 'now-playing',
    accentColor: applyAccentColor(persisted.currentSong || null),

    playSong: async (song, newQueue) => {
      const state = get();
      let queue = state.queue;
      let index = state.currentIndex;

      if (newQueue && newQueue.length > 0) {
        queue = newQueue;
        index = newQueue.findIndex((s) => s._id === song._id);
        if (index === -1) {
          queue = [song, ...newQueue];
          index = 0;
        }
      } else {
        const existingIdx = queue.findIndex((s) => s._id === song._id);
        if (existingIdx !== -1) {
          index = existingIdx;
        } else {
          queue = [...queue, song];
          index = queue.length - 1;
        }
      }

      const accentColor = applyAccentColor(song);
      set({
        currentSong: song,
        queue,
        currentIndex: index,
        currentTime: 0,
        duration: song.duration || 0,
        accentColor,
      });
      persist();

      if (audio) {
        const resolvedUrl = resolveMediaUrl(song.audioUrl);
        if (audio.src !== new URL(resolvedUrl, window.location.origin).href) {
          audio.src = resolvedUrl;
        }
        audio.currentTime = 0;
        try {
          await audio.play();
          set({ isPlaying: true });
        } catch {
          set({ isPlaying: false });
        }
      }

      recordPlayback(song);
    },

    togglePlay: async () => {
      const { currentSong, isPlaying } = get();
      if (!currentSong || !audio) return;

      if (!audio.src) {
        audio.src = resolveMediaUrl(currentSong.audioUrl);
      }

      if (isPlaying) {
        audio.pause();
        set({ isPlaying: false });
      } else {
        try {
          await audio.play();
          set({ isPlaying: true });
          recordPlayback(currentSong);
        } catch {
          set({ isPlaying: false });
        }
      }
    },

    pause: () => {
      if (audio) audio.pause();
      set({ isPlaying: false });
    },

    seek: (seconds) => {
      if (!audio) return;
      const clamped = Math.max(0, Math.min(seconds, get().duration || audio.duration || 0));
      audio.currentTime = clamped;
      set({ currentTime: clamped });
    },

    setVolume: (vol) => {
      const clamped = Math.max(0, Math.min(1, vol));
      if (audio) {
        audio.volume = clamped;
        audio.muted = clamped === 0;
      }
      set({ volume: clamped, isMuted: clamped === 0 });
      persist();
    },

    toggleMute: () => {
      const nextMuted = !get().isMuted;
      if (audio) {
        audio.muted = nextMuted;
      }
      set({ isMuted: nextMuted });
      persist();
    },

    next: async () => {
      const { queue, currentIndex, isShuffle, repeatMode } = get();
      if (queue.length === 0) return;

      let nextIndex = currentIndex + 1;
      if (isShuffle && queue.length > 1) {
        do {
          nextIndex = Math.floor(Math.random() * queue.length);
        } while (nextIndex === currentIndex);
      } else if (nextIndex >= queue.length) {
        if (repeatMode === 'all') {
          nextIndex = 0;
        } else {
          if (audio) audio.pause();
          set({ isPlaying: false, currentTime: 0 });
          return;
        }
      }

      const nextSong = queue[nextIndex];
      if (nextSong) {
        lastRecordedSongId = null;
        await get().playSong(nextSong, queue);
      }
    },

    prev: async () => {
      const { queue, currentIndex, currentTime } = get();
      if (queue.length === 0) return;

      if (currentTime > 3 && audio) {
        audio.currentTime = 0;
        set({ currentTime: 0 });
        return;
      }

      const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
      const prevSong = queue[prevIndex];
      if (prevSong) {
        lastRecordedSongId = null;
        await get().playSong(prevSong, queue);
      }
    },

    toggleShuffle: () => {
      set((s) => ({ isShuffle: !s.isShuffle }));
      persist();
    },

    cycleRepeat: () => {
      const order: RepeatMode[] = ['off', 'all', 'one'];
      const current = get().repeatMode;
      const next = order[(order.indexOf(current) + 1) % order.length];
      set({ repeatMode: next });
      persist();
    },

    addToQueue: (song) => {
      const { queue, currentSong } = get();
      if (!currentSong) {
        get().playSong(song, [song]);
        return;
      }
      set({ queue: [...queue, song] });
      persist();
    },

    removeFromQueue: (index) => {
      const { queue, currentIndex } = get();
      if (index === currentIndex) return;
      const updated = queue.filter((_, i) => i !== index);
      const nextCurrentIndex = index < currentIndex ? currentIndex - 1 : currentIndex;
      set({ queue: updated, currentIndex: nextCurrentIndex });
      persist();
    },

    clearUpcomingQueue: () => {
      const { currentSong } = get();
      if (!currentSong) return;
      set({ queue: [currentSong], currentIndex: 0 });
      persist();
    },

    setRightSidebar: (open, tab) =>
      set((s) => ({
        showRightSidebar: open,
        rightTab: tab || s.rightTab,
      })),

    toggleQueuePanel: () =>
      set((s) => {
        if (!s.showRightSidebar) {
          return { showRightSidebar: true, rightTab: 'queue' };
        }
        if (s.rightTab === 'queue') {
          return { showRightSidebar: false };
        }
        return { rightTab: 'queue' };
      }),
  };
});
