import { afterEach, describe, expect, test } from 'vitest';
import { readScriptOptions } from '../src/scriptOptions';

afterEach(() => {
  document.body.innerHTML = '';
  delete window.pinpointConfig;
  delete window.pinpoint;
});

describe('readScriptOptions', () => {
  test('data attributes override the global config', () => {
    window.pinpointConfig = { endpoint: '/from-config', queryParam: 'review', screenshot: true };
    const script = document.createElement('script');
    script.dataset.endpoint = '/from-script';
    script.dataset.enabled = 'true';
    script.dataset.screenshot = 'false';
    document.body.append(script);
    expect(readScriptOptions()).toMatchObject({
      endpoint: '/from-script',
      queryParam: 'review',
      enabled: true,
      screenshot: false,
    });
  });

  test('reads a plain window.pinpoint object', () => {
    window.pinpoint = { enabled: true, storageFlag: 'show-pinpoint' };
    expect(readScriptOptions()).toMatchObject({ enabled: true, storageFlag: 'show-pinpoint' });
  });
});
