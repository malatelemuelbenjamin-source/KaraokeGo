/**
 * The playback position seam for Phase 5.
 *
 * Phase 4 has no audio. The karaoke screen asks this module for a position,
 * and the position is `0` from the source `none`, so no line pretends to play.
 *
 * PHASE 5: replace the body of `usePlaybackPosition` with the real player.
 * With expo-audio:
 *
 * ```ts
 * import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
 * const player = useAudioPlayer(source);
 * const status = useAudioPlayerStatus(player);
 * return {
 *   positionMs: status.currentTime * 1000,   // seconds -> milliseconds
 *   durationMs: status.duration ? status.duration * 1000 : null,
 *   isPlaying: status.playing,
 *   source: 'expo-audio',
 * };
 * ```
 *
 * Then pass `positionMs` to `<KaraokeLyrics positionMs={positionMs} ... />`
 * or to `useActiveLyricIndex(lines, positionMs, syncOffsetSeconds)`.
 * Update only while the player runs: the lyric engine must not invent a clock.
 */

/** A playback snapshot. `source: 'none'` means that no audio is connected. */
export type PlaybackSnapshot = {
  /** Position of the audio file in milliseconds. */
  positionMs: number;
  /** Track length in milliseconds, when it is known. */
  durationMs: number | null;
  isPlaying: boolean;
  source: 'none' | 'expo-audio';
};

/** The honest idle value: no audio, no movement. */
export const IDLE_PLAYBACK: PlaybackSnapshot = {
  positionMs: 0,
  durationMs: null,
  isPlaying: false,
  source: 'none',
};

/**
 * Phase 4: no audio is connected. The value stays still on purpose.
 * Phase 5: return the state of the expo-audio player, as shown above.
 */
export function usePlaybackPosition(): PlaybackSnapshot {
  return IDLE_PLAYBACK;
}
