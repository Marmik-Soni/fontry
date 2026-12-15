import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';

import Landing from './landing';

// Tell React this is a test environment, so act() flushes updates without warnings.
declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement('div');
document.body.append(container);
const root = createRoot(container);

// Tests never call Google Fonts: the font pool request fails as if offline.
beforeAll(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('offline'))),
  );
});
afterAll(() => vi.unstubAllGlobals());

afterEach(() => {
  act(() => root.render(null));
});

it('gives the heading the accessible name "Fontry" and hides the animated letters', () => {
  act(() => root.render(<Landing />));
  const heading = container.querySelector('h1');
  expect(heading?.querySelector('.sr-only')?.textContent).toBe('Fontry');
  expect(heading?.querySelector('[aria-hidden="true"]')?.textContent).toBe('Fontry');
});

it('shows the tagline and the poster corners, and nothing to type into', () => {
  act(() => root.render(<Landing />));
  expect(container.textContent).toContain('Feel the fonts.');
  const corners = [...container.querySelectorAll('footer p')].map((p) => p.textContent);
  expect(corners).toEqual(['Coming soon', '2027']);
  expect(container.querySelector('a')).toBeNull();
  expect(container.querySelector('form, input, textarea')).toBeNull();
  // The only button is the light/dark toggle.
  const buttons = [...container.querySelectorAll('button')].map((b) => b.textContent);
  expect(buttons).toEqual(['Dark']);
  expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
  expect(container.innerHTML).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i);
});
