import { parseLrc, parseLyrics } from '../../../utils/lrcParser';
import { applySyncOffset, findActiveLine, findActiveLineIndex, playbackProgress } from '../sync';

const LINES = parseLrc(
  ['[00:01.00] one', '[00:05.00] two', '[00:10.00] three', '[00:20.00] four'].join('\n'),
).lines;

describe('findActiveLineIndex', () => {
  it('returns -1 before the first timestamp', () => {
    expect(findActiveLineIndex(LINES, 0)).toBe(-1);
    expect(findActiveLineIndex(LINES, 999)).toBe(-1);
  });

  it('selects the line exactly on a timestamp', () => {
    expect(findActiveLineIndex(LINES, 1000)).toBe(0);
    expect(findActiveLineIndex(LINES, 5000)).toBe(1);
    expect(findActiveLineIndex(LINES, 10000)).toBe(2);
  });

  it('selects the last started line between timestamps', () => {
    expect(findActiveLineIndex(LINES, 1001)).toBe(0);
    expect(findActiveLineIndex(LINES, 4999)).toBe(0);
    expect(findActiveLineIndex(LINES, 5001)).toBe(1);
    expect(findActiveLineIndex(LINES, 9999)).toBe(1);
    expect(findActiveLineIndex(LINES, 15000)).toBe(2);
  });

  it('follows a forward seek', () => {
    expect(findActiveLineIndex(LINES, 12000)).toBe(2);
    expect(findActiveLineIndex(LINES, 25000)).toBe(3);
  });

  it('follows a backward seek', () => {
    expect(findActiveLineIndex(LINES, 12000)).toBe(2);
    expect(findActiveLineIndex(LINES, 2000)).toBe(0);
    expect(findActiveLineIndex(LINES, 0)).toBe(-1);
  });

  it('stays on the last line at the end of the song', () => {
    expect(findActiveLineIndex(LINES, 20000)).toBe(3);
    expect(findActiveLineIndex(LINES, 999999)).toBe(3);
  });

  it('handles empty and plain input', () => {
    expect(findActiveLineIndex([], 5000)).toBe(-1);
    expect(findActiveLineIndex(parseLyrics({ plainLyrics: 'a\nb' }).lines, 5000)).toBe(-1);
  });

  it('handles an invalid or negative position', () => {
    expect(findActiveLineIndex(LINES, Number.NaN)).toBe(-1);
    expect(findActiveLineIndex(LINES, Number.POSITIVE_INFINITY)).toBe(-1);
    expect(findActiveLineIndex(LINES, -500)).toBe(-1);
  });

  it('shows the last line of a repeated timestamp group as active', () => {
    const repeated = parseLrc('[00:05.00] first\n[00:05.00] second').lines;

    expect(findActiveLineIndex(repeated, 4999)).toBe(-1);
    expect(findActiveLineIndex(repeated, 5000)).toBe(1);
    expect(repeated[0].text).toBe('first');
    expect(repeated[1].text).toBe('second');
  });

  it('works on long lyrics', () => {
    const many = parseLrc(
      Array.from({ length: 500 }, (_, index) => `[${String(Math.floor(index / 60)).padStart(2, '0')}:${String(index % 60).padStart(2, '0')}.00] line ${index}`).join('\n'),
    ).lines;

    expect(findActiveLineIndex(many, 0)).toBe(0);
    expect(findActiveLineIndex(many, 250_000)).toBe(250);
    expect(findActiveLineIndex(many, 499_999)).toBe(499);
  });
});

describe('offset steering', () => {
  it('shows a later line at the same position when the user moves the lyrics later', () => {
    const lines = parseLrc('[00:01.00] one\n[00:02.00] two\n[00:03.00] three').lines;

    // No offset at 2.5 s: line two is active.
    expect(findActiveLineIndex(lines, applySyncOffset(2500, 0))).toBe(1);
    // A positive setting shows the lyrics later: line two is not reached yet.
    expect(findActiveLineIndex(lines, applySyncOffset(2500, 0.6))).toBe(0);
    // A negative setting shows them earlier: line three is already reached.
    expect(findActiveLineIndex(lines, applySyncOffset(2500, -0.6))).toBe(2);
  });
});

describe('findActiveLine', () => {
  it('returns the line object and null before the first line', () => {
    expect(findActiveLine(LINES, 0)).toBeNull();
    expect(findActiveLine(LINES, 6000)?.text).toBe('two');
  });
});

describe('applySyncOffset', () => {
  it('reads an earlier point for a positive offset, so the lyrics come later', () => {
    expect(applySyncOffset(1000, 0.5)).toBe(500);
  });

  it('reads a later point for a negative offset, so the lyrics come earlier', () => {
    expect(applySyncOffset(1000, -0.5)).toBe(1500);
  });

  it('never returns a negative position', () => {
    expect(applySyncOffset(1000, 5)).toBe(0);
  });

  it('keeps a broken value as it is', () => {
    expect(applySyncOffset(Number.NaN, 1)).toBeNaN();
    expect(applySyncOffset(1000, Number.NaN)).toBe(1000);
  });
});

describe('playbackProgress', () => {
  it('returns a value between 0 and 1', () => {
    expect(playbackProgress(0, 10000)).toBe(0);
    expect(playbackProgress(5000, 10000)).toBe(0.5);
    expect(playbackProgress(12000, 10000)).toBe(1);
  });

  it('returns 0 when the duration is missing or broken', () => {
    expect(playbackProgress(5000, null)).toBe(0);
    expect(playbackProgress(5000, 0)).toBe(0);
    expect(playbackProgress(Number.NaN, 10000)).toBe(0);
  });
});
