/**
 * Lyric types for the Phase 4 engine.
 *
 * A parsed lyric line only holds text that came from LRCLIB or from the user.
 * The parser never adds, guesses or rewords a line.
 */

/** Tags that an LRC file may carry. Unknown tags stay in `raw`. */
export type LrcMetadata = {
  /** `[ti:...]` */
  title: string | null;
  /** `[ar:...]` */
  artist: string | null;
  /** `[al:...]` */
  album: string | null;
  /** `[by:...]` */
  author: string | null;
  /**
   * `[offset:...]` in milliseconds.
   * A positive value moves the lyrics earlier, as the LRC format defines.
   */
  offsetMs: number;
  /** Every tag found, with the key in lower case. */
  raw: Record<string, string>;
};

/** One display line of a lyric document. */
export type LyricLine = {
  /** Position in the document after sorting. */
  index: number;
  /** Milliseconds from the start of the song. `null` for plain lyrics. */
  timeMs: number | null;
  /** The lyric text, with timestamps removed. */
  text: string;
  /** The original line, for debugging. */
  raw: string;
};

/** A line that is part of a synchronized lyric document. */
export type SyncedLyricLine = LyricLine & { timeMs: number };

/** The result of parsing an LRC text. */
export type LrcParseResult = {
  /** Lines with a time, sorted from first to last. */
  lines: SyncedLyricLine[];
  metadata: LrcMetadata;
  /** Lines that had text but no usable timestamp. They are not shown as timed. */
  untimedCount: number;
  /** True when at least one line has a timestamp. */
  hasTimestamps: boolean;
};

export type LyricsKind = 'synced' | 'plain' | 'empty';

/** Where the text came from. It is shown to the user, so it must be true. */
export type LyricsSource = 'lrclib-synced' | 'lrclib-plain' | 'none';

/**
 * A full lyric document for one song.
 * `kind` decides how the karaoke screen shows it.
 */
export type LyricsDocument = {
  kind: LyricsKind;
  lines: LyricLine[];
  metadata: LrcMetadata;
  source: LyricsSource;
  /** Lines that were skipped while parsing. A diagnostic only. */
  skippedLines: number;
};

/** The lyrics fields of an LRCLIB record. */
export type LyricsInput = {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};
