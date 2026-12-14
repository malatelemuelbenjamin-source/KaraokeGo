import type { SongSummary } from '@/types/song';
import { isExactLyricsMatch, normaliseName, pickLyricsMatch } from '../lyricsMatch';

function summary(partial: Partial<SongSummary> & { id: number; trackName: string; artistName: string }): SongSummary {
  return {
    albumName: null,
    duration: 180,
    instrumental: false,
    hasSyncedLyrics: true,
    hasPlainLyrics: true,
    ...partial,
  } as SongSummary;
}

describe('normaliseName', () => {
  it('lower cases and removes punctuation', () => {
    expect(normaliseName('Hello, World!')).toBe('hello world');
  });

  it('drops a featured artist', () => {
    expect(normaliseName('Song (feat. Someone)')).toBe('song');
  });
});

describe('isExactLyricsMatch', () => {
  it('accepts the same title and artist', () => {
    expect(isExactLyricsMatch('Hello', 'Adele', { trackName: 'Hello', artistName: 'Adele' })).toBe(true);
  });

  it('ignores case and punctuation', () => {
    expect(isExactLyricsMatch('hello!', 'ADELE', { trackName: 'Hello', artistName: 'Adele' })).toBe(true);
  });

  it('refuses a different title', () => {
    expect(isExactLyricsMatch('Hello', 'Adele', { trackName: 'Hello Again', artistName: 'Adele' })).toBe(false);
  });

  it('refuses a different artist', () => {
    expect(isExactLyricsMatch('Hello', 'Adele', { trackName: 'Hello', artistName: 'Lionel Richie' })).toBe(false);
  });

  it('accepts any artist when the file name has none', () => {
    expect(isExactLyricsMatch('Hello', null, { trackName: 'Hello', artistName: 'Anyone' })).toBe(true);
  });
});

describe('pickLyricsMatch', () => {
  it('prefers a synced record', () => {
    const match = pickLyricsMatch('Hello', 'Adele', [
      summary({ id: 1, trackName: 'Hello', artistName: 'Adele', hasSyncedLyrics: false }),
      summary({ id: 2, trackName: 'Hello', artistName: 'Adele' }),
    ]);
    expect(match?.id).toBe(2);
  });

  it('returns null when there is no exact match', () => {
    expect(
      pickLyricsMatch('Hello', 'Adele', [summary({ id: 1, trackName: 'Hello', artistName: 'Lionel Richie' })]),
    ).toBeNull();
  });

  it('returns null for an empty list', () => {
    expect(pickLyricsMatch('Hello', 'Adele', [])).toBeNull();
  });
});
