/**
 * Song and lyrics types.
 * The shapes follow the LRCLIB v1 lyrics record.
 * https://lrclib.net/docs
 */

/** Raw record as LRCLIB returns it. Never store this object as content. */
export type LrclibRecord = {
  id: number;
  name?: string;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number;
  instrumental: boolean;
  hasWordSync?: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
};

/** Metadata for a song card or a saved favorite. It holds no lyrics text. */
export type SongSummary = {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number;
  instrumental: boolean;
  hasSyncedLyrics: boolean;
  hasPlainLyrics: boolean;
  hasWordSync: boolean;
};

/** A full record, with the lyrics text from LRCLIB. */
export type SongDetail = SongSummary & {
  plainLyrics: string | null;
  syncedLyrics: string | null;
};

export type SongQuery = {
  title?: string;
  artist?: string;
};

export type SearchHistoryEntry = {
  title: string;
  artist: string;
  searchedAt: number;
};

/**
 * Some LRCLIB records carry the text "null" or "undefined" as the album name.
 * They are shown as no album, not as the word null.
 */
export function normalizeAlbumName(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const album = value.trim();
  if (!album || album.toLowerCase() === 'null' || album.toLowerCase() === 'undefined') {
    return null;
  }
  return album;
}

export function toSongSummary(record: LrclibRecord): SongSummary {
  return {
    id: record.id,
    trackName: record.trackName.trim(),
    artistName: record.artistName.trim(),
    albumName: normalizeAlbumName(record.albumName),
    duration: record.duration,
    instrumental: record.instrumental === true,
    hasSyncedLyrics: typeof record.syncedLyrics === 'string' && record.syncedLyrics.trim().length > 0,
    hasPlainLyrics: typeof record.plainLyrics === 'string' && record.plainLyrics.trim().length > 0,
    hasWordSync: record.hasWordSync === true,
  };
}

export function toSongDetail(record: LrclibRecord): SongDetail {
  return {
    ...toSongSummary(record),
    plainLyrics: record.plainLyrics ?? null,
    syncedLyrics: record.syncedLyrics ?? null,
  };
}

export function isLrclibRecord(value: unknown): value is LrclibRecord {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Partial<LrclibRecord>;
  return (
    typeof record.id === 'number' &&
    typeof record.trackName === 'string' &&
    typeof record.artistName === 'string' &&
    typeof record.duration === 'number'
  );
}
