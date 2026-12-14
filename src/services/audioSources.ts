/**
 * Audio provider seam for future online streaming.
 *
 * A provider may only return a stream URL that is playable and legally
 * authorized. This build has no provider, so online playback is off and the
 * app never invents or scrapes an audio URL. Local files keep working.
 */
import type { ImportedSong, PlayableTrack } from '@/types/audio';

export type OnlineAudioProvider = {
  id: string;
  name: string;
  /** True only when the app has a real key and an agreement for this source. */
  isConfigured: () => boolean;
  /** Returns an authorized, playable URL, or null. */
  resolveStreamUrl: (trackId: string) => Promise<string | null>;
};

/** No online provider is configured in Phase 5. */
export const ONLINE_PROVIDER: OnlineAudioProvider | null = null;

export function getOnlineProvider(): OnlineAudioProvider | null {
  return ONLINE_PROVIDER;
}

export function isOnlinePlaybackAvailable(): boolean {
  return ONLINE_PROVIDER !== null && ONLINE_PROVIDER.isConfigured();
}

/** Local files are always available, even when online streaming is off. */
export function createLocalTrack(song: ImportedSong): PlayableTrack {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    uri: song.fileUri,
    durationMs: song.durationMs,
    kind: 'local',
  };
}

export function onlineUnavailableMessage(): string {
  return 'Online streaming is off. KARAOKEGO plays audio files that you own.';
}
