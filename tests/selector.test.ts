import { afterEach, describe, expect, test } from 'vitest';
import { generateSelector, nextSelectableParent } from '../src/selector';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('generateSelector', () => {
  test('uses a stable unique id', () => {
    document.body.innerHTML = '<section><h1 id="hero-title">Groceries for the week</h1></section>';
    const heading = document.querySelector('h1');
    if (!heading) throw new Error('missing heading');
    expect(generateSelector(heading)).toEqual({ selector: '#hero-title', shadowPath: null });
  });

  test('ignores generated ids and still points at the element', () => {
    document.body.innerHTML = '<div id=":r1:"><span>Hi</span></div>';
    const span = document.querySelector('span');
    if (!span) throw new Error('missing span');
    const { selector, shadowPath } = generateSelector(span);
    expect(selector.includes(':r1:')).toBe(false);
    expect(shadowPath).toBeNull();
    expect(document.querySelector(selector)).toBe(span);
  });

  test('prefers a unique data-testid', () => {
    document.body.innerHTML = '<button data-testid="save">Save</button>';
    const button = document.querySelector('button');
    if (!button) throw new Error('missing button');
    expect(generateSelector(button).selector).toBe('button[data-testid="save"]');
  });

  test('escapes attribute values and stays queryable', () => {
    document.body.innerHTML = '<button data-testid="say &quot;hi&quot;">Go</button>';
    const button = document.querySelector('button');
    if (!button) throw new Error('missing button');
    const { selector } = generateSelector(button);
    expect(document.querySelector(selector)).toBe(button);
  });

  test('disambiguates sibling controls', () => {
    document.body.innerHTML = '<main id="market"><button>One</button><button>Two</button></main>';
    const buttons = document.querySelectorAll('button');
    const second = buttons[1];
    if (!second) throw new Error('missing button');
    const { selector } = generateSelector(second);
    expect(document.querySelectorAll(selector)).toHaveLength(1);
    expect(document.querySelector(selector)).toBe(second);
    expect(selector).not.toBe(generateSelector(buttons[0]!).selector);
  });

  test('describes an element inside an open shadow root', () => {
    if (!customElements.get('shop-card')) {
      class ShopCard extends HTMLElement {
        constructor() {
          super();
          const root = this.attachShadow({ mode: 'open' });
          const button = document.createElement('button');
          button.id = 'buy';
          button.textContent = 'Add';
          root.append(button);
        }
      }
      customElements.define('shop-card', ShopCard);
    }
    const card = document.createElement('shop-card');
    card.id = 'oats';
    document.body.append(card);
    const inner = card.shadowRoot?.querySelector('button');
    if (!inner) throw new Error('missing shadow button');
    expect(generateSelector(inner)).toEqual({ selector: '#oats', shadowPath: ['#buy'] });
    expect(nextSelectableParent(inner)).toBe(card);
  });

  test('walks to the parent element in the light DOM', () => {
    document.body.innerHTML = '<article id="card"><button aria-label="Add oats">+</button></article>';
    const button = document.querySelector('button');
    const article = document.querySelector('article');
    if (!button || !article) throw new Error('missing fixture');
    expect(nextSelectableParent(button)).toBe(article);
    expect(nextSelectableParent(document.body)).toBeNull();
  });
});
