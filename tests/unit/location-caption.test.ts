// The caption by a placed company's position says when the company is placed
// at its registered office. Committed failing before the build.
import { describe, expect, it } from 'vitest';
import { locationCaption } from '../../src/lib/company-page';

describe('location caption', () => {
  it('says a registered office may not be where the company works', () => {
    expect(locationCaption({ location_source: 'companies-house' })).toBe('Placed at its registered office, which may not be where it works.');
  });
  it('stays "Approximate location" for every other source', () => {
    for (const source of ['website', 'town', 'region', '', 'something-else']) expect(locationCaption({ location_source: source }), source).toBe('Approximate location');
  });
});
