import { useCallback, useEffect, useRef, useState } from 'react';

import { describeError, LrclibError, searchSongs } from '@/services/lrclib';
import type { SongSummary } from '@/types/song';

export type SearchStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export type SearchErrorInfo = { title: string; message: string; canRetry: boolean };

type UseSongSearchOptions = {
  title: string;
  artist: string;
  /** Delay before the query is sent while the user types. */
  debounceMs?: number;
  /** The search results screen turns the delay off. */
  enabled?: boolean;
};

/**
 * Debounced LRCLIB search.
 * - one request per quiet query
 * - the old request is cancelled when the query changes
 * - the same query is not sent twice
 */
export function useSongSearch({ title, artist, debounceMs = 500, enabled = true }: UseSongSearchOptions) {
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [results, setResults] = useState<SongSummary[]>([]);
  const [error, setError] = useState<SearchErrorInfo | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenceRef = useRef(0);
  const lastQueryRef = useRef('');

  const cancelPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const run = useCallback(
    async (rawTitle: string, rawArtist: string, force = false) => {
      const nextTitle = rawTitle.trim();
      const nextArtist = rawArtist.trim();
      const key = `${nextTitle.toLowerCase()}|${nextArtist.toLowerCase()}`;

      if (!nextTitle && !nextArtist) {
        cancelPending();
        sequenceRef.current += 1;
        lastQueryRef.current = '';
        setStatus('idle');
        setResults([]);
        setError(null);
        return;
      }

      if (!force && key === lastQueryRef.current) {
        return;
      }

      cancelPending();
      const controller = new AbortController();
      controllerRef.current = controller;
      const sequence = sequenceRef.current + 1;
      sequenceRef.current = sequence;

      setStatus('loading');
      setError(null);

      try {
        const found = await searchSongs({ title: nextTitle, artist: nextArtist }, { signal: controller.signal });
        if (sequence !== sequenceRef.current) {
          return;
        }
        lastQueryRef.current = key;
        setResults(found);
        setStatus(found.length > 0 ? 'success' : 'empty');
      } catch (caught) {
        if (sequence !== sequenceRef.current || (caught instanceof LrclibError && caught.kind === 'aborted')) {
          return;
        }
        lastQueryRef.current = '';
        setResults([]);
        setError(describeError(caught));
        setStatus('error');
      }
    },
    [cancelPending],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const nextTitle = title.trim();
    const nextArtist = artist.trim();

    if (!nextTitle && !nextArtist) {
      cancelPending();
      sequenceRef.current += 1;
      lastQueryRef.current = '';
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void run(nextTitle, nextArtist);
    }, debounceMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [artist, cancelPending, debounceMs, enabled, run, title]);

  useEffect(() => {
    return () => {
      cancelPending();
    };
  }, [cancelPending]);

  /**
   * Sends the current query now and skips the wait.
   * A query that is already loaded is not sent again.
   */
  const searchNow = useCallback(async () => {
    cancelPending();
    await run(title, artist);
  }, [artist, cancelPending, run, title]);

  /** Sends the last query again after an error. */
  const retry = useCallback(async () => {
    lastQueryRef.current = '';
    await searchNow();
  }, [searchNow]);

  // An empty query shows the history area, not a stale result list.
  const isEmptyQuery = !title.trim() && !artist.trim();

  return {
    status: isEmptyQuery ? ('idle' as SearchStatus) : status,
    results: isEmptyQuery ? [] : results,
    error: isEmptyQuery ? null : error,
    searchNow,
    retry,
  };
}
