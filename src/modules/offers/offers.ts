export type Offer = {
  id: string;
  name: string;
  service: 'build' | 'automate';
  /** US dollars. */
  from: number;
  /** Our estimate of the work, for planning only. */
  hours: number;
  time: string;
  result: string;
};

// Every price of one-time work comes from this list. Each one is the hours x $25. The hours are not shown to clients.

export const CONTROL_CHECK: Offer = {
  id: 'control-check',
  name: 'Contract Control Check',
  service: 'build',
  from: 150,
  hours: 6,
  time: '3 working days',
  result: 'A report that shows who controls your contract, what each address can do, and what to fix first.',
};

export const OFFERS: Offer[] = [
  CONTROL_CHECK,
  { id: 'pipeline', name: 'Release pipeline', service: 'build', from: 600, hours: 24, time: '2 weeks', result: 'One app that tests, releases and rolls back from GitHub.' },
  { id: 'cloud', name: 'Cloud foundation on AWS', service: 'build', from: 1200, hours: 48, time: '4 weeks', result: 'Network, server, access and release pipeline, all written in Terraform.' },
  { id: 'automation', name: 'One automated workflow', service: 'automate', from: 350, hours: 14, time: '2 weeks', result: 'One repeated task that runs by itself, with limits and a person who approves.' },
];

export function priceText(offer: Offer) {
  return `$${offer.from.toLocaleString('en-US')}`;
}

export type Plan = {
  id: 'starter' | 'pro' | 'scale';
  name: string;
  /** US dollars a month. */
  price: number;
  /** Hours of work each month. */
  hours: number;
  audience: string;
  reply: string;
  /** The first month is refunded in full while we have used no more than these hours. */
  refundHours: number;
};

export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', price: 99, hours: 3, audience: 'For a small project', reply: 'Reply in 2 working days', refundHours: 1 },
  { id: 'pro', name: 'Pro', price: 250, hours: 10, audience: 'For a team that releases often', reply: 'Reply in 1 working day', refundHours: 3 },
  { id: 'scale', name: 'Scale', price: 600, hours: 25, audience: 'For a large or busy team', reply: 'Reply on the same working day', refundHours: 6 },
];

/** The value that the contact form sends for a plan. */
export const planRequest = (plan: Plan) => `${plan.name} plan, $${plan.price} a month`;
