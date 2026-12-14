import type { LyricLine, SyncedLyricLine } from '../../types/lyrics';

/**
 * Lyric synchronization engine.
 *
 * Pure functions only. They read a playback position that another part of the
 * app supplies. There is no timer and no simulated audio here.
 *
 * Phase 5 passes the real position from `expo-audio`:
 * `positionMs = player.currentTime * 1000`.
 */

export function isSyncedLine(line: LyricLine): line is SyncedLyricLine {
  return typeof line.timeMs === 'number' && Number.isFinite(line.timeMs);
}

/**
 * The index of the active line for a playback position.
 *
 * - before the first timestamp: `-1`
 * - exactly on a timestamp: that line, also when several lines share the time
 *   (the last one of the group is active)
 * - between lines: the last line that started
 * - after the last line: the last line stays active to the end of the song
 * - empty, plain or invalid input: `-1`
 *
 * The lines must be sorted by time, as the LRC parser returns them.
 * A binary search keeps this cheap on long lyric files.
 */
export function findActiveLineIndex(lines: readonly LyricLine[], positionMs: number): number {
  if (!Array.isArray(lines) || lines.length === 0) {
    return -1;
  }
  if (typeof positionMs !== 'number' || !Number.isFinite(positionMs) || positionMs < 0) {
    return -1;
  }

  let low = 0;
  let high = lines.length - 1;
  let found = -1;

  while (low <= high) {
    const middle = low + ((high - low) >> 1);
    const line = lines[middle];

    if (!line || !isSyncedLine(line)) {
      return -1;
    }

    if (line.timeMs <= positionMs) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return found;
}

/** The active line itself, or `null` before the first timestamp. */
export function findActiveLine(
  lines: readonly LyricLine[],
  positionMs: number,
): SyncedLyricLine | null {
  const index = findActiveLineIndex(lines, positionMs);
  if (index < 0) {
    return null;
  }
  const line = lines[index];
  return line && isSyncedLine(line) ? line : null;
}

/**
 * Applies the user sync offset to a playback position.
 *
 * The Settings stepper means: "+" moves the lyrics later. To show a later
 * lyric, the engine must read an earlier point of the song, so the position
 * moves back by the offset. A negative position becomes 0.
 *
 * This is the user setting only. An `[offset:]` tag inside an LRC file keeps
 * the LRC rule: a positive value moves the lyrics earlier. The parser applies
 * that tag, not this function.
 */
export function applySyncOffset(positionMs: number, offsetSeconds: number): number {
  if (!Number.isFinite(positionMs) || !Number.isFinite(offsetSeconds)) {
    return positionMs;
  }
  return Math.max(0, positionMs - Math.round(offsetSeconds * 1_000));
}

/** A safe 0..1 progress value. */
export function playbackProgress(positionMs: number, durationMs: number | null | undefined): number {
  if (
    typeof positionMs !== 'number' ||
    typeof durationMs !== 'number' ||
    !Number.isFinite(positionMs) ||
    !Number.isFinite(durationMs) ||
    durationMs <= 0
  ) {
    return 0;
  }
  return Math.min(1, Math.max(0, positionMs / durationMs));
}
