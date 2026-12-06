import type { ApunctoOptions } from './types';

function readBoolean(value: string | undefined): boolean | undefined {
  if (value == null || value === '') return undefined;
  const normalized = value.toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === 'off') return false;
  if (normalized === 'true' || normalized === '1' || normalized === 'on') return true;
  return undefined;
}

function scriptElement(): HTMLScriptElement | null {
  if (typeof document === 'undefined') return null;
  const current = document.currentScript;
  if (current instanceof HTMLScriptElement) return current;
  const marked = document.querySelector('script[data-apuncto], script[data-endpoint], script[data-enabled]');
  return marked instanceof HTMLScriptElement ? marked : null;
}

function plainConfig(value: unknown): ApunctoOptions | undefined {
  if (!value || typeof value !== 'object') return undefined;
  if ('start' in value && typeof (value as { start?: unknown }).start === 'function') return undefined;
  return value as ApunctoOptions;
}

/** Options from `window.apunctoConfig`, a plain `window.apuncto` object, and data attributes on the script tag. */
export function readScriptOptions(): ApunctoOptions {
  const global = {
    ...plainConfig(window.apuncto),
    ...plainConfig(window.apunctoConfig),
  };
  const data = scriptElement()?.dataset ?? {};
  const enabled = readBoolean(data.enabled);
  const screenshot = readBoolean(data.screenshot);
  return {
    ...global,
    ...(data.endpoint ? { endpoint: data.endpoint } : {}),
    ...(data.queryParam ? { queryParam: data.queryParam } : {}),
    ...(data.storageFlag ? { storageFlag: data.storageFlag } : {}),
    ...(enabled !== undefined ? { enabled } : {}),
    ...(screenshot !== undefined ? { screenshot } : {}),
  };
}
