import { collapse } from './text';
import type { Box } from './types';

const KEY_ATTRS = [
  'id',
  'class',
  'role',
  'name',
  'type',
  'href',
  'placeholder',
  'aria-label',
  'alt',
  'title',
  'data-testid',
] as const;

function controlLabel(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
  const aria = element.getAttribute('aria-label');
  if (aria) return aria;
  const labels = element.labels ? Array.from(element.labels) : [];
  const fromLabels = labels
    .map((label) => label.textContent || '')
    .join(' ')
    .trim();
  if (fromLabels) return fromLabels;
  return element.getAttribute('placeholder') || element.getAttribute('title') || element.getAttribute('name') || '';
}

/** Visible label for a target. Input values are intentionally omitted. */
export function elementText(element: Element, max = 180): string {
  if (element instanceof HTMLImageElement) {
    return collapse(element.alt || element.getAttribute('aria-label') || '', max);
  }
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  ) {
    return collapse(controlLabel(element), max);
  }
  const visible = collapse(element.textContent || '', max);
  if (visible) return visible;
  return collapse(element.getAttribute('aria-label') || element.getAttribute('title') || '', max);
}

export function elementAttributes(element: Element): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const name of KEY_ATTRS) {
    const value = element.getAttribute(name);
    if (!value) continue;
    attributes[name] = value.length > 160 ? `${value.slice(0, 157)}…` : value;
  }
  return attributes;
}

export function elementBox(element: Element): Box {
  const rect = element.getBoundingClientRect();
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    x: round(rect.x),
    y: round(rect.y),
    width: round(rect.width),
    height: round(rect.height),
  };
}
