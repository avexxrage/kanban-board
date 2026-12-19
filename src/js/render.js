/** DOM rendering. Builds elements with textContent only, so user input is never parsed as HTML. */

import { COLUMNS } from './store.js';

export function renderBoard(root, store, filters) {
  root.replaceChildren(...COLUMNS.map((col) => renderColumn(col, store.cardsIn(col.id, filters))));
}

export function renderColumn(column, cards) {
  const section = el('section', { className: 'column', dataset: { column: column.id } });
  section.setAttribute('aria-label', column.title);

  const header = el('header', { className: 'column__header' });
  header.append(el('h2', { textContent: column.title }), el('span', {
    className: 'column__count', textContent: String(cards.length),
  }));

  const list = el('ul', { className: 'column__list', dataset: { dropzone: column.id } });
  if (cards.length === 0) {
    list.append(el('li', { className: 'column__empty', textContent: 'Drop a card here' }));
  } else {
    list.append(...cards.map(renderCard));
  }

  section.append(header, list);
  return section;
}

export function renderCard(card) {
  const li = el('li', {
    className: `card card--${card.priority}`,
    draggable: true,
    tabIndex: 0,
    dataset: { id: card.id },
  });
  const title = el('h3', { className: 'card__title', textContent: card.title });
  const badge = el('span', { className: 'card__badge', textContent: card.priority });
  const remove = el('button', {
    className: 'card__delete', type: 'button', textContent: '×', dataset: { action: 'delete' },
  });
  remove.setAttribute('aria-label', `Delete ${card.title}`);
  li.append(title, badge, remove);
  if (card.description) li.append(el('p', { className: 'card__desc', textContent: card.description }));
  return li;
}

export function renderStats(root, { total, done, progress }) {
  root.textContent = `${done}/${total} done · ${progress}%`;
  root.style.setProperty('--progress', `${progress}%`);
}

function el(tag, { dataset = {}, ...props } = {}) {
  const node = Object.assign(document.createElement(tag), props);
  Object.assign(node.dataset, dataset);
  return node;
}
