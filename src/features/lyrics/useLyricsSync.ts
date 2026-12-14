import { useMemo } from 'react';

import type { LyricLine } from '../../types/lyrics';
import { applySyncOffset, findActiveLineIndex } from './sync';

/**
 * The active lyric index for a playback position.
 * The result is memoized on the lines and the position, so a screen re-render
 * does not repeat the search.
 *
 * `offsetSeconds` is the user Settings value: positive shows the lyrics later.
 */
export function useActiveLyricIndex(
  lines: readonly LyricLine[],
  positionMs: number,
  offsetSeconds = 0,
): number {
  return useMemo(
    () => findActiveLineIndex(lines, applySyncOffset(positionMs, offsetSeconds)),
    [lines, offsetSeconds, positionMs],
  );
}
