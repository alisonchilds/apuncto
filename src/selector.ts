import { cssEscape, cssString } from './css';

const PREFERRED_ATTRS = ['data-testid', 'data-test', 'data-cy', 'data-qa', 'name'] as const;

const UNSTABLE_ID = [
  /^:r[0-9a-z]+:$/i,
  /^«r[0-9a-z]+»$/i,
  /^radix-/i,
  /^mui-/i,
  /^ember\d+$/i,
  /^headlessui-/i,
  /^react-select-/i,
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  /^\d{6,}$/,
];

const BLOCKED_PARENTS = new Set([
  'html',
  'head',
  'script',
  'style',
  'link',
  'meta',
  'noscript',
  'title',
  'base',
  'pinpoint-widget',
  'pinpoint-mark',
]);

export type SelectorResult = {
  selector: string;
  shadowPath: string[] | null;
};

type Root = Document | ShadowRoot;

function isStableId(id: string): boolean {
  if (!id || id.length > 64) return false;
  return !UNSTABLE_ID.some((pattern) => pattern.test(id));
}

function matches(root: Root, selector: string, target: Element): boolean {
  try {
    const found = root.querySelectorAll(selector);
    return found.length === 1 && found[0] === target;
  } catch {
    return false;
  }
}

function idSelector(element: Element): string | null {
  const id = element.id;
  if (!isStableId(id)) return null;
  return `#${cssEscape(id)}`;
}

function attrSelector(element: Element): string | null {
  const tag = element.tagName.toLowerCase();
  for (const name of PREFERRED_ATTRS) {
    const value = element.getAttribute(name);
    if (!value || value.length > 80) continue;
    return `${tag}[${cssEscape(name)}="${cssString(value)}"]`;
  }
  return null;
}

function nthOfType(element: Element): number {
  const tag = element.tagName;
  let index = 1;
  let sibling = element.previousElementSibling;
  while (sibling) {
    if (sibling.tagName === tag) index += 1;
    sibling = sibling.previousElementSibling;
  }
  return index;
}

function nthSegment(element: Element): string {
  return `${element.tagName.toLowerCase()}:nth-of-type(${nthOfType(element)})`;
}

function shortestUnique(root: Root, segments: string[], target: Element): string {
  if (segments.length === 0) return nthSegment(target);
  let best = segments.join(' > ');
  for (let start = 1; start < segments.length; start += 1) {
    const candidate = segments.slice(start).join(' > ');
    if (matches(root, candidate, target)) best = candidate;
    else break;
  }
  return best;
}

/** Build a selector that is unique within one document or shadow root. */
export function selectorWithin(element: Element, root: Root): string {
  const stopAt = root instanceof Document ? root.documentElement : null;
  const selfId = idSelector(element);
  if (selfId && matches(root, selfId, element)) return selfId;
  const selfAttr = attrSelector(element);
  if (selfAttr && matches(root, selfAttr, element)) return selfAttr;

  const segments: string[] = [];
  let node: Element | null = element;
  while (node && node !== stopAt) {
    if (root instanceof ShadowRoot && node === root.host) break;
    const id = idSelector(node);
    if (id && matches(root, id, node)) {
      segments.unshift(id);
      return shortestUnique(root, segments, element);
    }
    segments.unshift(attrSelector(node) ?? nthSegment(node));
    if (matches(root, segments.join(' > '), element) || segments.length >= 10) {
      return shortestUnique(root, segments, element);
    }
    const parent: Element | null = node.parentElement;
    if (!parent) break;
    node = parent;
  }
  return shortestUnique(root, segments, element);
}

/**
 * Selector for an element, including one that lives in an open shadow tree.
 * `selector` is valid in the document. `shadowPath` continues inside shadow roots.
 */
export function generateSelector(element: Element): SelectorResult {
  if (!(element instanceof Element)) {
    throw new TypeError('Pinpoint expected an Element.');
  }
  const shadowPath: string[] = [];
  let current: Element | null = element;
  let guard = 0;
  while (current && guard < 8) {
    guard += 1;
    const root = current.getRootNode();
    if (root instanceof ShadowRoot) {
      shadowPath.unshift(selectorWithin(current, root));
      current = root.host;
      continue;
    }
    const doc = current.ownerDocument ?? document;
    return {
      selector: selectorWithin(current, doc),
      shadowPath: shadowPath.length > 0 ? shadowPath : null,
    };
  }
  return {
    selector: element.tagName.toLowerCase(),
    shadowPath: shadowPath.length > 0 ? shadowPath : null,
  };
}

/** Next element a reviewer can reach with the Parent control. Null at `<body>`'s parent. */
export function nextSelectableParent(element: Element): Element | null {
  const parent = element.parentElement;
  if (parent && !BLOCKED_PARENTS.has(parent.localName)) return parent;
  const root = element.getRootNode();
  if (root instanceof ShadowRoot && !BLOCKED_PARENTS.has(root.host.localName)) {
    return root.host;
  }
  return null;
}

export function isPinpointNode(node: Element): boolean {
  if (node.localName === 'pinpoint-widget' || node.localName === 'pinpoint-mark') return true;
  const root = node.getRootNode();
  if (root instanceof ShadowRoot) {
    const host = root.host.localName;
    return host === 'pinpoint-widget' || host === 'pinpoint-mark';
  }
  return false;
}

/** True for elements Pinpoint should not annotate, or anything inside `data-pinpoint-ignore`. */
export function isIgnoredTarget(node: Element): boolean {
  if (BLOCKED_PARENTS.has(node.localName)) return true;
  let current: Element | null = node;
  const seen = new Set<Element>();
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.hasAttribute('data-pinpoint-ignore')) return true;
    const root: Node = current.getRootNode();
    if (root instanceof ShadowRoot && current !== root.host) {
      current = current.parentElement ?? root.host;
    } else {
      current = current.parentElement;
    }
  }
  return false;
}
