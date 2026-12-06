import { DEFAULT_QUERY_PARAM, DEFAULT_STORAGE_FLAG, type PinpointOptions } from './types';

export type EnableEnv = {
  search: string;
  getItem: (key: string) => string | null;
  nodeEnv?: string;
};

const OFF_VALUES = new Set(['0', 'false', 'off']);
const ON_FLAG_VALUES = new Set(['1', 'true', 'on']);

/**
 * Decide whether to mount the widget.
 * An explicit `enabled` boolean or function wins. Otherwise a query param or localStorage
 * flag opts in, and a development Node environment opts in. Production stays off.
 */
export function shouldActivate(options: PinpointOptions | undefined, env: EnableEnv): boolean {
  const opts = options ?? {};
  if (typeof opts.enabled === 'function') {
    try {
      return Boolean(opts.enabled());
    } catch {
      return false;
    }
  }
  if (typeof opts.enabled === 'boolean') return opts.enabled;

  const param = opts.queryParam || DEFAULT_QUERY_PARAM;
  const query = new URLSearchParams(env.search.startsWith('?') ? env.search.slice(1) : env.search);
  if (query.has(param)) {
    const value = (query.get(param) ?? '').toLowerCase();
    if (!OFF_VALUES.has(value)) return true;
  }

  const flag = opts.storageFlag || DEFAULT_STORAGE_FLAG;
  const stored = env.getItem(flag);
  if (stored && ON_FLAG_VALUES.has(stored.toLowerCase())) return true;

  return env.nodeEnv === 'development';
}
