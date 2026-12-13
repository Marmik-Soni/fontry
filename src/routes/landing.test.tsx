import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';

import Landing from './landing';

// Tell React this is a test environment, so act() flushes updates without warnings.
declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement('div');
document.body.append(container);
const root = createRoot(container);

afterEach(() => {
  act(() => root.render(null));
});

it('renders the Fontry heading', () => {
  act(() => root.render(<Landing />));
  expect(container.querySelector('h1')?.textContent).toBe('Fontry');
});
