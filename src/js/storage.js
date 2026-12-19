/** Persistence adapter: keeps the board in localStorage, tolerating bad data. */

const KEY = 'kanban-board:v1';

export function loadCards(storage = globalThis.localStorage) {
  try {
    const parsed = JSON.parse(storage?.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isCard) : [];
  } catch {
    return [];
  }
}

export function saveCards(cards, storage = globalThis.localStorage) {
  storage?.setItem(KEY, JSON.stringify(cards));
}

function isCard(value) {
  return value && typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.column === 'string' && Number.isFinite(value.order);
}

export const STORAGE_KEY = KEY;
