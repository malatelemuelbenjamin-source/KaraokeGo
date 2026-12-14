import {
  buildStoredFileName,
  formatFileSize,
  getFileExtension,
  MAX_AUDIO_FILE_BYTES,
  readNameFromFileName,
  validateAudioAsset,
} from '../audioFile';

describe('getFileExtension', () => {
  it('reads the extension in lower case', () => {
    expect(getFileExtension('Song.MP3')).toBe('mp3');
    expect(getFileExtension('track.m4a')).toBe('m4a');
  });

  it('handles names without an extension', () => {
    expect(getFileExtension('audio')).toBe('');
    expect(getFileExtension('audio.')).toBe('');
  });
});

describe('validateAudioAsset', () => {
  it('accepts an MP3 by extension and MIME type', () => {
    expect(validateAudioAsset({ name: 'Song.mp3', uri: 'file:///tmp/song.mp3', size: 1024, mimeType: 'audio/mpeg' })).toEqual({
      ok: true,
      extension: 'mp3',
      mimeType: 'audio/mpeg',
    });
  });

  it('accepts a known MIME type even without a useful extension', () => {
    expect(validateAudioAsset({ name: 'recording', uri: 'file:///tmp/recording', size: 2048, mimeType: 'audio/flac' })).toEqual({
      ok: true,
      extension: 'flac',
      mimeType: 'audio/flac',
    });
  });

  it('refuses a non-audio file', () => {
    expect(validateAudioAsset({ name: 'notes.txt', uri: 'file:///tmp/notes.txt', size: 10, mimeType: 'text/plain' })).toEqual({
      ok: false,
      reason: 'unsupported-type',
    });
  });

  it('refuses a file with no URI', () => {
    expect(validateAudioAsset({ name: 'song.mp3', uri: null })).toEqual({ ok: false, reason: 'missing-file' });
  });

  it('refuses an empty file', () => {
    expect(validateAudioAsset({ name: 'song.mp3', uri: 'file:///song.mp3', size: 0 })).toEqual({
      ok: false,
      reason: 'empty-file',
    });
  });

  it('refuses a file above the size limit', () => {
    expect(
      validateAudioAsset({ name: 'song.mp3', uri: 'file:///song.mp3', size: MAX_AUDIO_FILE_BYTES + 1 }),
    ).toEqual({ ok: false, reason: 'too-large' });
  });

  it('accepts a file exactly at the size limit', () => {
    expect(validateAudioAsset({ name: 'song.mp3', uri: 'file:///song.mp3', size: MAX_AUDIO_FILE_BYTES }).ok).toBe(true);
  });

  it('ignores MIME parameters', () => {
    expect(validateAudioAsset({ name: 'song', uri: 'file:///song', mimeType: 'audio/ogg; codecs=opus' }).ok).toBe(true);
  });
});

describe('readNameFromFileName', () => {
  it('splits artist and title on a dash', () => {
    expect(readNameFromFileName('Adele - Hello.mp3')).toEqual({ title: 'Hello', artist: 'Adele' });
  });

  it('uses underscores as spaces', () => {
    expect(readNameFromFileName('My_Song_Title.wav')).toEqual({ title: 'My Song Title', artist: null });
  });

  it('keeps extra dashes in the title', () => {
    expect(readNameFromFileName('Band - Part 1 - Live.ogg')).toEqual({ title: 'Part 1 - Live', artist: 'Band' });
  });

  it('falls back for an empty name', () => {
    expect(readNameFromFileName('.mp3')).toEqual({ title: 'Untitled audio', artist: null });
  });
});

describe('buildStoredFileName', () => {
  it('keeps the extension', () => {
    expect(buildStoredFileName('abc-123', 'm4a')).toBe('abc-123.m4a');
  });

  it('replaces an unsafe extension', () => {
    expect(buildStoredFileName('abc', '../mp3')).toBe('abc.mp3');
  });
});

describe('formatFileSize', () => {
  it('shows kilobytes and megabytes', () => {
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('shows a label for an unknown size', () => {
    expect(formatFileSize(null)).toBe('Unknown size');
    expect(formatFileSize(0)).toBe('Unknown size');
  });
});
