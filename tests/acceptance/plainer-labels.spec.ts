// Acceptance tests for plainer labels, matching Alexandria: labels in sentence
// case (no capitals by style), no kickers, no dot separators, a plain sentence
// under the headline where a kicker said something, who made Tally in the
// footer, and what each MilUX resource is for on About. Fixture build.
// Committed failing before the build.
import { expect, test, type Page } from '@playwright/test';
import { useOfflineMap } from '../support/offline-map';

const CYBER = '/companies/example-cyber-defence/';

/** The page's text, leaving out script and style, and any dot drawn by CSS. */
async function dots(page: Page) {
  return page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement;
    for (const s of Array.from(copy.querySelectorAll('script, style'))) s.remove();
    const text = copy.textContent ?? '';
    const drawn = Array.from(document.querySelectorAll('*')).flatMap((el) =>
      ['::before', '::after'].map((p) => getComputedStyle(el, p).content).filter((c) => c.includes('·')),
    );
    return { text: text.includes('·'), drawn };
  });
}

/** Every label set in the mono face: its text transform and size. */
const monoLabels = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .filter((el) => el.closest('svg') === null || el.tagName === 'text')
      .filter((el) => /Roboto Mono/.test(getComputedStyle(el).fontFamily))
      .map((el) => ({
        text: (el.textContent ?? '').trim().slice(0, 40),
        mono: el.classList.contains('mono'),
        transform: getComputedStyle(el).textTransform,
        size: parseFloat(getComputedStyle(el).fontSize),
      })),
  );

test.beforeEach(async ({ page }) => {
  await useOfflineMap(page);
});

test.describe('a plain sentence in place of the kicker', () => {
  const SENTENCES: Array<[string, string]> = [
    ['/', 'It is free to use, built from public sources and needs no account.'],
    ['/ask-tally', 'It is read-only and needs no sign-up.'],
    ['/events', 'The clusters and events are from public sources.'],
    ['/new', 'We add companies every week, from public sources.'],
    ['/opportunities', 'These are open calls from the clusters, with the soonest first.'],
  ];
  for (const [path, sentence] of SENTENCES) {
    test(`${path} says it under the headline`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('.kicker')).toHaveCount(0);
      await expect(page.locator('h1 + p')).toHaveText(sentence);
      await expect(page.locator('h1 + p')).toBeVisible();
    });
  }

  test('the home page keeps its headline and lede after the explorer starts', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.search-form')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find UK defence capability.');
    await expect(page.locator('h1 + p')).toHaveText('It is free to use, built from public sources and needs no account.');
    await expect(page.locator('h1 + p + .lede')).toHaveText('Companies, clusters and defence sites on one map. Search by capability and place, shortlist the companies you want and share the list.');
  });

  test('About, a company page and the 404 page drop the kicker that repeated the headline', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('.kicker')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('An open count of UK defence capability.');
    await expect(page.locator('main')).not.toContainText('About Tally');
    await page.goto(CYBER);
    await expect(page.locator('.kicker')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Company profile');
    await page.goto('/no-such-page-in-tally');
    await expect(page.locator('.kicker')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Error');
  });
});

test.describe('who made it', () => {
  for (const path of ['/', '/about', '/events', CYBER]) {
    test(`the footer on ${path} names MilUX and its founder, and the other resources in a sentence`, async ({ page }) => {
      await page.goto(path);
      const built = page.locator('footer .footer-built');
      await expect(built).toHaveText('Built by MilUX, founded by Matt Odell, using AI-assisted engineering. How Tally is built.');
      await expect(built.getByRole('link', { name: 'MilUX', exact: true })).toHaveAttribute('href', 'https://milux.co.uk');
      await expect(built.getByRole('link', { name: 'Matt Odell', exact: true })).toHaveAttribute('href', 'https://milux.co.uk/about/');
      await expect(page.locator('footer .footer-family')).toHaveText('Also from MilUX: Foothold, Alexandria and synoia.');
    });
  }

  test('About says who makes Tally and what each resource is for', async ({ page }) => {
    await page.goto('/about');
    const main = page.locator('main');
    await expect(main.locator('section[aria-labelledby="founder-heading"]')).toContainText('Tally is made by MilUX, a small design and delivery consultancy for defence and security');
    await expect(main.locator('section[aria-labelledby="family-heading"]')).toContainText('Tally helps you find companies. Foothold helps you understand the sector and run your company in it. Alexandria helps you do the work.');
  });
});

test.describe('plainer labels', () => {
  const PAGES = ['/', '/?cap=cyber', '/?view=matrix', '/?view=money', '/about', '/ask-tally', '/events', '/new', '/opportunities', CYBER, '/no-such-page-in-tally'];

  for (const path of PAGES) {
    test(`${path} has no kicker, no dot separators and no capitals by style`, async ({ page }) => {
      await page.goto(path);
      if (path.startsWith('/?')) await expect(page.locator('#tally-map')).toBeAttached();
      await page.waitForLoadState('networkidle');
      await expect(page.locator('.kicker')).toHaveCount(0);
      const found = await dots(page);
      expect(found.text, 'a " · " in the text').toBe(false);
      expect(found.drawn, 'a dot drawn by CSS').toEqual([]);
      for (const l of await monoLabels(page)) {
        expect(l.transform, `"${l.text}"`).toBe('none');
        if (l.mono) expect(l.size, `"${l.text}"`).toBeGreaterThanOrEqual(12);
      }
    });
  }

  test('the search fields read in sentence case', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('label[for="search-what"]')).toHaveText('What do you need?');
    await expect(page.locator('label[for="search-near"]')).toHaveText('Near');
    await expect(page.locator('label[for="search-within"]')).toHaveText('Within');
    for (const id of ['search-what', 'search-near', 'search-within']) {
      expect(await page.locator(`label[for="${id}"]`).evaluate((el) => getComputedStyle(el).textTransform)).toBe('none');
    }
  });
});
