/** Entry point: wires the store, storage, rendering and user events together. */

import { createStore, ValidationError } from './store.js';
import { loadCards, saveCards } from './storage.js';
import { renderBoard, renderStats } from './render.js';

export function mountApp(doc = document, storage = globalThis.localStorage) {
  const store = createStore(loadCards(storage));
  const board = doc.querySelector('#board');
  const form = doc.querySelector('#new-card');
  const error = doc.querySelector('#form-error');
  const stats = doc.querySelector('#stats');
  const filters = { search: '', priority: 'all' };

  const render = () => {
    renderBoard(board, store, filters);
    renderStats(stats, store.stats());
  };

  store.subscribe((state) => {
    saveCards(state.cards, storage);
    render();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    try {
      store.addCard({
        title: data.get('title'),
        description: data.get('description'),
        priority: data.get('priority'),
      });
      form.reset();
      error.textContent = '';
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      error.textContent = err.message;
    }
  });

  doc.querySelector('#search').addEventListener('input', (e) => {
    filters.search = e.target.value;
    render();
  });
  doc.querySelector('#priority-filter').addEventListener('change', (e) => {
    filters.priority = e.target.value;
    render();
  });

  board.addEventListener('click', (e) => {
    const button = e.target.closest('[data-action="delete"]');
    if (button) store.removeCard(button.closest('.card').dataset.id);
  });

  // Keyboard support: arrow keys move the focused card between columns.
  board.addEventListener('keydown', (e) => {
    const card = e.target.closest('.card');
    if (!card || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const columns = [...board.querySelectorAll('.column')].map((c) => c.dataset.column);
    const current = columns.indexOf(card.closest('.column').dataset.column);
    const next = columns[current + (e.key === 'ArrowRight' ? 1 : -1)];
    if (next) {
      store.moveCard(card.dataset.id, next);
      board.querySelector(`[data-id="${card.dataset.id}"]`)?.focus();
    }
  });

  // Drag and drop between and within columns.
  board.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    e.dataTransfer.setData('text/plain', card.dataset.id);
    card.classList.add('card--dragging');
  });
  board.addEventListener('dragend', (e) => e.target.closest('.card')?.classList.remove('card--dragging'));
  board.addEventListener('dragover', (e) => {
    if (e.target.closest('[data-dropzone]')) e.preventDefault();
  });
  board.addEventListener('drop', (e) => {
    const zone = e.target.closest('[data-dropzone]');
    if (!zone) return;
    e.preventDefault();
    const before = e.target.closest('.card');
    store.moveCard(e.dataTransfer.getData('text/plain'), zone.dataset.dropzone, before?.dataset.id ?? null);
  });

  render();
  return store;
}

if (typeof document !== 'undefined' && document.querySelector('#board')) {
  mountApp();
}
