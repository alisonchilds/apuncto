import { describe, expect, test } from 'vitest';
import { notesToMarkdown } from '../src/markdown';
import type { Note } from '../src/types';

function note(overrides: Partial<Note> = {}): Note {
  return {
    id: 'note-1',
    body: 'The heading collides with the nav on a phone.',
    createdAt: '2026-12-06T12:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
    page: { url: 'https://example.com/market', title: 'Kindred Market' },
    target: {
      selector: '#hero-title',
      shadowPath: null,
      tag: 'h1',
      text: 'Groceries for the week',
      attributes: { id: 'hero-title' },
      selectionText: null,
    },
    box: { x: 16, y: 88, width: 340, height: 42 },
    scroll: { x: 0, y: 120 },
    viewport: { width: 390, height: 844, devicePixelRatio: 3 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
    screenshot: null,
    ...overrides,
  };
}

describe('notesToMarkdown', () => {
  test('returns a short document when there are no notes', () => {
    expect(notesToMarkdown([])).toBe('# Pinpoint\n\nNo notes yet.\n');
  });

  test('includes the selector, page, box, and the note itself', () => {
    const markdown = notesToMarkdown([note()]);
    expect(markdown).toContain('# Pinpoint');
    expect(markdown).toContain('- Page: Kindred Market');
    expect(markdown).toContain('- URL: https://example.com/market');
    expect(markdown).toContain('- Viewport: 390×844, dpr 3');
    expect(markdown).toContain('- User agent: Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    expect(markdown).toContain('- Selector: `#hero-title`');
    expect(markdown).toContain('- Element: `<h1>` “Groceries for the week”');
    expect(markdown).toContain('- Attributes: id="hero-title"');
    expect(markdown).toContain('- Box: x 16, y 88, 340×42 (viewport pixels)');
    expect(markdown).toContain('- Scroll: x 0, y 120');
    expect(markdown).toContain('> The heading collides with the nav on a phone.');
    expect(markdown).toContain('- Screenshot: not available');
    expect(markdown).not.toContain('Updated:');
  });

  test('quotes multiline notes and omits screenshot data urls', () => {
    const markdown = notesToMarkdown([
      note({
        body: 'Line one\nLine two',
        updatedAt: '2026-12-06T13:00:00.000Z',
        screenshot: 'data:image/jpeg;base64,AAAA',
        target: {
          selector: 'div[id="a`b"]',
          shadowPath: ['button:nth-of-type(1)'],
          tag: 'button',
          text: 'Add',
          attributes: {},
          selectionText: 'week',
        },
      }),
    ]);
    expect(markdown).toContain('> Line one\n> Line two');
    expect(markdown).toContain('Updated: 2026-12-06T13:00:00.000Z');
    expect(markdown).toContain('- Shadow path: `button:nth-of-type(1)`');
    expect(markdown).toContain('- Selected text: “week”');
    expect(markdown).toContain('``div[id="a`b"]``');
    expect(markdown).toContain('- Screenshot: captured, omitted from markdown');
    expect(markdown).not.toContain('data:image');
  });

  test('groups notes by page url', () => {
    const markdown = notesToMarkdown([
      note(),
      note({ id: 'note-2', body: 'Second thought.', page: { url: 'https://example.com/visit', title: 'Visit' } }),
    ]);
    expect(markdown).toContain('## Note 1');
    expect(markdown.indexOf('https://example.com/market')).toBeLessThan(markdown.indexOf('https://example.com/visit'));
    expect(markdown).toContain('- Page: Visit');
    expect(markdown).toContain('> Second thought.');
  });
});
