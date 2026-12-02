// The growth history leaves out closed companies in the latest month only, so
// the latest month's total and group counts match the directory on the home
// page. Earlier months count every company listed then. The closed list is the
// one the rest of the build uses (companies-house.json through
// slimCompaniesHouse and withoutClosed). Committed failing before the build.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fromFixture, historyFromSnapshots, leaveOutClosed } from '../../scripts/build-history.mjs';
import { moneyIds, slimCompaniesHouse, slimData, withoutClosed } from '../../scripts/fetch-data.mjs';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));
const taxonomy = read('taxonomy.json');

const company = (name: string, tags: string[] = ['cyber']) => ({ name, tags });
const ch = { closed: { 'gone-ltd': { status: 'dissolved', date: '2026-10-01' } } };

describe('leaveOutClosed', () => {
  const snapshots = [
    { month: '2026-09', carried: false, companies: [company('Open Ltd'), company('Gone Ltd')] },
    { month: '2026-10', carried: true, companies: [company('Open Ltd'), company('Gone Ltd')] },
    { month: '2026-11', carried: false, companies: [company('Open Ltd'), company('Gone Ltd'), company('New Ltd')] },
  ];

  it('leaves the closed companies out of the latest month', () => {
    const out = leaveOutClosed(snapshots, ch);
    expect(out.at(-1).companies.map((c: { name: string }) => c.name)).toEqual(['Open Ltd', 'New Ltd']);
    expect(out.at(-1)).toMatchObject({ month: '2026-11', carried: false });
  });

  it('keeps every earlier month as it was', () => {
    const out = leaveOutClosed(snapshots, ch);
    expect(out.slice(0, -1)).toEqual(snapshots.slice(0, -1));
    const h = historyFromSnapshots(out, taxonomy);
    expect(h.months.map((m: { total: number }) => m.total)).toEqual([2, 2, 2]);
  });

  it('changes nothing when no company is closed, or there is no month', () => {
    expect(leaveOutClosed(snapshots, { closed: {} })).toEqual(snapshots);
    expect(leaveOutClosed([], ch)).toEqual([]);
  });
});

describe('the fixture history', () => {
  // The fixture build adds the closed companies to the directory, then removes them, as fetch-data does.
  const raw = read('tally-data.json');
  raw.companies = [...raw.companies, ...read('tally-data-closed.json').companies];
  const fixtureCh = slimCompaniesHouse(read('companies-house.json'), moneyIds(raw));
  const { open } = withoutClosed(slimData(raw, taxonomy, read('countries.json')), fixtureCh);

  it('lists a closed company in its latest commit', () => {
    const { commits } = read('history.json');
    const latest = [...commits].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).at(-1);
    expect(latest.companies).toContain('Example Closed Engineering');
  });

  it("gives the latest month the home page's total and group counts", () => {
    const h = fromFixture();
    const last = h.months.at(-1);
    expect(last.total).toBe(open.count);
    const groupOf = new Map(open.taxonomy.capabilities.map((c: { slug: string; group: string }) => [c.slug, c.group]));
    for (const g of h.groups) {
      const expected = open.companies.filter((c: { tags: string[] }) => c.tags.some((t) => (groupOf.get(t) ?? groupOf.get(t.split('/')[0])) === g.slug)).length;
      expect(last.groups[g.slug], g.slug).toBe(expected);
    }
  });
});
