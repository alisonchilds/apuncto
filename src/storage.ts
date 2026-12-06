import { DEFAULT_QUERY_PARAM, type Note } from './types';

export function canonicalPageUrl(href: string, queryParam = DEFAULT_QUERY_PARAM): string {
  const url = new URL(href);
  url.searchParams.delete(queryParam);
  return url.toString();
}

/** Notes are kept per page. The enablement query param does not split storage. */
export function notesStorageKey(href: string, queryParam = DEFAULT_QUERY_PARAM): string {
  const url = new URL(href);
  url.searchParams.delete(queryParam);
  url.searchParams.sort();
  return `pinpoint:notes:${url.origin}${url.pathname}${url.search}${url.hash}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null;
  return value as Record<string, unknown>;
}

function normalizeNote(value: unknown): Note | null {
  const note = asRecord(value);
  if (!note || typeof note.id !== 'string' || typeof note.body !== 'string') return null;
  const page = asRecord(note.page);
  const target = asRecord(note.target);
  const box = asRecord(note.box);
  const scroll = asRecord(note.scroll);
  const viewport = asRecord(note.viewport);
  if (!page || typeof page.url !== 'string' || !target || typeof target.selector !== 'string' || !box) return null;
  const attributes = asRecord(target.attributes) ?? {};
  const cleanAttrs: Record<string, string> = {};
  for (const [key, attr] of Object.entries(attributes)) {
    if (typeof attr === 'string') cleanAttrs[key] = attr;
  }
  return {
    id: note.id,
    body: note.body,
    createdAt: typeof note.createdAt === 'string' ? note.createdAt : new Date(0).toISOString(),
    updatedAt: typeof note.updatedAt === 'string' ? note.updatedAt : new Date(0).toISOString(),
    page: {
      url: page.url,
      title: typeof page.title === 'string' ? page.title : '',
    },
    target: {
      selector: target.selector,
      shadowPath: Array.isArray(target.shadowPath)
        ? target.shadowPath.filter((part): part is string => typeof part === 'string')
        : null,
      tag: typeof target.tag === 'string' ? target.tag : 'div',
      text: typeof target.text === 'string' ? target.text : '',
      attributes: cleanAttrs,
      selectionText: typeof target.selectionText === 'string' ? target.selectionText : null,
    },
    box: {
      x: Number(box.x) || 0,
      y: Number(box.y) || 0,
      width: Number(box.width) || 0,
      height: Number(box.height) || 0,
    },
    scroll: {
      x: Number(scroll?.x) || 0,
      y: Number(scroll?.y) || 0,
    },
    viewport: {
      width: Number(viewport?.width) || 0,
      height: Number(viewport?.height) || 0,
      devicePixelRatio: Number(viewport?.devicePixelRatio) || 1,
    },
    userAgent: typeof note.userAgent === 'string' ? note.userAgent : '',
    screenshot: typeof note.screenshot === 'string' ? note.screenshot : null,
  };
}

export function loadNotes(storage: Storage, href: string, queryParam?: string): Note[] {
  try {
    const raw = storage.getItem(notesStorageKey(href, queryParam));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeNote).filter((note): note is Note => note !== null);
  } catch {
    return [];
  }
}

export function saveNotes(storage: Storage, href: string, notes: Note[], queryParam?: string): void {
  const key = notesStorageKey(href, queryParam);
  const attempts = [
    notes,
    notes.map((note) => ({ ...note, screenshot: null })),
    notes.slice(-30).map((note) => ({ ...note, screenshot: null })),
  ];
  for (const attempt of attempts) {
    try {
      storage.setItem(key, JSON.stringify(attempt));
      return;
    } catch {
      // Quota or private mode. Try a smaller payload, then give up without throwing.
    }
  }
}
