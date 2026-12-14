import { describeError, getLyrics, getSongById, LrclibError, searchSongs } from '../lrclib';

const RECORD = {
  id: 7136713,
  name: 'Hello',
  trackName: 'Hello',
  artistName: 'Adele',
  albumName: '25',
  duration: 296,
  instrumental: false,
  hasWordSync: false,
  plainLyrics: 'Hello, it is me',
  syncedLyrics: '[00:05.00] Hello, it is me',
};

const PLAIN_ONLY = { ...RECORD, id: 2, syncedLyrics: null };
const INSTRUMENTAL = {
  ...RECORD,
  id: 3,
  instrumental: true,
  plainLyrics: null,
  syncedLyrics: null,
  albumName: null,
};

const mockFetch = jest.fn();

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

function lastUrl(): URL {
  const call = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
  return new URL(String(call[0]));
}

beforeAll(() => {
  global.fetch = mockFetch as unknown as typeof fetch;
});

beforeEach(() => {
  mockFetch.mockReset();
});

describe('searchSongs', () => {
  it('sends track_name and artist_name with encoded values', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await searchSongs({ title: 'AC/DC & Co', artist: 'Björk' });

    const url = lastUrl();
    expect(url.origin + url.pathname).toBe('https://lrclib.net/api/search');
    expect(url.searchParams.get('track_name')).toBe('AC/DC & Co');
    expect(url.searchParams.get('artist_name')).toBe('Björk');
    expect(String(mockFetch.mock.calls[0][0])).toContain('track_name=AC%2FDC+%26+Co');
  });

  it('uses q for an artist-only search', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await searchSongs({ artist: 'Adele' });

    const url = lastUrl();
    expect(url.searchParams.get('q')).toBe('Adele');
    expect(url.searchParams.get('track_name')).toBeNull();
  });

  it('sends the LRCLIB client header', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await searchSongs({ title: 'Hello' });

    const init = mockFetch.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['Lrclib-Client']).toContain('KARAOKEGO');
  });

  it('does not ask the API for an empty query', async () => {
    await expect(searchSongs({ title: '  ', artist: '' })).resolves.toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps records and their lyrics availability', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([RECORD, PLAIN_ONLY, INSTRUMENTAL]));

    const results = await searchSongs({ title: 'Hello' });

    expect(results).toHaveLength(3);
    expect(results[0]).toMatchObject({
      id: 7136713,
      trackName: 'Hello',
      artistName: 'Adele',
      albumName: '25',
      duration: 296,
      hasSyncedLyrics: true,
      hasPlainLyrics: true,
      instrumental: false,
    });
    expect(results[1].hasSyncedLyrics).toBe(false);
    expect(results[1].hasPlainLyrics).toBe(true);
    expect(results[2].instrumental).toBe(true);
    expect(results[2].albumName).toBeNull();
    expect(results[2].hasPlainLyrics).toBe(false);
  });

  it('returns an empty list for no matches', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));
    await expect(searchSongs({ title: 'zzzqqq' })).resolves.toEqual([]);
  });

  it('rejects with a network error when fetch keeps failing', async () => {
    mockFetch.mockRejectedValue(new TypeError('Network request failed'));

    await expect(searchSongs({ title: 'Hello' })).rejects.toMatchObject({
      name: 'LrclibError',
      kind: 'network',
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('tries one more time after a network error', async () => {
    mockFetch
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(jsonResponse([RECORD]));

    const results = await searchSongs({ title: 'Hello' });

    expect(results).toHaveLength(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 404', async () => {
    mockFetch.mockResolvedValue(new Response('not found', { status: 404 }));

    await expect(getSongById(1)).rejects.toMatchObject({ kind: 'not_found' });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects with aborted when the caller cancels', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(searchSongs({ title: 'Hello' }, { signal: controller.signal })).rejects.toMatchObject({
      kind: 'aborted',
    });
  });

  it('maps HTTP 429 and its Retry-After header', async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse(
        { message: 'Too many requests', name: 'RateLimitExceeded', statusCode: 429 },
        { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '7' } },
      ),
    );

    const error = await searchSongs({ title: 'Hello' }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(LrclibError);
    expect(error).toMatchObject({ kind: 'rate_limit', status: 429, retryAfterSeconds: 7 });
    expect(describeError(error).message).toContain('7 seconds');
  });

  it('maps HTTP 500 to a server error after one retry', async () => {
    mockFetch.mockResolvedValue(new Response('oops', { status: 500 }));

    await expect(searchSongs({ title: 'Hello' })).rejects.toMatchObject({ kind: 'server', status: 500 });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('maps HTTP 400 to a plain http error', async () => {
    mockFetch.mockResolvedValueOnce(new Response('bad request', { status: 400 }));

    await expect(searchSongs({ title: 'Hello' })).rejects.toMatchObject({ kind: 'http', status: 400 });
  });

  it('maps a non JSON answer to invalid_response', async () => {
    mockFetch.mockResolvedValueOnce(new Response('<html>edge error</html>', { status: 200 }));

    await expect(searchSongs({ title: 'Hello' })).rejects.toMatchObject({ kind: 'invalid_response' });
  });
});

describe('getSongById', () => {
  it('loads one full record', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(RECORD));

    const song = await getSongById(7136713);

    expect(lastUrl().pathname).toBe('/api/get/7136713');
    expect(song.syncedLyrics).toContain('[00:05.00]');
    expect(song.plainLyrics).toBe('Hello, it is me');
    expect(song.duration).toBe(296);
  });

  it('maps 404 to not_found', async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ message: 'Failed to find specified track', name: 'TrackNotFound', statusCode: 404 }, { status: 404 }),
    );

    await expect(getSongById(1)).rejects.toMatchObject({ kind: 'not_found' });
  });

  it('rejects an invalid id without a request', async () => {
    await expect(getSongById(0)).rejects.toBeInstanceOf(LrclibError);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('getLyrics', () => {
  it('sends the track signature with duration and album', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(RECORD));

    await getLyrics({ trackName: 'Hello', artistName: 'Adele', albumName: '25', duration: 296 });

    const url = lastUrl();
    expect(url.pathname).toBe('/api/get');
    expect(url.searchParams.get('track_name')).toBe('Hello');
    expect(url.searchParams.get('artist_name')).toBe('Adele');
    expect(url.searchParams.get('album_name')).toBe('25');
    expect(url.searchParams.get('duration')).toBe('296');
  });

  it('leaves out a duration outside the API range', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(RECORD));

    await getLyrics({ trackName: 'Hello', artistName: 'Adele', duration: 99999 });

    expect(lastUrl().searchParams.get('duration')).toBeNull();
  });

  it('needs a track and an artist', async () => {
    await expect(getLyrics({ trackName: '', artistName: 'Adele' })).rejects.toBeInstanceOf(LrclibError);
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
