import { describe, expect, test } from 'vitest';
import { shouldActivate } from '../src/enable';
import type { EnableEnv } from '../src/enable';

function env(partial: Partial<EnableEnv> = {}): EnableEnv {
  return {
    search: '',
    getItem: () => null,
    nodeEnv: 'production',
    ...partial,
  };
}

describe('shouldActivate', () => {
  test('stays off in production unless something opts in', () => {
    expect(shouldActivate({}, env())).toBe(false);
    expect(shouldActivate(undefined, env({ nodeEnv: 'test' }))).toBe(false);
  });

  test('turns on for development, a query param, or a localStorage flag', () => {
    expect(shouldActivate({}, env({ nodeEnv: 'development' }))).toBe(true);
    expect(shouldActivate({}, env({ search: '?apuncto=1' }))).toBe(true);
    expect(shouldActivate({}, env({ search: '?apuncto' }))).toBe(true);
    expect(shouldActivate({}, env({ search: '?apuncto=0' }))).toBe(false);
    expect(shouldActivate({}, env({ search: '?apuncto=false' }))).toBe(false);
    expect(shouldActivate({}, env({ getItem: (key) => (key === 'apuncto' ? 'on' : null) }))).toBe(true);
  });

  test('lets an explicit enabled value win over the query param', () => {
    expect(shouldActivate({ enabled: true }, env())).toBe(true);
    expect(shouldActivate({ enabled: false }, env({ search: '?apuncto=1', nodeEnv: 'development' }))).toBe(false);
    expect(shouldActivate({ enabled: () => true }, env())).toBe(true);
    expect(shouldActivate({ enabled: () => { throw new Error('nope'); } }, env({ nodeEnv: 'development' }))).toBe(false);
  });

  test('honors custom query and storage names', () => {
    expect(shouldActivate({ queryParam: 'review' }, env({ search: '?review=1' }))).toBe(true);
    expect(shouldActivate({ storageFlag: 'show-apuncto' }, env({ getItem: (key) => (key === 'show-apuncto' ? '1' : null) }))).toBe(true);
  });
});
