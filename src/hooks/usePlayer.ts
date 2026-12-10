import { useCallback } from 'react';
import { Howl, Howler } from 'howler';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { streamSource } from '../api/client';
import { scrobble, reportPlaybackState } from '../api/scrobble';
import { syncPlayQueuePosition } from '../api/annotation';
import { toast } from './use-toast';
import type { Song } from '../types';

let currentHowl: Howl | null = null;
let currentHowlSongId: string | null = null;
let preloaderHowl: Howl | null = null;
let preloadedSongId: string | null = null;
let progressTimer: ReturnType<typeof setInterval> | null = null;

let lastSaveTime = 0;
let lastSeenPosition = -1;
let stalledTicks = 0;
let stallRecoveries = 0;
let retriedSongId: string | null = null;
let playCountForTrack = 0;
let lastNowPlayingKey: string | null = null;
let lastSyncedPlayKey: string | null = null;
let seekSyncTimer: ReturnType<typeof setTimeout> | null = null;
let streamOffset = 0;
let currentTranscoded = false;
let preloadedTranscoded = false;

function syncCurrentQueuePosition(positionMs: number) {
  const { queue, currentSong } = getStore();
  if (!currentSong || queue.length === 0) return;
  syncPlayQueuePosition(queue.map(s => s.id), currentSong.id, positionMs).catch(() => {});
}

function reportTrackPlay(song: Song, playKey: string, initialPositionMs = 0) {
  if (lastNowPlayingKey !== playKey) {
    lastNowPlayingKey = playKey;
    scrobble(song.id, false);
  }
  if (lastSyncedPlayKey !== playKey) {
    lastSyncedPlayKey = playKey;
    syncCurrentQueuePosition(initialPositionMs);
  }
}

/* Progress is polled on an interval rather than driven by requestAnimationFrame.
 * rAF is suspended entirely once the tab is hidden or the phone screen locks, so
 * the store froze at the last visible position while audio kept playing — which
 * left the Media Session scrubber and the resume checkpoint stale, and made the
 * player look dead on return. An interval is throttled in the background but
 * never suspended. It also cuts store writes from ~60/s to 4/s, and those writes
 * were re-rendering the whole component tree every frame. */
const PROGRESS_INTERVAL_MS = 250;
const SAVE_INTERVAL_MS = 5000;
/* 250ms x 24 = 6s of a "playing" Howl whose position has not advanced. */
const STALL_TICKS_BEFORE_RECOVERY = 24;
const MAX_STALL_RECOVERIES = 4;
/* Global gain is pinned at unity and per-Howl volume is the single source of
 * truth. setVolume() used to write the global while _playSong() wrote the
 * per-sound value, and Howler multiplies the two — so a slider at 0.5 actually
 * played at 0.25, and muting then unmuting could leave audio at zero. */
Howler.volume(1);

function getStore() {
  return usePlayerStore.getState();
}

function activeVolume() {
  const { isMuted, volume } = getStore();
  return isMuted ? 0 : volume;
}

function stopProgressTick() {
  if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
  lastSeenPosition = -1;
  stalledTicks = 0;
}

function absolutePosition(howl: Howl): number | null {
  const raw = howl.seek();
  return typeof raw === 'number' && !Number.isNaN(raw) ? streamOffset + raw : null;
}

function resumeWhenOnline() {
  window.addEventListener('online', () => {
    const { currentSong, progress } = getStore();
    if (!currentSong) return;
    stallRecoveries = 0;
    retriedSongId = null;
    _playSong(currentSong, undefined, false, true, progress);
  }, { once: true });
}

function giveUpPlayback(title: string, description: string) {
  stopProgressTick();
  cleanupHowl(currentHowl);
  currentHowl = null;
  currentHowlSongId = null;
  getStore().setPlaying(false);
  getStore().setLoading(false);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  resumeWhenOnline();
  toast({ variant: 'destructive', title, description });
}

function cleanupHowl(howl: Howl | null) {
  if (!howl) return;
  howl.off();
  howl.stop();
  howl.unload();
}

function saveCheckpoint(seconds: number) {
  const now = Date.now();
  if (now - lastSaveTime < SAVE_INTERVAL_MS) return;
  lastSaveTime = now;
  try {
    localStorage.setItem('novatune-saved-progress', seconds.toString());
  } catch {
    /* quota or private mode — losing the resume position is not worth throwing */
  }
}

/* A dropped mobile connection does not surface as an error: Howler keeps
 * reporting playing() === true and the position simply stops moving. Rebuilding
 * the audio element at the same offset is what actually clears it, and it is far
 * less disruptive than skipping the track. Bounded so a server that is genuinely
 * down does not turn into a reload loop. */
function recoverFromStall(position: number) {
  const song = getStore().currentSong;
  if (!song) return;

  if (stallRecoveries >= MAX_STALL_RECOVERIES) {
    giveUpPlayback('Playback paused', 'The stream stopped responding. It resumes when your connection is back, or tap play.');
    return;
  }

  stallRecoveries++;
  console.warn('[player] stream stalled, reloading at', position);
  _playSong(song, undefined, false, true, position);
}

function startProgressTick(howl: Howl) {
  stopProgressTick();

  progressTimer = setInterval(() => {
    // A stale timer from a previous track — drop it.
    if (currentHowl !== howl) { stopProgressTick(); return; }
    // Paused is not stalled. Keep the timer (it costs nothing) but don't judge.
    if (!howl.playing()) { lastSeenPosition = -1; stalledTicks = 0; return; }

    const seek = absolutePosition(howl);
    if (seek === null) return;

    if (lastSeenPosition >= 0 && Math.abs(seek - lastSeenPosition) < 0.01) {
      stalledTicks++;
      if (stalledTicks >= STALL_TICKS_BEFORE_RECOVERY) {
        stalledTicks = 0;
        recoverFromStall(seek);
        return;
      }
    } else {
      stalledTicks = 0;
      stallRecoveries = 0;
    }
    lastSeenPosition = seek;

    getStore().setProgress(seek);
    saveCheckpoint(seek);

    const { sleepTimerEndAt, clearSleepTimer } = useSettingsStore.getState();
    if (sleepTimerEndAt && Date.now() >= sleepTimerEndAt) {
      clearSleepTimer();
      howl.pause();
      getStore().setPlaying(false);
      toast({ title: 'Sleep timer ended', description: 'Playback paused.' });
    }
  }, PROGRESS_INTERVAL_MS);
}

function schedulePreload(activeSongId: string) {
  const { queue, queueIndex, repeat, currentSong } = getStore();
  if (currentSong?.id !== activeSongId || currentHowlSongId !== activeSongId) return;

  let ni = queueIndex + 1;
  if (ni >= queue.length && repeat === 'all') ni = 0;
  const nextSong = ni < queue.length ? queue[ni] : undefined;
  if (!nextSong || preloadedSongId === nextSong.id) return;

  const { dataSaver } = useSettingsStore.getState();
  if (preloaderHowl) cleanupHowl(preloaderHowl);
  preloadedSongId = nextSong.id;
  const source = streamSource(nextSong);
  preloadedTranscoded = source.transcoded;
  preloaderHowl = new Howl({
    src: [source.url],
    format: ['mp3'],
    html5: true,
    volume: 0,
    preload: dataSaver ? 'metadata' : true,
  });
}

export function ensureNextPreloaded() {
  if (currentHowlSongId) schedulePreload(currentHowlSongId);
}

/* The preloaded Howl becomes the live one. It needs the same event wiring as a
 * freshly built Howl, otherwise a promoted track plays with no progress tick, no
 * duration and no error handling — which looked exactly like "music just stops". */
function adoptPreloaded(promoted: Howl, song: Song) {
  const previousHowl = currentHowl;
  const playKey = `${song.id}:${++playCountForTrack}`;
  currentHowl = promoted;
  currentHowlSongId = song.id;
  streamOffset = 0;
  currentTranscoded = preloadedTranscoded;
  promoted.volume(activeVolume());

  // If it finished loading before promotion the 'load' event has already fired,
  // so read the duration directly instead of waiting for an event that won't come.
  if (promoted.state() === 'loaded') {
    getStore().setDuration(trackDuration(promoted, song));
    getStore().setLoading(false);
  } else {
    getStore().setDuration(song.duration || 0);
    getStore().setLoading(true);
    promoted.once('load', () => {
      getStore().setDuration(trackDuration(promoted, song));
      getStore().setLoading(false);
    });
  }

  promoted.on('play', () => {
    retriedSongId = null;
    const seekPos = absolutePosition(promoted) ?? 0;
    reportTrackPlay(song, playKey, seekPos * 1000);
    reportPlaybackState(song, seekPos, true);
    getStore().setPlaying(true);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    schedulePreload(song.id);
    startProgressTick(promoted);
  });
  promoted.on('pause', () => {
    getStore().setPlaying(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    const posSec = absolutePosition(promoted) ?? getStore().progress;
    syncCurrentQueuePosition(posSec * 1000);
    reportPlaybackState(song, posSec, false);
  });
  promoted.on('end', () => {
    handleSongEnd(promoted, song);
  });
  promoted.on('loaderror', (_id: number, err: unknown) => handleLoadFailure(song, err));
  promoted.on('playerror', () => {
    getStore().setPlaying(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    Howler.ctx?.resume().catch(() => { });
    promoted.once('unlock', () => {
      if (currentHowl === promoted && getStore().currentSong?.id === song.id) promoted.play();
    });
  });

  promoted.play();
  if (previousHowl && previousHowl !== promoted) {
    setTimeout(() => cleanupHowl(previousHowl), 150);
  }
}

/* One silent retry, then tell the user. Most mobile failures are a transient
 * connection drop while the radio was asleep and a fresh <audio> element clears
 * it; failing twice means the server is actually unreachable, and silently
 * stopping is the behaviour that made playback feel unreliable. */
function handleLoadFailure(song: Song, err: unknown) {
  console.error('[player] load error for', song.id, err);
  stopProgressTick();
  getStore().setLoading(false);

  if (retriedSongId !== song.id) {
    retriedSongId = song.id;
    setTimeout(() => {
      const state = getStore();
      if (state.currentSong?.id !== song.id) return;
      _playSong(song, undefined, false, true, state.progress);
    }, 1200);
    return;
  }

  retriedSongId = null;
  giveUpPlayback('Playback failed', `Could not stream "${song.title}". It retries when your connection is back.`);
}

function handleSongEnd(endedHowl: Howl, endedSong: Song) {
  // Ignore a late event from an unloaded/replaced audio element. Without this,
  // one stale `end` event can advance the queue a second time when the screen
  // wakes and the browser flushes deferred media events.
  if (currentHowl !== endedHowl || currentHowlSongId !== endedSong.id) return;

  const { repeat, queue, queueIndex } = getStore();

  const { sleepOnTrackEnd, clearSleepTimer } = useSettingsStore.getState();
  if (sleepOnTrackEnd) {
    clearSleepTimer();
    stopProgressTick();
    getStore().setPlaying(false);
    getStore().setProgress(0);
    getStore().setLoading(false);
    reportPlaybackState(endedSong, 0, false);
    toast({ title: 'Sleep timer ended', description: 'Playback paused after track.' });
    return;
  }

  if (repeat === 'one' && currentTranscoded && streamOffset > 0) {
    _playSong(endedSong, undefined, false, true);
    return;
  }

  if (repeat === 'one') {
    const playKey = `${endedSong.id}:${++playCountForTrack}`;
    currentHowl?.seek(0);
    currentHowl?.play();
    reportTrackPlay(endedSong, playKey, 0);
    reportPlaybackState(endedSong, 0, true);
    return;
  }

  const nextIndex = queueIndex + 1;

  if (nextIndex < queue.length) {
    const nextSong = queue[nextIndex];
    if (preloaderHowl && nextSong && preloadedSongId === nextSong.id) {
      const promoted = preloaderHowl;
      preloaderHowl = null;
      preloadedSongId = null;
      getStore().next();
      adoptPreloaded(promoted, nextSong);
      return;
    }
    getStore().next();
    if (nextSong) _playSong(nextSong, undefined, false, true);
  } else if (repeat === 'all' && queue.length > 0) {
    const firstSong = queue[0];
    if (preloaderHowl && firstSong && preloadedSongId === firstSong.id) {
      const promoted = preloaderHowl;
      preloaderHowl = null;
      preloadedSongId = null;
      getStore().next();
      adoptPreloaded(promoted, firstSong);
      return;
    }
    getStore().next();
    if (firstSong) _playSong(firstSong, undefined, false, true);
  } else {
    stopProgressTick();
    getStore().setPlaying(false);
    getStore().setProgress(0);
    getStore().setLoading(false);
    reportPlaybackState(endedSong, 0, false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }
}

function playNext() {
  const { queue, queueIndex, repeat } = getStore();
  const nextIndex = queueIndex + 1;
  if (nextIndex < queue.length) {
    const nextSong = queue[nextIndex];
    getStore().next();
    if (nextSong) _playSong(nextSong, undefined, false, true);
  } else if (repeat === 'all' && queue.length > 0) {
    const firstSong = queue[0];
    getStore().next();
    if (firstSong) _playSong(firstSong, undefined, false, true);
  } else {
    getStore().next();
    stopProgressTick();
    if (currentHowl) {
      currentHowl.pause();
      currentHowl.seek(0);
    }
  }
}

function playPrevious() {
  const state = getStore();

  // Past the 3s mark, "previous" means restart the current track.
  if (state.progress > 3) {
    seekTo(0);
    return;
  }

  if (state.queueIndex > 0) {
    const prevSong = state.queue[state.queueIndex - 1];
    state.previous();
    if (prevSong) _playSong(prevSong, undefined, false, true);
    return;
  }

  // At the head of the queue with repeat-all on, wrap to the end. next() already
  // wraps forward, so not wrapping backward made the two buttons asymmetric.
  if (state.repeat === 'all' && state.queue.length > 0) {
    const lastIndex = state.queue.length - 1;
    const lastSong = state.queue[lastIndex];
    if (lastSong) {
      usePlayerStore.setState({
        queueIndex: lastIndex,
        currentSong: lastSong,
        progress: 0,
        isPlaying: true,
      });
      _playSong(lastSong, undefined, false, true);
      return;
    }
  }

  // Nothing before this one — restart rather than doing nothing at all.
  seekTo(0);
}

function trackDuration(howl: Howl, song: Song) {
  const d = howl.duration();
  if (currentTranscoded || !Number.isFinite(d) || d <= 0) return song.duration || 0;
  return d;
}

function seekTo(seconds: number) {
  const song = getStore().currentSong;
  if (!currentHowl || !song) return;
  getStore().seek(seconds);
  if (currentTranscoded) {
    _playSong(song, undefined, false, true, seconds);
    return;
  }
  currentHowl.seek(seconds);
}

function _playSong(
  song: Song,
  queue?: Song[],
  startRefillSession = false,
  skipStoreUpdate = false,
  initialSeek?: number
) {
  stopProgressTick();
  const isSameTrackRecovery = initialSeek !== undefined && lastNowPlayingKey?.startsWith(`${song.id}:`);
  const playKey = isSameTrackRecovery && lastNowPlayingKey
    ? lastNowPlayingKey
    : `${song.id}:${++playCountForTrack}`;
  const previousHowl = currentHowl;
  if (preloaderHowl) { cleanupHowl(preloaderHowl); preloaderHowl = null; preloadedSongId = null; }
  currentHowl = null;
  currentHowlSongId = null;

  if (!skipStoreUpdate) {
    if (queue !== undefined) {
      getStore().playSong(song, queue, startRefillSession);
    } else {
      getStore().playSong(song);
    }
  }
  getStore().setDuration(song.duration || 0);
  getStore().setLoading(true);
  useSettingsStore.getState().recordRecentTrack(song);

  const source = streamSource(song, initialSeek ?? 0);
  const offset = source.transcoded ? Math.floor(initialSeek ?? 0) : 0;
  const howl = new Howl({
    src: [source.url],
    format: ['mp3'],
    html5: true,
    // Stream as soon as the browser has enough data instead of treating the
    // entire track as a buffer that must be fetched before playback starts.
    preload: 'metadata',
    volume: activeVolume(),
    onload: () => {
      getStore().setDuration(trackDuration(howl, song));
      getStore().setLoading(false);
    },
    onplay: () => {
      retriedSongId = null;
      const seekPos = absolutePosition(howl) ?? (initialSeek ?? 0);
      reportTrackPlay(song, playKey, seekPos * 1000);
      reportPlaybackState(song, seekPos, true);
      getStore().setPlaying(true);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      schedulePreload(song.id);
      startProgressTick(howl);
    },
    onpause: () => {
      getStore().setPlaying(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      const posSec = absolutePosition(howl) ?? getStore().progress;
      syncCurrentQueuePosition(posSec * 1000);
      reportPlaybackState(song, posSec, false);
    },
    onend: () => {
      // Keep the OS media session alive across the handoff. Marking it `none`
      // here causes mobile browsers to suspend the newly started track while
      // the screen is locked.
      handleSongEnd(howl, song);
    },
    onloaderror: (_id: number, err: unknown) => handleLoadFailure(song, err),
    onplayerror: () => {
      getStore().setPlaying(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      // Almost always a suspended AudioContext after backgrounding. Wait for a
      // real unlock instead of retrying in a tight loop.
      Howler.ctx?.resume().catch(() => { });
      howl.once('unlock', () => {
        if (currentHowl === howl && getStore().currentSong?.id === song.id) howl.play();
      });
    },
  });

  currentHowl = howl;
  currentHowlSongId = song.id;
  streamOffset = offset;
  currentTranscoded = source.transcoded;
  if (!source.transcoded && initialSeek && initialSeek > 0) {
    howl.once('load', () => howl.seek(initialSeek));
  }
  howl.play();
  if (previousHowl && previousHowl !== howl) {
    setTimeout(() => cleanupHowl(previousHowl), 150);
  }
}

/* iOS suspends the AudioContext when the app is backgrounded and does not always
 * resume it on return. main.tsx unlocks once on the first gesture with
 * { once: true }, so that path never runs again — a session suspended mid-track
 * stayed silent until the app was force-quit. Re-check on every foreground. */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (Howler.ctx?.state === 'suspended') Howler.ctx.resume().catch(() => { });

    const state = getStore();
    if (state.isPlaying && currentHowl && !currentHowl.playing()) {
      currentHowl.play();
    }
  });
}

export function usePlayer() {
  const playSong = useCallback((song: Song, queue?: Song[], startRefillSession = false) => {
    _playSong(song, queue, startRefillSession);
  }, []);

  const playIndividualSong = useCallback((song: Song) => {
    const { aiRadioEnabled } = useSettingsStore.getState();
    if (!aiRadioEnabled) {
      _playSong(song, [song], false);
      return;
    }
    getStore().startAiRadio(song);
    _playSong(song, undefined, false, true);
  }, []);

  const togglePlay = useCallback(() => {
    const state = getStore();
    // The queue can advance while a locked browser delays the audio handoff.
    // Always reconcile the audio object with the song shown in the UI before
    // responding to Play, otherwise the ended object can advance the queue again.
    if (!currentHowl || currentHowl.state() === 'unloaded' || currentHowlSongId !== state.currentSong?.id) {
      if (state.currentSong) {
        _playSong(state.currentSong, undefined, false, true, state.progress);
      }
      return;
    }

    if (currentHowl.playing()) {
      currentHowl.pause();
    } else {
      if (Howler.ctx?.state === 'suspended') Howler.ctx.resume().catch(() => { });
      currentHowl.play();
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    if (!currentHowl) return;
    seekTo(seconds);
    // Seeking resets the stall watchdog — the position legitimately jumped.
    lastSeenPosition = -1;
    stalledTicks = 0;
    if (currentHowlSongId) schedulePreload(currentHowlSongId);
    if (seekSyncTimer) clearTimeout(seekSyncTimer);
    seekSyncTimer = setTimeout(() => {
      const { currentSong, isPlaying } = getStore();
      if (currentSong) reportPlaybackState(currentSong, seconds, isPlaying);
      syncCurrentQueuePosition(seconds * 1000);
    }, 300);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    const store = getStore();
    store.setVolume(clamped);
    // Dragging the slider off zero should also clear mute, or the two controls
    // contradict each other and the slider appears to do nothing.
    if (clamped > 0 && store.isMuted) store.toggleMute();
    if (currentHowl) currentHowl.volume(activeVolume());
    if (preloaderHowl) preloaderHowl.volume(0);
  }, []);

  const toggleMute = useCallback(() => {
    getStore().toggleMute();
    if (currentHowl) currentHowl.volume(activeVolume());
  }, []);

  const next = useCallback(playNext, []);
  const previous = useCallback(playPrevious, []);

  const playAlbum = useCallback((songs: Song[], startIndex = 0) => {
    const song = songs[startIndex];
    const { aiRadioEnabled, albumAutoRadio } = useSettingsStore.getState();
    if (song) _playSong(song, songs, aiRadioEnabled && albumAutoRadio);
  }, []);

  const skipTo = useCallback((index: number) => {
    const { queue } = getStore();
    if (index >= 0 && index < queue.length) {
      _playSong(queue[index], queue, false);
    }
  }, []);

  return { playIndividualSong, playSong, playAlbum, togglePlay, seek, skipTo, setVolume, toggleMute, next, previous };
}
