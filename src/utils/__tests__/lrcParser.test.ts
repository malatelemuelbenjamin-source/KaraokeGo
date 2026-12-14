import { toSongDetail, type LrclibRecord } from '../../types/song';
import { parseLrc, parseLyrics, parsePlainLyrics } from '../lrcParser';

describe('parseLrc — timestamps', () => {
  it('reads standard [mm:ss.xx] timestamps into milliseconds', () => {
    const result = parseLrc('[00:12.50] first\n[01:02.34] second');

    expect(result.lines).toHaveLength(2);
    expect(result.lines[0]).toMatchObject({ index: 0, timeMs: 12500, text: 'first' });
    expect(result.lines[1]).toMatchObject({ index: 1, timeMs: 62340, text: 'second' });
    expect(result.hasTimestamps).toBe(true);
  });

  it('reads a timestamp without a fraction and with a colon fraction', () => {
    const result = parseLrc('[00:05] a\n[00:06:50] b\n[0:07.5] c');

    expect(result.lines.map((line) => line.timeMs)).toEqual([5000, 6500, 7500]);
    expect(result.lines.map((line) => line.text)).toEqual(['a', 'b', 'c']);
  });

  it('makes one line per timestamp when a line repeats its timestamps', () => {
    const result = parseLrc('[00:10.00][00:20.00] chorus');

    expect(result.lines).toHaveLength(2);
    expect(result.lines.map((line) => line.timeMs)).toEqual([10000, 20000]);
    expect(result.lines.map((line) => line.text)).toEqual(['chorus', 'chorus']);
  });

  it('keeps a timed empty line as a gap', () => {
    const result = parseLrc('[00:01.00] one\n[00:09.00]\n[00:10.00] two');

    expect(result.lines.map((line) => line.text)).toEqual(['one', '', 'two']);
  });
});

describe('parseLrc — metadata', () => {
  it('reads ar, ti, al and by tags and keeps them out of the lines', () => {
    const result = parseLrc(
      ['[ti:Dilaw]', '[ar:Maki]', '[al:Kundiman]', '[by:someone]', '[00:01.00] line'].join('\n'),
    );

    expect(result.metadata).toMatchObject({
      title: 'Dilaw',
      artist: 'Maki',
      album: 'Kundiman',
      author: 'someone',
    });
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].text).toBe('line');
  });

  it('moves the lyrics earlier for a positive offset', () => {
    const result = parseLrc('[offset:500]\n[00:02.00] line');

    expect(result.metadata.offsetMs).toBe(500);
    expect(result.lines[0].timeMs).toBe(1500);
  });

  it('moves the lyrics later for a negative offset', () => {
    const result = parseLrc('[offset:-250]\n[00:02.00] line');

    expect(result.metadata.offsetMs).toBe(-250);
    expect(result.lines[0].timeMs).toBe(2250);
  });

  it('clamps a line that an offset would push before zero', () => {
    const result = parseLrc('[offset:10000]\n[00:01.00] line');

    expect(result.lines[0].timeMs).toBe(0);
  });

  it('keeps unknown tags without showing them', () => {
    const result = parseLrc('[re:karaokego]\n[00:01.00] line');

    expect(result.metadata.raw.re).toBe('karaokego');
    expect(result.lines[0].text).toBe('line');
  });

  it('does not drop a section marker that looks like a tag', () => {
    const result = parseLrc('[Verse 1: Maki]\n[00:01.00] line');

    expect(result.metadata.raw.verse).toBeUndefined();
    expect(result.metadata.raw).toEqual({});
    expect(result.untimedCount).toBe(1);
    expect(result.lines[0].text).toBe('line');
  });
});

describe('parseLrc — broken data', () => {
  it('skips a malformed timestamp and keeps the rest of the line safe', () => {
    const result = parseLrc('[00:99.00] broken\n[00:03.00] fine');

    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].text).toBe('fine');
    expect(result.untimedCount).toBe(1);
  });

  it('does not throw on tags that are not timestamps', () => {
    const result = parseLrc('no timestamp here\n[abc] also not\n[12:xx.00] nope');

    expect(result.lines).toEqual([]);
    expect(result.hasTimestamps).toBe(false);
    expect(result.untimedCount).toBe(3);
  });

  it('returns an empty result for null, undefined, a number and blank text', () => {
    for (const value of [null, undefined, '', '   ', 42 as unknown as string]) {
      const result = parseLrc(value);
      expect(result.lines).toEqual([]);
      expect(result.untimedCount).toBe(0);
    }
  });

  it('keeps duplicate timestamps in a stable order', () => {
    const result = parseLrc('[00:05.00] first dup\n[00:01.00] earlier\n[00:05.00] second dup');

    expect(result.lines.map((line) => line.text)).toEqual(['earlier', 'first dup', 'second dup']);
    expect(result.lines.map((line) => line.timeMs)).toEqual([1000, 5000, 5000]);
  });

  it('sorts out-of-order lines by time and indexes them after the sort', () => {
    const result = parseLrc('[00:30.00] third\n[00:10.00] first\n[00:20.00] second');

    expect(result.lines.map((line) => line.text)).toEqual(['first', 'second', 'third']);
    expect(result.lines.map((line) => line.index)).toEqual([0, 1, 2]);
  });

  it('drops empty rows and whitespace-only rows', () => {
    const result = parseLrc('\n[00:01.00] one\n   \n[00:02.00] two\n');

    expect(result.lines).toHaveLength(2);
    expect(result.untimedCount).toBe(0);
  });
});

describe('parsePlainLyrics', () => {
  it('keeps the original line order and marks plain lines with no time', () => {
    const lines = parsePlainLyrics('first\nsecond\nthird');

    expect(lines.map((line) => line.text)).toEqual(['first', 'second', 'third']);
    expect(lines.every((line) => line.timeMs === null)).toBe(true);
  });

  it('trims the ends but keeps blank lines inside the text', () => {
    const lines = parsePlainLyrics('\n\nverse one\n\nverse two\n\n');

    expect(lines.map((line) => line.text)).toEqual(['verse one', '', 'verse two']);
  });

  it('returns nothing for empty or broken input', () => {
    expect(parsePlainLyrics('')).toEqual([]);
    expect(parsePlainLyrics(null)).toEqual([]);
    expect(parsePlainLyrics(12 as unknown as string)).toEqual([]);
  });
});

describe('parseLyrics — documents', () => {
  it('builds a synced document when timestamps exist', () => {
    const document = parseLyrics({ syncedLyrics: '[00:01.00] one\n[00:02.00] two', plainLyrics: 'ignored' });

    expect(document.kind).toBe('synced');
    expect(document.source).toBe('lrclib-synced');
    expect(document.lines).toHaveLength(2);
  });

  it('builds a plain document and says the timing is unknown', () => {
    const document = parseLyrics({ plainLyrics: 'one\ntwo', syncedLyrics: null });

    expect(document.kind).toBe('plain');
    expect(document.source).toBe('lrclib-plain');
    expect(document.lines.map((line) => line.text)).toEqual(['one', 'two']);
    expect(document.lines.every((line) => line.timeMs === null)).toBe(true);
  });

  it('uses a synced field with no usable timestamp as plain text', () => {
    const document = parseLyrics({ plainLyrics: null, syncedLyrics: 'one\n[00:99.00] two' });

    expect(document.kind).toBe('plain');
    expect(document.lines.map((line) => line.text)).toEqual(['one', 'two']);
  });

  it('returns an empty document when the record has no lyrics', () => {
    const document = parseLyrics({ plainLyrics: null, syncedLyrics: null });

    expect(document.kind).toBe('empty');
    expect(document.source).toBe('none');
    expect(document.lines).toEqual([]);
  });

  it('handles a missing argument and blank strings', () => {
    expect(parseLyrics().kind).toBe('empty');
    expect(parseLyrics({ plainLyrics: '  ', syncedLyrics: '\n\n' }).kind).toBe('empty');
  });
});

describe('Phase 3 integration', () => {
  it('parses the lyrics of a real LRCLIB record shape', () => {
    const record: LrclibRecord = {
      id: 7136713,
      name: 'Hello',
      trackName: 'Hello',
      artistName: 'Adele',
      albumName: '25',
      duration: 296,
      instrumental: false,
      hasWordSync: false,
      plainLyrics: 'Hello, it is me',
      syncedLyrics: '[00:05.00] Hello, it is me\n[00:09.20] I was wondering',
    };

    const song = toSongDetail(record);
    const document = parseLyrics({ plainLyrics: song.plainLyrics, syncedLyrics: song.syncedLyrics });

    expect(song.hasSyncedLyrics).toBe(true);
    expect(document.kind).toBe('synced');
    expect(document.lines.map((line) => line.timeMs)).toEqual([5000, 9200]);
    expect(document.lines.map((line) => line.text)).toEqual(['Hello, it is me', 'I was wondering']);
  });
});

describe('long lyrics', () => {
  it('parses and sorts 500 lines', () => {
    const source = Array.from({ length: 500 }, (_, index) => {
      const seconds = 500 - index;
      return `[${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}.00] line ${index}`;
    }).join('\n');

    const document = parseLyrics({ syncedLyrics: source });

    expect(document.kind).toBe('synced');
    expect(document.lines).toHaveLength(500);
    expect(document.lines[0].timeMs).toBe(1000);
    expect(document.lines[499].timeMs).toBe(500000);
    expect(document.lines[0].text).toBe('line 499');
    expect(document.lines[499].text).toBe('line 0');
  });

  it('parses 500 plain lines in order', () => {
    const text = Array.from({ length: 500 }, (_, index) => `plain ${index}`).join('\n');

    const document = parseLyrics({ plainLyrics: text });

    expect(document.kind).toBe('plain');
    expect(document.lines).toHaveLength(500);
    expect(document.lines[0].text).toBe('plain 0');
    expect(document.lines[499].text).toBe('plain 499');
  });
});
