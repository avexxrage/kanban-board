import { describe, it, expect } from 'vitest';
import { loadCards, saveCards, STORAGE_KEY } from '../src/js/storage.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, data };
}

describe('storage', () => {
  it('round-trips cards', () => {
    const storage = memoryStorage();
    const cards = [{ id: 'a', title: 'A', column: 'todo', order: 0 }];
    saveCards(cards, storage);
    expect(loadCards(storage)).toEqual(cards);
  });

  it('returns [] for corrupt JSON or non-arrays', () => {
    expect(loadCards(memoryStorage({ [STORAGE_KEY]: '{oops' }))).toEqual([]);
    expect(loadCards(memoryStorage({ [STORAGE_KEY]: '{"a":1}' }))).toEqual([]);
  });

  it('drops malformed entries', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify([{ id: 'a', title: 'A', column: 'todo', order: 0 }, { id: 1 }]),
    });
    expect(loadCards(storage)).toHaveLength(1);
  });
});
