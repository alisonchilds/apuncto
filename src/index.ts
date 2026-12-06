import { shouldActivate, type EnableEnv } from './enable';
import { notesToMarkdown } from './markdown';
import { generateSelector } from './selector';
import { loadNotes } from './storage';
import type { ApunctoHandle, ApunctoOptions, Note } from './types';
import { ApunctoController } from './widget';

export { notesToMarkdown, generateSelector };
export type { Box, ApunctoHandle, ApunctoOptions, Note } from './types';
export { APUNCTO_VERSION } from './types';

declare global {
  interface Window {
    /** Read once by the script-tag build before Apuncto mounts. */
    apunctoConfig?: import('./types').ApunctoOptions;
    /** Used when `apunctoConfig` is absent. Ignored if `start` is already a function. */
    apuncto?: import('./types').ApunctoOptions;
  }
}

let current: ApunctoHandle | null = null;
let controller: ApunctoController | null = null;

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
 * Mount Apuncto, or return an inactive handle when the enablement rules say to stay hidden.
 * Calling `start` again replaces the previous widget.
 */
export function start(options: ApunctoOptions = {}): ApunctoHandle {
  stop();
  if (typeof document === 'undefined' || !shouldActivate(options, browserEnv())) {
    const handle: ApunctoHandle = {
      active: false,
      stop() {
        if (current === handle) current = null;
      },
      getNotes: () => storedNotes(options.queryParam),
    };
    current = handle;
    return handle;
  }

  const next = new ApunctoController(options);
  try {
    next.start();
  } catch {
    next.stop();
    const handle: ApunctoHandle = {
      active: false,
      stop() {},
      getNotes: () => storedNotes(options.queryParam),
    };
    current = handle;
    return handle;
  }

  const handle: ApunctoHandle = {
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
