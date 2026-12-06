import { describe, expect, test } from 'vitest';
import { loadNotes, notesStorageKey, saveNotes } from '../src/storage';
import type { Note } from '../src/types';

function memory(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

const sample: Note = {
  id: 'n1',
  body: 'Move this down.',
  createdAt: '2026-12-06T12:00:00.000Z',
  updatedAt: '2026-12-06T12:00:00.000Z',
  page: { url: 'https://example.com/market', title: 'Market' },
  target: {
    selector: '#hero-title',
    shadowPath: null,
    tag: 'h1',
    text: 'Hello',
    attributes: { id: 'hero-title' },
    selectionText: null,
  },
  box: { x: 0, y: 0, width: 10, height: 10 },
  scroll: { x: 0, y: 0 },
  viewport: { width: 390, height: 844, devicePixelRatio: 2 },
  userAgent: 'test',
  screenshot: 'data:image/jpeg;base64,abc',
};

describe('storage', () => {
  test('keys ignore the enablement param and keep the rest of the url', () => {
    expect(notesStorageKey('https://example.com/market?pinpoint=1&tab=oats#basket')).toBe(
      notesStorageKey('https://example.com/market?tab=oats#basket'),
    );
    expect(notesStorageKey('https://example.com/market?tab=oats#basket')).toContain('#basket');
    expect(notesStorageKey('https://example.com/market?tab=oats#basket')).toContain('tab=oats');
  });

  test('round-trips notes and ignores corrupt payloads', () => {
    const store = memory();
    saveNotes(store, 'https://example.com/market?pinpoint=1', [sample]);
    expect(loadNotes(store, 'https://example.com/market')[0]?.body).toBe('Move this down.');
    store.setItem(notesStorageKey('https://example.com/market'), '{');
    expect(loadNotes(store, 'https://example.com/market')).toEqual([]);
  });

  test('drops screenshots when storage rejects the full payload', () => {
    const store = memory();
    const flaky: Storage = {
      ...store,
      setItem(key: string, value: string) {
        if (value.includes('data:image')) throw new Error('quota');
        store.setItem(key, value);
      },
    };
    saveNotes(flaky, 'https://example.com/market', [sample]);
    const loaded = loadNotes(store, 'https://example.com/market');
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.screenshot).toBeNull();
    expect(loaded[0]?.body).toBe('Move this down.');
  });
});
