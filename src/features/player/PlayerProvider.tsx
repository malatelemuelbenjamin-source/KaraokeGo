/**
 * The real playback engine.
 *
 * expo-audio owns the clock. No timer advances the lyrics: screens read the
 * player status from here, and the status comes from the native player.
 */
/* The expo-audio player is a native controller, not React state. Calling its
 * methods and syncing our state from its status is the intended use. */
/* eslint-disable react-hooks/immutability, react-hooks/set-state-in-effect */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  currentSongId,
  cycleRepeat,
  EMPTY_QUEUE,
  enqueue,
  fromStoredQueue,
  nextIndex,
  playSingle,
  previousIndex,
  removeAt,
  selectAt,
  setShuffle,
  setRepeat,
  toStoredQueue,
  type Queue,
} from '@/features/player/queue';
import {
  loadPlaybackPreferences,
  loadStoredQueue,
  recordPlay,
  savePlaybackPreferences,
  saveStoredQueue,
  updateSongDuration,
} from '@/services/database';
import { useLibrary } from '@/store/library';
import type { ImportedSong, RepeatMode } from '@/types/audio';

/** Speeds offered in the player. Android accepts 0.1 to 2.0. */
export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

type PlayerContextValue = {
  /** The song that the native player holds. Null when nothing is loaded. */
  currentSong: ImportedSong | null;
  queue: Queue;
  positionMs: number;
  durationMs: number | null;
  progress: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isLoading: boolean;
  isLoaded: boolean;
  hasTrack: boolean;
  ended: boolean;
  error: string | null;
  volume: number;
  rate: number;
  repeat: RepeatMode;
  shuffle: boolean;
  playSong: (song: ImportedSong) => void;
  togglePlay: () => void;
  stop: () => void;
  seekToMs: (ms: number) => void;
  skipBySeconds: (seconds: number) => void;
  next: () => void;
  previous: () => void;
  addToQueue: (song: ImportedSong) => void;
  removeFromQueue: (position: number) => void;
  clearQueue: () => void;
  selectQueueItem: (position: number) => void;
  cycleRepeatMode: () => void;
  toggleShuffle: () => void;
  setVolume: (value: number) => void;
  setRate: (value: number) => void;
  dismissError: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

function toMs(seconds: number | undefined | null): number {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) {
    return 0;
  }
  return Math.round(seconds * 1000);
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { songs, ready, refresh } = useLibrary();
  const player = useAudioPlayer(null, { updateInterval: 250, keepAudioSessionActive: true });
  const status = useAudioPlayerStatus(player);

  const [queue, setQueue] = useState<Queue>(EMPTY_QUEUE);
  const [volume, setVolumeState] = useState(1);
  const [rate, setRateState] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const volumeRef = useRef(1);

  /**
   * Start playback. If Android refuses audio focus, the first request can be
   * delayed. After two seconds with no sound, retry once without focus.
   */
  const startPlayback = useCallback(() => {
    try {
      player.volume = volumeRef.current;
      player.play();
    } catch (playError) {
      setError(playError instanceof Error ? playError.message : 'Playback could not start.');
      return;
    }
    setTimeout(() => {
      const current = statusRef.current;
      if (current.playing || current.error || current.currentTime > 0 || focusFallbackRef.current) {
        return;
      }
      focusFallbackRef.current = true;
      console.warn('[karaokego] No audio after 2 s. Retrying without audio focus.');
      setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' })
        .then(() => {
          player.play();
        })
        .catch(() => undefined);
    }, 2000);
  }, [player]);

  /** seekTo returns void on some platforms, so wrap it safely. */
  const seekSafely = useCallback(
    (seconds: number): Promise<void> => {
      try {
        return Promise.resolve(player.seekTo(seconds)).catch(() => undefined);
      } catch {
        return Promise.resolve();
      }
    },
    [player],
  );

  const statusRef = useRef(status);
  const focusFallbackRef = useRef(false);

  /** Songs already finished in a shuffle pass, used by repeat off. */
  const playedInShuffleRef = useRef<Set<string>>(new Set());
  const autoplayRef = useRef(false);
  const loadedSongIdRef = useRef<string | null>(null);
  const recordedForRef = useRef<string | null>(null);
  const finishedRef = useRef(false);
  const queueRef = useRef(queue);
  const songsRef = useRef(songs);
  const preferencesLoadedRef = useRef(false);
  const queueLoadedRef = useRef(false);

  useEffect(() => {
    queueRef.current = queue;
    songsRef.current = songs;
    statusRef.current = status;
    volumeRef.current = volume;
  }, [queue, songs, status, volume]);

  const currentSong = useMemo(() => {
    const id = currentSongId(queue);
    return id ? songs.find((song) => song.id === id) ?? null : null;
  }, [queue, songs]);

  // Configure the audio session once.
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
      shouldRouteThroughEarpiece: false,
    }).catch((modeError: unknown) => {
      console.warn('[karaokego] Could not set the audio mode.', modeError);
    });
  }, []);

  // Restore saved settings.
  useEffect(() => {
    let active = true;
    loadPlaybackPreferences()
      .then((saved) => {
        if (!active || !saved) {
          return;
        }
        preferencesLoadedRef.current = true;
        if (typeof saved.volume === 'number') {
          setVolumeState(saved.volume);
          player.volume = saved.volume;
        }
        if (typeof saved.rate === 'number' && saved.rate > 0) {
          setRateState(saved.rate);
          player.setPlaybackRate(saved.rate);
        }
        if (saved.repeat) {
          setQueue((previous) => setRepeat(previous, saved.repeat as RepeatMode));
        }
        if (typeof saved.shuffle === 'boolean') {
          setQueue((previous) => setShuffle(previous, saved.shuffle as boolean));
        }
      })
      .catch(() => undefined);
    loadStoredQueue()
      .then((stored) => {
        if (!active || !stored) {
          return;
        }
        queueLoadedRef.current = true;
        setQueue((previous) => ({ ...fromStoredQueue(stored), repeat: previous.repeat, shuffle: previous.shuffle }));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [player]);

  // Drop saved queue items that no longer exist in the library.
  useEffect(() => {
    if (!ready) {
      return;
    }
    // Deferred so the effect does not cascade a render during mount.
    const timer = setTimeout(() => {
      setQueue((previous) => {
        const ids = previous.ids.filter((id) => songs.some((song) => song.id === id));
        if (ids.length === previous.ids.length) {
          return previous;
        }
        return { ...previous, ids, index: ids.length === 0 ? -1 : Math.min(Math.max(previous.index, 0), ids.length - 1) };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [ready, songs]);

  // A new shuffle pass starts when shuffle, repeat or the queue changes.
  useEffect(() => {
    const id = currentSongId(queueRef.current);
    playedInShuffleRef.current = new Set(id ? [id] : []);
    // Reset only when the shuffle pass changes, not on every track change.
  }, [queue.shuffle, queue.repeat, queue.ids]);

  // Load the current song into the native player.
  useEffect(() => {
    if (!currentSong) {
      if (loadedSongIdRef.current !== null) {
        loadedSongIdRef.current = null;
        recordedForRef.current = null;
        try {
          // Release the file so a cleared queue shows no stale duration.
          player.replace(null);
        } catch {
          // Nothing to release.
        }
        setEnded(false);
      }
      return;
    }
    if (loadedSongIdRef.current === currentSong.id) {
      return;
    }

    loadedSongIdRef.current = currentSong.id;
    recordedForRef.current = null;
    finishedRef.current = false;
    setError(null);
    setEnded(false);

    try {
      player.replace({ uri: currentSong.fileUri });
      if (autoplayRef.current) {
        autoplayRef.current = false;
        // play() sets "play when ready"; startPlayback also retries a slow start.
        startPlayback();
      }
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : 'This audio file could not be loaded.';
      setTimeout(() => setError(message), 0);
    }
  }, [currentSong, player, startPlayback]);

  // Re-apply our settings after a source change.
  useEffect(() => {
    if (!status.isLoaded) {
      return;
    }
    player.volume = volume;
    player.setPlaybackRate(rate);
  }, [player, rate, status.isLoaded, volume]);

  // Show a native playback error instead of a silent player.
  useEffect(() => {
    if (!status.error) {
      return;
    }
    const message = status.error;
    const timer = setTimeout(() => setError(message), 0);
    return () => clearTimeout(timer);
  }, [status.error]);

  // Persist settings and the queue.
  useEffect(() => {
    if (!preferencesLoadedRef.current) {
      return;
    }
    savePlaybackPreferences({ volume, rate, repeat: queue.repeat, shuffle: queue.shuffle }).catch(() => undefined);
  }, [volume, rate, queue.repeat, queue.shuffle]);

  useEffect(() => {
    if (!queueLoadedRef.current) {
      return;
    }
    saveStoredQueue(toStoredQueue(queue)).catch(() => undefined);
  }, [queue]);

  // Record a real play event when audio starts.
  useEffect(() => {
    if (!status.playing || !currentSong) {
      return;
    }
    if (recordedForRef.current === currentSong.id) {
      return;
    }
    recordedForRef.current = currentSong.id;
    recordPlay(currentSong.id)
      .then(() => refresh())
      .catch((playError: unknown) => {
        console.warn('[karaokego] Could not save the play event.', playError);
      });
  }, [status.playing, currentSong, refresh]);

  // Keep the stored duration once the player knows it.
  useEffect(() => {
    const durationMs = toMs(status.duration);
    if (!currentSong || durationMs <= 0 || currentSong.durationMs !== null) {
      return;
    }
    updateSongDuration(currentSong.id, durationMs)
      .then(() => refresh())
      .catch(() => undefined);
  }, [currentSong, status.duration, refresh]);

  const playQueueIndex = useCallback((position: number, autoplay = true) => {
    if (position < 0) {
      return;
    }
    autoplayRef.current = autoplay;
    setEnded(false);
    setQueue((previous) => selectAt(previous, position));
  }, []);

  const goNext = useCallback(
    (auto = false) => {
      const activeQueue = queueRef.current;

      // Shuffle with repeat off plays every queued song once, then stops.
      if (auto && activeQueue.shuffle && activeQueue.repeat === 'off') {
        const playingId = currentSongId(activeQueue);
        if (playingId) {
          playedInShuffleRef.current.add(playingId);
        }
        const remaining = activeQueue.ids.filter((id) => !playedInShuffleRef.current.has(id));
        if (remaining.length === 0) {
          setEnded(true);
          player.pause();
          return;
        }
        const nextId = remaining[Math.floor(Math.random() * remaining.length)];
        playQueueIndex(activeQueue.ids.indexOf(nextId));
        return;
      }

      const position = nextIndex(activeQueue, { auto });
      if (position < 0) {
        if (!auto) {
          return;
        }
        // End of the queue: stop at the end of the last song.
        setEnded(true);
        player.pause();
        return;
      }
      if (position === activeQueue.index) {
        void seekSafely(0).then(() => player.play());
        return;
      }
      playQueueIndex(position);
    },
    [playQueueIndex, player, seekSafely],
  );

  // End of a song.
  useEffect(() => {
    if (!status.didJustFinish) {
      finishedRef.current = false;
      return;
    }
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    goNext(true);
  }, [status.didJustFinish, goNext]);

  const playSong = useCallback(
    (song: ImportedSong) => {
      const activeQueue = queueRef.current;
      const existing = activeQueue.ids.indexOf(song.id);
      autoplayRef.current = true;
      setEnded(false);
      setError(null);
      if (!activeQueue.ids.includes(song.id)) {
        // Keep the songs that are already queued, then select this one.
        const withSong = enqueue(activeQueue, song.id);
        setQueue(selectAt(withSong, withSong.ids.indexOf(song.id)));
        return;
      }
      if (existing === activeQueue.index && loadedSongIdRef.current === song.id) {
        void seekSafely(0).then(() => player.play());
        return;
      }
      setQueue(selectAt(activeQueue, existing));
    },
    [player, seekSafely],
  );

  const togglePlay = useCallback(() => {
    if (!currentSong) {
      const first = songsRef.current[0];
      if (!first) {
        setError('No songs yet. Import an audio file first.');
        return;
      }
      autoplayRef.current = true;
      setQueue((previous) => (previous.ids.length > 0 ? previous : playSingle(first.id, previous)));
      if (queueRef.current.ids.length > 0) {
        try {
          player.play();
        } catch {
          setError('Playback could not start.');
        }
      }
      return;
    }
    if (ended || status.didJustFinish) {
      // The track is over: start it again from the first second.
      setEnded(false);
      void seekSafely(0).then(() => player.play());
      return;
    }
    if (status.playing) {
      player.pause();
    } else {
      startPlayback();
    }
  }, [currentSong, ended, player, seekSafely, startPlayback, status.didJustFinish, status.isLoaded, status.playing]);

  const stop = useCallback(() => {
    player.pause();
    void seekSafely(0);
    setEnded(false);
  }, [player, seekSafely]);

  const seekToMs = useCallback(
    (ms: number) => {
      if (!Number.isFinite(ms)) {
        return;
      }
      const durationMs = toMs(status.duration) || currentSong?.durationMs || 0;
      const clamped = Math.min(Math.max(ms, 0), durationMs > 0 ? durationMs : ms);
      setEnded(false);
      void seekSafely(clamped / 1000);
    },
    [currentSong, seekSafely, status.duration],
  );

  const skipBySeconds = useCallback(
    (seconds: number) => {
      seekToMs(toMs(status.currentTime) + seconds * 1000);
    },
    [seekToMs, status.currentTime],
  );

  const next = useCallback(() => goNext(false), [goNext]);

  const previous = useCallback(() => {
    const activeQueue = queueRef.current;
    if (toMs(status.currentTime) > 3000) {
      seekToMs(0);
      return;
    }
    const position = previousIndex(activeQueue);
    if (position < 0) {
      return;
    }
    playQueueIndex(position);
  }, [playQueueIndex, seekToMs, status.currentTime]);

  const addToQueue = useCallback((song: ImportedSong) => {
    setQueue((previous) => enqueue(previous, song.id));
  }, []);

  const removeFromQueue = useCallback(
    (position: number) => {
      const wasCurrent = queueRef.current.index === position;
      setQueue((previous) => removeAt(previous, position));
      if (wasCurrent && status.playing) {
        autoplayRef.current = true;
      }
    },
    [status.playing],
  );

  const clearQueue = useCallback(() => {
    autoplayRef.current = false;
    player.pause();
    void seekSafely(0);
    loadedSongIdRef.current = null;
    setQueue(EMPTY_QUEUE);
    setEnded(false);
  }, [player, seekSafely]);

  const selectQueueItem = useCallback((position: number) => playQueueIndex(position), [playQueueIndex]);

  const cycleRepeatMode = useCallback(() => {
    setQueue((previous) => setRepeat(previous, cycleRepeat(previous.repeat)));
  }, []);

  const toggleShuffle = useCallback(() => {
    setQueue((previous) => setShuffle(previous, !previous.shuffle));
  }, []);

  const changeVolume = useCallback(
    (value: number) => {
      const clamped = Math.min(Math.max(value, 0), 1);
      setVolumeState(clamped);
      // expo-audio exposes volume as a writable property on the player.
      player.volume = clamped;
    },
    [player],
  );

  const changeRate = useCallback(
    (value: number) => {
      const clamped = Math.min(Math.max(value, 0.1), 2);
      setRateState(clamped);
      try {
        player.setPlaybackRate(clamped);
      } catch (rateError) {
        console.warn('[karaokego] Playback speed is not supported here.', rateError);
      }
    },
    [player],
  );

  const durationMs = useMemo(() => {
    if (!currentSong) {
      return null;
    }
    const fromStatus = toMs(status.duration);
    if (fromStatus > 0) {
      return fromStatus;
    }
    return currentSong?.durationMs ?? null;
  }, [currentSong, status.duration]);

  const positionMs = currentSong ? toMs(status.currentTime) : 0;
  const errorMessage = error ?? status.error ?? null;
  const isLoading = Boolean(currentSong) && !status.isLoaded && !errorMessage;

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentSong,
      queue,
      positionMs,
      durationMs,
      progress: durationMs && durationMs > 0 ? Math.min(Math.max(positionMs / durationMs, 0), 1) : 0,
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      isLoading,
      isLoaded: status.isLoaded,
      hasTrack: currentSong !== null,
      ended,
      error: errorMessage,
      volume,
      rate,
      repeat: queue.repeat,
      shuffle: queue.shuffle,
      playSong,
      togglePlay,
      stop,
      seekToMs,
      skipBySeconds,
      next,
      previous,
      addToQueue,
      removeFromQueue,
      clearQueue,
      selectQueueItem,
      cycleRepeatMode,
      toggleShuffle,
      setVolume: changeVolume,
      setRate: changeRate,
      dismissError: () => setError(null),
    }),
    [
      currentSong,
      queue,
      positionMs,
      durationMs,
      status.playing,
      status.isBuffering,
      status.isLoaded,
      isLoading,
      ended,
      errorMessage,
      volume,
      rate,
      playSong,
      togglePlay,
      stop,
      seekToMs,
      skipBySeconds,
      next,
      previous,
      addToQueue,
      removeFromQueue,
      clearQueue,
      selectQueueItem,
      cycleRepeatMode,
      toggleShuffle,
      changeVolume,
      changeRate,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used inside PlayerProvider');
  }
  return context;
}
