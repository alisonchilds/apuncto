import type { Note } from './types';

export type WebhookBody = {
  version: 1;
  source: 'pinpoint-ui';
  sentAt: string;
  note: Note;
};

export function toWebhookBody(note: Note, sentAt = new Date().toISOString()): WebhookBody {
  const clone = typeof structuredClone === 'function' ? structuredClone(note) : (JSON.parse(JSON.stringify(note)) as Note);
  return {
    version: 1,
    source: 'pinpoint-ui',
    sentAt,
    note: clone,
  };
}

export function isHttpUrl(value: string, base?: string): boolean {
  try {
    const url = new URL(value, base);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function postNote(
  endpoint: string,
  note: Note,
  init: { headers?: Record<string, string>; credentials?: RequestCredentials; sentAt?: string } = {},
): Promise<void> {
  if (!isHttpUrl(endpoint, typeof location !== 'undefined' ? location.href : undefined)) {
    throw new Error('Pinpoint endpoint must be an http(s) URL.');
  }
  const response = await fetch(endpoint, {
    method: 'POST',
    mode: 'cors',
    credentials: init.credentials ?? 'omit',
    headers: {
      ...(init.headers ?? {}),
      'content-type': 'application/json',
    },
    body: JSON.stringify(toWebhookBody(note, init.sentAt)),
    keepalive: true,
  });
  if (!response.ok) throw new Error(`Pinpoint endpoint responded ${response.status}`);
}
