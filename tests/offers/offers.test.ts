import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OFFERS, priceText } from '../../src/modules/offers/offers';

describe('offers', () => {
  it('prices every job at the planned hours x $25', () => {
    for (const offer of OFFERS) expect(offer.from, offer.name).toBe(offer.hours * 25);
  });

  it('shows the same starting prices on the home page', () => {
    const home = fs.readFileSync('src/modules/home/HomePage.tsx', 'utf8');
    for (const id of ['pipeline', 'automation', 'release-support', 'growth']) expect(home).toContain(`From ${priceText(OFFERS.find((offer) => offer.id === id)!)}'`);
  });
});
