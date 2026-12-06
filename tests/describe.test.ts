import { afterEach, expect, test } from 'vitest';
import { elementText } from '../src/describe';
import { captureElement } from '../src/snapshot';

afterEach(() => {
  document.body.innerHTML = '';
});

test('reads a control label and skips the current value', () => {
  document.body.innerHTML = '<label>Email <input value="secret@example.com" placeholder="you@example.com"></label>';
  const input = document.querySelector('input');
  if (!(input instanceof HTMLInputElement)) throw new Error('missing input');
  const text = elementText(input);
  expect(text).not.toContain('secret');
  expect(text.length).toBeGreaterThan(0);
});

test('snapshot failure does not throw', async () => {
  const button = document.createElement('button');
  button.textContent = 'Save';
  document.body.append(button);
  const shot = await captureElement(button);
  expect(shot === null || shot.startsWith('data:image/')).toBe(true);
});
