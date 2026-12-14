import {
  currentSongId,
  cycleRepeat,
  EMPTY_QUEUE,
  enqueue,
  enqueueMany,
  fromStoredQueue,
  isEmpty,
  nextIndex,
  playSingle,
  previousIndex,
  removeAt,
  removeSong,
  selectAt,
  setShuffle,
  toStoredQueue,
  type Queue,
} from '../queue';

const base: Queue = { ids: ['a', 'b', 'c'], index: 0, repeat: 'off', shuffle: false };

describe('queue basics', () => {
  it('starts empty', () => {
    expect(isEmpty(EMPTY_QUEUE)).toBe(true);
    expect(currentSongId(EMPTY_QUEUE)).toBeNull();
  });

  it('adds songs and selects the first one', () => {
    const queue = enqueue(EMPTY_QUEUE, 'a');
    expect(queue).toMatchObject({ ids: ['a'], index: 0 });
    expect(currentSongId(queue)).toBe('a');
  });

  it('does not add the same song twice', () => {
    const queue = enqueueMany(EMPTY_QUEUE, ['a', 'b', 'a']);
    expect(queue.ids).toEqual(['a', 'b']);
  });

  it('plays one song and replaces the queue order', () => {
    const queue = playSingle('z', base);
    expect(queue.ids).toEqual(['z']);
    expect(queue.index).toBe(0);
  });

  it('selects a valid position only', () => {
    expect(selectAt(base, 2).index).toBe(2);
    expect(selectAt(base, 9)).toBe(base);
    expect(selectAt(base, -1)).toBe(base);
  });
});

describe('removeAt', () => {
  it('keeps the current song when an earlier song is removed', () => {
    const queue = removeAt({ ...base, index: 2 }, 0);
    expect(queue.ids).toEqual(['b', 'c']);
    expect(queue.index).toBe(1);
    expect(currentSongId(queue)).toBe('c');
  });

  it('moves to the next song when the current one is removed', () => {
    const queue = removeAt({ ...base, index: 1 }, 1);
    expect(queue.ids).toEqual(['a', 'c']);
    expect(currentSongId(queue)).toBe('c');
  });

  it('clamps the index when the last song is removed', () => {
    const queue = removeAt({ ...base, index: 2 }, 2);
    expect(queue.ids).toEqual(['a', 'b']);
    expect(queue.index).toBe(1);
  });

  it('empties the queue and clears the index', () => {
    const queue = removeAt({ ids: ['a'], index: 0, repeat: 'off', shuffle: false }, 0);
    expect(queue.ids).toEqual([]);
    expect(queue.index).toBe(-1);
  });

  it('ignores an out of range position', () => {
    expect(removeAt(base, 5)).toBe(base);
  });

  it('removes by id', () => {
    expect(removeSong(base, 'b').ids).toEqual(['a', 'c']);
    expect(removeSong(base, 'missing')).toBe(base);
  });
});

describe('nextIndex', () => {
  it('returns -1 for an empty queue', () => {
    expect(nextIndex(EMPTY_QUEUE)).toBe(-1);
  });

  it('moves forward in order', () => {
    expect(nextIndex(base)).toBe(1);
    expect(nextIndex({ ...base, index: 1 })).toBe(2);
  });

  it('stops at the end when repeat is off', () => {
    expect(nextIndex({ ...base, index: 2 })).toBe(-1);
  });

  it('wraps around with repeat all', () => {
    expect(nextIndex({ ...base, index: 2, repeat: 'all' })).toBe(0);
  });

  it('repeats the same song at the end with repeat one', () => {
    expect(nextIndex({ ...base, index: 1, repeat: 'one' }, { auto: true })).toBe(1);
  });

  it('moves forward with the Next button in repeat one', () => {
    expect(nextIndex({ ...base, index: 1, repeat: 'one' }, { auto: false })).toBe(2);
  });

  it('stops after one song in repeat off', () => {
    expect(nextIndex({ ids: ['a'], index: 0, repeat: 'off', shuffle: false }, { auto: true })).toBe(-1);
  });

  it('repeats a single song with repeat all', () => {
    expect(nextIndex({ ids: ['a'], index: 0, repeat: 'all', shuffle: false }, { auto: true })).toBe(0);
  });

  it('picks a different song with shuffle', () => {
    const queue = setShuffle(base, true);
    const picked = nextIndex(queue, { random: () => 0.99 });
    expect(picked).not.toBe(queue.index);
    expect(picked).toBeGreaterThanOrEqual(0);
    expect(picked).toBeLessThan(3);
  });

  it('never picks the current song with shuffle', () => {
    for (let index = 0; index < 20; index += 1) {
      const picked = nextIndex({ ...base, index: 1, shuffle: true }, { random: () => 0.5 });
      expect(picked).not.toBe(1);
    }
  });

  it('starts at the first song when nothing is selected', () => {
    expect(nextIndex({ ...base, index: -1 })).toBe(0);
  });
});

describe('previousIndex', () => {
  it('moves back one song', () => {
    expect(previousIndex({ ...base, index: 2 })).toBe(1);
  });

  it('stays at the first song when repeat is off', () => {
    expect(previousIndex(base)).toBe(0);
  });

  it('wraps to the last song with repeat all', () => {
    expect(previousIndex({ ...base, repeat: 'all' })).toBe(2);
  });

  it('returns -1 for an empty queue', () => {
    expect(previousIndex(EMPTY_QUEUE)).toBe(-1);
  });

  it('picks another song with shuffle', () => {
    expect(previousIndex({ ...base, index: 1, shuffle: true }, () => 0)).not.toBe(1);
  });
});

describe('repeat and shuffle', () => {
  it('cycles off, all, one', () => {
    expect(cycleRepeat('off')).toBe('all');
    expect(cycleRepeat('all')).toBe('one');
    expect(cycleRepeat('one')).toBe('off');
  });
});

describe('stored queue', () => {
  it('round trips', () => {
    const stored = toStoredQueue({ ...base, repeat: 'all', shuffle: true });
    expect(fromStoredQueue(stored)).toEqual({ ...base, repeat: 'all', shuffle: true });
  });

  it('repairs an out of range index', () => {
    expect(fromStoredQueue({ ids: ['a', 'b'], index: 8, repeat: 'off', shuffle: false }).index).toBe(0);
  });

  it('rejects junk', () => {
    expect(fromStoredQueue(null)).toEqual(EMPTY_QUEUE);
    expect(fromStoredQueue({ ids: 'nope' })).toEqual(EMPTY_QUEUE);
  });

  it('drops an unknown repeat value', () => {
    expect(fromStoredQueue({ ids: ['a'], index: 0, repeat: 'sometimes' }).repeat).toBe('off');
  });
});
