import { normalizeAlbumName, toSongDetail, toSongSummary, type LrclibRecord } from '../song';

const RECORD: LrclibRecord = {
  id: 42,
  name: 'Dilaw',
  trackName: 'Dilaw',
  artistName: 'Maki',
  albumName: 'null',
  duration: 274,
  instrumental: false,
  hasWordSync: false,
  plainLyrics: 'line one',
  syncedLyrics: '[00:01.00] line one',
};

describe('normalizeAlbumName', () => {
  it('drops the text null that LRCLIB sometimes sends', () => {
    expect(normalizeAlbumName('null')).toBeNull();
    expect(normalizeAlbumName(' NULL ')).toBeNull();
  });

  it('drops undefined and empty values', () => {
    expect(normalizeAlbumName('undefined')).toBeNull();
    expect(normalizeAlbumName('   ')).toBeNull();
    expect(normalizeAlbumName(null)).toBeNull();
  });

  it('keeps a real album name', () => {
    expect(normalizeAlbumName(' 25 ')).toBe('25');
  });
});

describe('song mapping', () => {
  it('maps a real record to a summary without lyrics text', () => {
    const song = toSongSummary(RECORD);
    expect(song).toEqual({
      id: 42,
      trackName: 'Dilaw',
      artistName: 'Maki',
      albumName: null,
      duration: 274,
      instrumental: false,
      hasSyncedLyrics: true,
      hasPlainLyrics: true,
      hasWordSync: false,
    });
    expect('plainLyrics' in song).toBe(false);
  });

  it('keeps the lyrics text in the detail shape', () => {
    const song = toSongDetail(RECORD);
    expect(song.syncedLyrics).toBe('[00:01.00] line one');
    expect(song.hasSyncedLyrics).toBe(true);
  });

  it('marks an instrumental record with no lyrics', () => {
    const summary = toSongSummary({ ...RECORD, instrumental: true, plainLyrics: null, syncedLyrics: null });
    expect(summary.instrumental).toBe(true);
    expect(summary.hasSyncedLyrics).toBe(false);
    expect(summary.hasPlainLyrics).toBe(false);
  });
});
