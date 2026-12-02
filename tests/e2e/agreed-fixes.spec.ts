// Three agreed fixes, 2 December 2026. Fixture build.
// 1. The growth chart's latest month leaves out closed companies, so it
//    matches the home page; the note says closed companies are counted in the
//    months they were listed.
// 2. A company placed at its registered office says so by its position.
// 3. Events on /events are shared by a cluster, not held in it.
// Committed failing before the build.
import { expect, test } from '@playwright/test';

const SIGNPOST = "Members' event: join the cluster for details";

test('the latest month of growth matches the directory, and the note says closed companies count in their months', async ({ page, request }) => {
  const data = await (await request.get('/data/tally.json')).json();
  const history = await (await request.get('/data/history.json')).json();
  expect(history.months.at(-1).total).toBe(data.companies.length);
  await page.goto('/new');
  const growth = page.locator('#growth');
  await expect(growth.locator('#growth-total')).toContainText(`November 2026: ${data.companies.length} companies`);
  await expect(growth.locator('.growth-notes > p').first()).toContainText('Companies that have since closed are counted in the months they were listed.');
});

test('a company placed at its registered office says so', async ({ page }) => {
  await page.goto('/companies/example-electronics-wales/');
  const where = page.locator('.company-where');
  await expect(where.locator('.where-approx')).toHaveText('Placed at its registered office, which may not be where it works.');
  await expect(where).not.toContainText('Approximate location');
  await page.goto('/companies/example-cyber-defence/');
  await expect(page.locator('.company-where .where-approx')).toHaveText('Approximate location');
});

test('events in the lists are labelled with the cluster that shared them', async ({ page }) => {
  await page.goto('/events');
  // Next up: public and members-only items.
  const next = page.locator('#next-up');
  const maritimeNext = next.locator('.next-event', { hasText: 'Fixture maritime showcase' });
  await expect(maritimeNext.locator('.next-cluster')).toHaveText('Shared by the South Central cluster');
  for (const item of await next.locator('.next-event[data-audience="members"]').all()) {
    await expect(item.locator('.next-cluster')).toHaveText(/^Shared by the (South Central|Wales) cluster$/);
    await expect(item).toContainText(SIGNPOST);
    await expect(item.getByRole('link')).toHaveText('Join the cluster');
  }
  for (const label of await next.locator('.next-cluster').allInnerTexts()) expect(label).toMatch(/^Shared by the .+ cluster$/);

  // The full list: the label is its own line, not the start of the time and place.
  const list = page.locator('#all-events');
  const maritime = list.locator('.event', { hasText: 'Fixture maritime showcase' });
  await expect(maritime.locator('.event-cluster')).toHaveText('Shared by the South Central cluster');
  await expect(maritime.locator('.meta')).toHaveText('10:00 to 16:00, Portsmouth');
  const members = list.locator('.event.members');
  await expect(members).toHaveCount(2);
  await expect(members.nth(0).locator('h4')).toHaveText('Shared by the South Central cluster');
  await expect(members.nth(1).locator('h4')).toHaveText('Shared by the Wales cluster');
  for (const item of await members.all()) {
    await expect(item).toContainText(SIGNPOST);
    await expect(item.getByRole('link')).toHaveText('Join the cluster');
  }
});

test('the map key, its table and the cluster cards say the events are shared', async ({ page }) => {
  await page.goto('/events');
  const atlas = page.locator('figure#cluster-map');
  const legend = atlas.locator('.atlas-legend');
  await expect(legend).toContainText("Events each cluster has shared, shown on that cluster's area. The venue may be somewhere else.");
  await expect(legend).not.toContainText('pinned to its area');
  await expect(legend).not.toContainText(/upcoming events/i);

  await atlas.locator('summary', { hasText: /as a table/i }).click();
  const table = atlas.getByRole('table', { name: /clusters on the map/i });
  expect(await table.locator('thead th').allInnerTexts()).toEqual(['Cluster', 'Map code', 'Area', 'Status', 'Events shared', 'Next shared event']);

  // The text alternative of the map says the same.
  for (const svg of await atlas.locator('svg.atlas-map').all()) {
    const label = (await svg.getAttribute('aria-label')) ?? '';
    expect(label).toMatch(/shared/);
    expect(label).not.toMatch(/have upcoming events/);
  }

  const card = page.locator('article#c-SCRDSC');
  await expect(card.locator('.cluster-facts')).toContainText('Events shared');
  await expect(card.locator('.cluster-facts')).not.toContainText('Upcoming events');
  await expect(card.locator('.cluster-next .mono')).toHaveText('Next shared event');
  await expect(page.locator('.area-notes')).not.toContainText('Map colours show upcoming events');
});
