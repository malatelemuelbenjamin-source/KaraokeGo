import {
  isLrclibRecord,
  toSongDetail,
  toSongSummary,
  type LrclibRecord,
  type SongDetail,
  type SongQuery,
  type SongSummary,
} from '../types/song';

/**
 * LRCLIB client.
 * Docs: https://lrclib.net/docs
 * Only /api/search and /api/get are used. No key is needed.
 */

const BASE_URL = 'https://lrclib.net/api';
const TIMEOUT_MS = 15000;
/** A failed request is sent one more time after this pause. */
const RETRY_DELAY_MS = 700;
/** LRCLIB asks every client to identify itself. */
const CLIENT_NAME = 'KARAOKEGO v1.0.0 (Expo)';

export type LrclibErrorKind =
  | 'aborted'
  | 'timeout'
  | 'network'
  | 'not_found'
  | 'rate_limit'
  | 'server'
  | 'http'
  | 'invalid_response';

export class LrclibError extends Error {
  readonly kind: LrclibErrorKind;
  readonly status?: number;
  readonly retryAfterSeconds?: number;

  constructor(
    kind: LrclibErrorKind,
    message: string,
    extra: { status?: number; retryAfterSeconds?: number } = {},
  ) {
    super(message);
    this.name = 'LrclibError';
    this.kind = kind;
    this.status = extra.status;
    this.retryAfterSeconds = extra.retryAfterSeconds;
  }
}

type RequestOptions = { signal?: AbortSignal };

function buildUrl(path: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    search.append(key, String(value));
  }
  const query = search.toString();
  return query ? `${BASE_URL}${path}?${query}` : `${BASE_URL}${path}`;
}

function readRetryAfter(response: Response): number | undefined {
  const raw = response.headers.get('Retry-After');
  if (!raw) {
    return undefined;
  }
  const seconds = Number.parseInt(raw, 10);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}

function isRetryable(error: unknown): boolean {
  return (
    error instanceof LrclibError &&
    (error.kind === 'network' || error.kind === 'timeout' || error.kind === 'server')
  );
}

/** Pause between two attempts. It stops at once when the caller cancels. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new LrclibError('aborted', 'The request was cancelled.'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(new LrclibError('aborted', 'The request was cancelled.'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function requestOnce(
  path: string,
  params: Record<string, string | number | undefined>,
  options: RequestOptions = {},
): Promise<unknown> {
  const { signal } = options;
  const url = buildUrl(path, params);

  if (signal?.aborted) {
    throw new LrclibError('aborted', 'The request was cancelled.');
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Lrclib-Client': CLIENT_NAME,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new LrclibError('not_found', 'No lyrics were found for this song.', { status: 404 });
      }
      if (response.status === 429) {
        throw new LrclibError('rate_limit', 'The lyrics service is busy. Wait a moment and try again.', {
          status: 429,
          retryAfterSeconds: readRetryAfter(response),
        });
      }
      if (response.status >= 500) {
        throw new LrclibError('server', 'The lyrics service has a problem. Try again later.', {
          status: response.status,
          retryAfterSeconds: readRetryAfter(response),
        });
      }
      throw new LrclibError('http', `The lyrics service returned an error (${response.status}).`, {
        status: response.status,
      });
    }

    const text = await response.text();
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new LrclibError('invalid_response', 'The lyrics service sent an answer the app cannot read.');
    }
  } catch (error) {
    if (error instanceof LrclibError) {
      throw error;
    }
    if (signal?.aborted) {
      throw new LrclibError('aborted', 'The request was cancelled.');
    }
    if (timedOut) {
      throw new LrclibError('timeout', 'The lyrics service did not answer in time.');
    }
    throw new LrclibError('network', 'No internet connection. Check your network and try again.');
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

/**
 * One request to LRCLIB. A network, timeout or 5xx failure is tried one more time,
 * because mobile connections often drop the first request.
 */
async function requestJson(
  path: string,
  params: Record<string, string | number | undefined>,
  options: RequestOptions = {},
): Promise<unknown> {
  try {
    return await requestOnce(path, params, options);
  } catch (error) {
    if (!isRetryable(error) || options.signal?.aborted) {
      throw error;
    }
    await wait(RETRY_DELAY_MS, options.signal);
    return requestOnce(path, params, options);
  }
}

/**
 * Search the LRCLIB catalogue.
 * /api/search needs q or track_name. An artist-only search uses q.
 */
export async function searchSongs(query: SongQuery, options: RequestOptions = {}): Promise<SongSummary[]> {
  const title = query.title?.trim();
  const artist = query.artist?.trim();

  if (!title && !artist) {
    return [];
  }

  const data = await requestJson(
    '/search',
    title ? { track_name: title, artist_name: artist } : { q: artist },
    options,
  );

  if (!Array.isArray(data)) {
    throw new LrclibError('invalid_response', 'The lyrics service sent an answer the app cannot read.');
  }

  return data.filter(isLrclibRecord).map((record: LrclibRecord) => toSongSummary(record));
}

/** One full record, with lyrics, by its LRCLIB id. */
export async function getSongById(id: number, options: RequestOptions = {}): Promise<SongDetail> {
  if (!Number.isFinite(id) || id <= 0) {
    throw new LrclibError('invalid_response', 'This song id is not valid.');
  }
  const data = await requestJson(`/get/${Math.trunc(id)}`, {}, options);
  if (!isLrclibRecord(data)) {
    throw new LrclibError('invalid_response', 'The lyrics service sent an answer the app cannot read.');
  }
  return toSongDetail(data);
}

/**
 * Best match for a track signature.
 * album_name and duration are optional but improve the match.
 */
export async function getLyrics(
  input: { trackName: string; artistName: string; albumName?: string | null; duration?: number },
  options: RequestOptions = {},
): Promise<SongDetail> {
  const trackName = input.trackName.trim();
  const artistName = input.artistName.trim();

  if (!trackName || !artistName) {
    throw new LrclibError('invalid_response', 'A track name and an artist name are needed.');
  }

  const duration =
    typeof input.duration === 'number' && input.duration >= 1 && input.duration <= 3600
      ? Math.round(input.duration)
      : undefined;

  const data = await requestJson(
    '/get',
    {
      track_name: trackName,
      artist_name: artistName,
      album_name: input.albumName?.trim() || undefined,
      duration,
    },
    options,
  );

  if (!isLrclibRecord(data)) {
    throw new LrclibError('invalid_response', 'The lyrics service sent an answer the app cannot read.');
  }
  return toSongDetail(data);
}

/** Short text for the screen. It never hides the real cause. */
export function describeError(error: unknown): { title: string; message: string; canRetry: boolean } {
  if (error instanceof LrclibError) {
    switch (error.kind) {
      case 'rate_limit':
        return {
          title: 'Service is busy',
          message: error.retryAfterSeconds
            ? `Too many requests. Wait ${error.retryAfterSeconds} seconds, then try again.`
            : 'Too many requests. Wait a moment, then try again.',
          canRetry: true,
        };
      case 'server':
        return { title: 'Service problem', message: error.message, canRetry: true };
      case 'timeout':
        return { title: 'No answer', message: error.message, canRetry: true };
      case 'network':
        return { title: 'No internet', message: error.message, canRetry: true };
      case 'not_found':
        return { title: 'No lyrics found', message: error.message, canRetry: false };
      case 'invalid_response':
        return { title: 'Unexpected answer', message: error.message, canRetry: true };
      case 'aborted':
        return { title: 'Request cancelled', message: 'The request was stopped.', canRetry: true };
      default:
        return { title: 'Request failed', message: error.message, canRetry: true };
    }
  }
  return { title: 'Request failed', message: 'Something went wrong. Try again.', canRetry: true };
}
