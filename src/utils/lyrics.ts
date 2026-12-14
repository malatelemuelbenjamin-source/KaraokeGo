/**
 * Lyrics preview helpers.
 * They only trim real text from LRCLIB. They never add a line.
 */

export type LyricsPreview = {
  lines: string[];
  /** `plain`, `synced` or `none`, so the screen can label the source. */
  source: 'plain' | 'synced' | 'none';
};

/** Removes an LRC timestamp such as `[00:17.12]` from the start of a line. */
export function stripTimestamp(line: string): string {
  return line.replace(/^\[[^\]]*\]\s*/, '').trim();
}

export function buildLyricsPreview(
  plain: string | null | undefined,
  synced: string | null | undefined,
  maxLines = 12,
): LyricsPreview {
  if (plain && plain.trim()) {
    return {
      source: 'plain',
      lines: plain
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, maxLines),
    };
  }

  if (synced && synced.trim()) {
    return {
      source: 'synced',
      lines: synced
        .split('\n')
        .map(stripTimestamp)
        .filter(Boolean)
        .slice(0, maxLines),
    };
  }

  return { source: 'none', lines: [] };
}
