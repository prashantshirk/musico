import { useCallback } from 'react';
import { Howl, Howler } from 'howler';
import { usePlayerStore } from '../store/playerStore';
import { useSettingsStore } from '../store/settingsStore';
import { streamSource } from '../api/client';
import { scrobble, reportPlaybackState } from '../api/scrobble';
import { syncPlayQueuePosition } from '../api/annotation';
import { cancelAudioPrefetch, dropCachedAudio, isAudioCached, openCachedAudio, prefetchAudio } from '../utils/audioCache';
import { toast } from './use-toast';
import type { Song } from '../types';

let currentHowl: Howl | null = null;
let currentHowlSongId: string | null = null;
let preloaderHowl: Howl | null = null;
let preloadedSongId: string | null = null;
let progressTimer: ReturnType<typeof setInterval> | null = null;

let lastSaveTime = 0;
let lastSeenPosition = -1;
let lastAdvanceAt = 0;
let stalledTicks = 0;
let stallRecoveries = 0;
let loadFailures = 0;
let failingSongId: string | null = null;
let playErrors = 0;
let wantsPlayback = false;
let playToken = 0;
const blobUrls = new WeakMap<Howl, string>();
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
const STALL_MS = 7000;
const MIN_STALL_TICKS = 4;
const MAX_STALL_RECOVERIES = 4;
const LOAD_RETRY_DELAYS_MS = [1200, 3000, 6000];
const MAX_PLAY_ERRORS = 4;
const PRELOAD_BUFFER_SECONDS = 25;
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

function audioNode(howl: Howl): HTMLAudioElement | undefined {
  return (howl as unknown as { _sounds: { _node?: HTMLAudioElement }[] })._sounds[0]?._node;
}

function isAudible(howl: Howl) {
  const node = audioNode(howl);
  return node ? !node.paused && !node.ended : howl.playing();
}

function resumeHowl(howl: Howl) {
  wantsPlayback = true;
  if (Howler.ctx?.state === 'suspended') Howler.ctx.resume().catch(() => { });
  if (howl.playing()) audioNode(howl)?.play().catch(() => handlePlayError(howl));
  else howl.play();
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

function giveUpPlayback(title: string, description: string) {
  stopProgressTick();
  cleanupHowl(currentHowl);
  currentHowl = null;
  currentHowlSongId = null;
  getStore().setPlaying(false);
  getStore().setLoading(false);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  toast({ variant: 'destructive', title, description });
}

function cleanupHowl(howl: Howl | null) {
  if (!howl) return;
  howl.off();
  howl.stop();
  howl.unload();
  const blobUrl = blobUrls.get(howl);
  if (blobUrl) URL.revokeObjectURL(blobUrl);
}

function discardPreloaded() {
  cancelAudioPrefetch();
  cleanupHowl(preloaderHowl);
  preloaderHowl = null;
  preloadedSongId = null;
}

function retireHowl(howl: Howl | null) {
  if (howl) setTimeout(() => cleanupHowl(howl), 250);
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

    if (audioNode(howl)?.ended) return;

    const audible = isAudible(howl);
    if (audible !== getStore().isPlaying) {
      wantsPlayback = audible;
      getStore().setPlaying(audible);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audible ? 'playing' : 'paused';
    }
    if (!audible) { lastSeenPosition = -1; stalledTicks = 0; return; }

    const seek = absolutePosition(howl);
    if (seek === null) return;

    if (lastSeenPosition >= 0 && Math.abs(seek - lastSeenPosition) < 0.01) {
      stalledTicks++;
      if (stalledTicks >= MIN_STALL_TICKS && Date.now() - lastAdvanceAt >= STALL_MS) {
        stalledTicks = 0;
        recoverFromStall(seek);
        return;
      }
    } else {
      lastAdvanceAt = Date.now();
      stalledTicks = 0;
      if (lastSeenPosition >= 0) stallRecoveries = 0;
    }
    lastSeenPosition = seek;

    getStore().setProgress(seek);
    saveCheckpoint(seek);
    if (hasComfortableBuffer(howl)) schedulePreload(howl);

    const { sleepTimerEndAt, clearSleepTimer } = useSettingsStore.getState();
    if (sleepTimerEndAt && Date.now() >= sleepTimerEndAt) {
      clearSleepTimer();
      wantsPlayback = false;
      howl.pause();
      getStore().setPlaying(false);
      toast({ title: 'Sleep timer ended', description: 'Playback paused.' });
    }
  }, PROGRESS_INTERVAL_MS);
}

function hasComfortableBuffer(howl: Howl) {
  const node = audioNode(howl);
  if (!node || node.buffered.length === 0) return false;
  const end = node.buffered.end(node.buffered.length - 1);
  return end - node.currentTime >= PRELOAD_BUFFER_SECONDS || end >= node.duration - 1;
}

async function schedulePreload(activeHowl: Howl) {
  const { queue, queueIndex, repeat } = getStore();
  const nextIndex = queueIndex + 1 >= queue.length && repeat === 'all' ? 0 : queueIndex + 1;
  const nextSong = queue[nextIndex];
  if (!nextSong || preloadedSongId === nextSong.id) return;

  discardPreloaded();
  preloadedSongId = nextSong.id;
  const blobUrl = await prefetchAudio(nextSong);
  if (currentHowl !== activeHowl || preloadedSongId !== nextSong.id || preloaderHowl) {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    return;
  }

  const source = blobUrl ? { url: blobUrl, transcoded: false } : streamSource(nextSong);
  preloadedTranscoded = source.transcoded;
  preloaderHowl = new Howl({
    src: [source.url],
    format: ['mp3'],
    html5: true,
    volume: 0,
    preload: useSettingsStore.getState().dataSaver ? 'metadata' : true,
  });
  if (blobUrl) blobUrls.set(preloaderHowl, blobUrl);
}

function activateHowl(howl: Howl, song: Song, playKey: string, startAt: number) {
  currentHowl = howl;
  currentHowlSongId = song.id;
  playErrors = 0;

  const onReady = () => {
    if (currentHowl !== howl) return;
    getStore().setDuration(trackDuration(howl, song));
    getStore().setLoading(false);
  };
  getStore().setDuration(song.duration || 0);
  getStore().setLoading(true);
  if (howl.state() === 'loaded') onReady();
  else howl.once('load', onReady);

  howl.on('play', () => {
    loadFailures = 0;
    playErrors = 0;
    const position = absolutePosition(howl) ?? startAt;
    reportTrackPlay(song, playKey, position * 1000);
    reportPlaybackState(song, position, true);
    getStore().setPlaying(true);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    startProgressTick(howl);
  });
  howl.on('pause', () => {
    getStore().setPlaying(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    const position = absolutePosition(howl) ?? getStore().progress;
    syncCurrentQueuePosition(position * 1000);
    reportPlaybackState(song, position, false);
  });
  howl.on('end', () => handleSongEnd(howl, song));
  howl.on('loaderror', (_id: number, err: unknown) => handleLoadFailure(howl, song, err));
  howl.on('playerror', () => handlePlayError(howl));
  howl.play();
}

function startQueuedSong(song: Song) {
  if (!preloaderHowl || preloadedSongId !== song.id || preloaderHowl.state() === 'unloaded') {
    _playSong(song, undefined, false, true);
    return;
  }
  const promoted = preloaderHowl;
  const previousHowl = currentHowl;
  preloaderHowl = null;
  preloadedSongId = null;
  playToken++;
  wantsPlayback = true;
  stopProgressTick();
  streamOffset = 0;
  currentTranscoded = preloadedTranscoded;
  useSettingsStore.getState().recordRecentTrack(song);
  promoted.volume(activeVolume());
  activateHowl(promoted, song, `${song.id}:${++playCountForTrack}`, 0);
  retireHowl(previousHowl);
}

function handlePlayError(howl: Howl) {
  if (currentHowl !== howl) return;
  Howler.ctx?.resume().catch(() => { });
  if (++playErrors >= MAX_PLAY_ERRORS) {
    getStore().setPlaying(false);
    getStore().setLoading(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    return;
  }
  setTimeout(() => {
    if (currentHowl === howl && wantsPlayback && !isAudible(howl)) resumeHowl(howl);
  }, 500 * playErrors);
}

function handleLoadFailure(howl: Howl, song: Song, err: unknown) {
  if (currentHowl !== howl) return;
  console.error('[player] load error for', song.id, err);
  stopProgressTick();
  if (blobUrls.has(howl)) dropCachedAudio(song);

  if (failingSongId !== song.id) {
    failingSongId = song.id;
    loadFailures = 0;
  }
  const delay = LOAD_RETRY_DELAYS_MS[loadFailures++];
  if (delay !== undefined) {
    setTimeout(() => {
      if (currentHowl !== howl || !wantsPlayback) return;
      _playSong(song, undefined, false, true, getStore().progress);
    }, delay);
    return;
  }

  loadFailures = 0;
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
    wantsPlayback = false;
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

  if (nextIndex < queue.length || (repeat === 'all' && queue.length > 0)) {
    getStore().next();
    startQueuedSong(queue[nextIndex] ?? queue[0]);
  } else {
    wantsPlayback = false;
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
  if (nextIndex < queue.length || (repeat === 'all' && queue.length > 0)) {
    getStore().next();
    startQueuedSong(queue[nextIndex] ?? queue[0]);
  } else {
    wantsPlayback = false;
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
  const token = ++playToken;
  wantsPlayback = true;
  retireHowl(currentHowl);
  discardPreloaded();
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

  const start = (blobUrl: string | null) => {
    const startAt = initialSeek ?? 0;
    const source = blobUrl ? { url: blobUrl, transcoded: false } : streamSource(song, startAt);
    const howl = new Howl({
      src: [source.url],
      format: ['mp3'],
      html5: true,
      preload: 'metadata',
      volume: activeVolume(),
    });
    if (blobUrl) blobUrls.set(howl, blobUrl);
    streamOffset = source.transcoded ? Math.floor(startAt) : 0;
    currentTranscoded = source.transcoded;
    if (!source.transcoded && startAt > 0) howl.once('load', () => howl.seek(startAt));
    activateHowl(howl, song, playKey, startAt);
  };

  if (!isAudioCached(song)) {
    start(null);
    return;
  }
  openCachedAudio(song).then((blobUrl) => {
    if (token === playToken) start(blobUrl);
    else if (blobUrl) URL.revokeObjectURL(blobUrl);
  });
}

/* iOS suspends the AudioContext when the app is backgrounded and does not always
 * resume it on return. main.tsx unlocks once on the first gesture with
 * { once: true }, so that path never runs again — a session suspended mid-track
 * stayed silent until the app was force-quit. Re-check on every foreground. */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (Howler.ctx?.state === 'suspended') Howler.ctx.resume().catch(() => { });

    if (wantsPlayback && currentHowl && !isAudible(currentHowl)) {
      playErrors = 0;
      resumeHowl(currentHowl);
    }
  });
  window.addEventListener('online', () => {
    const { currentSong, progress } = getStore();
    if (!wantsPlayback || currentHowl || !currentSong) return;
    stallRecoveries = 0;
    _playSong(currentSong, undefined, false, true, progress);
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

    if (isAudible(currentHowl)) {
      wantsPlayback = false;
      if (currentHowl.playing()) currentHowl.pause();
      else audioNode(currentHowl)?.pause();
    } else {
      resumeHowl(currentHowl);
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    if (!currentHowl) return;
    seekTo(seconds);
    // Seeking resets the stall watchdog — the position legitimately jumped.
    lastSeenPosition = -1;
    stalledTicks = 0;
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
      usePlayerStore.setState({ queueIndex: index, currentSong: queue[index], progress: 0, isPlaying: true });
      startQueuedSong(queue[index]);
    }
  }, []);

  return { playIndividualSong, playSong, playAlbum, togglePlay, seek, skipTo, setVolume, toggleMute, next, previous };
}
