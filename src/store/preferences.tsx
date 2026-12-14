import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { LyricsSize } from '@/theme';

const STORAGE_KEY = 'karaokego.preferences.v1';

export type Preferences = {
  /** Size of lyric lines in the karaoke screen. */
  lyricsSize: LyricsSize;
  /** Shift between audio and lyrics, in seconds. Used from Phase 4. */
  syncOffset: number;
  /** Turns off entrance animations and the splash animation. */
  reduceMotion: boolean;
};

export const defaultPreferences: Preferences = {
  lyricsSize: 'medium',
  syncOffset: 0,
  reduceMotion: false,
};

type PreferencesContextValue = {
  preferences: Preferences;
  ready: boolean;
  setLyricsSize: (size: LyricsSize) => void;
  setSyncOffset: (offset: number) => void;
  setReduceMotion: (value: boolean) => void;
  resetPreferences: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) {
          return;
        }
        const stored = JSON.parse(raw) as Partial<Preferences>;
        setPreferences({
          ...defaultPreferences,
          ...stored,
          syncOffset: typeof stored.syncOffset === 'number' ? stored.syncOffset : defaultPreferences.syncOffset,
        });
      })
      .catch(() => {
        // A broken or missing value falls back to the defaults.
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

  const save = useCallback((next: Preferences) => {
    setPreferences(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
      // Saving a preference must never break the UI.
    });
  }, []);

  const setLyricsSize = useCallback(
    (lyricsSize: LyricsSize) => save({ ...preferences, lyricsSize }),
    [preferences, save],
  );

  const setSyncOffset = useCallback(
    (syncOffset: number) => save({ ...preferences, syncOffset }),
    [preferences, save],
  );

  const setReduceMotion = useCallback(
    (reduceMotion: boolean) => save({ ...preferences, reduceMotion }),
    [preferences, save],
  );

  const resetPreferences = useCallback(() => save(defaultPreferences), [save]);

  const value = useMemo(
    () => ({ preferences, ready, setLyricsSize, setSyncOffset, setReduceMotion, resetPreferences }),
    [preferences, ready, setLyricsSize, setSyncOffset, setReduceMotion, resetPreferences],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error('usePreferences must be used inside PreferencesProvider');
  }
  return value;
}

/** Reads Reduce motion when a provider exists, and stays false otherwise. */
export function useReducedMotion(): boolean {
  const value = useContext(PreferencesContext);
  return value?.preferences.reduceMotion ?? false;
}
