import { buildLyricsPreview, stripTimestamp } from '../lyrics';

describe('buildLyricsPreview', () => {
  it('uses plain lyrics when they exist', () => {
    const preview = buildLyricsPreview('Hello, it is me\nI was wondering', null);
    expect(preview.source).toBe('plain');
    expect(preview.lines).toEqual(['Hello, it is me', 'I was wondering']);
  });

  it('falls back to synchronized lyrics and hides timestamps', () => {
    const preview = buildLyricsPreview(null, '[00:05.00] Hello, it is me\n[00:09.20] I was wondering');
    expect(preview.source).toBe('synced');
    expect(preview.lines).toEqual(['Hello, it is me', 'I was wondering']);
  });

  it('prefers plain lyrics when both exist', () => {
    const preview = buildLyricsPreview('plain line', '[00:01.00] synced line');
    expect(preview.source).toBe('plain');
    expect(preview.lines).toEqual(['plain line']);
  });

  it('returns no lines when the record has no lyrics', () => {
    expect(buildLyricsPreview(null, null)).toEqual({ source: 'none', lines: [] });
    expect(buildLyricsPreview('   ', '  ')).toEqual({ source: 'none', lines: [] });
  });

  it('keeps the line limit', () => {
    const many = Array.from({ length: 30 }, (_, index) => `line ${index}`).join('\n');
    expect(buildLyricsPreview(many, null, 5).lines).toHaveLength(5);
  });

  it('drops empty lines from the preview', () => {
    expect(buildLyricsPreview('one\n\n\ntwo', null).lines).toEqual(['one', 'two']);
  });
});

describe('stripTimestamp', () => {
  it('removes only the leading timestamp', () => {
    expect(stripTimestamp('[01:02.34] [Chorus] sing')).toBe('[Chorus] sing');
    expect(stripTimestamp('no timestamp')).toBe('no timestamp');
  });
});
