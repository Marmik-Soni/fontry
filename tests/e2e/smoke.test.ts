import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

// Smoke tests for the empty scaffold routes. Feature tests come with the features.

// The accessibility target is WCAG 2.2 AA (docs/architecture.md section 14).
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

test('landing page is pre-built and accessible', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('fontry • feel the fonts');
  await expect(page.getByRole('heading', { level: 1, name: 'Fontry' })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('canvas opens and stays out of search', async ({ page }) => {
  const response = await page.goto('/canvas');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('canvas • fontry');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expectNoAxeViolations(page);
});

test('/canvas/ redirects to /canvas', async ({ page }) => {
  await page.goto('/canvas/');
  await expect(page).toHaveURL(/\/canvas$/);
});

test('unknown paths get the 404 page with a real 404 status', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expectNoAxeViolations(page);
});
