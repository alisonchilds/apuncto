import { shouldActivate, type EnableEnv } from './enable';
import { notesToMarkdown } from './markdown';
import { generateSelector } from './selector';
import { loadNotes } from './storage';
import type { FixitHandle, FixitOptions, Note } from './types';
import { FixitController } from './widget';

export { notesToMarkdown, generateSelector };
export type { Box, FixitHandle, FixitOptions, Note } from './types';
export { FIXIT_VERSION } from './types';

declare global {
  interface Window {
    /** Read once by the script-tag build before Fixit mounts. */
    fixitConfig?: import('./types').FixitOptions;
    /** Used when `fixitConfig` is absent. Ignored if `start` is already a function. */
    fixit?: import('./types').FixitOptions;
  }
}

let current: FixitHandle | null = null;
let controller: FixitController | null = null;

function browserEnv(): EnableEnv {
  let nodeEnv: string | undefined;
  try {
    const proc = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process;
    nodeEnv = proc?.env?.NODE_ENV;
  } catch {
    nodeEnv = undefined;
  }
  return {
    search: typeof location === 'undefined' ? '' : location.search,
    getItem: (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    nodeEnv,
  };
}

function storedNotes(queryParam?: string): Note[] {
  if (typeof localStorage === 'undefined' || typeof location === 'undefined') return [];
  try {
    return loadNotes(localStorage, location.href, queryParam);
  } catch {
    return [];
  }
}

/**
 * Mount Fixit, or return an inactive handle when the enablement rules say to stay hidden.
 * Calling `start` again replaces the previous widget.
 */
export function start(options: FixitOptions = {}): FixitHandle {
  stop();
  if (typeof document === 'undefined' || !shouldActivate(options, browserEnv())) {
    const handle: FixitHandle = {
      active: false,
      stop() {
        if (current === handle) current = null;
      },
      getNotes: () => storedNotes(options.queryParam),
    };
    current = handle;
    return handle;
  }

  const next = new FixitController(options);
  try {
    next.start();
  } catch {
    next.stop();
    const handle: FixitHandle = {
      active: false,
      stop() {},
      getNotes: () => storedNotes(options.queryParam),
    };
    current = handle;
    return handle;
  }

  const handle: FixitHandle = {
    active: true,
    stop() {
      next.stop();
      if (controller === next) controller = null;
      if (current === handle) current = null;
    },
    getNotes: () => next.getNotes(),
  };
  controller = next;
  current = handle;
  return handle;
}

export function stop(): void {
  current?.stop();
  current = null;
  controller = null;
}

export function getNotes(): Note[] {
  if (current?.active) return current.getNotes();
  return storedNotes();
}
