import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { applyTheme, getInitialTheme, type ThemeMode } from '../utils/theme';
import type { Song } from '../types';

export type StreamingQuality = '128' | '192' | '320' | 'original';

interface SettingsState {
  theme: ThemeMode;
  streamingQuality: StreamingQuality;
  aiRadioEnabled: boolean;
  albumAutoRadio: boolean;
  dataSaver: boolean;
  sleepTimerEndAt: number | null;
  sleepOnTrackEnd: boolean;
  profileAvatar: string | null;
  recentTracks: Song[];

  setTheme: (theme: ThemeMode) => void;
  setStreamingQuality: (quality: StreamingQuality) => void;
  setAiRadioEnabled: (enabled: boolean) => void;
  setAlbumAutoRadio: (enabled: boolean) => void;
  setDataSaver: (enabled: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  setSleepOnTrackEnd: (enabled: boolean) => void;
  clearSleepTimer: () => void;
  setProfileAvatar: (avatar: string | null) => void;
  recordRecentTrack: (song: Song) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: getInitialTheme(),
      streamingQuality: '320',
      aiRadioEnabled: true,
      albumAutoRadio: true,
      dataSaver: false,
      sleepTimerEndAt: null,
      sleepOnTrackEnd: false,
      profileAvatar: null,
      recentTracks: [],

      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      setStreamingQuality: (streamingQuality) => set({ streamingQuality }),
      setAiRadioEnabled: (aiRadioEnabled) => set({ aiRadioEnabled }),
      setAlbumAutoRadio: (albumAutoRadio) => set({ albumAutoRadio }),
      setDataSaver: (dataSaver) => set({ dataSaver }),
      setSleepTimer: (minutes) =>
        set({
          sleepTimerEndAt: minutes ? Date.now() + minutes * 60_000 : null,
          sleepOnTrackEnd: false,
        }),
      setSleepOnTrackEnd: (sleepOnTrackEnd) =>
        set({
          sleepOnTrackEnd,
          sleepTimerEndAt: null,
        }),
      clearSleepTimer: () => set({ sleepTimerEndAt: null, sleepOnTrackEnd: false }),
      setProfileAvatar: (profileAvatar) => set({ profileAvatar }),
      recordRecentTrack: (song) =>
        set((state) => ({
          recentTracks: [song, ...state.recentTracks.filter((s) => s.id !== song.id)].slice(0, 50),
        })),
    }),
    {
      name: 'musico-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        streamingQuality: state.streamingQuality,
        aiRadioEnabled: state.aiRadioEnabled,
        albumAutoRadio: state.albumAutoRadio,
        dataSaver: state.dataSaver,
        profileAvatar: state.profileAvatar,
        recentTracks: state.recentTracks,
      }),
    }
  )
);
