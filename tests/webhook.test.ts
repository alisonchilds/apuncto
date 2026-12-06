import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Note } from '../src/types';
import { isHttpUrl, postNote, toWebhookBody } from '../src/webhook';

const note: Note = {
  id: 'n1',
  body: 'Fix the gap.',
  createdAt: '2026-12-06T12:00:00.000Z',
  updatedAt: '2026-12-06T12:00:00.000Z',
  page: { url: 'https://example.com/market', title: 'Market' },
  target: {
    selector: 'main h1',
    shadowPath: null,
    tag: 'h1',
    text: 'Hello',
    attributes: {},
    selectionText: null,
  },
  box: { x: 1, y: 2, width: 3, height: 4 },
  scroll: { x: 0, y: 5 },
  viewport: { width: 390, height: 844, devicePixelRatio: 2 },
  userAgent: 'test',
  screenshot: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('webhook payload', () => {
  test('matches the documented envelope', () => {
    const body = toWebhookBody(note, '2026-12-06T12:34:56.000Z');
    expect(body).toEqual({
      version: 1,
      source: 'pinpoint-ui',
      sentAt: '2026-12-06T12:34:56.000Z',
      note,
    });
    expect(Object.keys(body.note).sort()).toEqual(
      ['body', 'box', 'createdAt', 'id', 'page', 'screenshot', 'scroll', 'target', 'updatedAt', 'userAgent', 'viewport'].sort(),
    );
  });

  test('only posts to http(s) urls', () => {
    expect(isHttpUrl('https://example.com/hook')).toBe(true);
    expect(isHttpUrl('http://localhost:8787/hook')).toBe(true);
    expect(isHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpUrl('/relative', 'https://example.com/app')).toBe(true);
    expect(isHttpUrl('mailto:hi@example.com')).toBe(false);
  });

  test('posts JSON without cookies by default', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal('fetch', fetchMock);
    await postNote('https://example.com/hook', note, { sentAt: '2026-12-06T12:34:56.000Z', headers: { 'x-token': 'abc' } });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.com/hook');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(init.headers).toMatchObject({ 'content-type': 'application/json', 'x-token': 'abc' });
    expect(JSON.parse(String(init.body))).toMatchObject({ version: 1, source: 'pinpoint-ui', note: { id: 'n1' } });
  });

  test('rejects a non-http endpoint before calling fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(postNote('javascript:alert(1)', note)).rejects.toThrow(/http/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
