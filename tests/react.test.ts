(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { afterEach, expect, test } from 'vitest';
import { stop } from '../src/index';
import { Fixit } from '../src/react';

afterEach(() => {
  stop();
  document.body.innerHTML = '';
  localStorage.clear();
});

test('mounts the widget and removes it on unmount', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    root.render(createElement(Fixit, { enabled: true, screenshot: false }));
  });
  expect(document.querySelector('fixit-widget')).not.toBeNull();
  await act(async () => {
    root.unmount();
  });
  expect(document.querySelector('fixit-widget')).toBeNull();
});
