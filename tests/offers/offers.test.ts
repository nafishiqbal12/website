import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOC_PAGES } from '../../src/modules/docs/content';
import { OFFERS, PLANS, priceText } from '../../src/modules/offers/offers';

describe('offers', () => {
  it('prices every job at the planned hours x $25', () => {
    for (const offer of OFFERS) expect(offer.from, offer.name).toBe(offer.hours * 25);
  });

  it('shows the same starting prices on the home page', () => {
    const home = fs.readFileSync('src/modules/home/HomePage.tsx', 'utf8');
    for (const id of ['pipeline', 'automation']) expect(home).toContain(`From ${priceText(OFFERS.find((offer) => offer.id === id)!)}'`);
    expect(home).toContain(`From $${PLANS[0].price} a month'`);
    expect(home).not.toContain('$250');
  });

  it('refunds a plan only while a small part of its hours is used', () => {
    expect(PLANS.map(({ price, hours, refundHours }) => [price, hours, refundHours])).toEqual([[99, 3, 1], [250, 10, 3], [600, 25, 6]]);
  });

  it('shows the same refund rules in the payments page and the terms', () => {
    const refund = (path: string) => DOC_PAGES.find((page) => page.path === path)?.blocks.find((block) => 'heading' in block && block.heading === 'Money back');
    expect(refund('/docs/payments')).toBeDefined();
    expect(refund('/docs/terms')).toEqual(refund('/docs/payments'));
  });
});
