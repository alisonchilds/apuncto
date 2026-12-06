import { start, stop } from './index';
import { readScriptOptions } from './scriptOptions';

function boot(): void {
  start(readScriptOptions());
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
}

export { start, stop };
