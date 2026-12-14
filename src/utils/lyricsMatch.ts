/**
 * Picks the LRCLIB record that belongs to a locally imported song.
 *
 * Only an exact title (and artist when the file name has one) is accepted.
 * A wrong lyric timing is worse than no lyrics, so a loose match is refused.
 */
import type { SongSummary } from '@/types/song';

/** Lower case, no brackets, no punctuation, single spaces. */
export function normaliseName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(feat|ft|featuring)\b\.?.*$/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function isExactLyricsMatch(
  localTitle: string,
  localArtist: string | null,
  candidate: Pick<SongSummary, 'trackName' | 'artistName'>,
): boolean {
  const title = normaliseName(localTitle);
  const candidateTitle = normaliseName(candidate.trackName);
  if (!title || title !== candidateTitle) {
    return false;
  }

  const artist = localArtist ? normaliseName(localArtist) : '';
  if (!artist) {
    return true;
  }
  const candidateArtist = normaliseName(candidate.artistName);
  return candidateArtist.includes(artist) || artist.includes(candidateArtist);
}

/** The first exact match, with synced lyrics preferred. */
export function pickLyricsMatch(
  localTitle: string,
  localArtist: string | null,
  candidates: SongSummary[],
): SongSummary | null {
  const matches = candidates.filter((candidate) => isExactLyricsMatch(localTitle, localArtist, candidate));
  return matches.find((candidate) => candidate.hasSyncedLyrics) ?? matches.find((candidate) => candidate.hasPlainLyrics) ?? null;
}
