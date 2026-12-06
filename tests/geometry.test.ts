import { describe, expect, test } from 'vitest';
import { fixedCoordinates, isKeyboardOpen, revealScrollDelta } from '../src/geometry';

describe('geometry', () => {
  test('maps a visual point onto a layout-anchored fixed box', () => {
    expect(fixedCoordinates(80, 16, 0, 0)).toEqual({ top: 80, left: 16 });
    expect(fixedCoordinates(80, 16, -120, 0)).toEqual({ top: 200, left: 16 });
    expect(fixedCoordinates(0, 0, -40, -8)).toEqual({ top: 40, left: 8 });
  });

  test('scrolls a covered element into the band above the sheet', () => {
    expect(revealScrollDelta({ top: 40, bottom: 80 }, 12, 400)).toBe(0);
    expect(revealScrollDelta({ top: 620, bottom: 660 }, 12, 460)).toBeGreaterThan(0);
    expect(revealScrollDelta({ top: -80, bottom: -20 }, 12, 460)).toBeLessThan(0);
    expect(revealScrollDelta({ top: 10, bottom: 40 }, 12, 40)).toBe(0);
  });

  test('treats a large viewport shrink as the keyboard', () => {
    expect(isKeyboardOpen(844, 844)).toBe(false);
    expect(isKeyboardOpen(844, 760)).toBe(false);
    expect(isKeyboardOpen(844, 420)).toBe(true);
    expect(isKeyboardOpen(0, 0)).toBe(false);
  });
});
