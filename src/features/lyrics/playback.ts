/**
 * The playback position for the lyric engine.
 *
 * The value comes from the real expo-audio player through `PlayerProvider`.
 * No timer runs here, so a paused song keeps its line and a seek moves the
 * lyrics at once.
 */
import { usePlayer } from '@/features/player/PlayerProvider';

/** A playback snapshot. `source: 'none'` means that no audio is loaded. */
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

export function usePlaybackPosition(): PlaybackSnapshot {
  const player = usePlayer();

  if (!player.hasTrack) {
    return IDLE_PLAYBACK;
  }

  return {
    positionMs: player.positionMs,
    durationMs: player.durationMs,
    isPlaying: player.isPlaying,
    source: 'expo-audio',
  };
}
