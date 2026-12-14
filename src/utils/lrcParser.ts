import type {
  LrcMetadata,
  LrcParseResult,
  LyricLine,
  LyricsDocument,
  LyricsInput,
  SyncedLyricLine,
} from '../types/lyrics';

/**
 * LRC parser.
 *
 * Handles:
 * - `[mm:ss]`, `[mm:ss.xx]` and `[mm:ss:xx]` timestamps
 * - many timestamps on one line
 * - `[ar:]`, `[ti:]`, `[al:]`, `[by:]` and `[offset:]` tags
 * - empty lines, malformed timestamps, duplicate times and untimed text
 *
 * It never throws and never invents a line. Bad input becomes an empty
 * document, a skipped line or an untimed line.
 */

/** `[mm:ss]` with an optional `.` or `:` fraction. Minutes may have 1 to 4 digits. */
const TIMESTAMP_SOURCE = '\\[(\\d{1,4}):(\\d{1,3})(?:[.:](\\d{1,3}))?\\]';

/** A full line that holds only a metadata tag, such as `[ar:Artist]`. */
const METADATA_SOURCE = '^\\[([a-zA-Z][a-zA-Z0-9_#-]*):([^\\]]*)\\]$';

/**
 * Tags that the LRC format defines. Any other bracket text, for example
 * `[Verse 1: Maki]`, stays lyric text and is not treated as metadata.
 */
const METADATA_KEYS = new Set(['ar', 'ti', 'al', 'by', 'offset', 'length', 're', 've', 'au', 'tool']);

/** An offset outside this range is treated as a broken tag. */
const MAX_OFFSET_MS = 600_000;

function createEmptyMetadata(): LrcMetadata {
  return { title: null, artist: null, album: null, author: null, offsetMs: 0, raw: {} };
}

/**
 * Least significant unit of the fraction: 1 digit = tenths, 2 = hundredths,
 * 3 = thousandths.
 */
function toMilliseconds(
  minutesText: string,
  secondsText: string,
  fractionText: string | undefined,
): number | null {
  const minutes = Number.parseInt(minutesText, 10);
  const seconds = Number.parseInt(secondsText, 10);

  if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || minutes < 0) {
    return null;
  }
  // Seconds of 60 or more are a broken timestamp, not a long one.
  if (seconds > 59) {
    return null;
  }

  const base = minutes * 60_000 + seconds * 1_000;
  if (!fractionText) {
    return base;
  }
  if (!/^\d{1,3}$/.test(fractionText)) {
    return null;
  }
  const fraction = Number.parseInt(fractionText, 10);
  const unit = fractionText.length === 1 ? 100 : fractionText.length === 2 ? 10 : 1;
  return base + fraction * unit;
}

/** Every timestamp-shaped tag on a line, with `timeMs: null` when it is broken. */
function readTimestampTags(line: string): { timeMs: number | null }[] {
  const pattern = new RegExp(TIMESTAMP_SOURCE, 'g');
  const tags: { timeMs: number | null }[] = [];
  let match: RegExpExecArray | null = pattern.exec(line);

  while (match !== null) {
    tags.push({ timeMs: toMilliseconds(match[1], match[2], match[3]) });
    match = pattern.exec(line);
  }
  return tags;
}

/** Removes every timestamp-shaped tag from a line, broken ones included. */
export function removeTimestampTags(line: string): string {
  return line
    .replace(new RegExp(TIMESTAMP_SOURCE, 'g'), ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function readOffset(value: string): number {
  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isFinite(parsed)) {
    return 0;
  }
  return Math.min(Math.max(parsed, -MAX_OFFSET_MS), MAX_OFFSET_MS);
}

/**
 * Parses synchronized LRC text.
 * Lines come back sorted by time. An equal time keeps the original order.
 */
export function parseLrc(source: string | null | undefined): LrcParseResult {
  if (typeof source !== 'string' || !source.trim()) {
    return { lines: [], metadata: createEmptyMetadata(), untimedCount: 0, hasTimestamps: false };
  }

  const metadata = createEmptyMetadata();
  const drafts: { timeMs: number; text: string; raw: string; order: number }[] = [];
  let untimedCount = 0;

  const rows = source.replace(/^\uFEFF/, '').split(/\r?\n/);

  rows.forEach((row, order) => {
    const line = row.trim();
    if (!line) {
      return;
    }

    const tags = readTimestampTags(line);

    if (tags.length === 0) {
      const meta = new RegExp(METADATA_SOURCE).exec(line);
      if (meta && METADATA_KEYS.has(meta[1].toLowerCase())) {
        const key = meta[1].toLowerCase();
        const value = meta[2].trim();
        metadata.raw[key] = value;
        if (key === 'offset') {
          metadata.offsetMs = readOffset(value);
        } else if (key === 'ar') {
          metadata.artist = value || null;
        } else if (key === 'ti') {
          metadata.title = value || null;
        } else if (key === 'al') {
          metadata.album = value || null;
        } else if (key === 'by') {
          metadata.author = value || null;
        }
        return;
      }
      untimedCount += 1;
      return;
    }

    const valid = tags.map((tag) => tag.timeMs).filter((timeMs): timeMs is number => timeMs !== null);

    if (valid.length === 0) {
      untimedCount += 1;
      return;
    }

    const text = removeTimestampTags(line);
    for (const timeMs of valid) {
      drafts.push({ timeMs, text, raw: line, order });
    }
  });

  drafts.sort((a, b) => a.timeMs - b.timeMs || a.order - b.order);

  const lines: SyncedLyricLine[] = drafts.map((draft, index) => ({
    index,
    // A positive offset moves the lyrics earlier. A negative time is clamped to 0.
    timeMs: Math.max(0, Math.round(draft.timeMs - metadata.offsetMs)),
    text: draft.text,
    raw: draft.raw,
  }));

  return {
    lines,
    metadata,
    untimedCount,
    hasTimestamps: lines.length > 0,
  };
}

/** Splits plain text into display lines. Blank lines inside the text are kept. */
export function parsePlainLyrics(source: string | null | undefined): LyricLine[] {
  if (typeof source !== 'string' || !source.trim()) {
    return [];
  }

  const rows = source.replace(/^\uFEFF/, '').split(/\r?\n/).map((row) => row.trim());

  let start = 0;
  let end = rows.length;
  while (start < end && !rows[start]) {
    start += 1;
  }
  while (end > start && !rows[end - 1]) {
    end -= 1;
  }

  return rows.slice(start, end).map((text, index) => ({
    index,
    timeMs: null,
    text,
    raw: text,
  }));
}

/**
 * Builds the document for one song.
 * Synchronized text wins when it holds usable timestamps. Plain text is used
 * otherwise, and the screen says that the timing is not available.
 */
export function parseLyrics(input: LyricsInput = {}): LyricsDocument {
  const syncedText =
    typeof input.syncedLyrics === 'string' && input.syncedLyrics.trim() ? input.syncedLyrics : null;
  const plainText = typeof input.plainLyrics === 'string' && input.plainLyrics.trim() ? input.plainLyrics : null;

  const synced = parseLrc(syncedText);

  if (synced.lines.length > 0) {
    return {
      kind: 'synced',
      lines: synced.lines,
      metadata: synced.metadata,
      source: 'lrclib-synced',
      skippedLines: synced.untimedCount,
    };
  }

  // The synced field may still hold real text with no usable timestamp.
  const fallbackText = plainText ?? syncedText?.split(/\r?\n/).map(removeTimestampTags).join('\n') ?? null;
  const plainLines = parsePlainLyrics(fallbackText);

  if (plainLines.length > 0) {
    return {
      kind: 'plain',
      lines: plainLines,
      metadata: synced.metadata,
      source: plainText ? 'lrclib-plain' : 'lrclib-synced',
      skippedLines: synced.untimedCount,
    };
  }

  return {
    kind: 'empty',
    lines: [],
    metadata: synced.metadata,
    source: 'none',
    skippedLines: synced.untimedCount,
  };
}
