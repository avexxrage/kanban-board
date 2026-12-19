import { describe, it, expect, vi } from 'vitest';
import { createStore, ValidationError } from '../src/js/store.js';

const ids = () => { let n = 0; return () => `c${++n}`; };
const make = () => createStore([], { idGenerator: ids(), now: () => 1000 });

describe('store', () => {
  it('adds a card to "todo" with trimmed title', () => {
    const store = make();
    const card = store.addCard({ title: '  Write tests ', priority: 'high' });
    expect(card).toMatchObject({ id: 'c1', title: 'Write tests', column: 'todo', order: 0, priority: 'high' });
    expect(store.cardsIn('todo')).toHaveLength(1);
  });

  it.each([[''], ['   '], ['x'.repeat(81)]])('rejects invalid title %j', (title) => {
    expect(() => make().addCard({ title })).toThrow(ValidationError);
  });

  it('rejects unknown priority and column', () => {
    const store = make();
    expect(() => store.addCard({ title: 'a', priority: 'urgent' })).toThrow(/priority/);
    expect(() => store.addCard({ title: 'a', column: 'backlog' })).toThrow(/column/);
  });

  it('moves a card to the end of another column', () => {
    const store = make();
    store.addCard({ title: 'A' });
    store.addCard({ title: 'B', column: 'doing' });
    store.moveCard('c1', 'doing');
    expect(store.cardsIn('doing').map((c) => c.title)).toEqual(['B', 'A']);
    expect(store.cardsIn('todo')).toEqual([]);
  });

  it('moves a card before another card and reindexes order', () => {
    const store = make();
    ['A', 'B', 'C'].forEach((title) => store.addCard({ title }));
    store.moveCard('c3', 'todo', 'c1');
    const cards = store.cardsIn('todo');
    expect(cards.map((c) => c.title)).toEqual(['C', 'A', 'B']);
    expect(cards.map((c) => c.order)).toEqual([0, 1, 2]);
  });

  it('filters by search text and priority', () => {
    const store = make();
    store.addCard({ title: 'Fix login', description: 'OAuth bug', priority: 'high' });
    store.addCard({ title: 'Write docs', priority: 'low' });
    expect(store.cardsIn('todo', { search: 'oauth' }).map((c) => c.title)).toEqual(['Fix login']);
    expect(store.cardsIn('todo', { priority: 'low' }).map((c) => c.title)).toEqual(['Write docs']);
  });

  it('updates and removes cards', () => {
    const store = make();
    store.addCard({ title: 'Draft' });
    expect(store.updateCard('c1', { title: 'Final', priority: 'low' })).toMatchObject({ title: 'Final', priority: 'low' });
    store.removeCard('c1');
    expect(store.getState().cards).toEqual([]);
    expect(() => store.removeCard('c1')).toThrow(/not found/);
  });

  it('computes progress stats', () => {
    const store = make();
    store.addCard({ title: 'A' });
    store.addCard({ title: 'B', column: 'done' });
    store.addCard({ title: 'C', column: 'done' });
    expect(store.stats()).toEqual({ total: 3, done: 2, progress: 67 });
  });

  it('notifies subscribers and supports unsubscribe', () => {
    const store = make();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.addCard({ title: 'A' });
    unsubscribe();
    store.addCard({ title: 'B' });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not leak internal state', () => {
    const store = make();
    store.addCard({ title: 'A' });
    store.getState().cards[0].title = 'hacked';
    expect(store.cardsIn('todo')[0].title).toBe('A');
  });
});
