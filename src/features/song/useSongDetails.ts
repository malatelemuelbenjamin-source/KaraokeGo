import { useCallback, useEffect, useRef, useState } from 'react';

import { describeError, getSongById, LrclibError } from '@/services/lrclib';
import type { SongDetail } from '@/types/song';

export type SongStatus = 'idle' | 'loading' | 'success' | 'error';

export type SongErrorInfo = { title: string; message: string; canRetry: boolean };

type LoadedSong = {
  id: number;
  status: 'success' | 'error';
  song: SongDetail | null;
  error: SongErrorInfo | null;
};

type SongDetailsState = {
  status: SongStatus;
  song: SongDetail | null;
  error: SongErrorInfo | null;
  reload: () => void;
};

/**
 * Loads one full LRCLIB record by id.
 * The status is derived from the loaded id, so a new id shows loading at once.
 */
export function useSongDetails(id: number | null): SongDetailsState {
  const [loaded, setLoaded] = useState<LoadedSong | null>(null);
  const [attempt, setAttempt] = useState(0);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (id === null) {
      controllerRef.current?.abort();
      return;
    }

    const controller = new AbortController();
    controllerRef.current?.abort();
    controllerRef.current = controller;

    getSongById(id, { signal: controller.signal })
      .then((detail) => {
        if (controller.signal.aborted) {
          return;
        }
        setLoaded({ id, status: 'success', song: detail, error: null });
      })
      .catch((caught) => {
        if (controller.signal.aborted || (caught instanceof LrclibError && caught.kind === 'aborted')) {
          return;
        }
        setLoaded({ id, status: 'error', song: null, error: describeError(caught) });
      });

    return () => {
      controller.abort();
    };
  }, [id, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  if (id === null) {
    return { status: 'idle', song: null, error: null, reload };
  }

  const isCurrent = loaded?.id === id;
  if (!isCurrent) {
    return { status: 'loading', song: null, error: null, reload };
  }

  return {
    status: loaded.status,
    song: loaded.status === 'success' ? loaded.song : null,
    error: loaded.error,
    reload,
  };
}
