import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { SongSummary } from '@/types/song';

const STORAGE_KEY = 'karaokego.favorites.v1';
const MAX_FAVORITES = 500;

/**
 * Saved songs. Only metadata is stored. Lyrics and audio are never copied.
 * Phase 6 moves this to the SQLite library.
 */
type FavoritesContextValue = {
  favorites: SongSummary[];
  ready: boolean;
  isFavorite: (id: number) => boolean;
  toggleFavorite: (song: SongSummary) => void;
  removeFavorite: (id: number) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<SongSummary[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) {
          return;
        }
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter(isSongSummary));
        }
      })
      .catch(() => {
        // A broken list falls back to empty.
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const save = useCallback((next: SongSummary[]) => {
    setFavorites(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
      // Keep the list in memory if the write fails.
    });
  }, []);

  const isFavorite = useCallback((id: number) => favorites.some((song) => song.id === id), [favorites]);

  const toggleFavorite = useCallback(
    (song: SongSummary) => {
      const exists = favorites.some((item) => item.id === song.id);
      const next = exists
        ? favorites.filter((item) => item.id !== song.id)
        : [toStoredSummary(song), ...favorites].slice(0, MAX_FAVORITES);
      save(next);
    },
    [favorites, save],
  );

  const removeFavorite = useCallback(
    (id: number) => save(favorites.filter((item) => item.id !== id)),
    [favorites, save],
  );

  const value = useMemo(
    () => ({ favorites, ready, isFavorite, toggleFavorite, removeFavorite }),
    [favorites, ready, isFavorite, toggleFavorite, removeFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const value = useContext(FavoritesContext);
  if (!value) {
    throw new Error('useFavorites must be used inside FavoritesProvider');
  }
  return value;
}

function toStoredSummary(song: SongSummary): SongSummary {
  return {
    id: song.id,
    trackName: song.trackName,
    artistName: song.artistName,
    albumName: song.albumName,
    duration: song.duration,
    instrumental: song.instrumental,
    hasSyncedLyrics: song.hasSyncedLyrics,
    hasPlainLyrics: song.hasPlainLyrics,
    hasWordSync: song.hasWordSync,
  };
}

function isSongSummary(value: unknown): value is SongSummary {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const song = value as Partial<SongSummary>;
  return (
    typeof song.id === 'number' &&
    typeof song.trackName === 'string' &&
    typeof song.artistName === 'string' &&
    typeof song.duration === 'number'
  );
}
