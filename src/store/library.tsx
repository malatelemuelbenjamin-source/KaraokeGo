/**
 * Imported music library. The database is the source of truth; this provider
 * keeps the screen in sync and marks songs whose audio file is gone.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  audioFileExists,
  describeImportResult,
  importAudioFile,
  importErrorMessage,
  removeAudioFile,
  type ImportResult,
} from '@/services/audioImport';
import {
  deleteSongRecord,
  initStorage,
  listSongs,
  type StorageKind,
} from '@/services/database';
import type { ImportedSong } from '@/types/audio';

type LibraryContextValue = {
  songs: ImportedSong[];
  ready: boolean;
  storageKind: StorageKind;
  missingIds: string[];
  importing: boolean;
  lastMessage: string | null;
  importSong: () => Promise<ImportResult>;
  deleteSong: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  clearMessage: () => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [songs, setSongs] = useState<ImportedSong[]>([]);
  const [ready, setReady] = useState(false);
  const [storageKind, setStorageKind] = useState<StorageKind>('memory');
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const kind = await initStorage();
    const rows = await listSongs();
    if (!mounted.current) {
      return;
    }
    setStorageKind(kind);
    setSongs(rows);
    setMissingIds(rows.filter((song) => !audioFileExists(song.fileUri)).map((song) => song.id));
    setReady(true);
  }, []);

  useEffect(() => {
    refresh().catch((error) => {
      console.warn('[karaokego] Could not read the music library.', error);
      if (mounted.current) {
        setReady(true);
      }
    });
  }, [refresh]);

  const importSong = useCallback(async () => {
    setImporting(true);
    setLastMessage(null);
    try {
      const result = await importAudioFile();
      if (result.status === 'imported' || result.status === 'duplicate') {
        await refresh();
      }
      if (result.status === 'invalid') {
        setLastMessage(importErrorMessage(result.reason));
      } else if (result.status === 'error') {
        setLastMessage(result.message);
      } else {
        setLastMessage(describeImportResult(result));
      }
      return result;
    } finally {
      if (mounted.current) {
        setImporting(false);
      }
    }
  }, [refresh]);

  const deleteSong = useCallback(
    async (id: string) => {
      const song = songs.find((item) => item.id === id);
      await deleteSongRecord(id);
      if (song) {
        await removeAudioFile(song.fileUri);
      }
      setLastMessage(song ? `Removed ${song.title} from your library.` : null);
      await refresh();
    },
    [refresh, songs],
  );

  const clearMessage = useCallback(() => setLastMessage(null), []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      songs,
      ready,
      storageKind,
      missingIds,
      importing,
      lastMessage,
      importSong,
      deleteSong,
      refresh,
      clearMessage,
    }),
    [songs, ready, storageKind, missingIds, importing, lastMessage, importSong, deleteSong, refresh, clearMessage],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used inside LibraryProvider');
  }
  return context;
}
