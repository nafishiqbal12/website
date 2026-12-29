import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOC_PAGES } from '../../src/modules/docs/content';
import { money, OFFERS, offersFor, PLANS, planRequest, UNUSED_HOURS } from '../../src/modules/offers/offers';
import { SERVICE_KEYS, SERVICES } from '../../src/modules/services/services';
import { LOCAL_RATE, MARKET, MONTHLY_MARKET } from './market';

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe('offers', () => {
  it('prices one-time work in the middle of the market and our local rate', () => {
    for (const offer of OFFERS.filter((item) => !item.fixed)) {
      const { hours, prices } = MARKET[offer.id];
      const middle = (average(Object.values(prices)) + hours * LOCAL_RATE) / 2;
      expect(Math.abs(offer.from - middle), `${offer.name}: ${middle}`).toBeLessThanOrEqual(50);
    }
  });

  it('prices the Pro plan in the middle too, and never makes a larger plan cost more per hour', () => {
    const middle = (average(Object.values(MONTHLY_MARKET)) + LOCAL_RATE) / 2;
    const [starter, pro, scale] = PLANS.map((plan) => plan.price / plan.hours);
    expect(Math.abs(pro - middle)).toBeLessThan(1);
    expect(starter).toBeGreaterThanOrEqual(pro);
    expect(scale).toBeLessThan(pro);
  });

  it('gives every service the same parts', () => {
    for (const key of SERVICE_KEYS) {
      const offers = offersFor(key);
      expect(offers.length, key).toBe(3);
      expect([offers[0].from, offers[0].fixed]).toEqual([150, true]);
      expect([SERVICES[key].signs.length, SERVICES[key].questions.length]).toEqual([3, 4]);
    }
  });

  it('keeps prices out of the page files', () => {
    for (const file of ['src/modules/home/HomePage.tsx', 'src/modules/services/ServicePage.tsx', 'src/modules/services/services.ts']) expect(fs.readFileSync(file, 'utf8'), file).not.toMatch(/\$\d/);
  });

  it('sends service names that the form accepts', () => {
    for (const value of [...OFFERS.map((offer) => offer.name), ...PLANS.map(planRequest)]) expect(value.length).toBeLessThanOrEqual(60);
  });

  it('says the same prices in the film', () => {
    const film = fs.readFileSync('video/film.ts', 'utf8');
    for (const plan of PLANS) expect(film).toContain(`['${plan.name}', '${money(plan.price)}', '${plan.hours} hours']`);
    expect(film).toContain(`Full refund up to ${PLANS[0].refundHours}, ${PLANS[1].refundHours} or ${PLANS[2].refundHours} hours`);
    expect(film).toContain(`text('${money(OFFERS[0].from)}'`);
    // Cloudflare Pages refuses larger files.
    expect(fs.statSync('public/film/blockwavelab.mp4').size).toBeLessThan(25 * 1024 * 1024);
  });

  it('refunds a plan only while a small part of its hours is used', () => {
    expect(PLANS.map(({ price, hours, refundHours }) => [price, hours, refundHours])).toEqual([[150, 3, 1], [500, 10, 3], [1100, 25, 6]]);
  });

  it('says in the payments page and the terms that unused hours do not carry over', () => {
    for (const path of ['/docs/payments', '/docs/terms']) expect(JSON.stringify(DOC_PAGES.find((page) => page.path === path))).toContain(UNUSED_HOURS);
  });

  it('shows the same refund rules in the payments page and the terms', () => {
    const refund = (path: string) => DOC_PAGES.find((page) => page.path === path)?.blocks.find((block) => 'heading' in block && block.heading === 'Money back');
    expect(refund('/docs/payments')).toBeDefined();
    expect(refund('/docs/terms')).toEqual(refund('/docs/payments'));
  });
});
