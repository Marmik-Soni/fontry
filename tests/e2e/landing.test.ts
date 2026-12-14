import { expect, test } from '@playwright/test';

import { blockGoogleFonts, fakeGoogleFonts } from './google-fonts';

// The coming-soon landing page: the live wordmark, the footer and the response headers.

const word = (page: import('@playwright/test').Page) => page.locator('.wm-box > .wm-word');

test('hovering or tapping the wordmark swaps it to a pool font', async ({ page, isMobile }) => {
  await fakeGoogleFonts(page);
  await page.goto('/');
  await page.waitForFunction(() =>
    [...document.fonts].some(
      (font) => font.family.includes('fy-g-space-mono') && font.status === 'loaded',
    ),
  );
  const box = page.locator('.wm-box');
  if (isMobile) await box.tap();
  else await box.hover();
  await expect(word(page)).toHaveCSS('font-family', /fy-g-space-mono/);
  await expect(word(page)).toHaveText('Fontry');
});

test('with Google Fonts unreachable the wordmark stays in the brand font', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await blockGoogleFonts(page);
  await page.goto('/');
  await page.locator('.wm-box').hover({ force: true });
  await page.waitForTimeout(500);
  await expect(word(page)).not.toHaveCSS('font-family', /fy-g-/);
  expect(errors).toEqual([]);
});

test('nothing scrolls sideways on a 320px screen', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('the footer links open in a new tab', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const links = [
    ['LinkedIn', 'https://www.linkedin.com/in/marmiksoni'],
    ['Bluesky', 'https://bsky.app/profile/marmiksoni.co'],
    ['GitHub', 'https://github.com/Marmik-Soni/fontry'],
    ['Marmik Soni', 'https://marmiksoni.co'],
  ] as const;
  await Promise.all(
    links.map(async ([name, href]) => {
      const link = footer.getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }),
  );
});

test('pages are served with the security headers', async ({ request }) => {
  const response = await request.get('/');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['content-security-policy']).toContain('sha256-');
  expect(headers['content-security-policy']).not.toContain('__INLINE_SCRIPT_HASHES__');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
});
