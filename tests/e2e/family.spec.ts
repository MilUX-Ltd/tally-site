import { test, expect } from '@playwright/test';
import { useOfflineMap } from '../support/offline-map';

// The four MilUX resources link to each other: the footer on every page, and
// a section on About that says how they fit together.

const OTHERS = [
  ['Foothold', 'https://foothold.milux.co.uk/'],
  ['Alexandria', 'https://alexandria.milux.co.uk/'],
  ['synoia', 'https://www.synoia.app/'],
] as const;

test.beforeEach(async ({ page }) => {
  await useOfflineMap(page);
});

for (const path of ['/', '/about', '/events', '/ask-tally']) {
  test(`the footer on ${path} links to the other three resources`, async ({ page }) => {
    await page.goto(path);
    const row = page.locator('footer .footer-family');
    await expect(row).toContainText('Also from MilUX:');
    for (const [name, href] of OTHERS) {
      await expect(row.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
    }
    await expect(row.getByRole('link')).toHaveCount(3);
  });
}

test('About says how Tally fits with the other resources', async ({ page }) => {
  await page.goto('/about');
  const section = page.locator('section[aria-labelledby="family-heading"]');
  await expect(section.getByRole('heading', { level: 2, name: 'How Tally fits with our other resources' })).toBeVisible();
  await expect(section.getByRole('listitem')).toHaveCount(4);
  for (const [name, href] of OTHERS) {
    await expect(section.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
  }
  await expect(section.getByRole('link', { name: 'See how they fit together.' })).toHaveAttribute('href', 'https://milux.co.uk/resources/');
  // it sits before "How it was built"
  const order = await page.locator('h2').allTextContents();
  expect(order.indexOf('How Tally fits with our other resources')).toBe(order.indexOf('How it was built') - 1);
});
