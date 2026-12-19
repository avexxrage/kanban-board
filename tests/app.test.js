import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mountApp } from '../src/js/app.js';
import { STORAGE_KEY } from '../src/js/storage.js';

const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
const body = html.match(/<body>([\s\S]*)<\/body>/)[1];

function memoryStorage() {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, data };
}

function submit(title, priority = 'medium') {
  const form = document.querySelector('#new-card');
  form.elements.title.value = title;
  form.elements.priority.value = priority;
  form.dispatchEvent(new Event('submit', { cancelable: true }));
}

const titlesIn = (column) =>
  [...document.querySelectorAll(`[data-column="${column}"] .card__title`)].map((n) => n.textContent);

describe('app (DOM)', () => {
  let storage;
  beforeEach(() => {
    document.body.innerHTML = body;
    storage = memoryStorage();
    mountApp(document, storage);
  });

  it('renders three columns with empty placeholders', () => {
    expect(document.querySelectorAll('.column')).toHaveLength(3);
    expect(document.querySelectorAll('.column__empty')).toHaveLength(3);
  });

  it('adds a card from the form and persists it', () => {
    submit('Ship v1', 'high');
    expect(titlesIn('todo')).toEqual(['Ship v1']);
    expect(document.querySelector('.card').classList).toContain('card--high');
    expect(JSON.parse(storage.data[STORAGE_KEY])[0].title).toBe('Ship v1');
    expect(document.querySelector('#stats').textContent).toBe('0/1 done · 0%');
  });

  it('shows a validation error for an empty title', () => {
    submit('   ');
    expect(document.querySelector('#form-error').textContent).toMatch(/Title/);
    expect(document.querySelectorAll('.card')).toHaveLength(0);
  });

  it('renders user input as text, not HTML', () => {
    submit('<img src=x onerror=alert(1)>');
    expect(document.querySelector('.card img')).toBeNull();
    expect(titlesIn('todo')[0]).toBe('<img src=x onerror=alert(1)>');
  });

  it('moves a card with the arrow keys', () => {
    submit('Task');
    const card = document.querySelector('.card');
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(titlesIn('doing')).toEqual(['Task']);
  });

  it('deletes a card with its button', () => {
    submit('Temp');
    document.querySelector('[data-action="delete"]').click();
    expect(document.querySelectorAll('.card')).toHaveLength(0);
  });

  it('filters cards by search', () => {
    submit('Buy milk');
    submit('Fix bug');
    const search = document.querySelector('#search');
    search.value = 'bug';
    search.dispatchEvent(new Event('input'));
    expect(titlesIn('todo')).toEqual(['Fix bug']);
  });
});
