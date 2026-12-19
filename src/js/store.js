/**
 * State container for the board. Pure state transitions plus a tiny
 * subscribe/notify mechanism, so it can be tested without a DOM.
 */

export const COLUMNS = Object.freeze([
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]);

const COLUMN_IDS = new Set(COLUMNS.map((c) => c.id));
export const PRIORITIES = Object.freeze(['low', 'medium', 'high']);

export class ValidationError extends Error {}

export function createStore(initialCards = [], { idGenerator = defaultId, now = () => Date.now() } = {}) {
  let cards = initialCards.map((c) => ({ ...c }));
  const listeners = new Set();

  const notify = () => listeners.forEach((fn) => fn(getState()));

  function getState() {
    return { cards: cards.map((c) => ({ ...c })) };
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function addCard({ title, description = '', priority = 'medium', column = 'todo' }) {
    const cleanTitle = String(title ?? '').trim();
    if (cleanTitle.length < 1 || cleanTitle.length > 80) {
      throw new ValidationError('Title must be between 1 and 80 characters.');
    }
    assertPriority(priority);
    assertColumn(column);
    const card = {
      id: idGenerator(),
      title: cleanTitle,
      description: String(description).trim(),
      priority,
      column,
      order: nextOrder(column),
      createdAt: now(),
    };
    cards = [...cards, card];
    notify();
    return { ...card };
  }

  function updateCard(id, changes) {
    const card = find(id);
    const next = { ...card, ...pick(changes, ['title', 'description', 'priority']) };
    next.title = String(next.title).trim();
    if (!next.title || next.title.length > 80) {
      throw new ValidationError('Title must be between 1 and 80 characters.');
    }
    assertPriority(next.priority);
    cards = cards.map((c) => (c.id === id ? next : c));
    notify();
    return { ...next };
  }

  /** Move a card to a column, optionally placing it before another card. */
  function moveCard(id, column, beforeId = null) {
    assertColumn(column);
    const card = find(id);
    const target = cards
      .filter((c) => c.column === column && c.id !== id)
      .sort(byOrder);
    const index = beforeId ? target.findIndex((c) => c.id === beforeId) : -1;
    const moved = { ...card, column };
    target.splice(index === -1 ? target.length : index, 0, moved);
    const reordered = new Map(target.map((c, i) => [c.id, { ...c, order: i }]));
    cards = cards.map((c) => reordered.get(c.id) ?? c);
    notify();
  }

  function removeCard(id) {
    find(id);
    cards = cards.filter((c) => c.id !== id);
    notify();
  }

  function cardsIn(column, { search = '', priority = 'all' } = {}) {
    const term = search.trim().toLowerCase();
    return cards
      .filter((c) => c.column === column)
      .filter((c) => priority === 'all' || c.priority === priority)
      .filter((c) => !term || `${c.title} ${c.description}`.toLowerCase().includes(term))
      .sort(byOrder)
      .map((c) => ({ ...c }));
  }

  function stats() {
    const total = cards.length;
    const done = cards.filter((c) => c.column === 'done').length;
    return { total, done, progress: total ? Math.round((done / total) * 100) : 0 };
  }

  function find(id) {
    const card = cards.find((c) => c.id === id);
    if (!card) throw new ValidationError(`Card ${id} not found.`);
    return card;
  }

  function nextOrder(column) {
    const orders = cards.filter((c) => c.column === column).map((c) => c.order);
    return orders.length ? Math.max(...orders) + 1 : 0;
  }

  return { getState, subscribe, addCard, updateCard, moveCard, removeCard, cardsIn, stats };
}

function assertColumn(column) {
  if (!COLUMN_IDS.has(column)) throw new ValidationError(`Unknown column "${column}".`);
}

function assertPriority(priority) {
  if (!PRIORITIES.includes(priority)) throw new ValidationError(`Unknown priority "${priority}".`);
}

function pick(obj, keys) {
  return Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
}

function byOrder(a, b) {
  return a.order - b.order;
}

function defaultId() {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Math.random().toString(36).slice(2)}`;
}
