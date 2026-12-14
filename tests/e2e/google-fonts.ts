import { readFile } from 'node:fs/promises';

import type { Page } from '@playwright/test';

// Tests never hit Google Fonts (docs/architecture.md section 10). Either every request to it
// fails, as if offline, or it serves one fixture font standing in for the whole pool.
export async function blockGoogleFonts(page: Page) {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
}

export async function fakeGoogleFonts(page: Page) {
  const font = await readFile(
    new URL('../fixtures/fonts/space-mono-fontry.woff2', import.meta.url),
  );
  await page.route(/^https:\/\/fonts\.googleapis\.com\//, (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: `@font-face {
  font-family: 'Space Mono';
  src: url(https://fonts.gstatic.com/fixture/space-mono.woff2) format('woff2');
}`,
    }),
  );
  await page.route(/^https:\/\/fonts\.gstatic\.com\//, (route) =>
    route.fulfill({ contentType: 'font/woff2', body: font }),
  );
}
