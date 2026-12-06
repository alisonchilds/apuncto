import { canonicalPageUrl } from './storage';
import { collapse } from './text';
import { DEFAULT_QUERY_PARAM, type Note } from './types';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function readEnvironment(queryParam = DEFAULT_QUERY_PARAM): Pick<Note, 'page' | 'scroll' | 'viewport' | 'userAgent'> {
  const visual = window.visualViewport;
  return {
    page: {
      url: canonicalPageUrl(window.location.href, queryParam),
      title: collapse(document.title || '', 180),
    },
    scroll: {
      x: Math.round(window.scrollX || 0),
      y: Math.round(window.scrollY || 0),
    },
    viewport: {
      width: Math.round(visual?.width ?? window.innerWidth),
      height: Math.round(visual?.height ?? window.innerHeight),
      devicePixelRatio: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    },
    userAgent: navigator.userAgent || '',
  };
}
