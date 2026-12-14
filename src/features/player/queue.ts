/**
 * The playback queue. All functions here are pure, so the rules are tested
 * without audio, a database or a screen.
 */
import type { RepeatMode } from '@/types/audio';

export type Queue = {
  /** Song ids in play order. */
  ids: string[];
  /** Position of the current song. `-1` when the queue is empty. */
  index: number;
  repeat: RepeatMode;
  shuffle: boolean;
};

export type RandomSource = () => number;

export const EMPTY_QUEUE: Queue = {
  ids: [],
  index: -1,
  repeat: 'off',
  shuffle: false,
};

export function currentSongId(queue: Queue): string | null {
  if (queue.index < 0 || queue.index >= queue.ids.length) {
    return null;
  }
  return queue.ids[queue.index] ?? null;
}

export function isEmpty(queue: Queue): boolean {
  return queue.ids.length === 0;
}

/** Adds one song at the end. A song already in the queue is not added twice. */
export function enqueue(queue: Queue, id: string): Queue {
  if (queue.ids.includes(id)) {
    return queue;
  }
  const index = queue.index < 0 ? 0 : queue.index;
  return { ...queue, ids: [...queue.ids, id], index };
}

export function enqueueMany(queue: Queue, ids: string[]): Queue {
  return ids.reduce(enqueue, queue);
}

/** Removes a song by position. The current song stays selected where possible. */
export function removeAt(queue: Queue, position: number): Queue {
  if (position < 0 || position >= queue.ids.length) {
    return queue;
  }
  const ids = queue.ids.filter((_, itemIndex) => itemIndex !== position);
  if (ids.length === 0) {
    return { ...queue, ids, index: -1 };
  }
  let index = queue.index;
  if (position < index) {
    index -= 1;
  } else if (position === index) {
    index = Math.min(position, ids.length - 1);
  }
  return { ...queue, ids, index: Math.min(Math.max(index, 0), ids.length - 1) };
}

export function removeSong(queue: Queue, id: string): Queue {
  const position = queue.ids.indexOf(id);
  return position < 0 ? queue : removeAt(queue, position);
}

/** Selects an existing position. */
export function selectAt(queue: Queue, position: number): Queue {
  if (position < 0 || position >= queue.ids.length) {
    return queue;
  }
  return { ...queue, index: position };
}

/** Replaces the queue with one song and selects it. */
export function playSingle(id: string, base: Queue = EMPTY_QUEUE): Queue {
  return { ...base, ids: [id], index: 0 };
}

export function setRepeat(queue: Queue, repeat: RepeatMode): Queue {
  return { ...queue, repeat };
}

export function setShuffle(queue: Queue, shuffle: boolean): Queue {
  return { ...queue, shuffle };
}

export function cycleRepeat(repeat: RepeatMode): RepeatMode {
  if (repeat === 'off') {
    return 'all';
  }
  if (repeat === 'all') {
    return 'one';
  }
  return 'off';
}

function randomOtherIndex(length: number, current: number, random: RandomSource): number {
  if (length <= 1) {
    return current >= 0 ? current : 0;
  }
  let candidate = current;
  // Try a few times, then fall back to a walk so it always ends.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    candidate = Math.floor(random() * length);
    if (candidate !== current) {
      return candidate;
    }
  }
  return (Math.max(current, 0) + 1) % length;
}

/**
 * The next position.
 * - `auto` is the end of a track: repeat one repeats it, repeat off stops at the end.
 * - `manual` is the Next button: the queue moves forward even in repeat one.
 * Shuffle ignores the order and picks another song.
 */
export function nextIndex(
  queue: Queue,
  options: { auto?: boolean; random?: RandomSource } = {},
): number {
  const { ids, index, repeat, shuffle } = queue;
  if (ids.length === 0) {
    return -1;
  }
  const auto = options.auto ?? false;
  const random = options.random ?? Math.random;

  if (auto && repeat === 'one' && index >= 0) {
    return index;
  }

  if (shuffle) {
    if (ids.length === 1) {
      return auto && repeat === 'off' ? -1 : 0;
    }
    return randomOtherIndex(ids.length, index, random);
  }

  if (index < 0) {
    return 0;
  }
  if (index + 1 < ids.length) {
    return index + 1;
  }
  return repeat === 'all' ? 0 : -1;
}

/** The previous position. At the first song, repeat all wraps to the last one. */
export function previousIndex(queue: Queue, random: RandomSource = Math.random): number {
  const { ids, index, repeat, shuffle } = queue;
  if (ids.length === 0) {
    return -1;
  }
  if (shuffle) {
    return randomOtherIndex(ids.length, index, random);
  }
  if (index <= 0) {
    return repeat === 'all' ? ids.length - 1 : 0;
  }
  return index - 1;
}

/** True when a Next action has a destination. */
export function hasNext(queue: Queue, auto = false): boolean {
  return nextIndex(queue, { auto }) >= 0;
}

/** The queue as stored in the database. */
export type StoredQueue = {
  ids: string[];
  index: number;
  repeat: RepeatMode;
  shuffle: boolean;
};

export function toStoredQueue(queue: Queue): StoredQueue {
  return { ids: queue.ids, index: queue.index, repeat: queue.repeat, shuffle: queue.shuffle };
}

export function fromStoredQueue(value: unknown): Queue {
  if (typeof value !== 'object' || value === null) {
    return EMPTY_QUEUE;
  }
  const raw = value as Partial<StoredQueue>;
  const ids = Array.isArray(raw.ids) ? raw.ids.filter((id): id is string => typeof id === 'string') : [];
  const repeat: RepeatMode = raw.repeat === 'one' || raw.repeat === 'all' ? raw.repeat : 'off';
  const index = typeof raw.index === 'number' ? raw.index : ids.length > 0 ? 0 : -1;
  return {
    ids,
    index: index >= 0 && index < ids.length ? index : ids.length > 0 ? 0 : -1,
    repeat,
    shuffle: raw.shuffle === true,
  };
}
