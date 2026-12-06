import { afterEach, describe, expect, test } from 'vitest';
import { start, stop } from '../src/index';

// jsdom does not implement PointerEvent. The widget listens for pointer events, which real browsers fire.
if (typeof globalThis.PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    readonly pointerId = 1;
    readonly pointerType = 'mouse';
  }
  globalThis.PointerEvent = PointerEventPolyfill as unknown as typeof PointerEvent;
}

afterEach(() => {
  stop();
  window.getSelection()?.removeAllRanges();
  document.body.innerHTML = '';
  document.head.querySelectorAll('[data-test-style]').forEach((node) => node.remove());
  localStorage.clear();
});

function shadow(): ShadowRoot {
  const root = document.querySelector('apuncto-widget')?.shadowRoot;
  if (!root) throw new Error('Apuncto shadow root missing');
  return root;
}

function press(name: string): HTMLButtonElement {
  const found = [...shadow().querySelectorAll('button')].find((button) => button.textContent === name);
  if (!(found instanceof HTMLButtonElement)) throw new Error(`missing button ${name}`);
  return found;
}

function tap(element: Element): MouseEvent {
  element.dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, clientX: 12, clientY: 12, button: 0 }),
  );
  element.dispatchEvent(
    new PointerEvent('pointerup', { bubbles: true, composed: true, cancelable: true, clientX: 12, clientY: 12, button: 0 }),
  );
  const click = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
  element.dispatchEvent(click);
  return click;
}

describe('widget', () => {
  test('stays out of the page when it is not enabled', () => {
    const handle = start({ screenshot: false });
    expect(handle.active).toBe(false);
    expect(document.querySelector('apuncto-widget')).toBeNull();
  });

  test('keeps its controls inside shadow DOM', () => {
    const style = document.createElement('style');
    style.dataset.testStyle = 'true';
    style.textContent = 'button { background-color: rgb(255, 0, 255) !important; color: rgb(255, 0, 255) !important; }';
    document.head.append(style);
    start({ enabled: true, screenshot: false });
    const launcher = shadow().querySelector('.launcher');
    if (!(launcher instanceof HTMLElement)) throw new Error('missing launcher');
    expect(launcher.getRootNode()).toBeInstanceOf(ShadowRoot);
    const css = shadow().querySelector('style')?.textContent ?? '';
    expect(css).toContain('.launcher');
    expect(css).toContain('#1a1814');
    expect(css).not.toContain('#ff00ff');
  });

  test('captures a note from a tap and can copy, edit, and delete it', async () => {
    document.body.innerHTML = '<h1 id="hero-title">Groceries for the week</h1>';
    const handle = start({ enabled: true, screenshot: false });
    (shadow().querySelector('.launcher') as HTMLButtonElement).click();
    expect(shadow().querySelector('h2')?.textContent).toBe('Your notes (0)');
    expect(shadow().textContent).toContain('Tap Add a note, then tap anything on the page.');
    expect(press('Add a note').getAttribute('aria-label')).toBe('Add a note');
    press('Add a note').click();
    expect(shadow().querySelector('.launcher')?.getAttribute('aria-pressed')).toBe('true');

    const heading = document.querySelector('#hero-title');
    if (!heading) throw new Error('missing heading');
    tap(heading);

    const area = shadow().querySelector('textarea');
    if (!(area instanceof HTMLTextAreaElement)) throw new Error('missing note field');
    expect(shadow().querySelector('.tag')?.textContent).toBe('h1');
    area.value = 'The heading collides with the nav.';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    press('Save').click();

    expect(handle.getNotes()).toHaveLength(1);
    expect(handle.getNotes()[0]?.target.selector).toBe('#hero-title');
    expect(shadow().querySelector('h2')?.textContent).toBe('Your notes (1)');
    expect(shadow().textContent).toContain('Notes for this page. Copy them and paste to your agent.');
    expect(shadow().textContent).toContain('Saved only in this browser.');
    expect(press('Add another note').getAttribute('aria-label')).toBe('Add another note');

    press('Copy notes for agent').click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const manual = shadow().querySelector('textarea');
    const live = shadow().querySelector('[role="status"]')?.textContent ?? '';
    const markdown = manual instanceof HTMLTextAreaElement ? manual.value : live;
    expect(markdown).toMatch(/hero-title|Copied\. Paste it to your agent/);
    expect(notesOf(handle)).toContain('The heading collides with the nav.');

    press('Delete').click();
    press('Confirm').click();
    expect(handle.getNotes()).toEqual([]);
    expect(shadow().querySelector('h2')?.textContent).toBe('Your notes (0)');
    expect(press('Add a note').textContent).toBe('Add a note');
  });

  test('moves the selection to the parent element', () => {
    document.body.innerHTML = '<article id="card"><button aria-label="Add oats">+</button></article>';
    start({ enabled: true, screenshot: false });
    (shadow().querySelector('.launcher') as HTMLButtonElement).click();
    press('Add a note').click();
    const small = document.querySelector('article button');
    if (!small) throw new Error('missing button');
    tap(small);
    expect(shadow().querySelector('.tag')?.textContent).toBe('button');
    press('Parent').click();
    expect(shadow().querySelector('.tag')?.textContent).toBe('article');
    expect(shadow().querySelector('.selector')?.textContent).toContain('#card');
  });

  test('cancels a click that would activate the page while annotating', () => {
    document.body.innerHTML = '<a id="browse" href="#market">Browse</a>';
    start({ enabled: true, screenshot: false });
    (shadow().querySelector('.launcher') as HTMLButtonElement).click();
    press('Add a note').click();
    const link = document.querySelector('#browse');
    if (!link) throw new Error('missing link');
    const click = tap(link);
    expect(click.defaultPrevented).toBe(true);
    expect(location.hash).not.toBe('#market');
    expect(shadow().querySelector('textarea')).toBeInstanceOf(HTMLTextAreaElement);
  });

  test('records a text selection', () => {
    document.body.innerHTML = '<p id="blurb">Chosen this morning at the harbor.</p>';
    start({ enabled: true, screenshot: false });
    (shadow().querySelector('.launcher') as HTMLButtonElement).click();
    press('Add a note').click();
    const blurb = document.querySelector('#blurb');
    const text = blurb?.firstChild;
    if (!blurb || !text) throw new Error('missing copy');
    const range = document.createRange();
    range.selectNodeContents(text);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    blurb.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, composed: true, cancelable: true, clientX: 40, clientY: 40, button: 0 }),
    );
    expect(shadow().textContent).toContain('Selected: Chosen this morning at the harbor.');
  });
});

function notesOf(handle: { getNotes: () => { body: string }[] }): string {
  return handle.getNotes().map((note) => note.body).join('\n');
}
