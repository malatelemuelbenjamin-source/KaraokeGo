/**
 * Local storage for imported songs, play events and player preferences.
 *
 * Native builds use SQLite (`karaokego.db`). The web preview and any device
 * where SQLite cannot open fall back to an in-memory store, so the screen still
 * works; the fallback loses its rows when the app reloads.
 *
 * No table is dropped and no existing row is deleted by a migration.
 */
import * as SQLite from 'expo-sqlite';

import type { ImportedSong, PlayEvent, PlaybackPreferences, RepeatMode } from '@/types/audio';

const DATABASE_NAME = 'karaokego.db';
const DATABASE_VERSION = 1;

export type StorageKind = 'sqlite' | 'memory';

type SongRow = {
  id: string;
  title: string;
  artist: string | null;
  album: string | null;
  duration_ms: number | null;
  file_uri: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  imported_at: number;
  last_played_at: number | null;
  play_count: number;
};

type EventRow = {
  id: number;
  song_id: string;
  played_at: number;
};

let database: SQLite.SQLiteDatabase | null = null;
let opening: Promise<SQLite.SQLiteDatabase | null> | null = null;
let storageKind: StorageKind = 'memory';

/** The web preview can wait forever for the wasm build, so give it a limit. */
const OPEN_TIMEOUT_MS = 4000;

const memory = {
  songs: [] as ImportedSong[],
  events: [] as PlayEvent[],
  preferences: new Map<string, string>(),
  nextEventId: 1,
};

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = versionRow?.user_version ?? 0;
  if (version >= DATABASE_VERSION) {
    return;
  }

  await db.execAsync(`
CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  artist TEXT,
  album TEXT,
  duration_ms INTEGER,
  file_uri TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  imported_at INTEGER NOT NULL,
  last_played_at INTEGER,
  play_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS songs_file_name ON songs (file_name);
CREATE TABLE IF NOT EXISTS play_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  song_id TEXT NOT NULL,
  played_at INTEGER NOT NULL,
  position_ms INTEGER
);
CREATE INDEX IF NOT EXISTS play_events_song ON play_events (song_id, played_at DESC);
CREATE TABLE IF NOT EXISTS playlists (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS playlist_items (
  playlist_id TEXT NOT NULL,
  song_id TEXT NOT NULL,
  position INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS player_state (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`);

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

async function open(): Promise<SQLite.SQLiteDatabase | null> {
  if (database) {
    return database;
  }
  if (!opening) {
    opening = (async () => {
      try {
        const db = await Promise.race([
          SQLite.openDatabaseAsync(DATABASE_NAME),
          new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('SQLite did not open in time')), OPEN_TIMEOUT_MS);
          }),
        ]);
        await migrate(db);
        database = db;
        storageKind = 'sqlite';
        return db;
      } catch (error) {
        console.warn('[karaokego] SQLite is not available. Imported music uses memory.', error);
        storageKind = 'memory';
        return null;
      }
    })();
  }
  return opening;
}

/** Opens the database once. Returns which store is in use. */
export async function initStorage(): Promise<StorageKind> {
  await open();
  return storageKind;
}

export function getStorageKind(): StorageKind {
  return storageKind;
}

function rowToSong(row: SongRow): ImportedSong {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    album: row.album,
    durationMs: row.duration_ms,
    fileUri: row.file_uri,
    fileName: row.file_name,
    fileSize: row.file_size,
    mimeType: row.mime_type,
    importedAt: row.imported_at,
    lastPlayedAt: row.last_played_at,
    playCount: row.play_count,
  };
}

export async function listSongs(): Promise<ImportedSong[]> {
  const db = await open();
  if (!db) {
    return [...memory.songs].sort((a, b) => b.importedAt - a.importedAt);
  }
  const rows = await db.getAllAsync<SongRow>('SELECT * FROM songs ORDER BY imported_at DESC');
  return rows.map(rowToSong);
}

export async function getSong(id: string): Promise<ImportedSong | null> {
  const db = await open();
  if (!db) {
    return memory.songs.find((song) => song.id === id) ?? null;
  }
  const row = await db.getFirstAsync<SongRow>('SELECT * FROM songs WHERE id = ?', id);
  return row ? rowToSong(row) : null;
}

export async function insertSong(song: ImportedSong): Promise<void> {
  const db = await open();
  if (!db) {
    memory.songs = [song, ...memory.songs.filter((item) => item.id !== song.id)];
    return;
  }
  await db.runAsync(
    `INSERT OR REPLACE INTO songs
      (id, title, artist, album, duration_ms, file_uri, file_name, file_size, mime_type, imported_at, last_played_at, play_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    song.id,
    song.title,
    song.artist,
    song.album,
    song.durationMs,
    song.fileUri,
    song.fileName,
    song.fileSize,
    song.mimeType,
    song.importedAt,
    song.lastPlayedAt,
    song.playCount,
  );
}

export async function updateSongDuration(id: string, durationMs: number): Promise<void> {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    return;
  }
  const db = await open();
  if (!db) {
    memory.songs = memory.songs.map((song) =>
      song.id === id && song.durationMs === null ? { ...song, durationMs } : song,
    );
    return;
  }
  await db.runAsync('UPDATE songs SET duration_ms = ? WHERE id = ? AND duration_ms IS NULL', durationMs, id);
}

export async function deleteSongRecord(id: string): Promise<void> {
  const db = await open();
  if (!db) {
    memory.songs = memory.songs.filter((song) => song.id !== id);
    memory.events = memory.events.filter((event) => event.songId !== id);
    return;
  }
  await db.runAsync('DELETE FROM songs WHERE id = ?', id);
}

export async function findDuplicateSong(fileName: string, fileSize: number | null): Promise<ImportedSong | null> {
  const db = await open();
  if (!db) {
    const match = memory.songs.find(
      (song) => song.fileName === fileName && (fileSize === null || song.fileSize === fileSize),
    );
    return match ?? null;
  }
  const row = fileSize === null
    ? await db.getFirstAsync<SongRow>('SELECT * FROM songs WHERE file_name = ? LIMIT 1', fileName)
    : await db.getFirstAsync<SongRow>(
        'SELECT * FROM songs WHERE file_name = ? AND file_size = ? LIMIT 1',
        fileName,
        fileSize,
      );
  return row ? rowToSong(row) : null;
}

/** Writes a real play event and updates the counters for that song. */
export async function recordPlay(songId: string, playedAt = Date.now()): Promise<void> {
  const db = await open();
  if (!db) {
    memory.events = [
      { id: memory.nextEventId, songId, playedAt },
      ...memory.events,
    ];
    memory.nextEventId += 1;
    memory.songs = memory.songs.map((song) =>
      song.id === songId ? { ...song, playCount: song.playCount + 1, lastPlayedAt: playedAt } : song,
    );
    return;
  }
  await db.runAsync('INSERT INTO play_events (song_id, played_at) VALUES (?, ?)', songId, playedAt);
  await db.runAsync(
    'UPDATE songs SET play_count = play_count + 1, last_played_at = ? WHERE id = ?',
    playedAt,
    songId,
  );
}

export async function listRecentSongs(limit = 20): Promise<{ song: ImportedSong; playedAt: number }[]> {
  const db = await open();
  if (!db) {
    return memory.events
      .filter((event) => memory.songs.some((song) => song.id === event.songId))
      .slice(0, limit)
      .map((event) => ({
        song: memory.songs.find((song) => song.id === event.songId) as ImportedSong,
        playedAt: event.playedAt,
      }));
  }
  const rows = await db.getAllAsync<SongRow & { event_played_at: number }>(
    `SELECT songs.*, play_events.played_at AS event_played_at
     FROM play_events
     INNER JOIN songs ON songs.id = play_events.song_id
     ORDER BY play_events.played_at DESC
     LIMIT ?`,
    limit,
  );
  return rows.map((row) => ({ song: rowToSong(row), playedAt: row.event_played_at }));
}

export async function listPlayEvents(limit = 50): Promise<PlayEvent[]> {
  const db = await open();
  if (!db) {
    return memory.events.slice(0, limit);
  }
  const rows = await db.getAllAsync<EventRow>(
    'SELECT id, song_id, played_at FROM play_events ORDER BY played_at DESC LIMIT ?',
    limit,
  );
  return rows.map((row) => ({ id: row.id, songId: row.song_id, playedAt: row.played_at }));
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await open();
  if (!db) {
    return memory.preferences.get(key) ?? null;
  }
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM player_state WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  const db = await open();
  if (!db) {
    memory.preferences.set(key, value);
    return;
  }
  await db.runAsync(
    'INSERT OR REPLACE INTO player_state (key, value) VALUES (?, ?)',
    key,
    value,
  );
}

const PLAYER_PREFERENCES_KEY = 'playback.preferences.v1';
const QUEUE_KEY = 'playback.queue.v1';

export async function loadPlaybackPreferences(): Promise<Partial<PlaybackPreferences> | null> {
  const raw = await getPreference(PLAYER_PREFERENCES_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PlaybackPreferences>;
    const repeat: RepeatMode =
      parsed.repeat === 'one' || parsed.repeat === 'all' ? parsed.repeat : 'off';
    return {
      volume: typeof parsed.volume === 'number' ? Math.min(Math.max(parsed.volume, 0), 1) : undefined,
      rate: typeof parsed.rate === 'number' ? parsed.rate : undefined,
      repeat,
      shuffle: parsed.shuffle === true,
    };
  } catch {
    return null;
  }
}

export async function savePlaybackPreferences(preferences: PlaybackPreferences): Promise<void> {
  await setPreference(PLAYER_PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function loadStoredQueue(): Promise<unknown | null> {
  const raw = await getPreference(QUEUE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export async function saveStoredQueue(value: unknown): Promise<void> {
  await setPreference(QUEUE_KEY, JSON.stringify(value));
}
