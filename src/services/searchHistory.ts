import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SearchHistoryEntry } from '../types/song';

const STORAGE_KEY = 'karaokego.searchHistory.v1';
const MAX_ENTRIES = 8;

/** Search history. It stores the query only, never API answers. */
export async function loadSearchHistory(): Promise<SearchHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isEntry).slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

/** Adds one query to the top and drops older copies of it. */
export async function addSearchHistory(entry: { title: string; artist: string }): Promise<SearchHistoryEntry[]> {
  const title = entry.title.trim();
  const artist = entry.artist.trim();
  if (!title && !artist) {
    return loadSearchHistory();
  }

  const current = await loadSearchHistory();
  const key = `${title.toLowerCase()}|${artist.toLowerCase()}`;
  const next = [
    { title, artist, searchedAt: Date.now() },
    ...current.filter((item) => `${item.title.toLowerCase()}|${item.artist.toLowerCase()}` !== key),
  ].slice(0, MAX_ENTRIES);

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // A storage failure must not stop the search.
  }
  return next;
}

export async function clearSearchHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: the list is already empty in the UI.
  }
}

function isEntry(value: unknown): value is SearchHistoryEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const entry = value as Partial<SearchHistoryEntry>;
  return typeof entry.title === 'string' && typeof entry.artist === 'string';
}
