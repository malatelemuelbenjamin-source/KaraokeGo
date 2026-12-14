/**
 * The lyric record for a local audio file.
 *
 * A locally imported MP3 has no LRCLIB id. The hook searches LRCLIB with the
 * file title and artist and accepts only an exact match, so the app never puts
 * the words of another song on the screen.
 */
import { useEffect, useState } from 'react';

import { getSongById, searchSongs } from '@/services/lrclib';
import type { SongDetail } from '@/types/song';
import { pickLyricsMatch } from '@/utils/lyricsMatch';

export type TrackLyricsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; song: SongDetail; matched: 'id' | 'title' }
  | { status: 'none'; message: string }
  | { status: 'error'; message: string };

export function useTrackLyrics(options: {
  songId: number | null;
  title: string;
  artist: string | null;
  /** Local playback only uses a lookup when this is true. */
  enabled: boolean;
}): TrackLyricsState {
  const { songId, title, artist, enabled } = options;
  const [state, setState] = useState<TrackLyricsState>({ status: 'idle' });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function run() {
      if (songId !== null) {
        setState({ status: 'loading' });
        try {
          const song = await getSongById(songId, { signal: controller.signal });
          if (active) {
            setState({ status: 'ready', song, matched: 'id' });
          }
        } catch (error) {
          if (active && !controller.signal.aborted) {
            setState({ status: 'error', message: describe(error) });
          }
        }
        return;
      }

      if (!enabled || title.trim().length === 0) {
        setState({ status: 'idle' });
        return;
      }

      setState({ status: 'loading' });
      try {
        const candidates = await searchSongs({ title, artist: artist ?? undefined }, { signal: controller.signal });
        const match = pickLyricsMatch(title, artist, candidates);
        if (!match) {
          if (active) {
            setState({
              status: 'none',
              message: 'LRCLIB has no lyric record with exactly this title and artist.',
            });
          }
          return;
        }
        if (match.instrumental && !match.hasSyncedLyrics && !match.hasPlainLyrics) {
          if (active) {
            setState({ status: 'none', message: 'LRCLIB marks this track as instrumental. It has no lyric text.' });
          }
          return;
        }
        const song = await getSongById(match.id, { signal: controller.signal });
        if (active) {
          setState({ status: 'ready', song, matched: 'title' });
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setState({ status: 'error', message: describe(error) });
        }
      }
    }

    run();
    return () => {
      active = false;
      controller.abort();
    };
  }, [songId, title, artist, enabled]);

  return state;
}

function describe(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'The lyrics service did not answer.';
}
